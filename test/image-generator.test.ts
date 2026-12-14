import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import Fastify from "fastify";
import multipart from "@fastify/multipart";

import {
  IMAGE_GENERATOR_DEFAULTS,
  IMAGE_OUTPUTS,
  IMAGE_SIZE_PRESETS,
  IMAGE_STYLES,
  IMAGE_UNITS,
  FROM_PICTURE_GUIDANCE,
  TRANSPARENT_GUIDANCE,
  buildFromPicturePrompt,
  buildStyledPrompt,
  cleanImageFileName,
  cleanImageGeneratorSettings,
  cropGuidance,
  finishImage,
  generationSizeFor,
  planImage,
} from "../src/image-ai/generator.js";
import type { ImageGeneratorSettingsStore, ImageGeneratorTemplateRecord } from "../src/storage/image-generator-store.js";
import { registerImageGeneratorRoutes } from "../src/image-ai/generator-routes.js";
import { IMAGE_MAX_PIXELS, ImageAiError, isValidImageSize } from "../src/image-ai/openai.js";
import {
  NO_PHOTO_REQUEST,
  NO_PHOTO_REQUEST_OPTION,
  PHOTO_REQUEST_OPTIONS,
  REALISM_PROMPT,
  REMOVE_ADULTS_PROMPT,
  REMOVE_CHILDREN_PROMPT,
  REMOVE_PEOPLE_PROMPT,
  REAL_CHILDREN_GROUP_QUESTION,
  REAL_CHILDREN_QUESTION,
  REAL_CHILDREN_REFUSAL,
  UPSCALE_PROMPT,
  buildRegenerationPrompt,
  photoRequestChoice,
} from "../src/image-ai/photo-slot.js";
import { decodePng, encodePng, photoSize, pngDpi, pngSize, resampleCover, stampPngDpi, type Raster } from "../src/image-ai/raster.js";
import { AI_IMAGE_DIR, registerImageAiRoutes } from "../src/image-ai/routes.js";
import type { AiImageRecord, AiImageStore } from "../src/storage/ai-image-store.js";
import { renderImageGeneratorAppShell, renderImageGeneratorFragments } from "../src/ui/image-generator-app-shell.js";
import { renderLandingPage } from "../src/ui/landing-page.js";

const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// A picture whose left half is red and right half blue, so a resample can be checked.
function halves(width: number, height: number): Raster {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      data[(y * width + x) * 3 + (x < width / 2 ? 0 : 2)] = 255;
    }
  }
  return { width, height, channels: 3, data };
}

function memoryStore(): AiImageStore & { rows: AiImageRecord[] } {
  const rows: AiImageRecord[] = [];
  let nextId = 1;
  return {
    rows,
    async create(input) {
      const row = { ...input, id: nextId++, createdAt: new Date("2026-11-25T00:00:00Z") };
      rows.push(row);
      return row;
    },
    async get(id) {
      return rows.find((row) => row.id === id) ?? null;
    },
    async list(limit) {
      return [...rows].reverse().slice(0, limit);
    },
    async delete(id) {
      const index = rows.findIndex((row) => row.id === id);
      return index < 0 ? null : rows.splice(index, 1)[0];
    },
  };
}

function memorySettings(): ImageGeneratorSettingsStore & { last: unknown; templates: ImageGeneratorTemplateRecord[] } {
  const state = {
    last: null as unknown,
    templates: [] as ImageGeneratorTemplateRecord[],
    async readLast() {
      return state.last;
    },
    async saveLast(settings: object) {
      state.last = settings;
    },
    async listTemplates() {
      return [...state.templates].sort((a, b) => a.name.localeCompare(b.name));
    },
    async saveTemplate(name: string, settings: object) {
      const existing = state.templates.find((template) => template.name === name);
      if (existing) {
        existing.settings = settings;
        return existing;
      }
      const created = { id: state.templates.length + 1, name, settings };
      state.templates.push(created);
      return created;
    },
    async deleteTemplate(id: number) {
      state.templates = state.templates.filter((template) => template.id !== id);
    },
  };
  return state;
}

type Call = { url: string; json: Record<string, unknown> | null; form: FormData | null };

// Stands in for OpenAI: answers with a small PNG and records what was sent.
async function fakeOpenAi() {
  const picture = await encodePng(halves(64, 48), 72);
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = init?.body;
    calls.push({ url: String(url), json: typeof body === "string" ? JSON.parse(body) : null, form: body instanceof FormData ? body : null });
    return Response.json({ data: [{ b64_json: picture.toString("base64") }] });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

async function buildApp(env: Record<string, string> = { OPENAI_API_KEY: "sk-test-key" }) {
  const rootDir = mkdtempSync(join(tmpdir(), "image-generator-test-"));
  const store = memoryStore();
  const settings = memorySettings();
  const openAi = await fakeOpenAi();
  const app = Fastify();
  await app.register(multipart, { limits: { files: 1, fileSize: 25 * 1024 * 1024 } });
  registerImageAiRoutes(app, { env, store, rootDir, fetchImpl: openAi.fetchImpl });
  registerImageGeneratorRoutes(app, { env, store, settings, rootDir, fetchImpl: openAi.fetchImpl });
  return { app, store, settings, rootDir, openAi, close: () => rmSync(rootDir, { recursive: true, force: true }) };
}

function photoForm(fields: Record<string, string>, photo: Buffer | null) {
  const boundary = "----imagegeneratortest";
  const chunks: Buffer[] = [];
  for (const [name, value] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
  }
  if (photo) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="photo.png"\r\nContent-Type: image/png\r\n\r\n`), photo, Buffer.from("\r\n"));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(chunks), headers: { "content-type": `multipart/form-data; boundary=${boundary}` } };
}

// ---- Pixels ---------------------------------------------------------------------

test("PNG: a picture is written, read back the same, and carries its dpi", async () => {
  const original = halves(40, 30);
  const png = await encodePng(original, 300);
  assert.deepEqual(pngSize(png), { width: 40, height: 30 });
  assert.equal(pngDpi(png), 300);
  const decoded = decodePng(png);
  assert.equal(decoded.channels, 3);
  assert.deepEqual(Buffer.from(decoded.data), Buffer.from(original.data));

  // Setting the dpi alone leaves every pixel as it was.
  const screen = stampPngDpi(png, 72);
  assert.equal(pngDpi(screen), 72);
  assert.deepEqual(Buffer.from(decodePng(screen).data), Buffer.from(original.data));

  // An alpha channel with nothing see-through in it is dropped.
  const rgba = new Uint8Array(4 * 4 * 4).fill(255);
  assert.equal(decodePng(await encodePng({ width: 4, height: 4, channels: 4, data: rgba }, 72)).channels, 3);
  assert.throws(() => decodePng(Buffer.from("not a picture")), (error) => error instanceof ImageAiError && error.statusCode === 502);
});

test("resample: the picture is scaled to cover the new size, never stretched", () => {
  const up = resampleCover(halves(64, 48), 200, 150);
  assert.equal(up.data.length, 200 * 150 * 3);
  const pixel = (raster: Raster, x: number, y: number) => [...raster.data.slice((y * raster.width + x) * 3, (y * raster.width + x) * 3 + 3)];
  assert.deepEqual(pixel(up, 10, 75), [255, 0, 0]);
  assert.deepEqual(pixel(up, 190, 75), [0, 0, 255]);

  // A square from a wide picture keeps the middle: still half red, half blue.
  const square = resampleCover(halves(120, 40), 40, 40);
  assert.deepEqual(pixel(square, 2, 20), [255, 0, 0]);
  assert.deepEqual(pixel(square, 37, 20), [0, 0, 255]);

  // Smaller: every source pixel is counted, so the two halves stay clean.
  const down = resampleCover(halves(640, 480), 32, 24);
  assert.deepEqual(pixel(down, 4, 12), [255, 0, 0]);
  assert.deepEqual(pixel(down, 28, 12), [0, 0, 255]);
});

// ---- Resolution -----------------------------------------------------------------

test("resolution: print is 300 dpi and the default, the screen is 72", () => {
  assert.deepEqual(IMAGE_OUTPUTS.map((output) => [output.key, output.dpi]), [["print", 300], ["screen", 72]]);

  // Pixels are the units unless others are chosen.
  assert.equal(IMAGE_UNITS[0].key, "px");
  assert.equal(IMAGE_GENERATOR_DEFAULTS.units, "px");
  assert.equal(planImage({ width: "1536", height: "1024" }).generationSize, "1536x1024");

  // Nothing chosen: print. A4 on its side is 3508 x 2480 pixels at 300 dpi,
  // more than the model makes, so it is drawn at the largest size of that
  // shape and resampled up afterwards.
  const a4 = planImage({ width: "297", height: "210", units: "mm" });
  assert.deepEqual([a4.width, a4.height, a4.dpi], [3508, 2480, 300]);
  assert.equal(isValidImageSize(a4.generationSize), true);
  const [drawnWidth, drawnHeight] = a4.generationSize.split("x").map(Number);
  assert.ok(drawnWidth * drawnHeight <= IMAGE_MAX_PIXELS && drawnWidth * drawnHeight > IMAGE_MAX_PIXELS * 0.95, a4.generationSize);
  assert.ok(Math.abs(drawnWidth / drawnHeight - 3508 / 2480) < 0.01);

  // The same paper for the screen is 842 x 595 pixels.
  const screen = planImage({ output: "screen", width: "297", height: "210", units: "mm" });
  assert.deepEqual([screen.width, screen.height, screen.dpi], [842, 595, 72]);

  // Width and Height are optional. Neither, with no photo: the model chooses.
  assert.deepEqual(planImage({ output: "screen" }), { width: null, height: null, dpi: 72, quality: "medium", generationSize: "auto" });
  // One of them, with no photo: a square. Nothing assumes landscape or portrait.
  const square = planImage({ output: "screen", width: "1080", units: "px" });
  assert.deepEqual([square.width, square.height, square.generationSize], [1080, 1080, "1088x1088"]);
  assert.equal(planImage({ output: "screen", height: "1080", units: "px" }).width, 1080);
  // With a photo: an empty side follows the photo's shape, and both empty is
  // the photo's own size, brought down to the most the model makes.
  const tall = { width: 3000, height: 4000 };
  assert.deepEqual([planImage({ width: "1500" }, tall).height, planImage({ height: "1000" }, tall).width], [2000, 750]);
  const own = planImage({}, { width: 1200, height: 1200 });
  assert.deepEqual([own.width, own.height, own.generationSize], [1200, 1200, "1200x1200"]);
  const large = planImage({}, { width: 6000, height: 6000 });
  assert.deepEqual([large.width, large.height, large.generationSize], [2880, 2880, "2880x2880"]);

  // The website's home banner is a little longer than the model draws (3:1):
  // it is drawn at 3:1 and the extra cut off.
  const banner = planImage({ output: "screen", width: "1920", height: "620", units: "px" });
  assert.deepEqual([banner.width, banner.height, banner.generationSize], [1920, 620, "1920x640"]);
  // There is no limit on how long a strip can be (the user had 1200 x 284 refused, and asked for none).
  const strip = planImage({ output: "screen", width: "1200", height: "284", units: "px" });
  assert.deepEqual([strip.width, strip.height, strip.generationSize], [1200, 284, "1408x480"]);
  for (const [width, height] of [[3000, 300], [200, 2400], [10000, 64]]) {
    assert.equal(isValidImageSize(planImage({ output: "screen", width: String(width), height: String(height), units: "px" }).generationSize), true, `${width}x${height}`);
  }
  // The model is told where to keep things when the picture will be cut down, and only then.
  assert.match(cropGuidance(strip), /much wider strip[\s\S]*top and bottom edges/);
  assert.match(cropGuidance({ width: 200, height: 2400 }), /much taller strip[\s\S]*left and right edges/);
  assert.equal(cropGuidance({ width: 1920, height: 1080 }), "");
  assert.equal(cropGuidance({ width: null, height: null }), "");

  // Inches, centimetres and pixels.
  assert.equal(planImage({ output: "print", width: "6", height: "4", units: "in" }).width, 1800);
  assert.equal(planImage({ output: "print", width: "10", height: "10", units: "cm" }).width, 1181);
  const pixels = planImage({ output: "screen", width: "1920", height: "1080", units: "px" });
  assert.deepEqual([pixels.width, pixels.height, pixels.generationSize], [1920, 1080, "1920x1088"]);

  // A size the model makes is asked for as it is, and is not resampled.
  assert.equal(planImage({ output: "print", width: "1536", height: "1024", units: "px" }).generationSize, "1536x1024");
  assert.equal(generationSizeFor(2880, 2880), "2880x2880");
  // A small picture is drawn at the model's smallest size of that shape.
  assert.equal(isValidImageSize(generationSizeFor(300, 250)), true);
  assert.equal(isValidImageSize(generationSizeFor(900, 300)), true);
  assert.equal(isValidImageSize(generationSizeFor(9000, 3000)), true);

  const refused = (input: Parameters<typeof planImage>[0]) => assert.throws(() => planImage(input), (error) => error instanceof ImageAiError && error.statusCode === 400);
  refused({ width: "-5", height: "210", units: "mm" });
  refused({ width: "wide", height: "210", units: "mm" });
  refused({ width: "297", height: "210", units: "furlongs" });
  refused({ width: "2000", height: "2000", units: "mm" }); // too many pixels
  refused({ output: "screen", width: "10", height: "10", units: "px" });
});

test("templates: ready-made print and screen sizes, each one the model can be asked for", () => {
  const print = IMAGE_SIZE_PRESETS.filter((preset) => preset.output === "print");
  const screen = IMAGE_SIZE_PRESETS.filter((preset) => preset.output === "screen");
  assert.equal(print.length + screen.length, IMAGE_SIZE_PRESETS.length);
  assert.ok(print.some((preset) => /^A4 portrait/.test(preset.label)) && print.some((preset) => /^A3 landscape/.test(preset.label)));
  for (const group of ["Meta advert", "YouTube", "Website"]) assert.ok(screen.some((preset) => preset.label.startsWith(group)), group);
  assert.ok(print.every((preset) => preset.units === "mm") && screen.every((preset) => preset.units === "px"));
  assert.equal(new Set(IMAGE_SIZE_PRESETS.map((preset) => preset.key)).size, IMAGE_SIZE_PRESETS.length);
  for (const preset of IMAGE_SIZE_PRESETS) {
    const plan = planImage({ output: preset.output, width: String(preset.width), height: String(preset.height), units: preset.units });
    assert.equal(isValidImageSize(plan.generationSize), true, preset.key);
    assert.equal(plan.dpi, preset.output === "print" ? 300 : 72);
  }
  // The centre pages' gallery photo is the first of the website sizes.
  const website = screen.filter((preset) => preset.label.startsWith("Website"));
  assert.deepEqual([website[0].key, website[0].width, website[0].height], ["screen-website-gallery", 875, 580]);
  // A4 portrait at 300 dpi.
  const a4 = IMAGE_SIZE_PRESETS.find((preset) => preset.key === "print-a4-portrait")!;
  const plan = planImage({ output: "print", width: String(a4.width), height: String(a4.height), units: "mm" });
  assert.deepEqual([plan.width, plan.height], [2480, 3508]);
});

test("settings: anything stored or posted comes back as a full, valid set", () => {
  assert.deepEqual(cleanImageGeneratorSettings(null), IMAGE_GENERATOR_DEFAULTS);
  assert.equal(cleanImageGeneratorSettings({ transparent: "1" }).transparent, "1");
  assert.equal(cleanImageGeneratorSettings({ transparent: "yes" }).transparent, "");
  assert.deepEqual(IMAGE_GENERATOR_DEFAULTS, { prompt: "", transparent: "", three: "", style: "photo", output: "print", width: "", height: "", units: "px", request: "", option: "same-children", fileName: "", centre: "", template: "" });
  // A file name is kept free of path and reserved characters.
  assert.equal(cleanImageFileName('  ..\\Avenues/Kindergarten: "open day"?.  '), ".. Avenues Kindergarten open day");
  assert.equal(cleanImageGeneratorSettings({ fileName: "Avenues  Kindergarten", centre: "Avenues Kindergarten" }).fileName, "Avenues Kindergarten");
  const cleaned = cleanImageGeneratorSettings({ mode: "photo", prompt: "a kite", style: "nope", output: "screen", width: " 1080 ", height: "tall", units: "cm", replace: "children", template: "<script>" });
  // The Make and Replace lists are gone: mode is dropped, and a remembered "Children only" becomes the If left empty choice.
  assert.deepEqual(cleaned, { ...IMAGE_GENERATOR_DEFAULTS, prompt: "a kite", output: "screen", width: "1080", units: "cm", option: "replace-children" });
  assert.equal(cleanImageGeneratorSettings({ replace: "people", option: "one-child" }).option, "one-child");
  // If left empty: the five ready-made requests, then who is replaced.
  assert.deepEqual(PHOTO_REQUEST_OPTIONS.map((option) => option.key), ["same-children", "small-group", "one-child", "busy-group", "with-teacher", "replace-people", "replace-children", "remove-people", "remove-children", "remove-adults", "improve-realism", "upscale-2", "upscale-4"]);
  // "(No Option)" is the blank choice, not one of the requests and never the default.
  assert.deepEqual(NO_PHOTO_REQUEST_OPTION, { key: "none", label: "(No Option)" });
  assert.notEqual(IMAGE_GENERATOR_DEFAULTS.option, NO_PHOTO_REQUEST_OPTION.key);
  assert.equal(cleanImageGeneratorSettings({ option: "none" }).option, "none");
  // The people named are taken out and nobody is put in their place; whoever stays is unchanged.
  assert.deepEqual(photoRequestChoice("remove-people"), { option: "same-children", replace: "people", label: "Remove all people", prompt: REMOVE_PEOPLE_PROMPT, scale: null });
  assert.equal(photoRequestChoice("remove-children").prompt, REMOVE_CHILDREN_PROMPT);
  assert.equal(photoRequestChoice("remove-adults").prompt, REMOVE_ADULTS_PROMPT);
  assert.match(REMOVE_PEOPLE_PROMPT, /^Remove every person from this photograph: every child and every adult/);
  assert.match(REMOVE_CHILDREN_PROMPT, /^Remove every child[\s\S]*Every adult in the photograph stays exactly as they are/);
  assert.match(REMOVE_ADULTS_PROMPT, /^Remove every adult[\s\S]*Every child in the photograph stays exactly as they are/);
  for (const ready of [REMOVE_PEOPLE_PROMPT, REMOVE_CHILDREN_PROMPT, REMOVE_ADULTS_PROMPT]) {
    assert.match(ready, /Do not add any new people/);
    assert.doesNotMatch(ready, /m[aā]ori/i);
  }
  const none = { prompt: null, scale: null };
  assert.deepEqual(photoRequestChoice("busy-group"), { option: "busy-group", replace: "people", label: "A busy group of children", ...none });
  assert.deepEqual(photoRequestChoice("replace-people"), { option: "same-children", replace: "people", label: "Replace all people", ...none });
  assert.deepEqual(photoRequestChoice("replace-children"), { option: "same-children", replace: "children", label: "Replace children only", ...none });
  assert.deepEqual(photoRequestChoice("nope"), { option: "same-children", replace: "people", label: "The same number of children, doing the same things", ...none });
  // The picture kept as it is: more realistic, or two or four times the size.
  assert.deepEqual(photoRequestChoice("improve-realism"), { option: "same-children", replace: "people", label: "Keep the image as it is, improve realism", prompt: REALISM_PROMPT, scale: null });
  assert.deepEqual(photoRequestChoice("upscale-2"), { option: "same-children", replace: "people", label: "Upscale ×2", prompt: null, scale: 2 });
  assert.equal(photoRequestChoice("upscale-4").scale, 4);
  assert.match(REALISM_PROMPT, /Do not add, remove, move or replace anything/);
  assert.doesNotMatch(REALISM_PROMPT, /m[aā]ori/i);
  assert.equal(cleanImageGeneratorSettings({ template: "screen-meta-square" }).template, "screen-meta-square");
  assert.equal(cleanImageGeneratorSettings({ template: 7 }).template, "7");
});

test("finish: the stored picture has exactly the planned pixels and dpi", async () => {
  const made = await encodePng(halves(64, 48), 72);

  const print = await finishImage(made, { width: 200, height: 150, dpi: 300, quality: "high", generationSize: "1024x768" });
  assert.equal(print.resampled, true);
  assert.deepEqual(pngSize(print.bytes), { width: 200, height: 150 });
  assert.equal(pngDpi(print.bytes), 300);
  assert.ok(Math.max(pngSize(print.thumbnail).width, pngSize(print.thumbnail).height) <= 480);

  // Already the right size: only the dpi is set, the pixels are the model's own.
  const same = await finishImage(made, { width: 64, height: 48, dpi: 300, quality: "high", generationSize: "1024x768" });
  assert.equal(same.resampled, false);
  assert.equal(pngDpi(same.bytes), 300);
  assert.deepEqual(Buffer.from(decodePng(same.bytes).data), Buffer.from(decodePng(made).data));
});

// ---- Style ----------------------------------------------------------------------

test("style: photo real is the default, and the style follows the description", () => {
  assert.equal(IMAGE_STYLES[0].key, "photo");
  assert.equal(IMAGE_STYLES[0].label, "Photo real");
  assert.match(buildStyledPrompt("a sandpit", undefined), /^a sandpit\n\nStyle: A photorealistic photograph/);
  assert.match(buildStyledPrompt("a sandpit", "watercolour"), /Style: A hand-painted watercolour/);
  assert.equal(buildStyledPrompt("  a sandpit  ", "none"), "a sandpit");
  assert.equal(new Set(IMAGE_STYLES.map((style) => style.key)).size, IMAGE_STYLES.length);
});

test("transparent background: no style names anything to draw behind the subject, and the words say so last", () => {
  // The first real transparent picture (watercolour) came back on painted paper: the style asked for it.
  for (const style of IMAGE_STYLES) {
    const prompt = buildStyledPrompt("a tui on a pohutukawa branch", style.key, true);
    assert.ok(prompt.endsWith(TRANSPARENT_GUIDANCE), style.key);
    const styleLine = prompt.split("\n\n").find((part) => part.startsWith("Style: ")) ?? "";
    assert.doesNotMatch(styleLine, /paper|canvas|background|backdrop|natural light|depth of field|photograph\b/i, style.key);
  }
  assert.match(TRANSPARENT_GUIDANCE, /fully transparent/);
  assert.match(TRANSPARENT_GUIDANCE, /no paper, canvas or card/);
  // Unticked, the styles read as they always have.
  assert.match(buildStyledPrompt("a tui", "watercolour"), /paper texture/);
  assert.doesNotMatch(buildStyledPrompt("a tui", "watercolour"), /transparent/);
  assert.equal(buildStyledPrompt("a tui", "none", true), `a tui\n\n${TRANSPARENT_GUIDANCE}`);
});

// ---- The route ------------------------------------------------------------------

test("a description makes a picture at the size asked for, in the style chosen, and only words go out", async () => {
  const { app, store, rootDir, openAi, close } = await buildApp();
  try {
    const created = await app.inject({
      method: "POST",
      url: "/api/image-generator/images",
      payload: { mode: "description", prompt: "a red kite", style: "watercolour", output: "print", width: "50", height: "40", units: "mm" },
    });
    assert.equal(created.statusCode, 201);
    const { image, fragments, resampled } = created.json();
    assert.equal(resampled, true);
    assert.equal(image.size, "591x472");
    assert.equal(image.dpi, 300);
    assert.equal(image.style, "watercolour");
    assert.equal(image.prompt, "a red kite");
    assert.equal(image.mimeType, "image/png");

    assert.equal(openAi.calls.length, 1);
    assert.match(openAi.calls[0].url, /\/v1\/images\/generations$/);
    const sent = openAi.calls[0].json!;
    assert.match(String(sent.prompt), /^a red kite\n\nStyle: A hand-painted watercolour/);
    assert.equal(sent.quality, "high");
    assert.equal(sent.output_format, "png");
    assert.equal(isValidImageSize(String(sent.size)), true);

    // The stored file is the exact print size, marked 300 dpi, with a small copy beside it.
    const file = await app.inject({ method: "GET", url: image.url });
    assert.deepEqual(pngSize(file.rawPayload), { width: 591, height: 472 });
    assert.equal(pngDpi(file.rawPayload), 300);
    const thumbnail = await app.inject({ method: "GET", url: image.thumbnailUrl });
    assert.equal(thumbnail.statusCode, 200);
    assert.ok(pngSize(thumbnail.rawPayload).width <= 480);
    assert.equal(readdirSync(join(rootDir, AI_IMAGE_DIR)).length, 2);

    // The reply carries the Images panel and the preview, showing the new picture.
    assert.match(fragments.gallery, /data-image-generator-image="1" aria-current="true"/);
    assert.match(fragments.preview, /src="\/api\/image-ai\/images\/1\/file"/);
    assert.match(fragments.preview, /591 × 472 px · 50 × 40 mm at 300 dpi · Watercolour/);
    assert.doesNotMatch(created.body, /sk-test-key/);

    // For the screen: 72 dpi and the lower quality.
    const screen = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", output: "screen", width: "320", height: "240", units: "px" } });
    assert.equal(screen.statusCode, 201);
    assert.equal(screen.json().image.dpi, 72);
    assert.equal(openAi.calls[1].json!.quality, "medium");
    assert.match(String(openAi.calls[1].json!.prompt), /Style: A photorealistic photograph/);
    assert.equal(pngDpi((await app.inject({ method: "GET", url: screen.json().image.url })).rawPayload), 72);

    // Deleting removes the picture and its small copy.
    await app.inject({ method: "POST", url: `/api/image-ai/images/${image.id}/delete` });
    assert.equal(readdirSync(join(rootDir, AI_IMAGE_DIR)).length, 2);
    assert.equal(store.rows.length, 1);

    // No width or height: the model chooses, and the picture is kept at the size it came back.
    const chosen = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", output: "print", width: "", height: "" } });
    assert.equal(chosen.statusCode, 201);
    assert.equal("size" in openAi.calls[2].json!, false);
    assert.equal(chosen.json().image.size, "64x48");
    assert.equal(chosen.json().resampled, false);
    assert.equal(pngDpi((await app.inject({ method: "GET", url: chosen.json().image.url })).rawPayload), 300);

    // The Transparent background tick asks OpenAI for a see-through background; unticked, nothing is asked.
    assert.equal("background" in openAi.calls[2].json!, false);
    const clear = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", transparent: "1", output: "screen", width: "320", height: "240" } });
    assert.equal(clear.statusCode, 201);
    assert.equal(openAi.calls[3].json!.background, "transparent");
    assert.ok(String(openAi.calls[3].json!.prompt).endsWith(TRANSPARENT_GUIDANCE));
    assert.doesNotMatch(String(openAi.calls[2].json!.prompt), /transparent/);
    assert.equal(openAi.calls[3].json!.output_format, "png");

    // "3 Images" ticked: the same words are asked for three times, and the three are kept as one
    // set and previewed side by side. One picture alone belongs to no set.
    assert.equal(chosen.json().image.groupId, "");
    assert.equal(chosen.json().images.length, 1);
    const before = openAi.calls.length;
    const three = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", three: "1", output: "screen", width: "320", height: "240" } });
    assert.equal(three.statusCode, 201);
    assert.equal(openAi.calls.length, before + 3);
    assert.equal(new Set(openAi.calls.slice(before).map((call) => call.json!.prompt)).size, 1);
    assert.ok(openAi.calls.slice(before).every((call) => call.json!.n === 1));
    const set = three.json().images as Array<{ id: number; groupId: string }>;
    assert.equal(set.length, 3);
    assert.equal(three.json().failed, 0);
    assert.ok(set[0].groupId.length > 0);
    assert.equal(new Set(set.map((entry) => entry.groupId)).size, 1);
    const preview = three.json().fragments.preview as string;
    assert.match(preview, /class="image-generator-preview__set grid gap-12"/);
    assert.deepEqual([...preview.matchAll(/data-image-generator-set-image="(\d+)"/g)].map((match) => Number(match[1])), set.map((entry) => entry.id));
    for (const entry of set) assert.match(preview, new RegExp(`data-image-generator-download="/api/image-ai/images/${entry.id}/file\\?download=1"`));
    // Viewing any one of the set shows all three; a picture outside it shows alone.
    const viewed = await app.inject({ method: "GET", url: `/api/image-generator/fragments?selected=${set[2].id}` });
    assert.equal((viewed.json().fragments.preview.match(/data-image-generator-set-image=/g) ?? []).length, 3);
    const alone = await app.inject({ method: "GET", url: `/api/image-generator/fragments?selected=${chosen.json().image.id}` });
    assert.doesNotMatch(alone.json().fragments.preview, /image-generator-preview__set/);
    // Unticked, or anything but the tick's own value, is one picture.
    await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", three: "3", output: "screen", width: "320", height: "240" } });
    assert.equal(openAi.calls.length, before + 4);

    // "Use this": a new version is drawn from one of the set and the description. The picture
    // goes to OpenAI's edit endpoint; it is one the AI made, so no question is asked.
    const fromPicture = openAi.calls.length;
    const used = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "the same kite at dusk", style: "watercolour", baseId: String(set[1].id), output: "screen", width: "", height: "" } });
    assert.equal(used.statusCode, 201);
    assert.equal(openAi.calls.length, fromPicture + 1);
    assert.match(openAi.calls[fromPicture].url, /\/v1\/images\/edits$/);
    const sentForm = openAi.calls[fromPicture].form!;
    const stored = await app.inject({ method: "GET", url: `/api/image-ai/images/${set[1].id}/file` });
    assert.equal((sentForm.get("image") as Blob).size, stored.rawPayload.length);
    assert.equal(String(sentForm.get("prompt")), buildFromPicturePrompt("the same kite at dusk", "watercolour"));
    assert.ok(String(sentForm.get("prompt")).startsWith(FROM_PICTURE_GUIDANCE));
    assert.equal(used.json().image.source, "image");
    assert.equal(used.json().image.prompt, "the same kite at dusk");
    // With no size given the new version keeps the picture's own size.
    assert.equal(used.json().image.size, "320x240");
    // Three versions from the one picture, when 3 Images is ticked.
    const versions = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", three: "1", baseId: String(set[1].id), output: "screen" } });
    assert.equal(versions.json().images.length, 3);
    assert.equal(openAi.calls.length, fromPicture + 4);
    // A picture that is not there cannot be started from, and nothing is sent.
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", baseId: "9999" } })).statusCode, 404);
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", baseId: "../1" } })).statusCode, 404);
    assert.equal(openAi.calls.length, fromPicture + 4);
    // No description: a choice from the list is applied to the picture, as it is to an uploaded
    // photo. The picture is one the AI made, so no question is asked.
    const choose = (extra: Record<string, string>) => app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "", baseId: String(set[1].id), output: "screen", width: "", height: "", ...extra } });
    const applied = await choose({ option: "remove-people" });
    assert.equal(applied.statusCode, 201);
    assert.match(openAi.calls[fromPicture + 4].url, /\/v1\/images\/edits$/);
    assert.equal(String(openAi.calls[fromPicture + 4].form!.get("prompt")), REMOVE_PEOPLE_PROMPT);
    assert.equal(applied.json().image.prompt, "Remove all people");
    assert.equal(applied.json().image.size, "320x240");
    const doubled = await choose({ option: "upscale-2", three: "1" });
    assert.equal(String(openAi.calls[fromPicture + 5].form!.get("prompt")), UPSCALE_PROMPT);
    assert.equal(doubled.json().images.length, 1);
    assert.equal(doubled.json().image.size, "640x480");
    await choose({ option: "replace-children" });
    assert.equal(String(openAi.calls[fromPicture + 6].form!.get("prompt")), buildRegenerationPrompt({ option: "same-children", replace: "children" }));
    // "(No Option)", or no choice at all, with no description: nothing to ask for, nothing sent.
    const nothing = await choose({ option: "none" });
    assert.equal(nothing.statusCode, 400);
    assert.equal(nothing.json().error, NO_PHOTO_REQUEST);
    assert.equal((await choose({})).statusCode, 400);
    assert.equal(openAi.calls.length, fromPicture + 7);

    // Nothing is made without a description, or with a size that is not a number.
    const calls = openAi.calls.length;
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: " ", width: "50", height: "40", units: "mm" } })).statusCode, 400);
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", width: "wide", height: "40", units: "mm" } })).statusCode, 400);
    assert.equal(openAi.calls.length, calls);
  } finally {
    close();
  }
});

test("Image Generator: a photo of real children can NEVER be sent to OpenAI", async () => {
  const { app, store, openAi, close } = await buildApp();
  const photo = await encodePng(halves(32, 24), 72);
  const fields = { mode: "photo", output: "screen", width: "320", height: "240", units: "px", replace: "children", request: "", option: "small-group" };
  const post = (extra: Record<string, string>, file: Buffer | null = photo) => app.inject({ method: "POST", url: "/api/image-generator/images", ...photoForm({ ...fields, ...extra }, file) });
  try {
    // No answer, or any answer but "no": nothing is sent and nothing is stored.
    const unanswered = await post({});
    assert.equal(unanswered.statusCode, 400);
    assert.match(unanswered.json().error, /Does this image contain real children\?/);
    const yes = await post({ containsRealChildren: "yes" });
    assert.equal(yes.statusCode, 403);
    assert.equal(yes.json().error, REAL_CHILDREN_REFUSAL);
    for (const answer of ["NO", "true", "maybe", ""]) {
      assert.equal((await post({ containsRealChildren: answer })).statusCode, 400, answer);
    }
    assert.equal(openAi.calls.length, 0);
    assert.equal(store.rows.length, 0);

    // "No": the photo goes, with the request built the way the Info Sheets build theirs.
    const no = await post({ containsRealChildren: "no" });
    assert.equal(no.statusCode, 201);
    assert.equal(openAi.calls.length, 1);
    assert.match(openAi.calls[0].url, /\/v1\/images\/edits$/);
    const form = openAi.calls[0].form!;
    assert.equal((form.get("image") as Blob).size, photo.length);
    const prompt = String(form.get("prompt"));
    assert.equal(prompt, buildRegenerationPrompt({ option: "small-group", replace: "children" }));
    assert.match(prompt, /The adults in the photograph stay exactly as they are/);
    assert.match(prompt, /about half are Polynesian New Zealanders/);
    assert.doesNotMatch(prompt, /m[aā]ori/i);
    assert.equal(no.json().image.source, "photo");
    assert.equal(no.json().image.size, "320x240");
    assert.match(no.json().fragments.preview, /From a photo/);

    // Everyone is replaced unless "Children only" is chosen; a typed request has the word swapped.
    await post({ containsRealChildren: "no", replace: "people", request: "Three Māori children gardening" });
    const typed = String(openAi.calls[1].form!.get("prompt"));
    assert.match(typed, /None of the people in the original photograph may remain/);
    assert.match(typed, /Three Polynesian New Zealander children gardening/);
    assert.doesNotMatch(typed, /m[aā]ori/i);

    // "Replace children only" from the If left empty list: the adults stay, with or without a typed request.
    const before = openAi.calls.length;
    const only = await post({ containsRealChildren: "no", replace: "", option: "replace-children" });
    assert.equal(String(openAi.calls[before].form!.get("prompt")), buildRegenerationPrompt({ option: "same-children", replace: "children" }));
    assert.equal(only.json().image.prompt, "Replace children only");
    await post({ containsRealChildren: "no", replace: "", option: "replace-children", request: "Two children painting" });
    const kept = String(openAi.calls[before + 1].form!.get("prompt"));
    assert.match(kept, /Two children painting/);
    assert.match(kept, /The adults in the photograph stay exactly as they are/);
    await post({ containsRealChildren: "no", replace: "", option: "replace-people" });
    assert.equal(String(openAi.calls[before + 2].form!.get("prompt")), buildRegenerationPrompt({ option: "same-children", replace: "people" }));

    // A photo mode request with no photo, or a file that is not a photo, sends nothing.
    assert.equal((await post({ containsRealChildren: "no" }, null)).statusCode, 400);
    assert.equal((await post({ containsRealChildren: "no" }, Buffer.from("not a photo"))).statusCode, 400);
    assert.equal(openAi.calls.length, before + 3);

    // Kept as it is, more realistic: the ready-written request, nobody replaced. Still only on "no".
    assert.equal((await post({ option: "improve-realism" })).statusCode, 400);
    assert.equal((await post({ containsRealChildren: "yes", option: "upscale-2" })).statusCode, 403);
    assert.equal(openAi.calls.length, before + 3);
    const real = await post({ containsRealChildren: "no", replace: "", option: "improve-realism" });
    assert.equal(String(openAi.calls[before + 3].form!.get("prompt")), REALISM_PROMPT);
    assert.equal(real.json().image.prompt, "Keep the image as it is, improve realism");
    assert.equal(real.json().image.size, "320x240");
    // Upscale: the same picture at the photo's own size (320 x 240 here) times two or four, whatever Width and Height say.
    const big = await encodePng(halves(320, 240), 72);
    const twice = await post({ containsRealChildren: "no", replace: "", option: "upscale-2" }, big);
    assert.equal(twice.statusCode, 201);
    assert.equal(String(openAi.calls[before + 4].form!.get("prompt")), UPSCALE_PROMPT);
    assert.equal(openAi.calls[before + 4].form!.get("quality"), "high");
    assert.equal(twice.json().image.size, "640x480");
    assert.equal(twice.json().image.prompt, "Upscale ×2");
    assert.equal((await post({ containsRealChildren: "no", replace: "", option: "upscale-4" }, big)).json().image.size, "1280x960");
    // Too big to keep is refused before anything is sent.
    const huge = await post({ containsRealChildren: "no", replace: "", option: "upscale-4" }, await encodePng(halves(3000, 100), 72));
    assert.equal(huge.statusCode, 400);
    assert.equal(openAi.calls.length, before + 6);
    // A typed request comes first: these choices are only for when it is left empty.
    const asked = await post({ containsRealChildren: "no", replace: "", option: "upscale-4", request: "Two children painting" }, big);
    assert.equal(asked.json().image.size, "320x240");
    assert.match(String(openAi.calls[before + 6].form!.get("prompt")), /Two children painting/);

    // Remove: the ready-written request, nobody added or replaced. Still only on "no".
    const removing = openAi.calls.length;
    assert.equal((await post({ option: "remove-children" })).statusCode, 400);
    assert.equal((await post({ containsRealChildren: "yes", option: "remove-adults" })).statusCode, 403);
    assert.equal(openAi.calls.length, removing);
    const removals: Array<[string, string, string]> = [
      ["remove-people", REMOVE_PEOPLE_PROMPT, "Remove all people"],
      ["remove-children", REMOVE_CHILDREN_PROMPT, "Remove all children"],
      ["remove-adults", REMOVE_ADULTS_PROMPT, "Remove all adults"],
    ];
    for (const [option, ready, label] of removals) {
      const removed = await post({ containsRealChildren: "no", replace: "", option });
      assert.equal(removed.statusCode, 201);
      assert.equal(String(openAi.calls[openAi.calls.length - 1].form!.get("prompt")), ready);
      assert.equal(removed.json().image.prompt, label);
    }
    assert.equal(openAi.calls.length, removing + 3);
    // "(No Option)": the typed request is what is asked for; with nothing typed, nothing is sent.
    const blank = await post({ containsRealChildren: "no", replace: "", option: "none" });
    assert.equal(blank.statusCode, 400);
    assert.equal(blank.json().error, NO_PHOTO_REQUEST);
    assert.equal(openAi.calls.length, removing + 3);
    const own = await post({ containsRealChildren: "no", replace: "", option: "none", request: "Two children painting" });
    assert.equal(own.statusCode, 201);
    assert.equal(String(openAi.calls[removing + 3].form!.get("prompt")), buildRegenerationPrompt({ request: "Two children painting" }));
    assert.equal(own.json().image.prompt, "Two children painting");

    // No width or height: the picture takes the photo's own shape and size.
    const wide = await encodePng(halves(160, 80), 72);
    const shaped = await post({ containsRealChildren: "no", width: "", height: "" }, wide);
    assert.equal(shaped.statusCode, 201);
    assert.equal(shaped.json().image.size, "160x80");
    // One side given: the other follows the photo.
    assert.equal((await post({ containsRealChildren: "no", width: "400", height: "" }, wide)).json().image.size, "400x200");
    assert.deepEqual(photoSize(wide), { width: 160, height: 80 });

    // A batch is the same request once per photo, each with the group's answer and its
    // own name; the name is what the picture is saved as. Macrons survive the download.
    const batch = ["Māpua Kindergarten 1", "Māpua Kindergarten 2"];
    const calls = openAi.calls.length;
    for (const name of batch) {
      const made = await post({ containsRealChildren: "no", name }, wide);
      assert.equal(made.statusCode, 201);
      assert.equal(made.json().image.name, name);
    }
    assert.equal(openAi.calls.length, calls + batch.length);
    const second = store.rows[store.rows.length - 1];
    const download = await app.inject({ method: "GET", url: `/api/image-ai/images/${second.id}/file?download=1` });
    assert.equal(download.headers["content-disposition"], `attachment; filename="M_pua Kindergarten 2.png"; filename*=UTF-8''${encodeURIComponent("Māpua Kindergarten 2.png")}`);
    // A photo of a batch answered "yes" is refused like any other, and a name cannot carry a path.
    assert.equal((await post({ containsRealChildren: "yes", name: "Māpua Kindergarten 3" }, wide)).statusCode, 403);
    assert.equal((await post({ containsRealChildren: "no", name: "..\\..\\evil/name" }, wide)).json().image.name, ".. .. evil name");
    assert.equal(openAi.calls.length, calls + batch.length + 1);
  } finally {
    close();
  }

  // The generator's routes never upload a picture themselves: the photo goes
  // through the one regenerator, which checks the rule on the line before it
  // sends, and the route checks it first as well.
  const routes = source("../src/image-ai/generator-routes.ts");
  assert.doesNotMatch(routes, /\beditImage\b|images\/edits|api\.openai\.com/);
  assert.match(routes, /const upload = \{ aiGenerated: false \};[\s\S]{0,400}assertNoRealChildren\(upload, answer\);[\s\S]*await regenerate\(/);
  // An upload is never flagged. The one place a picture is treated as AI generated is "Use this",
  // and that picture is read from the store of the AI's own pictures, never from the request.
  assert.equal((routes.match(/aiGenerated: true/g) ?? []).length, 1);
  assert.match(routes, /const base = baseId == null \? null : await store\.get\(baseId\);\s*const bytes = base \? await readFile\(join\(rootDir, base\.storagePath\)\)[\s\S]{0,900}const image = \{ bytes, mimeType, aiGenerated: true \};[\s\S]{0,200}assertNoRealChildren\(image, undefined\);/);
  // Nothing but the image model's own output is ever stored there: an uploaded photo never is.
  const stores = ["routes", "generator-routes"].map((name) => source(`../src/image-ai/${name}.ts`)).join("\n");
  assert.equal((stores.match(/await storeAiImage\(/g) ?? []).length, 2);
  assert.match(source("../src/image-ai/routes.ts"), /const generated = await generateImage\([\s\S]{0,200}const image = await storeAiImage\(/);
  assert.doesNotMatch(routes, /storeAiImage\([^)]*photo\b/);
  const everything = ["routes", "generator-routes", "generator", "raster", "photo-slot"].map((name) => source(`../src/image-ai/${name}.ts`)).join("\n");
  assert.equal((everything.match(/\beditImage\(/g) ?? []).length, 1);
  assert.equal((source("../src/image-ai/openai.ts").match(/images\/edits/g) ?? []).length, 1);
});

test("without a key the generator answers 503, calls nothing, and the page says so", async () => {
  const { app, openAi, close } = await buildApp({});
  try {
    const response = await app.inject({ method: "POST", url: "/api/image-generator/images", payload: { prompt: "a kite", width: "50", height: "40", units: "mm" } });
    assert.equal(response.statusCode, 503);
    assert.equal(openAi.calls.length, 0);
    const page = await app.inject({ method: "GET", url: "/image-generator" });
    assert.equal(page.statusCode, 200);
    assert.match(page.body, /add OPENAI_API_KEY to the \.env file/);
    assert.doesNotMatch(page.body, /<form[^>]*data-image-generator-form/);
  } finally {
    close();
  }
});

test("the form is remembered, and templates are saved, replaced, listed and deleted", async () => {
  const { app, settings, close } = await buildApp();
  try {
    // First visit: the defaults, with nothing saved.
    const first = (await app.inject({ method: "GET", url: "/image-generator" })).body;
    assert.match(first, /name="units"><option value="px" selected>pixels<\/option>/);
    assert.match(first, /name="width"[^>]*value=""/);
    assert.doesNotMatch(first, /<optgroup label="Saved">/);

    // The form as it was left comes back the next time the page is opened.
    const left = { mode: "description", prompt: 'a "red" kite', style: "watercolour", output: "screen", width: "1080", height: "", units: "px", template: "screen-meta-square" };
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/settings", payload: left })).statusCode, 200);
    const again = (await app.inject({ method: "GET", url: "/image-generator" })).body;
    assert.match(again, /name="prompt"[^>]*>a &quot;red&quot; kite<\/textarea>/);
    assert.match(again, /<option value="watercolour" selected>Watercolour<\/option>/);
    assert.match(again, /<option value="screen" selected>Screen \(72 dpi\)<\/option>/);
    assert.match(again, /name="width"[^>]*value="1080"/);
    assert.match(again, /name="height"[^>]*value=""/);
    // Screen is chosen, so the ready-made sizes offered are the screen ones.
    assert.match(again, /<optgroup label="Screen sizes">[\s\S]*<option value="screen-meta-square" selected>Meta advert: square \(1080 × 1080\)<\/option>/);
    assert.doesNotMatch(again, /<optgroup label="Print sizes">|value="print-a4-portrait"/);

    // Save a template, then save again under the same name: it is replaced, not doubled.
    const saved = await app.inject({ method: "POST", url: "/api/image-generator/templates", payload: { name: "  Newsletter   header ", settings: left } });
    assert.equal(saved.statusCode, 200);
    assert.equal(saved.json().templates.length, 1);
    assert.equal(saved.json().templates[0].name, "Newsletter header");
    assert.equal(saved.json().templates[0].settings.template, String(saved.json().id));
    const replaced = await app.inject({ method: "POST", url: "/api/image-generator/templates", payload: { name: "Newsletter header", settings: { ...left, prompt: "a blue kite" } } });
    assert.equal(replaced.json().templates.length, 1);
    assert.equal(replaced.json().templates[0].settings.prompt, "a blue kite");
    assert.equal((await app.inject({ method: "POST", url: "/api/image-generator/templates", payload: { name: "  ", settings: left } })).statusCode, 400);

    const listed = (await app.inject({ method: "GET", url: "/image-generator" })).body;
    assert.match(listed, /<optgroup label="Saved"><option value="1">Newsletter header<\/option><\/optgroup>/);

    // Deleting it; a remembered form that named it falls back to None.
    await app.inject({ method: "POST", url: "/api/image-generator/settings", payload: { ...left, template: "1" } });
    const removed = await app.inject({ method: "POST", url: "/api/image-generator/templates/1/delete" });
    assert.deepEqual(removed.json().templates, []);
    assert.equal(settings.templates.length, 0);
    assert.match((await app.inject({ method: "GET", url: "/image-generator" })).body, /name="template"><option value="" selected>None<\/option>/);
  } finally {
    close();
  }
});

// ---- The page -------------------------------------------------------------------

test("page: prompt, style, resolution and photo controls, the question, and no explainer paragraphs", () => {
  const image = { id: 3, prompt: "a <red> kite", source: "typed", style: "photo", size: "3508x2480", dpi: 300, name: "", groupId: "", mimeType: "image/png", sizeBytes: 13_000_000, createdAt: new Date("2026-11-25T01:05:00Z") };
  const html = renderImageGeneratorAppShell({ images: [image], isConfigured: true });
  for (const id of ["image-generator-generate", "image-generator-images", "image-generator-preview"]) {
    assert.match(html, new RegExp(`data-panel-id="${id}"`));
  }
  assert.match(html, /<title>Marketing Helper - Image Generator<\/title>/);
  assert.match(html, /href="\/image-generator" aria-label="Image Generator" title="Image Generator" aria-current="page"/);
  assert.match(html, /<script>[\s\S]*localStorage/); // the theme script is in the head

  // Photo real, print and pixels are what the form starts with; width and height are empty and optional.
  assert.match(html, /name="style"><option value="photo" selected>Photo real<\/option>/);
  assert.match(html, /name="output"><option value="print" selected>Print \(300 dpi\)<\/option><option value="screen">Screen \(72 dpi\)<\/option>/);
  assert.match(html, /<input class="form-control" type="number" name="width" min="0" step="any" value="" \/>/);
  assert.match(html, /<input class="form-control" type="number" name="height" min="0" step="any" value="" \/>/);
  assert.match(html, /name="units"><option value="px" selected>pixels<\/option>/);
  assert.match(html, /<textarea class="form-control" name="prompt"/);
  // The 3 Images and Transparent background ticks sit together beside the description's label, both off to start with.
  assert.match(
    html,
    /<label for="image-generator-prompt">Describe the picture<\/label>\s*<div[^>]*>\s*<label[^>]*><input type="checkbox" name="three" value="1" \/><span>3 Images<\/span><\/label>\s*<label[^>]*><input type="checkbox" name="transparent" value="1" \/><span>Transparent background<\/span><\/label>/,
  );
  assert.doesNotMatch(html, /name="count"/);
  assert.match(renderImageGeneratorAppShell({ images: [], isConfigured: true, settings: { ...IMAGE_GENERATOR_DEFAULTS, three: "1" } }), /name="three" value="1" checked \/>/);
  assert.match(renderImageGeneratorAppShell({ images: [], isConfigured: true, settings: { ...IMAGE_GENERATOR_DEFAULTS, transparent: "1" } }), /name="transparent" value="1" checked \/>/);

  // Template sits with Resolution (the user swapped Style and Resolution on 2026-11-25; Style is with the size):
  // None first, then the ready-made sizes for the Resolution chosen.
  assert.match(html, /name="style">[\s\S]{0,1200}<span>Width<\/span>/);
  assert.match(html, /name="output">[\s\S]{0,300}<span>Template<\/span><select class="form-control" name="template"><option value="" selected>None<\/option><optgroup label="Print sizes">/);
  assert.match(html, /<option value="print-a4-portrait">A4 portrait \(210 × 297 mm\)<\/option>/);
  assert.doesNotMatch(html, /<option value="screen-meta-square"/);
  assert.match(html, /data-image-generator-template-save>/);
  assert.match(html, /data-image-generator-template-delete disabled>/);
  // Changing the units converts a width and height that are set; None resets the form.
  assert.match(html, /if \(event\.target === field\("units"\)\) convertUnits\(\);/);
  assert.match(html, /clearPhoto\(\);\s*apply\(DEFAULTS\);/);
  // A template's name cannot break out of the page's script.
  const named = renderImageGeneratorAppShell({ images: [], isConfigured: true, templates: [{ id: 1, name: "</script><b>", settings: { ...IMAGE_GENERATOR_DEFAULTS, template: "1" } }] });
  assert.doesNotMatch(named, /"name":"<\/script>/);
  assert.match(named, /<option value="1">&lt;\/script&gt;&lt;b&gt;<\/option>/);

  // There is no Make list and no Replace list (the user, 2026-11-25). A photo is uploaded with the
  // button or dropped on the form, and shown as a thumbnail; who is replaced is in If left empty.
  assert.doesNotMatch(html, /name="mode"|name="replace"|<span>Make<\/span>|<span>Replace<\/span>/);
  assert.match(html, /data-image-generator-choose><i class="bi bi-upload" aria-hidden="true"><\/i>Upload an image<\/button>\s*<div[^>]*data-image-generator-thumbs><\/div>\s*<button[^>]*data-image-generator-photo-clear hidden>/);
  assert.doesNotMatch(html, /data-image-generator-file-name/);
  assert.match(html, /document\.addEventListener\("drop", function\(event\) \{[\s\S]{0,300}if \(overForm\(event\)\) takePhotos\(event\.dataTransfer\.files\);/);
  assert.match(html, /file\.type === "image\/jpeg" \|\| file\.type === "image\/png"/);
  assert.match(html, /var mode = chosenPhotos\(\)\.length \? "photo" : "description";/);
  assert.match(html, /data-image-generator-mode="description">/);
  assert.match(html, /data-image-generator-mode="photo" hidden>/);
  assert.match(
    html,
    /<span>If no Prompt Above then use this option instead<\/span><select class="form-control" name="option"><option value="none">\(No Option\)<\/option><option value="same-children" selected>[\s\S]*<option value="with-teacher">Children with a teacher<\/option><option value="replace-people">Replace all people<\/option><option value="replace-children">Replace children only<\/option><option value="remove-people">Remove all people<\/option><option value="remove-children">Remove all children<\/option><option value="remove-adults">Remove all adults<\/option><option value="improve-realism">Keep the image as it is, improve realism<\/option><option value="upscale-2">Upscale ×2<\/option><option value="upscale-4">Upscale ×4<\/option><\/select>/,
  );
  assert.ok(html.includes(REAL_CHILDREN_QUESTION));
  assert.match(html, /data-image-generator-real-children="yes">Yes</);
  assert.match(html, /data-image-generator-real-children="no">No</);
  // "Yes" stops in the browser before anything is posted; only "no" is ever posted with a photo.
  assert.match(html, /!== "no"\) \{ window\.alert\(photos\.length > 1 \? GROUP_REFUSAL : REFUSAL\); return; \}\s*sendPhotos\(photos\);/);
  assert.equal((html.match(/sendPhotos\(/g) ?? []).length, 2); // defined once, called once: after the answer
  assert.match(html, /fields\.containsRealChildren = "no";/);
  assert.doesNotMatch(html, /containsRealChildren = (?!"no")/);

  // A batch: several photos can be chosen, the question is asked once for the group, and
  // the pictures are named from a common file name or a centre.
  assert.match(html, /<input type="file" accept="image\/jpeg,image\/png" multiple data-image-generator-file hidden \/>/);
  assert.ok(html.includes(REAL_CHILDREN_GROUP_QUESTION));
  assert.match(html, /textContent = chosenPhotos\(\)\.length > 1 \? GROUP_QUESTION : QUESTION;/);
  assert.match(html, /<span>File name<\/span><input class="form-control" type="text" name="fileName"/);
  const withCentres = renderImageGeneratorAppShell({ images: [{ ...image, id: 4, source: "photo", name: "Avenues Kindergarten 2" }], isConfigured: true, centres: ["Avenues Kindergarten", "Brookfield Kindergarten"] });
  assert.match(withCentres, /<span>Centre<\/span><select class="form-control" name="centre"><option value="" selected>None<\/option><option value="Avenues Kindergarten">Avenues Kindergarten<\/option>/);
  // A named picture shows its name and downloads under it.
  assert.match(withCentres, /<strong class="text-small text-strong">Avenues Kindergarten 2<\/strong>/);
  assert.match(withCentres, /data-filename="Avenues Kindergarten 2\.png"/);

  // "Use this" (was "Use again"): the next Generate starts from that picture, shown under the description.
  assert.match(html, /<button type="button" class="button-sm" data-image-generator-use="3" data-size="3508x2480"><i class="bi bi-arrow-repeat" aria-hidden="true"><\/i>Use this<\/button>/);
  assert.doesNotMatch(html, /Use again/);
  assert.match(html, /data-image-generator-base hidden>[\s\S]{0,300}Starting from this picture[\s\S]{0,200}data-image-generator-base-clear/);
  assert.match(html, /if \(baseId\) payload\.baseId = baseId;/);
  assert.match(html, /a &lt;red&gt; kite/);
  assert.match(html, /3508 × 2480 px · 297 × 210 mm at 300 dpi · Photo real · 12\.4 MB/);
  assert.match(html, /data-image-generator-download="\/api\/image-ai\/images\/3\/file\?download=1" data-filename="image-3\.png"/);

  const fragments = renderImageGeneratorFragments({ images: [image], isConfigured: true });
  for (const part of Object.values(fragments)) assert.doesNotMatch(part, /<p(\s|>)/);
  assert.match(renderImageGeneratorFragments({ images: [], isConfigured: true }).gallery, /No pictures yet\./);
});

test("landing: Image Generator takes Communications' big button; Communications is a small button below", () => {
  const html = renderLandingPage({});
  const buttons = html.slice(html.indexOf("landing__buttons"), html.indexOf("landing__tiles"));
  assert.deepEqual([...buttons.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), ["/app", "/tasks", "/one-pager", "/image-generator", "/jd", "/budget"]);
  assert.match(buttons, /landing-button__label[^"]*">Image Generator<\/span>/);
  assert.doesNotMatch(buttons, /Communications/);
  const tiles = html.slice(html.indexOf("landing__tiles"));
  assert.match(tiles, /landing-tile--link" href="\/comms">\s*<span>Communications<\/span>/);
});
