// Improve prompt: the one route behind the "Improve prompt" button on every
// AI input.
//
//   POST /api/prompt-tools/improve  { text, context } -> { ok, text }
//
// The rewrite is done by the app's one chat model (handed in as runChat), on
// this computer. The microphone button beside it has no route here: it posts
// its recording to /api/image-ai/transcribe, the app's speech-to-text.
import type { FastifyInstance } from "fastify";

import type { AiChatMessage } from "../ai/client.js";
import { PROMPT_IMPROVE_MAX, buildImprovePromptMessages, cleanImprovedPrompt, findPromptContext } from "./improve.js";

export type PromptToolsRouteOptions = {
  // Runs the app's chat model on the messages and gives its answer. Left out
  // when there is no AI to run: the route then answers 503.
  runChat?: (messages: AiChatMessage[]) => Promise<string>;
};

export function registerPromptToolsRoutes(app: FastifyInstance, options: PromptToolsRouteOptions): void {
  app.post<{ Body: { text?: unknown; context?: unknown } }>("/api/prompt-tools/improve", async (request, reply) => {
    const text = String(request.body?.text ?? "").trim();
    if (!text) return reply.code(400).send({ ok: false, error: "Type or say something first, then press Improve prompt." });
    if (text.length > PROMPT_IMPROVE_MAX) {
      return reply.code(400).send({ ok: false, error: `Keep it under ${PROMPT_IMPROVE_MAX} characters to improve it.` });
    }
    if (!options.runChat) {
      return reply.code(503).send({ ok: false, error: "The local AI isn't available right now. Try again in a minute." });
    }

    const { key } = findPromptContext(request.body?.context);
    try {
      const improved = cleanImprovedPrompt(await options.runChat(buildImprovePromptMessages(text, key)), key);
      if (!improved) throw new Error("empty answer");
      return { ok: true, text: improved, context: key };
    } catch (error) {
      app.log.warn({ error, context: key }, "Improve prompt could not be written");
      return reply.code(502).send({ ok: false, error: "The local AI could not improve that just now. Your words are unchanged; try again in a minute." });
    }
  });
}
