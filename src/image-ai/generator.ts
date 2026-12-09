// Image Generator: the rules behind its controls. Which styles there are, how
// a width and height become pixels for print or for the screen, and what size
// the image model is asked for. Pure: nothing here calls OpenAI or stores anything.
import { IMAGE_MAX_EDGE, IMAGE_MAX_PIXELS, IMAGE_MIN_PIXELS, ImageAiError, isValidImageSize } from "./openai.js";
import { decodePng, encodePng, pngSize, resampleCover, stampPngDpi } from "./raster.js";

// ---- Style ---------------------------------------------------------------------

// The first is the default. "none" sends the description as it was typed.
// `cutout` is the style's wording for a transparent background, for a style
// whose usual wording names something behind the subject (paper, canvas, a
// white background, a photograph's light and depth): the image model draws
// what the words name, and a painted sheet of paper is not transparent. The
// first real picture asked for with a transparent background (2026-11-25, in
// watercolour) came back on cream paper for exactly that reason.
export const IMAGE_STYLES: ReadonlyArray<{ key: string; label: string; text: string; cutout?: string }> = [
  {
    key: "photo",
    label: "Photo real",
    text: "A photorealistic photograph, as taken with a professional camera: natural light, true-to-life colours, skin and textures, realistic detail and depth of field. Not an illustration, a painting or a 3D render.",
    cutout: "Photorealistic, as photographed with a professional camera: true-to-life colours, skin and textures, and realistic detail. Not an illustration, a painting or a 3D render.",
  },
  { key: "illustration", label: "Illustration", text: "A polished digital illustration in the manner of a modern children's picture book: clean shapes, soft shading and warm, friendly colours." },
  {
    key: "watercolour",
    label: "Watercolour",
    text: "A hand-painted watercolour: soft washes of colour, visible brush strokes and paper texture, with light, loose edges.",
    cutout: "Hand-painted watercolour artwork: soft washes of colour and visible brush strokes, with light, loose edges.",
  },
  { key: "cartoon", label: "Cartoon", text: "A bright, friendly cartoon: bold outlines, simple rounded shapes and flat cheerful colours." },
  { key: "flat", label: "Flat vector", text: "A flat vector graphic: simple geometric shapes, solid colours, no gradients, no outlines and no texture." },
  {
    key: "line",
    label: "Line drawing",
    text: "A clean black line drawing on a white background: even ink lines, no colour and no shading.",
    cutout: "A clean black line drawing: even ink lines, no colour and no shading.",
  },
  {
    key: "pencil",
    label: "Pencil sketch",
    text: "A hand-drawn graphite pencil sketch on paper: visible pencil strokes, soft shading and no colour.",
    cutout: "A hand-drawn graphite pencil sketch: visible pencil strokes, soft shading and no colour.",
  },
  {
    key: "oil",
    label: "Oil painting",
    text: "A traditional oil painting on canvas: rich colour, thick visible brush strokes and soft painterly edges.",
    cutout: "Traditional oil paint: rich colour, thick visible brush strokes and soft painterly edges.",
  },
  { key: "3d", label: "3D render", text: "A soft, friendly 3D render in the manner of a modern animated film: rounded forms, smooth materials and gentle studio lighting." },
  { key: "none", label: "No style (description only)", text: "" },
];

export function findImageStyle(key: unknown) {
  return IMAGE_STYLES.find((style) => style.key === key) ?? IMAGE_STYLES[0];
}

// Said last when a transparent background is asked for, so it is the final
// word on what is behind the subject.
export const TRANSPARENT_GUIDANCE =
  "Background: fully transparent. Show only the subject or subjects, cut out, with nothing behind or between them: no backdrop, no scene, no paper, canvas or card, no background colour, wash or texture, no ground, no border and no frame. Everything that is not a subject is left completely see-through.";

// What is sent to the image model: the description, then the style, then
// (for a transparent background) what must not be behind the subject.
export function buildStyledPrompt(prompt: string, styleKey: unknown, transparent = false): string {
  const style = findImageStyle(styleKey);
  const styleText = transparent ? (style.cutout ?? style.text) : style.text;
  return [prompt.trim(), styleText ? `Style: ${styleText}` : "", transparent ? TRANSPARENT_GUIDANCE : ""].filter(Boolean).join("\n\n");
}

// "Use this": a new version of a picture the app generated, drawn from that
// picture and the description. The description may be the one that made the
// picture, or a change the user has typed since.
export const FROM_PICTURE_GUIDANCE =
  "Use the attached picture as the starting point and make a new version of it. Keep its subject, composition, colours and look unless the description below says otherwise.";

export function buildFromPicturePrompt(prompt: string, styleKey: unknown, transparent = false): string {
  const style = findImageStyle(styleKey);
  const styleText = transparent ? (style.cutout ?? style.text) : style.text;
  return [FROM_PICTURE_GUIDANCE, `Description: ${prompt.trim()}`, styleText ? `Style: ${styleText}` : "", transparent ? TRANSPARENT_GUIDANCE : ""].filter(Boolean).join("\n\n");
}

// ---- Resolution ----------------------------------------------------------------

// Print is 300 dots to the inch, the screen 72. The first is the default.
// Print is drawn at a higher quality, as its detail is what gets printed.
export const IMAGE_OUTPUTS = [
  { key: "print", label: "Print (300 dpi)", dpi: 300, quality: "high" },
  { key: "screen", label: "Screen (72 dpi)", dpi: 72, quality: "medium" },
] as const;

// How many of each unit make an inch; pixels are counted as they are. The
// first is the default.
export const IMAGE_UNITS = [
  { key: "px", label: "pixels", perInch: 0 },
  { key: "mm", label: "mm", perInch: 25.4 },
  { key: "cm", label: "cm", perInch: 2.54 },
  { key: "in", label: "inches", perInch: 1 },
] as const;

// The ready-made sizes in the Template list: the print ones show when
// Resolution is Print, the screen ones when it is Screen. Choosing one sets
// Resolution, Units, Width and Height and leaves the other fields alone.
// The website sizes were read from inspiredkindergartens.nz on 2026-11-25
// (the gallery photos on a centre's page, the home banner, the page
// background and the category photos). The gallery photo is first of them.
export const IMAGE_SIZE_PRESETS = [
  { key: "print-a3-portrait", output: "print", label: "A3 portrait (297 × 420 mm)", width: 297, height: 420, units: "mm" },
  { key: "print-a3-landscape", output: "print", label: "A3 landscape (420 × 297 mm)", width: 420, height: 297, units: "mm" },
  { key: "print-a4-portrait", output: "print", label: "A4 portrait (210 × 297 mm)", width: 210, height: 297, units: "mm" },
  { key: "print-a4-landscape", output: "print", label: "A4 landscape (297 × 210 mm)", width: 297, height: 210, units: "mm" },
  { key: "print-a5-portrait", output: "print", label: "A5 portrait (148 × 210 mm)", width: 148, height: 210, units: "mm" },
  { key: "print-a5-landscape", output: "print", label: "A5 landscape (210 × 148 mm)", width: 210, height: 148, units: "mm" },
  { key: "screen-meta-square", output: "screen", label: "Meta advert: square (1080 × 1080)", width: 1080, height: 1080, units: "px" },
  { key: "screen-meta-portrait", output: "screen", label: "Meta advert: portrait 4:5 (1080 × 1350)", width: 1080, height: 1350, units: "px" },
  { key: "screen-meta-story", output: "screen", label: "Meta advert: story or reel (1080 × 1920)", width: 1080, height: 1920, units: "px" },
  { key: "screen-meta-landscape", output: "screen", label: "Meta advert: landscape link (1200 × 628)", width: 1200, height: 628, units: "px" },
  { key: "screen-youtube-thumbnail", output: "screen", label: "YouTube: thumbnail (1280 × 720)", width: 1280, height: 720, units: "px" },
  { key: "screen-youtube-banner", output: "screen", label: "YouTube: channel banner (2560 × 1440)", width: 2560, height: 1440, units: "px" },
  { key: "screen-website-gallery", output: "screen", label: "Website: centre gallery photo (875 × 580)", width: 875, height: 580, units: "px" },
  { key: "screen-website-banner", output: "screen", label: "Website: home banner (1920 × 620)", width: 1920, height: 620, units: "px" },
  { key: "screen-website-background", output: "screen", label: "Website: page background (1366 × 768)", width: 1366, height: 768, units: "px" },
  { key: "screen-website-category", output: "screen", label: "Website: category photo (340 × 235)", width: 340, height: 235, units: "px" },
] as const;

// Every field of the form, as text. Width and Height may be empty: the
// picture then takes its shape from the uploaded photo, or the image model
// chooses. `template` is the id of the chosen saved template, the key of a
// ready-made size (IMAGE_SIZE_PRESETS), or "".
export type ImageGeneratorSettings = {
  prompt: string;
  // The "Transparent background" tick: "1" when ticked, otherwise "".
  transparent: string;
  // The "3 Images" tick: "1" when ticked, otherwise "". Ticked, one
  // description makes three pictures, drawn from the same words at the same
  // time and previewed side by side, to choose between.
  three: string;
  style: string;
  output: string;
  width: string;
  height: string;
  units: string;
  request: string;
  // The "If no Prompt Above then use this option instead" choice: a
  // PHOTO_REQUEST_OPTIONS key (a ready-made request, or who is replaced or
  // removed), or "none" for "(No Option)" once a request is typed.
  option: string;
  // What pictures made from uploaded photos are called: a typed file name, or
  // the centre chosen (its name fills the file name in).
  fileName: string;
  centre: string;
  template: string;
};

// What the form starts with, and what Template "None" puts back.
export const IMAGE_GENERATOR_DEFAULTS: ImageGeneratorSettings = {
  prompt: "",
  transparent: "",
  three: "",
  style: "photo",
  output: "print",
  width: "",
  height: "",
  units: "px",
  request: "",
  option: "same-children",
  fileName: "",
  centre: "",
  template: "",
};

export const IMAGE_FILE_NAME_MAX = 120;

// A file name without its extension, safe to save a picture under: no path
// or reserved characters, one space between words.
export function cleanImageFileName(value: unknown): string {
  return String(value ?? "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    .slice(0, IMAGE_FILE_NAME_MAX)
    .trim();
}

export const IMAGE_GENERATOR_TEXT_MAX = 4000;
export const IMAGE_GENERATOR_TEMPLATE_NAME_MAX = 60;

// Anything posted or stored, brought back to a full set of valid settings:
// an unknown choice becomes the default, a size that is not a number is emptied.
export function cleanImageGeneratorSettings(input: unknown): ImageGeneratorSettings {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (key: keyof ImageGeneratorSettings) => String(raw[key] ?? "").slice(0, IMAGE_GENERATOR_TEXT_MAX);
  const choice = (key: keyof ImageGeneratorSettings, allowed: readonly string[]) => (allowed.includes(text(key)) ? text(key) : IMAGE_GENERATOR_DEFAULTS[key]);
  const size = (key: "width" | "height") => (positiveNumber(raw[key]) == null ? "" : String(Number(String(raw[key]).trim())));
  return {
    prompt: text("prompt"),
    transparent: text("transparent") === "1" ? "1" : "",
    three: text("three") === "1" ? "1" : "",
    style: choice("style", IMAGE_STYLES.map((style) => style.key)),
    output: choice("output", IMAGE_OUTPUTS.map((output) => output.key)),
    width: size("width"),
    height: size("height"),
    units: choice("units", IMAGE_UNITS.map((unit) => unit.key)),
    request: text("request"),
    // A form remembered from when Replace was its own list keeps "Children only".
    option: raw.replace === "children" ? "replace-children" : text("option").slice(0, 40) || IMAGE_GENERATOR_DEFAULTS.option,
    fileName: cleanImageFileName(raw.fileName),
    centre: cleanImageFileName(raw.centre),
    template: /^[\w-]{1,40}$/.test(text("template")) ? text("template") : "",
  };
}

// The finished picture's limits. The longest edge is a little over A2 at 300 dpi.
export const OUTPUT_MIN_EDGE = 64;
export const OUTPUT_MAX_EDGE = 10_000;
export const OUTPUT_MAX_PIXELS = 50_000_000;
// The image model draws nothing longer than 3:1. A longer picture (a web
// banner, a strip) is drawn at 3:1 and the extra cut off its long sides
// evenly. There is no limit on how long: the user asked for none (2026-11-25).
const MODEL_MAX_RATIO = 3;

// Said to the image model when the picture will be cut down from 3:1, so
// what matters is not drawn where it will be cut off. "" when nothing is cut.
export function cropGuidance(plan: { width: number | null; height: number | null }): string {
  if (plan.width == null || plan.height == null) return "";
  if (plan.width > plan.height * MODEL_MAX_RATIO) {
    return "Composition: this will be cropped to a much wider strip. Keep the subject and everything important in the middle band of the picture, well clear of the top and bottom edges, which will be cut off.";
  }
  if (plan.height > plan.width * MODEL_MAX_RATIO) {
    return "Composition: this will be cropped to a much taller strip. Keep the subject and everything important in the middle band of the picture, well clear of the left and right edges, which will be cut off.";
  }
  return "";
}
const THUMBNAIL_EDGE = 480;

export type ImagePlan = {
  // The finished picture, in pixels, and the resolution recorded in it. Null
  // when no size was given and there is no photo to take the shape from: the
  // image model then chooses, and the picture is kept at the size it comes back.
  width: number | null;
  height: number | null;
  dpi: number;
  quality: string;
  // The size the image model is asked for: "WIDTHxHEIGHT", or "auto".
  generationSize: string;
};

// The size the image model is asked for: the picture's own size when the
// model makes it, otherwise the nearest size of the same shape that it does
// make. The largest such size when the picture has more pixels than the model
// makes (it is resampled up afterwards), the smallest when it has fewer.
export function generationSizeFor(targetWidth: number, targetHeight: number): string {
  // A shape longer than the model draws is asked for at 3:1; the short side
  // is drawn deeper and cut back to size afterwards.
  const width = Math.max(targetWidth, targetHeight / MODEL_MAX_RATIO);
  const height = Math.max(targetHeight, targetWidth / MODEL_MAX_RATIO);
  const pixels = width * height;
  let scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(width, height), Math.sqrt(IMAGE_MAX_PIXELS / pixels));
  const growing = scale === 1 && pixels < IMAGE_MIN_PIXELS;
  if (growing) scale = Math.sqrt(IMAGE_MIN_PIXELS / pixels);

  // Both edges must be multiples of 16, so each is tried rounded down and up.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const idealWidth = width * scale;
    const idealHeight = height * scale;
    const candidates: Array<{ size: string; covers: boolean; shape: number; pixels: number }> = [];
    for (const w of new Set([Math.floor(idealWidth / 16) * 16, Math.ceil(idealWidth / 16) * 16])) {
      for (const h of new Set([Math.floor(idealHeight / 16) * 16, Math.ceil(idealHeight / 16) * 16])) {
        const size = `${w}x${h}`;
        if (w <= 0 || h <= 0 || !isValidImageSize(size)) continue;
        candidates.push({ size, covers: w >= idealWidth && h >= idealHeight, shape: Math.abs(w / h - width / height), pixels: w * h });
      }
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => Number(b.covers) - Number(a.covers) || a.shape - b.shape || b.pixels - a.pixels);
      return candidates[0].size;
    }
    scale *= growing ? 1.02 : 0.98;
  }
  throw new ImageAiError("That shape is not one the image model makes.", 400);
}

function positiveNumber(value: unknown): number | null {
  const number = Number(String(value ?? "").trim());
  return Number.isFinite(number) && number > 0 ? number : null;
}

// Turns the form's Resolution, Width, Height and Units into the picture to
// make, or throws a 400. Width and Height are optional:
//   - both given: that size;
//   - one given: the other follows the uploaded photo's shape, or makes a
//     square when there is no photo;
//   - neither: the photo's own size (brought down to the most the image model
//     makes, in the same shape), or, with no photo, whatever the model chooses.
export function planImage(
  input: { output?: unknown; width?: unknown; height?: unknown; units?: unknown },
  photo?: { width: number; height: number } | null,
): ImagePlan {
  const output = IMAGE_OUTPUTS.find((entry) => entry.key === String(input.output ?? "").trim()) ?? IMAGE_OUTPUTS[0];
  const unitKey = String(input.units ?? "").trim() || IMAGE_GENERATOR_DEFAULTS.units;
  const units = IMAGE_UNITS.find((entry) => entry.key === unitKey);
  if (!units) throw new ImageAiError(`Units must be one of: ${IMAGE_UNITS.map((entry) => entry.key).join(", ")}.`, 400);

  const toPixels = (value: unknown, label: string): number | null => {
    if (String(value ?? "").trim() === "") return null;
    const typed = positiveNumber(value);
    if (typed == null) throw new ImageAiError(`${label} must be a number above zero, or left empty.`, 400);
    return Math.round(units.perInch ? (typed / units.perInch) * output.dpi : typed);
  };
  const typedWidth = toPixels(input.width, "Width");
  const typedHeight = toPixels(input.height, "Height");
  const base = { dpi: output.dpi, quality: output.quality };

  let width: number;
  let height: number;
  if (typedWidth != null && typedHeight != null) {
    width = typedWidth;
    height = typedHeight;
  } else if (typedWidth != null) {
    width = typedWidth;
    height = Math.round(typedWidth * (photo ? photo.height / photo.width : 1));
  } else if (typedHeight != null) {
    width = Math.round(typedHeight * (photo ? photo.width / photo.height : 1));
    height = typedHeight;
  } else if (photo) {
    const fit = Math.min(1, IMAGE_MAX_EDGE / Math.max(photo.width, photo.height), Math.sqrt(IMAGE_MAX_PIXELS / (photo.width * photo.height)));
    width = Math.round(photo.width * fit);
    height = Math.round(photo.height * fit);
  } else {
    return { ...base, width: null, height: null, generationSize: "auto" };
  }

  if (Math.min(width, height) < OUTPUT_MIN_EDGE) {
    throw new ImageAiError(`That is ${width} x ${height} pixels. Each side needs at least ${OUTPUT_MIN_EDGE} pixels.`, 400);
  }
  if (Math.max(width, height) > OUTPUT_MAX_EDGE || width * height > OUTPUT_MAX_PIXELS) {
    throw new ImageAiError(
      `That is ${width} x ${height} pixels at ${output.dpi} dpi. The largest picture is ${OUTPUT_MAX_EDGE} pixels on a side and ${OUTPUT_MAX_PIXELS / 1_000_000} million pixels in all.`,
      400,
    );
  }
  return { ...base, width, height, generationSize: generationSizeFor(width, height) };
}

// ---- After the image model -----------------------------------------------------

// The picture as it is kept: exactly the planned pixels, with the planned
// resolution recorded in the file, and a small copy for the Images panel.
// A picture that is already the planned size only has its resolution set;
// any other is resampled to it (a print size the model does not make comes
// back smaller, at the model's own 72 dpi, and is resampled up to 300).
// With no planned size (the model chose it), the picture keeps the size it
// came back at.
export async function finishImage(
  bytes: Buffer,
  plan: ImagePlan,
): Promise<{ bytes: Buffer; thumbnail: Buffer; resampled: boolean; width: number; height: number }> {
  const made = pngSize(bytes);
  const raster = decodePng(bytes);
  const width = plan.width ?? made.width;
  const height = plan.height ?? made.height;
  const resampled = made.width !== width || made.height !== height;
  const finished = resampled ? await encodePng(resampleCover(raster, width, height), plan.dpi) : stampPngDpi(bytes, plan.dpi);

  const shrink = Math.min(1, THUMBNAIL_EDGE / Math.max(width, height));
  const thumbnail = await encodePng(resampleCover(raster, Math.max(1, Math.round(width * shrink)), Math.max(1, Math.round(height * shrink))), 72);
  return { bytes: finished, thumbnail, resampled, width, height };
}
