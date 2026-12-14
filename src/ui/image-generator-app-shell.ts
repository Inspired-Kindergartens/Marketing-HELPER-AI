import { renderLayout } from "./layout.js";
import { SPINNER_CLASS } from "./action-buttons.js";
import { THEME_HEAD_SCRIPT } from "./theme.js";
import { renderPromptToolsScript } from "./prompt-tools.js";
import {
  IMAGE_FILE_NAME_MAX,
  IMAGE_GENERATOR_DEFAULTS,
  IMAGE_GENERATOR_TEMPLATE_NAME_MAX,
  IMAGE_GENERATOR_TEXT_MAX,
  IMAGE_OUTPUTS,
  IMAGE_SIZE_PRESETS,
  IMAGE_STYLES,
  IMAGE_UNITS,
  type ImageGeneratorSettings,
} from "../image-ai/generator.js";
import { IMAGE_MAX_EDGE, IMAGE_MAX_PIXELS } from "../image-ai/openai.js";
import {
  AI_IMAGES_NOT_SET_UP,
  REAL_CHILDREN_GROUP_QUESTION,
  REAL_CHILDREN_GROUP_REFUSAL,
  REAL_CHILDREN_QUESTION,
  NO_PHOTO_REQUEST,
  NO_PHOTO_REQUEST_OPTION,
  PHOTO_REQUEST_OPTIONS,
  REAL_CHILDREN_REFUSAL,
} from "../image-ai/photo-slot.js";

// Image Generator: AI pictures for print and for the screen. The Generate
// panel holds the controls (the description or an uploaded photo, the style,
// and the size), the Images panel every picture made, and the right-hand
// column the picture being looked at. A change swaps the Images panel and the
// preview in place (data-image-generator-fragment).

export type ImageGeneratorImage = {
  id: number;
  prompt: string;
  // "typed" or "spoken" (from a description) or "photo" (from an uploaded photo).
  source: string;
  style: string;
  // "WIDTHxHEIGHT" in pixels.
  size: string;
  dpi: number;
  // The file name it is saved under, without the extension; "" for none.
  name: string;
  // Shared by pictures made together from one prompt; "" for one alone.
  groupId: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
};

// A saved set of the form's fields. Its settings name it as the chosen template.
export type ImageGeneratorTemplate = { id: number; name: string; settings: ImageGeneratorSettings };

export type ImageGeneratorPageData = {
  images: ImageGeneratorImage[];
  // False when the OpenAI key is not in .env.
  isConfigured: boolean;
  // The picture in the preview; the newest when null or not found.
  selectedId?: number | null;
  // The form as it was last left; the defaults when it has never been used.
  settings?: ImageGeneratorSettings;
  templates?: ImageGeneratorTemplate[];
  // The kindergartens' names, for the Centre list that names a batch.
  centres?: string[];
};

export type ImageGeneratorFragmentKey = "gallery" | "preview";
export type ImageGeneratorFragments = Record<ImageGeneratorFragmentKey, string>;

const PROMPT_MAX = IMAGE_GENERATOR_TEXT_MAX;

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// "15 Nov 2026, 2:05 pm", NZ time.
function formatDateTime(date: Date): string {
  const day = date.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "Pacific/Auckland" });
  const time = date.toLocaleTimeString("en-NZ", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Pacific/Auckland" });
  return `${day}, ${time}`;
}

function formatBytes(bytes: number): string {
  return bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function pixelsOf(image: ImageGeneratorImage): { width: number; height: number } | null {
  const match = /^(\d+)x(\d+)$/.exec(image.size);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}

function styleLabel(image: ImageGeneratorImage): string {
  if (image.source === "photo") return "From a photo";
  return IMAGE_STYLES.find((style) => style.key === image.style)?.label ?? "";
}

// "3508 × 2480 px", "297 × 210 mm at 300 dpi", "Photo real", "12.4 MB", the date.
function describeImage(image: ImageGeneratorImage): string[] {
  const pixels = pixelsOf(image);
  const millimetres = (value: number) => Math.round((value / image.dpi) * 25.4);
  return [
    pixels ? `${pixels.width} × ${pixels.height} px` : image.size,
    pixels && image.dpi > 0 ? `${millimetres(pixels.width)} × ${millimetres(pixels.height)} mm at ${image.dpi} dpi` : "",
    styleLabel(image),
    formatBytes(image.sizeBytes),
    formatDateTime(image.createdAt),
  ].filter(Boolean);
}

function extensionOf(image: ImageGeneratorImage): string {
  return image.mimeType === "image/jpeg" ? "jpg" : image.mimeType === "image/webp" ? "webp" : "png";
}

function renderImageButtons(image: ImageGeneratorImage, view: boolean): string {
  // Use this: the next Generate draws a new version starting from this picture.
  // Only a PNG or JPEG can be started from (all the generator's own are PNG).
  const again =
    image.mimeType === "image/png" || image.mimeType === "image/jpeg"
      ? `<button type="button" class="button-sm" data-image-generator-use="${image.id}" data-size="${escapeHtml(image.size)}"><i class="bi bi-arrow-repeat" aria-hidden="true"></i>Use this</button>`
      : "";
  return `
        <div class="flex flex-wrap gap-8">
          ${view ? `<button type="button" class="button-sm" data-image-generator-view="${image.id}"><i class="bi bi-eye" aria-hidden="true"></i>View</button>` : ""}
          ${again}
          <button type="button" class="button-sm" data-image-generator-download="/api/image-ai/images/${image.id}/file?download=1" data-filename="${escapeHtml(image.name || `image-${image.id}`)}.${extensionOf(image)}"><i class="bi bi-box-arrow-down" aria-hidden="true"></i>Download</button>
          <button type="button" class="button-sm" data-image-generator-delete="${image.id}"><i class="bi bi-trash" aria-hidden="true"></i>Delete</button>
        </div>`;
}

function ratioOf(image: ImageGeneratorImage): string {
  const pixels = pixelsOf(image);
  return pixels && pixels.height > 0 ? (pixels.width / pixels.height).toFixed(4) : "1.0000";
}

function selectedImage(data: ImageGeneratorPageData): ImageGeneratorImage | null {
  return data.images.find((image) => image.id === data.selectedId) ?? data.images[0] ?? null;
}

// ---- Images --------------------------------------------------------------------

export function renderImageGeneratorGallery(data: ImageGeneratorPageData): string {
  if (data.images.length === 0) return `<span class="text-empty">No pictures yet.</span>`;
  const selected = selectedImage(data);
  const cards = data.images
    .map(
      (image) => `
      <div class="one-pager-photo card flex flex-col gap-8" data-image-generator-image="${image.id}"${image.id === selected?.id ? ' aria-current="true"' : ""}>
        <div class="one-pager-photo__frame one-pager-photo__frame--whole" style="aspect-ratio: ${ratioOf(image)}">
          <img class="one-pager-photo__image" src="/api/image-ai/images/${image.id}/thumbnail" alt="${escapeHtml(image.prompt.slice(0, 120))}" loading="lazy" />
        </div>
        ${image.name ? `<strong class="text-small text-strong">${escapeHtml(image.name)}</strong>` : ""}
        <span class="image-generator-image__prompt text-small">${escapeHtml(image.prompt)}</span>
        <span class="text-small text-muted">${escapeHtml(describeImage(image).slice(0, 3).join(" · "))}</span>
        ${renderImageButtons(image, true)}
      </div>`,
    )
    .join("");
  return `<div class="one-pager-photos grid gap-12">${cards}</div>`;
}

// ---- Preview -------------------------------------------------------------------

export function renderImageGeneratorPreview(data: ImageGeneratorPageData): string {
  const image = selectedImage(data);
  if (!image) return `<span class="text-empty">No pictures yet.</span>`;

  // Pictures made together from one prompt are shown side by side, oldest
  // first, each with its own buttons; what they share is said once underneath.
  const set = image.groupId ? data.images.filter((entry) => entry.groupId === image.groupId).sort((a, b) => a.id - b.id) : [];
  if (set.length > 1) {
    const cells = set
      .map(
        (entry) => `
        <div class="image-generator-preview__cell flex flex-col gap-8" data-image-generator-set-image="${entry.id}">
          <div class="one-pager-photo__frame one-pager-photo__frame--whole image-generator-preview__frame">
            <img class="one-pager-photo__image" src="/api/image-ai/images/${entry.id}/file" alt="${escapeHtml(entry.prompt.slice(0, 120))}" />
          </div>
          ${renderImageButtons(entry, false)}
        </div>`,
      )
      .join("");
    return `
      <div class="image-generator-preview__set grid gap-12">${cells}</div>
      <span class="text-small">${escapeHtml(image.prompt)}</span>
      <span class="text-small text-muted">${escapeHtml(describeImage(image).join(" · "))}</span>`;
  }

  return `
      <div class="one-pager-photo__frame one-pager-photo__frame--whole image-generator-preview__frame">
        <img class="one-pager-photo__image" src="/api/image-ai/images/${image.id}/file" alt="${escapeHtml(image.prompt.slice(0, 120))}" />
      </div>
      ${image.name ? `<strong class="text-small text-strong">${escapeHtml(image.name)}</strong>` : ""}
      <span class="text-small">${escapeHtml(image.prompt)}</span>
      <span class="text-small text-muted">${escapeHtml(describeImage(image).join(" · "))}</span>
      ${renderImageButtons(image, false)}`;
}

export function renderImageGeneratorFragments(data: ImageGeneratorPageData): ImageGeneratorFragments {
  return { gallery: renderImageGeneratorGallery(data), preview: renderImageGeneratorPreview(data) };
}

function fragment(key: ImageGeneratorFragmentKey, html: string, className = ""): string {
  return `<div class="${className}" data-image-generator-fragment="${key}">${html}</div>`;
}

// ---- Generate ------------------------------------------------------------------

function options(entries: ReadonlyArray<{ key: string; label: string }>, selected: string): string {
  return entries.map((entry) => `<option value="${entry.key}"${entry.key === selected ? " selected" : ""}>${escapeHtml(entry.label)}</option>`).join("");
}

export function renderImageGeneratorForm(data: ImageGeneratorPageData): string {
  if (!data.isConfigured) return `<span class="text-empty">${escapeHtml(AI_IMAGES_NOT_SET_UP)}</span>`;
  const now = data.settings ?? IMAGE_GENERATOR_DEFAULTS;
  const templates = (data.templates ?? []).map((template) => ({ key: String(template.id), label: template.name }));
  // A remembered centre that is no longer on the list stays choosable.
  const centres = [...new Set([...(data.centres ?? []), ...(now.centre ? [now.centre] : [])])];
  // The ready-made sizes for the Resolution chosen: print sizes or screen sizes.
  const presets = IMAGE_SIZE_PRESETS.filter((preset) => preset.output === now.output);
  const group = (label: string, entries: ReadonlyArray<{ key: string; label: string }>, selected: string) =>
    entries.length > 0 ? `<optgroup label="${label}">${options(entries, selected)}</optgroup>` : "";
  // The picture is made from a description until a photo is uploaded (chosen
  // or dropped on the form); a chosen photo is never remembered, so the page
  // always opens on the description.
  const shownIn = (mode: string) => `data-image-generator-mode="${mode}"${mode === "description" ? "" : " hidden"}`;
  return `
    <form class="image-generator-form flex flex-col gap-12" data-image-generator-form>
      <div class="flex items-center flex-wrap gap-8">
        <button type="button" class="button-md" data-image-generator-choose><i class="bi bi-upload" aria-hidden="true"></i>Upload an image</button>
        <div class="flex items-center flex-wrap gap-8" data-image-generator-thumbs></div>
        <button type="button" class="button-sm" data-image-generator-photo-clear hidden><i class="bi bi-x-lg" aria-hidden="true"></i>Clear</button>
      </div>
      <div class="flex flex-col gap-12" ${shownIn("description")}>
        <div class="field-label">
          <div class="flex items-center justify-between flex-wrap gap-12">
            <label for="image-generator-prompt">Describe the picture</label>
            <div class="inline-flex items-center flex-wrap gap-12">
              <label class="image-generator-form__tick inline-flex items-center gap-6"><input type="checkbox" name="three" value="1"${now.three === "1" ? " checked" : ""} /><span>3 Images</span></label>
              <label class="image-generator-form__tick inline-flex items-center gap-6"><input type="checkbox" name="transparent" value="1"${now.transparent === "1" ? " checked" : ""} /><span>Transparent background</span></label>
            </div>
          </div>
          <textarea class="form-control" name="prompt" id="image-generator-prompt" data-prompt-tools="image" rows="8" maxlength="${PROMPT_MAX}">${escapeHtml(now.prompt)}</textarea>
        </div>
        <div class="image-generator-form__base flex items-center gap-8" data-image-generator-base hidden>
          <img class="image-generator-form__base-image" alt="" />
          <span class="text-small text-muted">Starting from this picture</span>
          <button type="button" class="button-sm" data-image-generator-base-clear><i class="bi bi-x-lg" aria-hidden="true"></i>Clear</button>
        </div>      </div>
      <div class="flex flex-col gap-12" ${shownIn("photo")}>
        <div class="image-generator-form__presets grid gap-12">
          <label class="field-label"><span>File name</span><input class="form-control" type="text" name="fileName" maxlength="${IMAGE_FILE_NAME_MAX}" value="${escapeHtml(now.fileName)}" /></label>
          <label class="field-label"><span>Centre</span><select class="form-control" name="centre">${options([{ key: "", label: "None" }, ...centres.map((centre) => ({ key: centre, label: centre }))], now.centre)}</select></label>
        </div>
        <label class="field-label"><span>What would you like to see?</span><textarea class="form-control" name="request" data-prompt-tools="image-people" rows="5" maxlength="${PROMPT_MAX}">${escapeHtml(now.request)}</textarea></label>
      </div>
      <!-- Shown whenever a picture is present (the user, 2026-12-10): an uploaded photo, or one the generator made. Hidden only when there is none. -->
      <label class="field-label" data-image-generator-option${data.images.length > 0 ? "" : " hidden"}><span>If no Prompt Above then use this option instead</span><select class="form-control" name="option">${options([NO_PHOTO_REQUEST_OPTION, ...PHOTO_REQUEST_OPTIONS], now.option)}</select></label>
      <div class="image-generator-form__presets grid gap-12">
        <label class="field-label"><span>Resolution</span><select class="form-control" name="output">${options(IMAGE_OUTPUTS, now.output)}</select></label>
        <label class="field-label"><span>Template</span><select class="form-control" name="template">${options([{ key: "", label: "None" }], now.template)}${group(now.output === "screen" ? "Screen sizes" : "Print sizes", presets, now.template)}${group("Saved", templates, now.template)}</select></label>
        <button type="button" class="button-md" data-image-generator-template-save><i class="bi bi-plus-lg" aria-hidden="true"></i>Save template</button>
        <button type="button" class="button-md" data-image-generator-template-delete${templates.some((template) => template.key === now.template) ? "" : " disabled"}><i class="bi bi-trash" aria-hidden="true"></i>Delete template</button>
      </div>
      <div class="image-generator-form__size grid gap-12">
        <label class="field-label" ${shownIn("description")}><span>Style</span><select class="form-control" name="style">${options(IMAGE_STYLES, now.style)}</select></label>
        <label class="field-label"><span>Width</span><input class="form-control" type="number" name="width" min="0" step="any" value="${escapeHtml(now.width)}" /></label>
        <label class="field-label"><span>Height</span><input class="form-control" type="number" name="height" min="0" step="any" value="${escapeHtml(now.height)}" /></label>
        <label class="field-label"><span>Units</span><select class="form-control" name="units">${options(IMAGE_UNITS, now.units)}</select></label>
      </div>
      <span class="text-small text-muted" data-image-generator-pixels></span>
      <div class="flex justify-end"><button type="submit" class="button-md" data-image-generator-submit><i class="bi bi-stars" aria-hidden="true"></i><span data-image-generator-submit-label>Generate</span></button></div>
    </form>
  `;
}

// ---- The page ------------------------------------------------------------------

function renderImageGeneratorScript(templates: ImageGeneratorTemplate[]): string {
  const dpi = Object.fromEntries(IMAGE_OUTPUTS.map((output) => [output.key, output.dpi]));
  const perInch = Object.fromEntries(IMAGE_UNITS.map((unit) => [unit.key, unit.perInch]));
  // Template names are the user's own words: "<" is escaped so none can end the script.
  const json = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");
  return `
    <script>
      (function() {
        var DPI = ${json(dpi)};
        var PER_INCH = ${json(perInch)};
        var PLACES = { px: 0, mm: 1, cm: 2, in: 3 };
        var MAX_EDGE = ${IMAGE_MAX_EDGE};
        var MAX_PIXELS = ${IMAGE_MAX_PIXELS};
        var DEFAULTS = ${json(IMAGE_GENERATOR_DEFAULTS)};
        var TEMPLATES = ${json(templates)};
        var PRESETS = ${json(IMAGE_SIZE_PRESETS)};
        var FIELDS = ${json(Object.keys(IMAGE_GENERATOR_DEFAULTS))};
        var SCALES = ${json(Object.fromEntries(PHOTO_REQUEST_OPTIONS.filter((option) => option.scale).map((option) => [option.key, option.scale])))};
        var NO_OPTION = ${json(NO_PHOTO_REQUEST_OPTION.key)};
        var NO_REQUEST = ${json(NO_PHOTO_REQUEST)};
        // Whether a request is typed, and the choice that "(No Option)" took the place of.
        var hadRequest = {};
        var optionBefore = "";
        var REFUSAL =${json(REAL_CHILDREN_REFUSAL)};
        var QUESTION = ${json(REAL_CHILDREN_QUESTION)};
        var GROUP_QUESTION = ${json(REAL_CHILDREN_GROUP_QUESTION)};
        var GROUP_REFUSAL = ${json(REAL_CHILDREN_GROUP_REFUSAL)};
        var templateDialog = document.querySelector("[data-image-generator-template-dialog]");
        // The chosen photo's size, and the units the sizes are typed in.
        var photoShape = null;
        var baseId = "";
        var baseShape = null;
        var thumbUrls = [];
        var lastUnits = "";
        var rememberTimer = 0;
        var form = document.querySelector("[data-image-generator-form]");
        var fileInput = document.querySelector("[data-image-generator-file]");
        var question = document.querySelector("[data-image-generator-question]");

        function fail(error) { window.alert(error.message || "Request failed."); }
        async function read(response) {
          var result = await response.json().catch(function() { return {}; });
          if (!response.ok || result.ok === false) throw new Error(result.error || "Request failed.");
          return result;
        }
        function swap(result) {
          Object.keys((result && result.fragments) || {}).forEach(function(key) {
            var element = document.querySelector('[data-image-generator-fragment="' + key + '"]');
            if (element) element.innerHTML = result.fragments[key];
          });
          // The picture on show may have changed, or the last one gone.
          if (form) { showOption(); showPixels(); }
        }
        // The pictures in the preview that a new one can be drawn from.
        function previewPictures() {
          return document.querySelectorAll('[data-image-generator-fragment="preview"] [data-image-generator-use]');
        }
        // The generated picture a choice from the list is applied to: the one
        // set by "Use this", or the one in the preview. A set of three has no
        // one picture until "Use this" names it.
        function targetPicture() {
          if (baseId) return { id: baseId, shape: baseShape };
          var shown = previewPictures();
          if (shown.length !== 1) return null;
          var match = /^(\\d+)x(\\d+)$/.exec(shown[0].getAttribute("data-size") || "");
          return { id: shown[0].getAttribute("data-image-generator-use"), shape: match ? { width: Number(match[1]), height: Number(match[2]) } : null };
        }
        // The list shows whenever a picture is present: an uploaded photo, or
        // one the generator made. It hides only when there is none.
        function showOption() {
          form.querySelector("[data-image-generator-option]").hidden = !(chosenPhotos().length || baseId || previewPictures().length);
        }
        function noteRequests() {
          ["prompt", "request"].forEach(function(name) { hadRequest[name] = !!field(name).value.trim(); });
        }
        function refresh(selected) {
          return fetch("/api/image-generator/fragments" + (selected ? "?selected=" + encodeURIComponent(selected) : "")).then(read).then(swap);
        }
        function field(name) { return form.querySelector('[name="' + name + '"]'); }
        function closeQuestion() {
          if (typeof question.close === "function") question.close();
          else question.removeAttribute("open");
        }

        // The picture's size in pixels, worked out the way the server does
        // (planImage): an empty side follows the photo's shape, or makes a
        // square; both empty is the photo's own size, or the model's choice.
        function toPixels(value) {
          var number = Number(value);
          var perInch = PER_INCH[field("units").value];
          if (String(value).trim() === "" || !(number > 0)) return 0;
          return Math.round(perInch ? (number / perInch) * DPI[field("output").value] : number);
        }
        function showPixels() {
          var width = toPixels(field("width").value);
          var height = toPixels(field("height").value);
          var photos = chosenPhotos().length;
          var typed = field(photos ? "request" : "prompt").value.trim();
          // Nothing typed and no uploaded photo: the choice from the list is
          // applied to the generated picture present, so its shape is followed.
          var target = !photos && !typed ? targetPicture() : null;
          var photo = photos ? photoShape : target ? target.shape : baseShape;
          // Upscale ×2 or ×4 (with nothing typed): the picture's own size, that many times.
          var scale = !typed && (photos || target) ? SCALES[field("option").value] : 0;
          if (scale) {
            width = photo ? photo.width * scale : 0;
            height = photo ? photo.height * scale : 0;
          } else if (!width && !height && photo) {
            var fit = Math.min(1, MAX_EDGE / Math.max(photo.width, photo.height), Math.sqrt(MAX_PIXELS / (photo.width * photo.height)));
            width = Math.round(photo.width * fit);
            height = Math.round(photo.height * fit);
          } else if (!width && height) {
            width = Math.round(height * (photo ? photo.width / photo.height : 1));
          } else if (width && !height) {
            height = Math.round(width * (photo ? photo.height / photo.width : 1));
          }
          form.querySelector("[data-image-generator-pixels]").textContent = width && height ? width + " × " + height + " px" : "";
        }
        // New units: a width and height that are set are converted, so the
        // picture stays the size it was.
        function convertUnits() {
          var from = lastUnits;
          var to = field("units").value;
          var dpi = DPI[field("output").value];
          ["width", "height"].forEach(function(name) {
            var number = Number(field(name).value);
            if (field(name).value.trim() === "" || !(number > 0)) return;
            var pixels = PER_INCH[from] ? (number / PER_INCH[from]) * dpi : number;
            var value = PER_INCH[to] ? (pixels / dpi) * PER_INCH[to] : pixels;
            field(name).value = String(Number(value.toFixed(PLACES[to])));
          });
          lastUnits = to;
        }

        // Every field as it stands; put back the next time the page opens.
        function current() {
          var settings = {};
          // A tick box is "1" when ticked and "" when not.
          FIELDS.forEach(function(name) { settings[name] = field(name).type === "checkbox" ? (field(name).checked ? "1" : "") : field(name).value; });
          return settings;
        }
        function remember() {
          window.clearTimeout(rememberTimer);
          rememberTimer = window.setTimeout(function() {
            fetch("/api/image-generator/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(current()) }).catch(function() {});
          }, 400);
        }
        function apply(settings) {
          FIELDS.forEach(function(name) {
            if (name === "template" || settings[name] == null) return;
            if (field(name).type === "checkbox") field(name).checked = settings[name] === "1";
            else field(name).value = settings[name];
          });
          lastUnits = field("units").value;
          noteRequests();
          listTemplates(settings.template != null ? settings.template : field("template").value);
          showMode();
          showPixels();
        }
        function savedTemplate(id) {
          return TEMPLATES.filter(function(template) { return String(template.id) === id; })[0];
        }
        // Only a saved template can be deleted, not None or a ready-made size.
        function showTemplateButtons() {
          form.querySelector("[data-image-generator-template-delete]").disabled = !savedTemplate(field("template").value);
        }
        // The Template list: None, the ready-made sizes for the Resolution
        // chosen (print or screen), then the saved templates.
        function listTemplates(selected) {
          var select = field("template");
          var output = field("output").value;
          function add(parent, value, label) {
            var option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            parent.append(option);
          }
          function group(label, entries) {
            if (!entries.length) return;
            var element = document.createElement("optgroup");
            element.label = label;
            entries.forEach(function(entry) { add(element, entry[0], entry[1]); });
            select.append(element);
          }
          select.textContent = "";
          add(select, "", "None");
          group(output === "screen" ? "Screen sizes" : "Print sizes", PRESETS.filter(function(preset) { return preset.output === output; }).map(function(preset) { return [preset.key, preset.label]; }));
          group("Saved", TEMPLATES.map(function(template) { return [String(template.id), template.name]; }));
          select.value = selected;
          if (select.selectedIndex < 0) select.value = "";
          showTemplateButtons();
        }
        // The picture the next Generate starts from ("Use this"), or none. It
        // is shown under the description, with a way to clear it.
        function setBase(id, size) {
          var row = form.querySelector("[data-image-generator-base]");
          var match = /^(\\d+)x(\\d+)$/.exec(size || "");
          baseId = id || "";
          // A width or height left empty follows this picture's shape.
          baseShape = baseId && match ? { width: Number(match[1]), height: Number(match[2]) } : null;
          row.hidden = !baseId;
          if (baseId) row.querySelector("img").src = "/api/image-ai/images/" + encodeURIComponent(baseId) + "/thumbnail";
          else row.querySelector("img").removeAttribute("src");
          showOption();
          showPixels();
        }
        // The uploaded photos, shown small beside the button. One photo alone
        // gives its shape: a width or height left empty follows it. In a batch
        // each picture follows its own photo, so no one shape is used.
        function showPhotos() {
          var photos = chosenPhotos();
          var thumbs = form.querySelector("[data-image-generator-thumbs]");
          thumbUrls.forEach(function(url) { URL.revokeObjectURL(url); });
          thumbUrls = [];
          thumbs.textContent = "";
          photoShape = null;
          photos.forEach(function(file) {
            var url = URL.createObjectURL(file);
            var thumb = document.createElement("img");
            thumbUrls.push(url);
            thumb.className = "image-generator-form__base-image";
            thumb.alt = file.name;
            thumb.title = file.name;
            if (photos.length === 1) {
              thumb.onload = function() {
                if (thumb.naturalWidth > 0 && thumb.naturalHeight > 0) photoShape = { width: thumb.naturalWidth, height: thumb.naturalHeight };
                showPixels();
              };
            }
            thumb.src = url;
            thumbs.append(thumb);
          });
          form.querySelector("[data-image-generator-photo-clear]").hidden = !photos.length;
          showMode();
          showPixels();
        }
        // Uploaded photos (chosen or dropped): JPEG and PNG only. They take
        // the place of any already there, and of a picture set by "Use this".
        function takePhotos(files) {
          var accepted = Array.prototype.filter.call(files || [], function(file) { return file.type === "image/jpeg" || file.type === "image/png"; });
          if (!accepted.length) { fail(new Error("That file could not be opened as a photo. Use a JPG or PNG.")); return; }
          var transfer = new DataTransfer();
          accepted.forEach(function(file) { transfer.items.add(file); });
          fileInput.files = transfer.files;
          setBase(null);
          showPhotos();
        }
        function clearPhotos() {
          fileInput.value = "";
          showPhotos();
        }
        function clearPhoto() {
          setBase(null);
          clearPhotos();
        }
        function closeTemplateDialog() {
          if (typeof templateDialog.close === "function") templateDialog.close();
          else templateDialog.removeAttribute("open");
        }
        // From a photo once one is uploaded; from a description until then.
        function showMode() {
          var mode = chosenPhotos().length ? "photo" : "description";
          form.querySelectorAll("[data-image-generator-mode]").forEach(function(part) {
            part.hidden = part.getAttribute("data-image-generator-mode") !== mode;
          });
          showOption();
        }
        // The button turns while a picture is made; a batch says how far it is.
        function busy(on, label) {
          var button = form.querySelector("[data-image-generator-submit]");
          button.disabled = on;
          button.querySelector(".bi").classList.toggle("${SPINNER_CLASS}", on);
          button.querySelector("[data-image-generator-submit-label]").textContent = on && label ? label : "Generate";
        }
        function post(body, headers) {
          return fetch("/api/image-generator/images", { method: "POST", headers: headers, body: body }).then(read);
        }
        function send(body, headers, label) {
          busy(true, label);
          post(body, headers)
            .then(function(result) {
              busy(false);
              swap(result);
              // Some of a set of three could not be made: the ones that were are shown.
              if (result.failed) window.alert(result.images.length + " of " + (result.images.length + result.failed) + " pictures were made.");
            })
            .catch(function(error) { busy(false); fail(error); });
        }
        function chosenPhotos() {
          return Array.prototype.slice.call(fileInput.files || []);
        }
        // What each picture of a batch is saved as: the common file name and
        // its number, or, with no file name given, the photo's own name.
        function pictureName(file, index, count) {
          var common = field("fileName").value.trim();
          if (!common) return file.name.replace(/\\.[^.]+$/, "");
          return count > 1 ? common + " " + (index + 1) : common;
        }
        // The photos go one at a time, each as its own request with the
        // answer "no". One that fails does not stop the rest.
        function sendPhotos(photos) {
          var failures = [];
          var made = 0;
          function next(index) {
            if (index >= photos.length) {
              busy(false);
              if (failures.length) window.alert(made + " of " + photos.length + " pictures were made.\\n\\n" + failures.join("\\n"));
              return;
            }
            busy(true, photos.length > 1 ? "Generating " + (index + 1) + " of " + photos.length : "");
            var body = new FormData();
            var fields = sizeFields();
            fields.mode = "photo";
            fields.containsRealChildren = "no";
            fields.request = field("request").value;
            fields.option = field("option").value;
            fields.name = pictureName(photos[index], index, photos.length);
            Object.keys(fields).forEach(function(key) { body.append(key, fields[key]); });
            body.append("photo", photos[index]);
            post(body, {})
              .then(function(result) { made += 1; swap(result); })
              .catch(function(error) { failures.push(photos[index].name + ": " + (error.message || "Request failed.")); })
              .then(function() { next(index + 1); });
          }
          next(0);
        }
        function sizeFields() {
          return { output: field("output").value, width: field("width").value, height: field("height").value, units: field("units").value };
        }

        // Words typed into an empty box (the description, or the request for
        // an uploaded photo) move the list to "(No Option)": the typed words
        // are now what is asked for. Emptying the box again puts back the
        // choice that was there. The list can still be changed by hand afterwards.
        function followRequest(name) {
          var has = !!field(name).value.trim();
          var option = field("option");
          if (has && !hadRequest[name]) {
            optionBefore = option.value;
            option.value = NO_OPTION;
          } else if (!has && hadRequest[name] && option.value === NO_OPTION) {
            option.value = optionBefore && optionBefore !== NO_OPTION ? optionBefore : DEFAULTS.option;
          }
          hadRequest[name] = has;
        }

        if (form) {
          lastUnits = field("units").value;
          noteRequests();
          showMode();
          showPixels();
          form.addEventListener("input", function(event) {
            if (event.target === field("request")) followRequest("request");
            if (event.target === field("prompt")) followRequest("prompt");
            showPixels();
            remember();
          });
          form.addEventListener("change", function(event) {
            if (event.target === field("units")) convertUnits();
            // Choosing a centre names the pictures after it.
            if (event.target === field("centre") && field("centre").value) field("fileName").value = field("centre").value;
            // Print and Screen each have their own ready-made sizes.
            if (event.target === field("output")) listTemplates(field("template").value);
            if (event.target === field("template")) {
              var key = field("template").value;
              var saved = savedTemplate(key);
              var preset = PRESETS.filter(function(entry) { return entry.key === key; })[0];
              if (saved) {
                // A saved template fills every field in.
                apply(saved.settings);
              } else if (preset) {
                // A ready-made size sets the size and leaves the rest alone.
                apply({ output: preset.output, units: preset.units, width: String(preset.width), height: String(preset.height), template: preset.key });
              } else {
                // None puts every field back to how the form starts.
                clearPhoto();
                apply(DEFAULTS);
              }
            }
            showPixels();
            remember();
          });

          form.querySelector("[data-image-generator-template-save]").addEventListener("click", function() {
            var chosen = savedTemplate(field("template").value);
            templateDialog.querySelector("[name=name]").value = chosen ? chosen.name : "";
            if (typeof templateDialog.showModal === "function") templateDialog.showModal();
            else templateDialog.setAttribute("open", "open");
            templateDialog.querySelector("[name=name]").focus();
          });
          templateDialog.querySelector("[data-image-generator-template-cancel]").addEventListener("click", closeTemplateDialog);
          templateDialog.querySelector("form").addEventListener("submit", function(event) {
            event.preventDefault();
            var name = templateDialog.querySelector("[name=name]").value;
            fetch("/api/image-generator/templates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name, settings: current() }) })
              .then(read)
              .then(function(result) {
                TEMPLATES = result.templates;
                listTemplates(String(result.id));
                closeTemplateDialog();
                remember();
              })
              .catch(fail);
          });
          form.querySelector("[data-image-generator-template-delete]").addEventListener("click", function() {
            var id = field("template").value;
            var chosen = savedTemplate(id);
            if (!chosen || !window.confirm('Delete the template "' + chosen.name + '"? This cannot be undone.')) return;
            fetch("/api/image-generator/templates/" + encodeURIComponent(id) + "/delete", { method: "POST" })
              .then(read)
              .then(function(result) {
                // The fields stay as they are; only the template is gone.
                TEMPLATES = result.templates;
                listTemplates("");
                remember();
              })
              .catch(fail);
          });
          form.addEventListener("submit", function(event) {
            event.preventDefault();
            if (chosenPhotos().length) {
              // "(No Option)" with nothing typed: there is nothing to ask for.
              if (!field("request").value.trim() && field("option").value === NO_OPTION) { fail(new Error(NO_REQUEST)); return; }
              // The photos would be uploaded, so the question comes first:
              // once, for the whole group when there is more than one.
              question.querySelector("[data-image-generator-question-text]").textContent = chosenPhotos().length > 1 ? GROUP_QUESTION : QUESTION;
              if (typeof question.showModal === "function") question.showModal();
              else question.setAttribute("open", "open");
              return;
            }
            var payload = sizeFields();
            payload.mode = "description";
            payload.prompt = field("prompt").value;
            payload.transparent = field("transparent").checked ? "1" : "";
            payload.style = field("style").value;
            payload.three = field("three").checked ? "1" : "";
            // Use this: the picture chosen to start from. It is one the AI made, so there is no question to ask.
            if (baseId) payload.baseId = baseId;
            // No description, and a generated picture present: the choice from
            // the list is applied to that picture (the one set by "Use this",
            // or the one in the preview). It too is one the AI made.
            if (!payload.prompt.trim() && (baseId || previewPictures().length)) {
              var target = targetPicture();
              if (field("option").value === NO_OPTION) { fail(new Error(NO_REQUEST)); return; }
              if (!target) { fail(new Error("Press Use this on the picture you want to change, then Generate.")); return; }
              payload.baseId = target.id;
              payload.option = field("option").value;
            }
            send(JSON.stringify(payload), { "content-type": "application/json" }, payload.three ? "Generating 3 images" : "");
          });
          form.querySelector("[data-image-generator-choose]").addEventListener("click", function() { fileInput.click(); });
          form.querySelector("[data-image-generator-photo-clear]").addEventListener("click", clearPhotos);
          fileInput.addEventListener("change", function() {
            if (chosenPhotos().length) setBase(null);
            showPhotos();
          });

          // Drag and drop: photo files dropped anywhere on the form are
          // uploaded the same as ones chosen with the button. The form gets an
          // outline while they are over it.
          function draggedFiles(event) {
            return !!event.dataTransfer && Array.prototype.indexOf.call(event.dataTransfer.types || [], "Files") !== -1;
          }
          function overForm(event) {
            // Nothing is dropped behind an open dialog.
            if (document.querySelector("dialog[open]")) return false;
            return event.target instanceof Element && !!event.target.closest("[data-image-generator-form]");
          }
          document.addEventListener("dragover", function(event) {
            if (!draggedFiles(event)) return;
            // A file dropped anywhere else on the page must not open in place of the app.
            event.preventDefault();
            var over = overForm(event);
            event.dataTransfer.dropEffect = over ? "copy" : "none";
            form.classList.toggle("one-pager-photo--drop", over);
          });
          document.addEventListener("dragleave", function(event) {
            // Left the window.
            if (!event.relatedTarget) form.classList.remove("one-pager-photo--drop");
          });
          document.addEventListener("drop", function(event) {
            if (!draggedFiles(event)) return;
            event.preventDefault();
            form.classList.remove("one-pager-photo--drop");
            if (overForm(event)) takePhotos(event.dataTransfer.files);
          });

          question.addEventListener("click", function(event) {
            var target = event.target instanceof Element ? event.target : null;
            var answer = target && target.closest("[data-image-generator-real-children]");
            if (target && target.closest("[data-image-generator-question-cancel]")) { closeQuestion(); return; }
            if (!answer) return;
            closeQuestion();
            var photos = chosenPhotos();
            // Yes: no photo of the group goes anywhere, not even to this app's own server.
            if (answer.getAttribute("data-image-generator-real-children") !== "no") { window.alert(photos.length > 1 ? GROUP_REFUSAL : REFUSAL); return; }
            sendPhotos(photos);
          });
        }

        document.addEventListener("click", function(event) {
          var target = event.target instanceof Element ? event.target : null;
          if (!target) return;
          var button;
          if ((button = target.closest("[data-image-generator-view]"))) {
            refresh(button.getAttribute("data-image-generator-view")).catch(fail);
          } else if ((button = target.closest("[data-image-generator-download]"))) {
            var link = document.createElement("a");
            link.href = button.getAttribute("data-image-generator-download");
            link.download = button.getAttribute("data-filename") || "";
            document.body.append(link);
            link.click();
            link.remove();
          } else if ((button = target.closest("[data-image-generator-delete]"))) {
            if (!window.confirm("Delete this picture? This cannot be undone.")) return;
            fetch("/api/image-ai/images/" + button.getAttribute("data-image-generator-delete") + "/delete", { method: "POST" })
              .then(read)
              .then(function() {
                // A deleted picture can no longer be the one to start from.
                if (form && button.getAttribute("data-image-generator-delete") === baseId) setBase(null);
                return refresh("");
              })
              .catch(fail);
          } else if (target.closest("[data-image-generator-base-clear]") && form) {
            setBase(null);
          } else if ((button = target.closest("[data-image-generator-use]")) && form) {
            // Use this: the next Generate starts from this picture. The form is
            // left as it is: the description is still there, to keep or change.
            // An uploaded photo gives way to it.
            clearPhotos();
            setBase(button.getAttribute("data-image-generator-use"), button.getAttribute("data-size"));
            var panel = form.closest(".panel--accordion");
            var header = panel && panel.querySelector(".panel__header");
            if (header && !panel.classList.contains("panel--accordion-active")) header.click();
            field("prompt").focus();
          }
        });
      })();
    </script>
  `;
}

// The nav rail every page shares, in the landing page's order.
function renderImageGeneratorNavRail(): string {
  const items: Array<[string, string, string, string]> = [
    ["/", "Back to landing", "Landing", "bi-house-door"],
    ["/app", "Online Marketing dashboard", "Online Marketing", "bi-bar-chart-line"],
    ["/tasks", "Tasks", "Tasks", "bi-check2-square"],
    ["/one-pager", "Info Sheets", "Info Sheets", "bi-file-earmark-richtext"],
    ["/image-generator", "Image Generator", "Image Generator", "bi-image"],
    ["/jd", "Job Descriptions", "Job Descriptions", "bi-file-earmark-person"],
    ["/budget", "Budget", "Budget", "bi-piggy-bank"],
    ["/comms", "Online Communications dashboard", "Online Communications", "bi-envelope-paper"],
    ["/wiki", "Things To Know", "Things To Know", "bi-journal-bookmark"],
  ];
  return `
    <aside class="nav-rail flex flex-col items-center gap-6" aria-label="Primary navigation">
      ${items
        .map(([href, label, title, icon]) => {
          const current = href === "/image-generator";
          return `<a class="nav-rail__item inline-flex items-center justify-center text-muted${current ? " nav-rail__item--current" : ""}" href="${href}" aria-label="${label}" title="${title}"${current ? ' aria-current="page"' : ""}><i class="bi ${icon}" aria-hidden="true"></i></a>`;
        })
        .join("\n      ")}
    </aside>`;
}

export function renderImageGeneratorAppShell(data: ImageGeneratorPageData): string {
  const fragments = renderImageGeneratorFragments(data);
  const panels = [
    { id: "image-generator-generate", title: "Generate", className: "panel--image-generator-generate", children: renderImageGeneratorForm(data) },
    { id: "image-generator-images", title: "Images", className: "panel--image-generator-images", children: fragment("gallery", fragments.gallery) },
    {
      id: "image-generator-preview",
      title: "Preview",
      className: "panel--image-generator-preview",
      sidePanel: true,
      children: fragment("preview", fragments.preview, "image-generator-preview flex flex-col gap-8"),
    },
  ];
  const layout = renderLayout({ panels, openPanelId: "image-generator-generate" });

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Marketing Helper - Image Generator</title>
    <link rel="icon" href="/favicon.ico" type="image/png" />
    <link rel="stylesheet" href="/vendor/bootstrap-icons.css" />
    <link rel="stylesheet" href="/app.css" />
    <link rel="stylesheet" href="/themes.css" />
    ${THEME_HEAD_SCRIPT}
  </head>
  <body class="app-shell-body">
    ${renderImageGeneratorNavRail()}
    ${layout}
    <input type="file" accept="image/jpeg,image/png" multiple data-image-generator-file hidden />
    <dialog class="wiki-modal wiki-modal--wide text-body" data-image-generator-question aria-label="${escapeHtml(REAL_CHILDREN_QUESTION)}">
      <div class="wiki-modal__form flex flex-col gap-12">
        <strong class="text-strong" data-image-generator-question-text>${escapeHtml(REAL_CHILDREN_QUESTION)}</strong>
        <div class="wiki-modal__actions flex justify-end gap-8">
          <button type="button" class="wiki-modal__cancel button-md" data-image-generator-question-cancel><span>Cancel</span></button>
          <button type="button" class="button-md" data-image-generator-real-children="yes">Yes</button>
          <button type="button" class="button-md" data-image-generator-real-children="no">No</button>
        </div>
      </div>
    </dialog>
    <dialog class="wiki-modal text-body" data-image-generator-template-dialog aria-label="Save template">
      <form class="wiki-modal__form flex flex-col gap-12">
        <h2 class="wiki-modal__title text-strong">Save template</h2>
        <label class="field-label"><span>Name</span><input class="form-control" type="text" name="name" maxlength="${IMAGE_GENERATOR_TEMPLATE_NAME_MAX}" required /></label>
        <div class="wiki-modal__actions flex justify-end gap-8">
          <button type="button" class="wiki-modal__cancel button-md" data-image-generator-template-cancel><span>Cancel</span></button>
          <button type="submit" class="wiki-modal__submit button-md">Save</button>
        </div>
      </form>
    </dialog>
    ${renderImageGeneratorScript(data.templates ?? [])}
    ${renderPromptToolsScript()}
  </body>
</html>`;
}
