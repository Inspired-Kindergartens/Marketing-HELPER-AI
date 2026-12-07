import { SPINNER_CLASS } from "./action-buttons.js";

// Prompt tools: the microphone and "Improve prompt" buttons on every AI
// input. A page marks its input with data-prompt-tools="<context>" (a key of
// PROMPT_CONTEXTS in src/prompt-tools/improve.ts, saying what the prompt is
// for) and includes renderPromptToolsScript() once; the script puts the
// buttons at the bottom right of each marked input.
//
//   - The microphone records until it is pressed again, sends the recording to
//     the app's speech-to-text (/api/image-ai/transcribe, which is OpenAI) and
//     adds the words to the input.
//   - Improve prompt sends the input's words and its context to
//     /api/prompt-tools/improve (the app's own chat model, on this computer)
//     and puts the better prompt in their place. Undo puts the old words back.

export function renderPromptToolsScript(): string {
  return `
    <script>
      (function() {
        function fail(error) { window.alert(error.message || "Request failed."); }
        async function read(response) {
          var result = await response.json().catch(function() { return {}; });
          if (!response.ok || result.ok === false) throw new Error(result.error || "Request failed.");
          return result;
        }
        function button(label, icon, text) {
          var element = document.createElement("button");
          element.type = "button";
          element.className = "button-sm";
          element.title = label;
          element.setAttribute("aria-label", label);
          var glyph = document.createElement("i");
          glyph.className = "bi " + icon;
          glyph.setAttribute("aria-hidden", "true");
          element.append(glyph);
          if (text) {
            var span = document.createElement("span");
            span.textContent = text;
            element.append(span);
          }
          return element;
        }
        function busy(element, on) {
          element.disabled = on;
          element.querySelector(".bi").classList.toggle("${SPINNER_CLASS}", on);
        }
        // Tells the page its input changed, as typing would.
        function changed(input) {
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
        function fit(input, text) {
          return input.maxLength > 0 ? text.slice(0, input.maxLength) : text;
        }

        function attach(input) {
          if (input.closest(".prompt-tools")) return;
          var context = input.getAttribute("data-prompt-tools") || "general";
          var wrap = document.createElement("div");
          wrap.className = "prompt-tools";
          input.parentNode.insertBefore(wrap, input);
          wrap.append(input);

          var bar = document.createElement("div");
          bar.className = "prompt-tools__buttons flex items-center gap-6";
          var mic = button("Speak", "bi-mic");
          mic.setAttribute("data-prompt-tools-mic", "");
          var undo = button("Put back what was there before", "bi-arrow-counterclockwise", "Undo");
          undo.setAttribute("data-prompt-tools-undo", "");
          undo.hidden = true;
          var improve = button("Improve prompt", "bi-magic", "Improve prompt");
          improve.setAttribute("data-prompt-tools-improve", "");
          bar.append(mic, undo, improve);
          wrap.append(bar);

          // ---- Microphone -------------------------------------------------
          var recorder = null;
          var stream = null;
          var chunks = [];
          function showRecording(on) {
            var glyph = mic.querySelector(".bi");
            glyph.classList.toggle("bi-mic", !on);
            glyph.classList.toggle("bi-stop-circle", on);
            mic.title = on ? "Stop" : "Speak";
            mic.setAttribute("aria-label", mic.title);
            mic.setAttribute("aria-pressed", on ? "true" : "false");
          }
          function transcribe(recording) {
            busy(mic, true);
            var body = new FormData();
            body.append("audio", recording, "blob");
            fetch("/api/image-ai/transcribe", { method: "POST", body: body })
              .then(read)
              .then(function(result) {
                // The words are added after anything already typed.
                var before = input.value.replace(/\\s+$/, "");
                input.value = fit(input, before ? before + " " + result.text : result.text);
                undo.hidden = true;
                changed(input);
                input.focus();
              })
              .catch(fail)
              .then(function() { busy(mic, false); });
          }
          mic.addEventListener("click", function() {
            if (input.disabled) return;
            if (recorder) { recorder.stop(); return; }
            if (!navigator.mediaDevices || !window.MediaRecorder) { fail(new Error("This browser cannot record from the microphone.")); return; }
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function(granted) {
              stream = granted;
              chunks = [];
              recorder = new MediaRecorder(stream);
              recorder.addEventListener("dataavailable", function(event) { if (event.data && event.data.size) chunks.push(event.data); });
              recorder.addEventListener("stop", function() {
                var type = recorder.mimeType || "audio/webm";
                stream.getTracks().forEach(function(track) { track.stop(); });
                recorder = null;
                showRecording(false);
                if (chunks.length) transcribe(new Blob(chunks, { type: type }));
              });
              recorder.start();
              showRecording(true);
            }).catch(function() {
              fail(new Error("The microphone could not be used. Allow it for this page in the browser, then try again."));
            });
          });

          // ---- Improve prompt ---------------------------------------------
          var previous = "";
          improve.addEventListener("click", function() {
            if (input.disabled) return;
            if (!input.value.trim()) { fail(new Error("Type or say something first, then press Improve prompt.")); return; }
            busy(improve, true);
            fetch("/api/prompt-tools/improve", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input.value, context: context }) })
              .then(read)
              .then(function(result) {
                previous = input.value;
                input.value = fit(input, result.text);
                changed(input);
                undo.hidden = false;
                input.focus();
              })
              .catch(fail)
              .then(function() { busy(improve, false); });
          });
          undo.addEventListener("click", function() {
            input.value = previous;
            undo.hidden = true;
            changed(input);
            input.focus();
          });
          // Once the improved prompt is edited by hand there is nothing to put back.
          input.addEventListener("input", function(event) { if (event.isTrusted) undo.hidden = true; });
        }

        function attachAll() { document.querySelectorAll("textarea[data-prompt-tools]").forEach(attach); }
        window.attachPromptTools = attachAll;
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachAll);
        else attachAll();
      })();
    </script>
  `;
}
