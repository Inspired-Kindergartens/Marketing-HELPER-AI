import { marked } from "marked";
import type { GeneralChatPageData } from "../storage/general-chat-store.js";
import { THEME_HEAD_SCRIPT } from "./theme.js";
import { renderPromptToolsScript } from "./prompt-tools.js";

marked.setOptions({ gfm: true, breaks: true });

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderMessageBody(message: { role: string; content: string }) {
  if (message.role !== "assistant") {
    return escapeHtml(message.content).replaceAll("\n", "<br />");
  }

  return marked.parse(escapeHtml(message.content), { async: false });
}

function renderMessages(data: GeneralChatPageData) {
  if (data.messages.length === 0) {
    return `
      <div class="general-chat-empty inline-flex items-center gap-10 text-muted">
        <i class="bi bi-chat-square-text" aria-hidden="true"></i>
        <span>Start a conversation or select an existing one.</span>
      </div>
    `;
  }

  return data.messages
    .map(
      (message) => `
        <article class="general-chat-message general-chat-message--${message.role}" data-message-id="${message.id}">
          <div class="general-chat-message__top flex items-center justify-between gap-10">
            <span class="general-chat-message__role text-muted font-strong label-case">${message.role === "user" ? "You" : "Beep Beep"}</span>
            <div class="general-chat-message__actions flex items-center gap-6">
              <button class="general-chat-icon-button" type="button" data-copy-message="${message.id}" title="Copy to clipboard" aria-label="Copy to clipboard"><i class="bi bi-clipboard" aria-hidden="true"></i></button>
              <button class="general-chat-icon-button" type="button" data-delete-message="${message.id}" title="Delete message" aria-label="Delete message"><i class="bi bi-trash" aria-hidden="true"></i></button>
            </div>
          </div>
          <div class="general-chat-message__body${message.role === "assistant" ? " readme-md" : ""}"${message.role === "assistant" ? ' data-markdown="true"' : ""}>${renderMessageBody(message)}</div>
          <script type="text/plain" data-raw-content>${escapeHtml(message.content)}</script>
        </article>
      `,
    )
    .join("");
}

export function renderGeneralChatPage(data: GeneralChatPageData) {
  const selectedId = data.selectedConversation?.id ?? null;
  const selectedGroupId = data.selectedGroupId;
  const groupLinks = [
    `
      <a class="general-chat-group min-w-0 flex items-center justify-between gap-8 text-muted${selectedGroupId == null ? " general-chat-group--active" : ""}" href="/chat">
        <span>All conversations</span>
      </a>
    `,
    ...data.groups.map(
      (group) => `
        <div class="general-chat-group-row grid gap-6 items-center" data-group-id="${group.id}">
          <a class="general-chat-group min-w-0 flex items-center justify-between gap-8 text-muted${group.id === selectedGroupId ? " general-chat-group--active" : ""}" href="/chat?group=${group.id}">
            <span>${escapeHtml(group.name)}</span>
            <small data-group-count="${group.id}">${group.conversationCount}</small>
          </a>
          <button class="general-chat-icon-button" type="button" data-rename-group="${group.id}" data-group-name="${escapeHtml(group.name)}" title="Rename group" aria-label="Rename group"><i class="bi bi-pencil" aria-hidden="true"></i></button>
          <button class="general-chat-icon-button" type="button" data-delete-group="${group.id}" data-group-name="${escapeHtml(group.name)}" title="Delete group" aria-label="Delete group"><i class="bi bi-trash" aria-hidden="true"></i></button>
        </div>
      `,
    ),
  ].join("");
  const groups = data.groups
    .map(
      (group) => `
        <option value="${group.id}"${group.id === selectedGroupId ? " selected" : ""}>${escapeHtml(group.name)} (${group.conversationCount})</option>
      `,
    )
    .join("");
  const conversations = data.conversations
    .map(
      (conversation) => `
        <div class="general-chat-thread-row grid gap-6" data-thread-row="${conversation.id}">
          <a class="general-chat-thread flex flex-col gap-4 text-body${conversation.id === selectedId ? " general-chat-thread--active" : ""}" data-thread-id="${conversation.id}" href="/chat?conversation=${conversation.id}${selectedGroupId == null ? "" : `&group=${selectedGroupId}`}">
            <span class="general-chat-thread__title nowrap font-strong">${escapeHtml(conversation.title)}</span>
            <span class="general-chat-thread__meta text-muted"><span data-thread-message-count="${conversation.id}">${conversation.messageCount}</span> messages</span>
          </a>
          <button class="general-chat-icon-button" type="button" data-delete-conversation="${conversation.id}" data-conversation-title="${escapeHtml(conversation.title)}" title="Delete conversation" aria-label="Delete conversation"><i class="bi bi-trash" aria-hidden="true"></i></button>
        </div>
      `,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>General Chat | Marketing Helper AI</title>
    <link rel="icon" href="/favicon.ico" type="image/png" />
    <link rel="stylesheet" href="/vendor/bootstrap-icons.css" />
    <link rel="stylesheet" href="/app.css" />
    <link rel="stylesheet" href="/themes.css" />
    ${THEME_HEAD_SCRIPT}
  </head>
  <body class="general-chat-body">
    <aside class="nav-rail flex flex-col items-center gap-6" aria-label="Primary navigation">
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/" aria-label="Back to landing" title="Landing"><i class="bi bi-house-door" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/app" aria-label="Online Marketing dashboard" title="Online Marketing"><i class="bi bi-bar-chart-line" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/tasks" aria-label="Tasks" title="Tasks"><i class="bi bi-check2-square" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/one-pager" aria-label="Info Sheets" title="Info Sheets"><i class="bi bi-file-earmark-richtext" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/image-generator" aria-label="Image Generator" title="Image Generator"><i class="bi bi-image" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/jd" aria-label="Job Descriptions" title="Job Descriptions"><i class="bi bi-file-earmark-person" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/budget" aria-label="Budget" title="Budget"><i class="bi bi-piggy-bank" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/comms" aria-label="Online Communications dashboard" title="Online Communications"><i class="bi bi-envelope-paper" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted nav-rail__item--current" href="/chat" aria-label="General Chat" title="General Chat" aria-current="page"><i class="bi bi-chat-dots" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/wiki" aria-label="Things To Know" title="Things To Know"><i class="bi bi-journal-bookmark" aria-hidden="true"></i></a>
    </aside>
    <main class="general-chat-app grid" data-selected-conversation="${selectedId ?? ""}" data-selected-group="${selectedGroupId ?? ""}">
      <aside class="general-chat-sidebar min-w-0 flex flex-col gap-12">
        <div class="general-chat-sidebar__top flex items-center gap-10">
          <a class="general-chat-home" href="/" aria-label="Back to landing" title="Landing"><i class="bi bi-house-door" aria-hidden="true"></i></a>
          <h1>General Chat</h1>
        </div>
        <form class="general-chat-create grid gap-8" data-create-conversation>
          <input name="title" type="text" placeholder="New conversation" autocomplete="off" />
          <select name="groupId" aria-label="Conversation group">${groups}</select>
          <button type="submit" title="Create conversation" aria-label="Create conversation"><i class="bi bi-plus-lg" aria-hidden="true"></i></button>
        </form>
        <form class="general-chat-create grid gap-8" data-create-group>
          <input name="name" type="text" placeholder="New group" autocomplete="off" />
          <button type="submit" title="Create group" aria-label="Create group"><i class="bi bi-folder-plus" aria-hidden="true"></i></button>
        </form>
        <nav class="general-chat-groups flex flex-col gap-6" aria-label="Conversation groups">${groupLinks}</nav>
        <nav class="general-chat-threads flex flex-col gap-8" aria-label="Conversations">${conversations}</nav>
      </aside>
      <section class="general-chat-main min-w-0 grid">
        <header class="general-chat-header min-w-0 flex justify-between gap-16 items-center">
          <div>
            <span class="general-chat-kicker text-muted">General Help</span>
            <h2>${escapeHtml(data.selectedConversation?.title ?? "No conversation selected")}</h2>
          </div>
          <div class="general-chat-context flex flex-col nowrap text-muted">
            <span>${data.contextLimitTokens.toLocaleString()} token model context</span>
            <span>${data.sendCharBudget.toLocaleString()} char working window</span>
          </div>
        </header>
        <div class="general-chat-messages flex flex-col gap-12" data-chat-messages>${renderMessages(data)}</div>
        <form class="general-chat-composer grid gap-10" data-chat-composer>
          <textarea name="prompt" data-prompt-tools="general" placeholder="Ask for help with anything..." ${selectedId == null ? "disabled" : ""}></textarea>
          <label class="general-chat-file-button inline-flex items-center justify-center" title="Attach document" aria-label="Attach document">
            <i class="bi bi-paperclip" aria-hidden="true"></i>
            <input type="file" name="document" accept=".pdf,.txt,.md,.csv,.json,.xml,.yml,.yaml,.log,.rtf,application/pdf,text/*,application/json,application/xml" ${selectedId == null ? "disabled" : ""} />
          </label>
          <span class="general-chat-file-name min-w-0 nowrap text-muted text-small" data-chat-file-name></span>
          <button type="submit" ${selectedId == null ? "disabled" : ""} title="Send" aria-label="Send"><i class="bi bi-send" aria-hidden="true"></i></button>
        </form>
      </section>
    </main>
    <script src="/vendor/marked.umd.js"></script>
    <script>
      (function () {
        var app = document.querySelector("[data-selected-conversation]");
        var selectedConversation = app ? app.getAttribute("data-selected-conversation") : "";
        var selectedGroup = app ? app.getAttribute("data-selected-group") : "";
        var messages = document.querySelector("[data-chat-messages]");
        var composer = document.querySelector("[data-chat-composer]");
        var pendingAssistantRow = null;
        var pendingUserRow = null;

        function escapeHtml(value) {
          return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
        }

        function updateThreadMessageCount(count) {
          if (!selectedConversation || typeof count !== "number") return;
          var target = document.querySelector('[data-thread-message-count="' + CSS.escape(selectedConversation) + '"]');
          if (target) target.textContent = String(count);
        }

        function appendMessage(role, content, state) {
          if (!messages) return null;
          var empty = messages.querySelector(".general-chat-empty");
          if (empty) empty.remove();
          var row = document.createElement("article");
          row.className = "general-chat-message general-chat-message--" + role;
          if (state) row.setAttribute("data-state", state);
          var top = document.createElement("div");
          top.className = "general-chat-message__top flex items-center justify-between gap-10";
          var label = document.createElement("span");
          label.className = "general-chat-message__role text-muted font-strong label-case";
          label.textContent = role === "user" ? "You" : "Beep Beep";
          var actions = document.createElement("div");
          actions.className = "general-chat-message__actions flex items-center gap-6";
          var copyButton = document.createElement("button");
          copyButton.className = "general-chat-icon-button";
          copyButton.type = "button";
          copyButton.title = "Copy to clipboard";
          copyButton.setAttribute("aria-label", "Copy to clipboard");
          copyButton.setAttribute("data-copy-message-pending", "1");
          copyButton.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i>';
          var deleteButton = document.createElement("button");
          deleteButton.className = "general-chat-icon-button";
          deleteButton.type = "button";
          deleteButton.title = "Delete message";
          deleteButton.setAttribute("aria-label", "Delete message");
          deleteButton.disabled = true;
          deleteButton.innerHTML = '<i class="bi bi-trash" aria-hidden="true"></i>';
          actions.appendChild(copyButton);
          actions.appendChild(deleteButton);
          var body = document.createElement("div");
          body.className = "general-chat-message__body" + (role === "assistant" ? " readme-md" : "");
          if (role === "assistant") body.setAttribute("data-markdown", "true");
          var raw = document.createElement("script");
          raw.type = "text/plain";
          raw.setAttribute("data-raw-content", "1");
          top.appendChild(label);
          top.appendChild(actions);
          row.appendChild(top);
          row.appendChild(body);
          row.appendChild(raw);
          messages.appendChild(row);
          setMessageContent(row, content || "");
          messages.scrollTop = messages.scrollHeight;
          return row;
        }

        function setMessageContent(row, text) {
          if (!row) return;
          var body = row.querySelector(".general-chat-message__body");
          var raw = row.querySelector("[data-raw-content]");
          if (raw) raw.textContent = text;
          if (!body) return;
          if (body.hasAttribute("data-markdown") && window.marked) {
            body.innerHTML = window.marked.parse(escapeHtml(text), { gfm: true, breaks: true });
          } else {
            body.textContent = text;
          }
        }

        function markMessageSaved(row, messageId) {
          if (!row || !messageId) return;
          row.setAttribute("data-message-id", String(messageId));
          var deleteButton = row.querySelector("button[disabled]");
          if (deleteButton) {
            deleteButton.disabled = false;
            deleteButton.setAttribute("data-delete-message", String(messageId));
          }
          var copyButton = row.querySelector("[data-copy-message-pending]");
          if (copyButton) {
            copyButton.removeAttribute("data-copy-message-pending");
            copyButton.setAttribute("data-copy-message", String(messageId));
          }
        }

        document.querySelector("[data-create-group]")?.addEventListener("submit", function (event) {
          event.preventDefault();
          var form = event.currentTarget;
          var name = (new FormData(form).get("name") || "").toString().trim();
          if (!name) return;
          fetch("/api/general-chat/groups", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name }),
          }).then(function (res) {
            if (res.ok) return res.json();
          }).then(function (payload) {
            if (payload && payload.id) window.location.href = "/chat?group=" + payload.id;
          });
        });

        document.addEventListener("click", function (event) {
          var target = event.target;
          if (!(target instanceof Element)) return;

          var renameGroup = target.closest("[data-rename-group]");
          if (renameGroup instanceof HTMLButtonElement) {
            var groupId = renameGroup.getAttribute("data-rename-group");
            var currentName = renameGroup.getAttribute("data-group-name") || "";
            var nextName = window.prompt("Rename group", currentName);
            if (!groupId || nextName == null || !nextName.trim()) return;
            fetch("/api/general-chat/groups/" + encodeURIComponent(groupId), {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: nextName.trim() }),
            }).then(function (res) {
              if (res.ok) window.location.reload();
            });
            return;
          }

          var deleteGroup = target.closest("[data-delete-group]");
          if (deleteGroup instanceof HTMLButtonElement) {
            var deleteGroupId = deleteGroup.getAttribute("data-delete-group");
            var groupName = deleteGroup.getAttribute("data-group-name") || "this group";
            if (!deleteGroupId || !window.confirm("Delete " + groupName + "? Conversations in it will be kept and moved out of the group.")) return;
            fetch("/api/general-chat/groups/" + encodeURIComponent(deleteGroupId), { method: "DELETE" })
              .then(function (res) {
                if (res.ok) window.location.href = "/chat";
              });
            return;
          }

          var copyMessage = target.closest("[data-copy-message], [data-copy-message-pending]");
          if (copyMessage instanceof HTMLButtonElement) {
            var messageRow = copyMessage.closest(".general-chat-message");
            var rawContent = messageRow ? messageRow.querySelector("[data-raw-content]") : null;
            var messageBody = messageRow ? messageRow.querySelector(".general-chat-message__body") : null;
            var messageText = rawContent ? rawContent.textContent || "" : (messageBody ? messageBody.textContent || "" : "");
            var icon = copyMessage.querySelector("i");
            navigator.clipboard.writeText(messageText).then(function () {
              if (icon) {
                icon.className = "bi bi-check-lg";
                setTimeout(function () {
                  icon.className = "bi bi-clipboard";
                }, 1200);
              }
            });
            return;
          }

          var deleteMessage = target.closest("[data-delete-message]");
          if (deleteMessage instanceof HTMLButtonElement) {
            var messageId = deleteMessage.getAttribute("data-delete-message");
            if (!messageId || !window.confirm("Delete this message?")) return;
            fetch("/api/general-chat/messages/" + encodeURIComponent(messageId), { method: "DELETE" })
              .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error("Delete failed.")); })
              .then(function (payload) {
                var row = document.querySelector('[data-message-id="' + CSS.escape(messageId) + '"]');
                if (row) row.remove();
                updateThreadMessageCount(payload.messageCount);
                if (messages && !messages.querySelector(".general-chat-message")) {
                  messages.innerHTML = '<div class="general-chat-empty inline-flex items-center gap-10 text-muted"><i class="bi bi-chat-square-text" aria-hidden="true"></i><span>Start a conversation or select an existing one.</span></div>';
                }
              });
            return;
          }

          var deleteConversation = target.closest("[data-delete-conversation]");
          if (deleteConversation instanceof HTMLButtonElement) {
            var conversationId = deleteConversation.getAttribute("data-delete-conversation");
            var conversationTitle = deleteConversation.getAttribute("data-conversation-title") || "this conversation";
            if (!conversationId || !window.confirm("Delete " + conversationTitle + "? This will delete all messages in the conversation.")) return;
            fetch("/api/general-chat/conversations/" + encodeURIComponent(conversationId), { method: "DELETE" })
              .then(function (res) {
                if (!res.ok) throw new Error("Delete failed.");
                if (conversationId === selectedConversation) {
                  window.location.href = selectedGroup ? "/chat?group=" + selectedGroup : "/chat";
                  return;
                }
                var row = document.querySelector('[data-thread-row="' + CSS.escape(conversationId) + '"]');
                if (row) row.remove();
              });
          }
        });

        document.querySelector("[data-create-conversation]")?.addEventListener("submit", function (event) {
          event.preventDefault();
          var form = event.currentTarget;
          var data = new FormData(form);
          fetch("/api/general-chat/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: (data.get("title") || "").toString(),
              groupId: Number(data.get("groupId") || 0),
            }),
          })
            .then(function (res) { return res.json(); })
            .then(function (payload) {
              if (payload.id) window.location.href = "/chat?conversation=" + payload.id + (selectedGroup ? "&group=" + selectedGroup : "");
            });
        });

        composer?.querySelector("textarea")?.addEventListener("keydown", function (event) {
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          if (event.currentTarget.disabled) return;
          composer.requestSubmit();
        });

        var fileInput = composer ? composer.querySelector('input[type="file"][name="document"]') : null;
        var fileName = document.querySelector("[data-chat-file-name]");
        fileInput?.addEventListener("change", function (event) {
          var input = event.currentTarget;
          var file = input.files && input.files[0] ? input.files[0] : null;
          if (fileName) fileName.textContent = file ? file.name : "";
        });

        composer?.addEventListener("submit", function (event) {
          event.preventDefault();
          if (!selectedConversation) return;
          var input = composer.querySelector("textarea");
          var button = composer.querySelector("button");
          var file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
          var prompt = input.value.trim();
          if (!prompt && !file) return;
          input.value = "";
          input.disabled = true;
          button.disabled = true;
          if (fileInput) fileInput.disabled = true;
          pendingUserRow = appendMessage("user", file ? (prompt || "Read this document.") + "\\n\\nAttached document: " + file.name : prompt);
          pendingAssistantRow = appendMessage("assistant", "Beep Beep is thinking", "pending");
          var sourceText = "";
          var requestBody = null;
          var requestHeaders = {};

          if (file) {
            requestBody = new FormData();
            requestBody.append("prompt", prompt);
            requestBody.append("document", file);
          } else {
            requestHeaders["Content-Type"] = "application/json";
            requestBody = JSON.stringify({ prompt: prompt });
          }

          fetch("/api/general-chat/conversations/" + selectedConversation + "/stream", {
            method: "POST",
            headers: requestHeaders,
            body: requestBody,
          }).then(function (response) {
            if (!response.ok || !response.body) throw new Error("Chat request failed.");
            var reader = response.body.getReader();
            var decoder = new TextDecoder();
            var buffer = "";
            function pump() {
              return reader.read().then(function (result) {
                if (result.done) return;
                buffer += decoder.decode(result.value, { stream: true });
                var frames = buffer.split("\\n\\n");
                buffer = frames.pop() || "";
                frames.forEach(function (frame) {
                  var event = "message";
                  var data = "";
                  frame.split("\\n").forEach(function (line) {
                    if (line.indexOf("event: ") === 0) event = line.slice(7);
                    if (line.indexOf("data: ") === 0) data = line.slice(6);
                  });
                  if (!data) return;
                  var payload = JSON.parse(data);
                  if (event === "saved") {
                    if (payload.role === "user") markMessageSaved(pendingUserRow, payload.messageId);
                    if (payload.role === "assistant") markMessageSaved(pendingAssistantRow, payload.messageId);
                    updateThreadMessageCount(payload.messageCount);
                  }
                  if (event === "status" && !sourceText) {
                    setMessageContent(pendingAssistantRow, payload.message);
                  }
                  if (event === "chunk") {
                    sourceText += payload.chunk || "";
                    setMessageContent(pendingAssistantRow, sourceText);
                  }
                  if (event === "done") {
                    if (pendingAssistantRow) pendingAssistantRow.removeAttribute("data-state");
                    updateThreadMessageCount(payload.messageCount);
                  }
                  if (event === "error" && pendingAssistantRow) {
                    setMessageContent(pendingAssistantRow, payload.error || "Chat request failed.");
                    pendingAssistantRow.setAttribute("data-state", "error");
                  }
                });
                if (messages) messages.scrollTop = messages.scrollHeight;
                return pump();
              });
            }
            return pump();
          }).catch(function (error) {
            if (pendingAssistantRow) {
              setMessageContent(pendingAssistantRow, error && error.message ? error.message : "Chat request failed.");
              pendingAssistantRow.setAttribute("data-state", "error");
            }
          }).finally(function () {
            input.disabled = false;
            button.disabled = false;
            if (fileInput) {
              fileInput.value = "";
              fileInput.disabled = false;
            }
            if (fileName) fileName.textContent = "";
            input.focus();
          });
        });
      })();
    </script>
    ${renderPromptToolsScript()}
  </body>
</html>`;
}
