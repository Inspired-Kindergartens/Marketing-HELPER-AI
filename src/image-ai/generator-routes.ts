// Image Generator: the page and the routes behind it.
//
//   GET  /image-generator                          the page
//   POST /api/image-generator/images               make a picture and keep it
//   GET  /api/image-generator/fragments            the Images panel and the preview (?selected=<id>)
//   POST /api/image-generator/settings             remember the form as it stands, for next time
//   POST /api/image-generator/templates            { name, settings }: save a template (a name already there is replaced)
//   POST /api/image-generator/templates/:id/delete remove a template
//
// A picture is made one of two ways:
//   - from a description (JSON { prompt, style, output, width, height, units }):
//     only words go to OpenAI;
//   - from an uploaded photo (a multipart form with the photo as a file, plus
//     containsRealChildren, request, option and the same size fields; option is
//     a PHOTO_REQUEST_OPTIONS key, which also says who is replaced):
//     the photo itself goes to OpenAI, so the rule in photo-slot.ts applies. The
//     user is asked "Does this image contain real children?" and the photo is
//     sent only on "no". An upload is never flagged AI generated, so the
//     question is never skipped here.
//
// "Use this" on a picture in Images adds { baseId } to the description request:
// the new picture is drawn from that picture and the description. The picture
// goes to OpenAI, through the same regenerator and the same check; it passes
// without the question because every stored picture is one the AI made.
//
// A batch is several photos chosen together. The page asks the question once
// for the group ("Do any of these images contain real children?"), and on
// "no" posts the photos here one at a time, each with that answer and its own
// `name` (the common file name and a number). On "yes" it posts none of them.
// Every photo still passes the check here before it is sent.
//
// The pictures are kept where the plain API keeps its own (the AiImage rows
// and uploads/ai-images), so /api/image-ai/images/... serves and deletes them.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type {} from "@fastify/multipart";

import type { AiImageStore } from "../storage/ai-image-store.js";
import type { ImageGeneratorSettingsStore } from "../storage/image-generator-store.js";
import { renderImageGeneratorAppShell, renderImageGeneratorFragments, type ImageGeneratorPageData, type ImageGeneratorTemplate } from "../ui/image-generator-app-shell.js";
import { getImageAiConfig, readImageAiConfigStatus, type ImageAiEnv } from "./config.js";
import {
  IMAGE_GENERATOR_DEFAULTS,
  IMAGE_SIZE_PRESETS,
  IMAGE_GENERATOR_TEMPLATE_NAME_MAX,
  IMAGE_GENERATOR_TEXT_MAX,
  buildFromPicturePrompt,
  buildStyledPrompt,
  cleanImageFileName,
  cleanImageGeneratorSettings,
  cropGuidance,
  findImageStyle,
  finishImage,
  planImage,
  type ImagePlan,
} from "./generator.js";
import { ImageAiError, generateImage, parseImageOptions, type FetchLike } from "./openai.js";
import { AI_IMAGES_NOT_SET_UP, NO_PHOTO_REQUEST, NO_PHOTO_REQUEST_OPTION, assertNoRealChildren, createSlotImageRegenerator, photoRequestChoice } from "./photo-slot.js";
import { photoSize } from "./raster.js";
import { aiImageJson, storeAiImage } from "./routes.js";

const GALLERY_LIMIT = 60;

export type ImageGeneratorRouteOptions = {
  env: ImageAiEnv;
  store: AiImageStore;
  // The saved templates and the form as it was last left.
  settings: ImageGeneratorSettingsStore;
  // The kindergartens' names, for the Centre list a batch can be named from.
  centres?: () => Promise<string[]>;
  // The folder storagePath is relative to (the project folder).
  rootDir?: string;
  fetchImpl?: FetchLike;
};

type Input = { fields: Record<string, string>; photo: Buffer | null };

// JPEG or PNG by its first bytes, whatever the upload called itself.
function sniffPhoto(bytes: Buffer): "image/jpeg" | "image/png" | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

async function readInput(request: FastifyRequest): Promise<Input> {
  const fields: Record<string, string> = {};
  let photo: Buffer | null = null;

  if (request.isMultipart()) {
    for await (const part of request.parts()) {
      if (part.type === "file") photo ??= await part.toBuffer();
      else fields[part.fieldname] = String(part.value ?? "");
    }
    return { fields, photo };
  }

  const body = request.body;
  if (body && typeof body === "object") {
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
      if (value != null) fields[key] = String(value);
    }
  }
  return { fields, photo };
}

function parseId(value: unknown): number | null {
  const id = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function registerImageGeneratorRoutes(app: FastifyInstance, options: ImageGeneratorRouteOptions): void {
  const { env, store, settings } = options;
  const rootDir = options.rootDir ?? process.cwd();
  const fetchImpl = options.fetchImpl ?? fetch;
  const status = readImageAiConfigStatus(env);
  // The one function that can upload a photo; it checks the rule itself.
  const regenerate = createSlotImageRegenerator(env, fetchImpl);

  async function readTemplates(): Promise<ImageGeneratorTemplate[]> {
    return (await settings.listTemplates()).map((template) => ({
      id: template.id,
      name: template.name,
      settings: { ...cleanImageGeneratorSettings(template.settings), template: String(template.id) },
    }));
  }

  async function pageData(selectedId: number | null): Promise<ImageGeneratorPageData> {
    return { images: await store.list(GALLERY_LIMIT), isConfigured: status.isConfigured, selectedId };
  }

  function fail(reply: FastifyReply, error: unknown) {
    if (error instanceof ImageAiError) {
      return reply.code(error.statusCode).send({ ok: false, error: error.message });
    }
    throw error;
  }

  app.get("/image-generator", async (_request, reply) => {
    const templates = await readTemplates();
    const last = cleanImageGeneratorSettings((await settings.readLast()) ?? IMAGE_GENERATOR_DEFAULTS);
    // A template that has since been deleted is no longer the chosen one.
    const known = [...templates.map((template) => String(template.id)), ...IMAGE_SIZE_PRESETS.filter((preset) => preset.output === last.output).map((preset) => preset.key)];
    if (!known.includes(last.template)) last.template = "";
    reply.type("text/html; charset=utf-8");
    // The Centre list fails soft: without it a batch is named by typing.
    const centres = options.centres ? await options.centres().catch(() => []) : [];
    return renderImageGeneratorAppShell({ ...(await pageData(null)), settings: last, templates, centres });
  });

  app.get<{ Querystring: { selected?: string } }>("/api/image-generator/fragments", async (request) => ({
    ok: true,
    fragments: renderImageGeneratorFragments(await pageData(parseId(request.query?.selected))),
  }));

  app.post<{ Body: unknown }>("/api/image-generator/settings", async (request) => {
    await settings.saveLast(cleanImageGeneratorSettings(request.body));
    return { ok: true };
  });

  app.post<{ Body: { name?: unknown; settings?: unknown } }>("/api/image-generator/templates", async (request, reply) => {
    const name = String(request.body?.name ?? "").replace(/\s+/g, " ").trim().slice(0, IMAGE_GENERATOR_TEMPLATE_NAME_MAX);
    if (!name) return reply.code(400).send({ ok: false, error: "Give the template a name." });
    const saved = await settings.saveTemplate(name, { ...cleanImageGeneratorSettings(request.body?.settings), template: "" });
    return { ok: true, id: saved.id, templates: await readTemplates() };
  });

  app.post<{ Params: { id: string } }>("/api/image-generator/templates/:id/delete", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id == null) return reply.code(400).send({ ok: false, error: "Valid template id is required." });
    await settings.deleteTemplate(id);
    return { ok: true, templates: await readTemplates() };
  });

  app.post("/api/image-generator/images", async (request, reply) => {
    if (!status.isConfigured || !regenerate) {
      return reply.code(503).send({ ok: false, error: AI_IMAGES_NOT_SET_UP, missingKeys: status.missingKeys });
    }
    const config = getImageAiConfig(env);

    try {
      const { fields, photo } = await readInput(request);

      if (photo != null || fields.mode === "photo") {
        // An upload always starts unflagged: nothing here can skip the question.
        const upload = { aiGenerated: false };
        const answer = fields.containsRealChildren;
        // Checked here before the photo is looked at or handed over, and
        // again by the regenerator itself, the only code that can send it.
        assertNoRealChildren(upload, answer);

        const mimeType = photo ? sniffPhoto(photo) : null;
        const size = photo ? photoSize(photo) : null;
        if (!photo || !mimeType || !size) throw new ImageAiError("Choose a JPEG or PNG photo first.", 400);
        const requestText = (fields.request ?? "").trim().slice(0, IMAGE_GENERATOR_TEXT_MAX);
        // "(No Option)" with nothing typed: there is nothing to ask for.
        if (!requestText && fields.option === NO_PHOTO_REQUEST_OPTION.key) throw new ImageAiError(NO_PHOTO_REQUEST, 400);
        // The "If no Prompt Above then use this option instead" choice: a
        // ready-made request, who is replaced or removed, or the picture kept
        // as it is (more realistic, or upscaled). The remove and
        // keep-as-it-is choices apply only when nothing is typed.
        const choice = photoRequestChoice(fields.option, fields.replace);
        const scale = requestText ? null : choice.scale;
        // Upscale: the photo's own size, times two or four, whatever Width and
        // Height say. Otherwise a size left empty follows the photo's own shape.
        const plan = scale ? planImage({ output: fields.output, units: "px", width: size.width * scale, height: size.height * scale }) : planImage(fields, size);

        const redrawn = await regenerate({
          image: { bytes: photo, mimeType, ...upload },
          containsRealChildren: answer,
          request: requestText,
          option: choice.option,
          replace: choice.replace,
          ...(scale ? { upscale: true } : !requestText && choice.prompt ? { prompt: choice.prompt } : {}),
          size: plan.generationSize,
          // An upscale is drawn at the regenerator's own higher quality.
          quality: scale ? undefined : plan.quality,
          format: "png",
        });
        app.log.info({ containsRealChildren: answer, replace: choice.replace }, "Image Generator photo sent for regeneration");
        // `name` is what the picture is saved as: in a batch, the common file name and its number.
        return await keep(reply, [redrawn.bytes], plan, { prompt: requestText || choice.label, source: "photo", style: "", name: cleanImageFileName(fields.name) }, config.imageModel);
      }

      const prompt = (fields.prompt ?? "").trim();
      if (prompt.length > IMAGE_GENERATOR_TEXT_MAX) {
        throw new ImageAiError(`Keep the description under ${IMAGE_GENERATOR_TEXT_MAX} characters.`, 400);
      }
      const baseGiven = (fields.baseId ?? "").trim() !== "";
      // No description is only allowed with a picture from Images and a
      // choice from the list to apply to it.
      if (!prompt && (!baseGiven || fields.option == null)) throw new ImageAiError("Describe the image you want.", 400);
      const style = findImageStyle(fields.style);
      const transparent = fields.transparent === "1";
      const count = fields.three === "1" ? 3 : 1;

      // "Use this": a new version drawn from a picture already in Images.
      if (baseGiven) {
        const baseId = parseId(fields.baseId);
        const base = baseId == null ? null : await store.get(baseId);
        const bytes = base ? await readFile(join(rootDir, base.storagePath)).catch(() => null) : null;
        const mimeType = bytes ? sniffPhoto(bytes) : null;
        const size = bytes ? photoSize(bytes) : null;
        if (!base || !bytes || !mimeType || !size) throw new ImageAiError("That picture is no longer here to start from. Choose another, or clear it.", 404);
        // Every picture in Images came from the image model (storeAiImage is
        // only ever given the model's own output; an uploaded photo is never
        // stored), so any children in it are not real and the question is
        // skipped, as it is for an AI generated picture on the Info Sheets.
        const image = { bytes, mimeType, aiGenerated: true };
        // Still checked here and again by the regenerator, the only code that can send a picture.
        assertNoRealChildren(image, undefined);

        // No description: the choice from the list is applied to the picture,
        // the same way it is to an uploaded photo (the user, 2026-12-10).
        if (!prompt) {
          if (fields.option === NO_PHOTO_REQUEST_OPTION.key) throw new ImageAiError(NO_PHOTO_REQUEST, 400);
          const choice = photoRequestChoice(fields.option, fields.replace);
          const scale = choice.scale;
          const chosenPlan = scale ? planImage({ output: fields.output, units: "px", width: size.width * scale, height: size.height * scale }) : planImage(fields, size);
          const asked = {
            image,
            containsRealChildren: undefined,
            option: choice.option,
            replace: choice.replace,
            ...(scale ? { upscale: true } : choice.prompt ? { prompt: choice.prompt } : {}),
            size: chosenPlan.generationSize,
            quality: scale ? undefined : chosenPlan.quality,
            format: "png",
          };
          // An upscale is the same picture, so one is enough.
          const wanted = scale ? 1 : count;
          const changed = await Promise.allSettled(Array.from({ length: wanted }, () => regenerate(asked)));
          const results = changed.flatMap((result) => (result.status === "fulfilled" ? [result.value.bytes] : []));
          if (results.length === 0) throw (changed[0] as PromiseRejectedResult).reason;
          return await keep(reply, results, chosenPlan, { prompt: choice.label, source: "image", style: "", name: "" }, config.imageModel, wanted - results.length);
        }

        // A size left empty follows the picture's own shape.
        const plan = planImage(fields, size);
        const request = {
          image,
          containsRealChildren: undefined,
          prompt: [buildFromPicturePrompt(prompt, style.key, transparent), cropGuidance(plan)].filter(Boolean).join("\n\n"),
          size: plan.generationSize,
          quality: plan.quality,
          format: "png",
          background: transparent ? "transparent" : "auto",
        };
        const redrawn = await Promise.allSettled(Array.from({ length: count }, () => regenerate(request)));
        const versions = redrawn.flatMap((result) => (result.status === "fulfilled" ? [result.value.bytes] : []));
        if (versions.length === 0) throw (redrawn[0] as PromiseRejectedResult).reason;
        return await keep(reply, versions, plan, { prompt, source: "image", style: style.key, name: "" }, config.imageModel, count - versions.length);
      }

      // A size left empty is left to the image model.
      const plan = planImage(fields);
      // The "Transparent background" tick asks for a see-through background; PNG keeps it.
      // The words say so too: the model draws a background the words name.
      const imageOptions = parseImageOptions({
        // A strip longer than the model draws is cut from a 3:1 picture: the words say where to keep things.
        prompt: [buildStyledPrompt(prompt, style.key, transparent), cropGuidance(plan)].filter(Boolean).join("\n\n"),
        size: plan.generationSize,
        quality: plan.quality,
        format: "png",
        background: transparent ? "transparent" : "auto",
      });
      // Only these words go to OpenAI. The "3 Images" tick asks for the same
      // words three times at once: three different pictures to choose
      // between. One that fails does not lose the others.
      const drawn = await Promise.allSettled(Array.from({ length: count }, () => generateImage(config, imageOptions, fetchImpl)));
      const pictures = drawn.flatMap((result) => (result.status === "fulfilled" ? [result.value.bytes] : []));
      if (pictures.length === 0) throw (drawn[0] as PromiseRejectedResult).reason;
      return await keep(reply, pictures, plan, { prompt, source: "typed", style: style.key, name: "" }, config.imageModel, count - pictures.length);
    } catch (error) {
      return fail(reply, error);
    }
  });

  // Brings each of the model's pictures to the planned pixels and dpi, stores
  // them (as one set when there is more than one), and answers with the
  // Images panel and the preview showing them.
  async function keep(
    reply: FastifyReply,
    pictures: Buffer[],
    plan: ImagePlan,
    details: { prompt: string; source: string; style: string; name: string },
    model: string,
    failed = 0,
  ) {
    const groupId = pictures.length > 1 ? randomUUID() : "";
    const images = [];
    let resampled = false;
    for (const bytes of pictures) {
      const finished = await finishImage(bytes, plan);
      resampled ||= finished.resampled;
      images.push(
        await storeAiImage(
          rootDir,
          store,
          { ...details, groupId, model, size: `${finished.width}x${finished.height}`, quality: plan.quality, dpi: plan.dpi, mimeType: "image/png" },
          finished.bytes,
          finished.thumbnail,
        ),
      );
    }
    const image = images[0];
    return reply.code(201).send({
      ok: true,
      image: aiImageJson(image),
      // Every picture made, and how many of those asked for could not be.
      images: images.map(aiImageJson),
      failed,
      generatedSize: plan.generationSize,
      resampled,
      fragments: renderImageGeneratorFragments(await pageData(image.id)),
    });
  }
}
