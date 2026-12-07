// AI images: the backend any page can plug in to. JSON in and out, no HTML.
//
//   GET  /api/image-ai/status              is it set up, and what it accepts
//   POST /api/image-ai/transcribe          a recording -> { text }
//   POST /api/image-ai/images              typed words or a recording -> a stored image
//   GET  /api/image-ai/images              the stored images, newest first
//   GET  /api/image-ai/images/:id          one image's details
//   GET  /api/image-ai/images/:id/file     the picture (?download=1 to save it)
//   GET  /api/image-ai/images/:id/thumbnail  its small copy, or the picture when it has none
//   POST /api/image-ai/images/:id/delete   remove it
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type {} from "@fastify/multipart";

import type { AiImageInput, AiImageRecord, AiImageStore } from "../storage/ai-image-store.js";
import { getImageAiConfig, readImageAiConfigStatus, type ImageAiEnv } from "./config.js";
import {
  AUDIO_EXTENSIONS,
  IMAGE_BACKGROUNDS,
  IMAGE_DEFAULT_SIZE,
  IMAGE_FORMATS,
  IMAGE_PROMPT_MAX_LENGTH,
  IMAGE_QUALITIES,
  ImageAiError,
  generateImage,
  parseImageOptions,
  transcribeAudio,
  type AudioUpload,
  type FetchLike,
} from "./openai.js";

export const AI_IMAGE_DIR = join("uploads", "ai-images");
const LIST_DEFAULT = 50;
const LIST_MAX = 200;

export type ImageAiRouteOptions = {
  env: ImageAiEnv;
  store: AiImageStore;
  // The folder storagePath is relative to (the project folder).
  rootDir?: string;
  fetchImpl?: FetchLike;
};

type Input = { fields: Record<string, string>; audio: AudioUpload | null };

function parseId(value: unknown): number | null {
  const id = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// A page may post JSON, a plain form, or multipart with a recording in it.
async function readInput(request: FastifyRequest): Promise<Input> {
  const fields: Record<string, string> = {};
  let audio: AudioUpload | null = null;

  if (request.isMultipart()) {
    for await (const part of request.parts()) {
      if (part.type === "file") {
        const bytes = await part.toBuffer();
        audio ??= { bytes, filename: part.filename || "", mimeType: part.mimetype || "" };
      } else {
        fields[part.fieldname] = String(part.value ?? "");
      }
    }
    return { fields, audio };
  }

  const body = request.body;
  if (body && typeof body === "object") {
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
      if (value != null) fields[key] = String(value);
    }
  }
  return { fields, audio };
}

export function aiImageJson(image: AiImageRecord) {
  return {
    id: image.id,
    prompt: image.prompt,
    source: image.source,
    model: image.model,
    size: image.size,
    quality: image.quality,
    style: image.style,
    dpi: image.dpi,
    name: image.name,
    groupId: image.groupId,
    mimeType: image.mimeType,
    sizeBytes: image.sizeBytes,
    createdAt: image.createdAt.toISOString(),
    url: `/api/image-ai/images/${image.id}/file`,
    thumbnailUrl: `/api/image-ai/images/${image.id}/thumbnail`,
    downloadUrl: `/api/image-ai/images/${image.id}/file?download=1`,
  };
}

function extensionOf(mimeType: string): string {
  return mimeType === "image/jpeg" ? "jpg" : mimeType === "image/webp" ? "webp" : "png";
}

// Where a picture's small copy is kept, when it has one: beside the picture.
function thumbnailPathOf(storagePath: string): string {
  return `${storagePath}.thumb.png`;
}

// Keeps a picture: the file (and its small copy, when given) under
// uploads/ai-images, then its row. A failed row insert removes the files again.
export async function storeAiImage(
  rootDir: string,
  store: AiImageStore,
  details: Omit<AiImageInput, "storedName" | "storagePath" | "sizeBytes">,
  bytes: Buffer,
  thumbnail?: Buffer,
): Promise<AiImageRecord> {
  const storedName = `${randomUUID()}.${extensionOf(details.mimeType)}`;
  const storagePath = join(AI_IMAGE_DIR, storedName);
  const absolutePath = join(rootDir, storagePath);
  await mkdir(join(rootDir, AI_IMAGE_DIR), { recursive: true });
  await writeFile(absolutePath, bytes, { flag: "wx" });

  try {
    if (thumbnail) await writeFile(join(rootDir, thumbnailPathOf(storagePath)), thumbnail);
    return await store.create({ ...details, storedName, storagePath, sizeBytes: bytes.length });
  } catch (error) {
    await unlink(absolutePath).catch(() => undefined);
    await unlink(join(rootDir, thumbnailPathOf(storagePath))).catch(() => undefined);
    throw error;
  }
}

// Removes a picture's row, its file and its small copy. True when there was one.
export async function deleteAiImage(rootDir: string, store: AiImageStore, id: number): Promise<boolean> {
  const image = await store.delete(id);
  if (!image) return false;
  for (const path of [image.storagePath, thumbnailPathOf(image.storagePath)]) {
    await unlink(join(rootDir, path)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
  return true;
}

export function registerImageAiRoutes(app: FastifyInstance, options: ImageAiRouteOptions): void {
  const { env, store } = options;
  const rootDir = options.rootDir ?? process.cwd();
  const fetchImpl = options.fetchImpl ?? fetch;
  const status = readImageAiConfigStatus(env);

  function fail(reply: FastifyReply, error: unknown) {
    if (error instanceof ImageAiError) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    throw error;
  }

  // Null (and a 503 already sent) when the OpenAI key is not in .env yet.
  function configOr503(reply: FastifyReply) {
    if (status.isConfigured) return getImageAiConfig(env);
    reply.code(503).send({
      error: "AI images are not set up yet: add OPENAI_API_KEY to the .env file and restart the app.",
      missingKeys: status.missingKeys,
    });
    return null;
  }

  app.get("/api/image-ai/status", async () => ({
    isConfigured: status.isConfigured,
    missingKeys: status.missingKeys,
    imageModel: status.imageModel,
    transcribeModel: status.transcribeModel,
    promptMaxLength: IMAGE_PROMPT_MAX_LENGTH,
    defaultSize: IMAGE_DEFAULT_SIZE,
    qualities: IMAGE_QUALITIES,
    formats: IMAGE_FORMATS,
    backgrounds: IMAGE_BACKGROUNDS,
    audioTypes: AUDIO_EXTENSIONS,
  }));

  // Speech to text only, for a page that shows the words before making the image.
  app.post("/api/image-ai/transcribe", async (request, reply) => {
    const config = configOr503(reply);
    if (!config) return reply;

    try {
      const { audio } = await readInput(request);
      if (!audio) throw new ImageAiError("Send the recording as a file in a multipart form.", 400);
      const text = await transcribeAudio(config, audio, fetchImpl);
      if (!text) throw new ImageAiError("No speech was heard in the recording.", 422);
      return { text };
    } catch (error) {
      return fail(reply, error);
    }
  });

  // Typed: { prompt }. Spoken: a multipart form with the recording; its words
  // become the prompt (after any typed prompt sent with it).
  app.post("/api/image-ai/images", async (request, reply) => {
    const config = configOr503(reply);
    if (!config) return reply;

    try {
      const { fields, audio } = await readInput(request);
      let transcript: string | null = null;
      if (audio) {
        transcript = await transcribeAudio(config, audio, fetchImpl);
        if (!transcript) throw new ImageAiError("No speech was heard in the recording.", 422);
      }

      const typed = (fields.prompt ?? "").trim();
      const imageOptions = parseImageOptions({ ...fields, prompt: [typed, transcript].filter(Boolean).join("\n") });
      const generated = await generateImage(config, imageOptions, fetchImpl);

      const image = await storeAiImage(
        rootDir,
        store,
        {
          prompt: imageOptions.prompt,
          source: transcript ? "spoken" : "typed",
          model: config.imageModel,
          size: imageOptions.size,
          quality: imageOptions.quality,
          style: "",
          dpi: 0,
          name: "",
          groupId: "",
          mimeType: generated.mimeType,
        },
        generated.bytes,
      );
      return reply.code(201).send({ image: aiImageJson(image), transcript });
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.get<{ Querystring: { limit?: string } }>("/api/image-ai/images", async (request) => {
    const limit = Math.min(parseId(request.query?.limit) ?? LIST_DEFAULT, LIST_MAX);
    return { images: (await store.list(limit)).map(aiImageJson) };
  });

  app.get<{ Params: { id: string } }>("/api/image-ai/images/:id", async (request, reply) => {
    const id = parseId(request.params.id);
    const image = id == null ? null : await store.get(id);
    if (!image) return reply.code(404).send({ error: "Image not found." });
    return { image: aiImageJson(image) };
  });

  // The small copy the Image Generator keeps for its Images panel; a picture
  // without one (made through the plain API) answers with the picture itself.
  app.get<{ Params: { id: string } }>("/api/image-ai/images/:id/thumbnail", async (request, reply) => {
    const id = parseId(request.params.id);
    const image = id == null ? null : await store.get(id);
    if (!image) return reply.code(404).send({ error: "Image not found." });

    const thumbnail = await readFile(join(rootDir, thumbnailPathOf(image.storagePath))).catch(() => null);
    const file = thumbnail ?? (await readFile(join(rootDir, image.storagePath)).catch(() => null));
    if (!file) return reply.code(404).send({ error: "The image file is missing." });
    return reply
      .type(thumbnail ? "image/png" : image.mimeType)
      .header("Content-Length", String(file.length))
      .header("Cache-Control", "private, max-age=86400")
      .send(file);
  });

  app.get<{ Params: { id: string }; Querystring: { download?: string } }>("/api/image-ai/images/:id/file", async (request, reply) => {
    const id = parseId(request.params.id);
    const image = id == null ? null : await store.get(id);
    if (!image) return reply.code(404).send({ error: "Image not found." });

    const file = await readFile(join(rootDir, image.storagePath)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!file) return reply.code(404).send({ error: "The image file is missing." });

    // A picture with a name of its own (an Image Generator batch) is saved under it.
    const filename = `${image.name || `ai-image-${image.id}`}.${extensionOf(image.mimeType)}`;
    const plain = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
    const named = plain === filename ? "" : `; filename*=UTF-8''${encodeURIComponent(filename)}`;
    return reply
      .type(image.mimeType)
      .header("Content-Length", String(file.length))
      .header("Cache-Control", "private, max-age=86400")
      .header("Content-Disposition", `${request.query?.download ? "attachment" : "inline"}; filename="${plain}"${named}`)
      .send(file);
  });

  app.post<{ Params: { id: string } }>("/api/image-ai/images/:id/delete", async (request, reply) => {
    const id = parseId(request.params.id);
    if (id == null) return reply.code(400).send({ error: "Valid image id is required." });

    await deleteAiImage(rootDir, store, id);
    return { ok: true };
  });
}
