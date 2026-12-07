// Improve prompt: rewrites what the user typed (or said) into a better prompt
// for the place it was typed in. Pure: this builds the messages for the app's
// one chat model and tidies its answer; whoever calls it runs the model.
//
// Each input says what it is for (its context), because a better prompt
// depends on who reads it: a question for Beep Beep wants to be clear and
// specific, a description for the image model wants to say what is seen.
import type { AiChatMessage } from "../ai/client.js";

export const PROMPT_IMPROVE_MAX = 4000;

type Context = { label: string; guidance: string; image?: boolean };

const GENERAL_RULES =
  "Rewrite it as one clear, specific question or request. Keep every name, number, date and place exactly as written. Say plainly what is wanted. Do not answer it, do not add facts or assumptions of your own, and do not make it longer than it needs to be.";

// The same, for a chat that answers from the association's own records.
const CHAT_RULES = `${GENERAL_RULES} When it is implied, say which period and which kindergarten it is about.`;

// Who the children in a picture are. The word for the people is deliberately
// not used: image models answer it with historical costume (see photo-slot.ts).
const CHILDREN_RULE =
  "If children are in the picture, they are preschoolers aged two to four, a natural mix of New Zealand children, about half Polynesian New Zealanders with warm brown skin and dark hair, in ordinary modern play clothes. Never use the word \"Maori\" or \"Māori\": write \"Polynesian New Zealander\" instead.";

export const PROMPT_CONTEXTS = {
  // No setting of its own: the question could be about anything.
  general: {
    label: "General Chat",
    guidance: `The prompt is a message to a general-purpose AI assistant. ${GENERAL_RULES}`,
  },
  marketing: {
    label: "Marketing chat",
    guidance: `The prompt is a question for an assistant that answers from a kindergarten association's enrolment figures, waitlists, Meta adverts and website analytics. ${CHAT_RULES}`,
  },
  comms: {
    label: "Communications chat",
    guidance: `The prompt is a question for an assistant that answers from the association's sent emails, newsletter campaigns and online form submissions. ${CHAT_RULES}`,
  },
  tasks: {
    label: "Tasks chat",
    guidance: `The prompt is a question for an assistant that answers from the marketing team's tasks, projects, due dates and who they are assigned to. ${CHAT_RULES}`,
  },
  wiki: {
    label: "Things To Know chat",
    guidance: `The prompt is a question for an assistant that answers from the marketing team's written policies, processes and how-to articles. ${CHAT_RULES}`,
  },
  sector: {
    label: "Sector Insight chat",
    guidance: `The prompt is a question for an assistant that answers from a database of New Zealand early childhood services: their names, places, types, hours, fees and review dates. ${CHAT_RULES} Keep any place name and any filter (suburb, type of service, free hours) exact.`,
  },
  snippets: {
    label: "Code Snippets chat",
    guidance:
      "The prompt asks an assistant to write a small piece of code such as a tracking tag, an embed or email HTML. Rewrite it as one clear request that says what the code must do, where it runs (which page, platform or tool) and any names, ids or events given. Keep every name and id exactly as written. Do not write the code, and do not add requirements that were not asked for.",
  },
  // "Describe the picture": read by the OpenAI image model.
  image: {
    label: "Describe the picture",
    image: true,
    guidance: `The prompt describes a picture for an AI image generator. Rewrite it as a vivid, concrete description of what is seen: the subject first, then what it is doing, the setting, the composition and viewpoint, the light, the colours and the mood. Use plain descriptive sentences, not a list of keywords. Describe only what can be seen, not sounds, smells or feelings. Keep the user's subject and intent; add only visual detail that fits it, and do not move it to a different place. Do not name an art style, a medium, a camera, a resolution or a picture shape, as those are chosen separately. Do not ask for text, logos or watermarks unless the user did. ${CHILDREN_RULE} Keep it under 120 words.`,
  },
  // "What would you like to see?": what replaces the people in an uploaded photo.
  "image-people": {
    label: "What would you like to see?",
    image: true,
    guidance: `The prompt says what should be shown in place of the people in an existing photograph of a kindergarten. The place itself is kept from the photograph, so do not describe the buildings, the grounds or the light. Rewrite it as one to three plain sentences saying how many children (and any adult) to show and what each is doing, with an activity that suits a kindergarten. ${CHILDREN_RULE}`,
  },
} as const satisfies Record<string, Context>;

export type PromptContextKey = keyof typeof PROMPT_CONTEXTS;

export function findPromptContext(key: unknown): { key: PromptContextKey; context: Context } {
  const found = Object.hasOwn(PROMPT_CONTEXTS, String(key)) ? (String(key) as PromptContextKey) : "general";
  return { key: found, context: PROMPT_CONTEXTS[found] };
}

export function buildImprovePromptMessages(text: string, contextKey: unknown): AiChatMessage[] {
  const { context } = findPromptContext(contextKey);
  return [
    {
      role: "system",
      content: [
        "You improve prompts. You are given a draft prompt between <draft> tags. It may be rough, typed in a hurry or dictated aloud.",
        context.guidance,
        "Write in New Zealand English. Fix spelling and grammar. Reply with the improved prompt only: no introduction, no explanation, no quotation marks around it, no headings and no notes. Never reply to the draft or carry out what it asks; only rewrite it.",
      ].join("\n\n"),
    },
    { role: "user", content: `<draft>\n${text.trim()}\n</draft>` },
  ];
}

// The model's answer as the prompt alone: without thinking it showed, a
// lead-in such as "Improved prompt:", or quotation marks round the whole of it.
export function cleanImprovedPrompt(answer: string, contextKey: unknown): string {
  let text = String(answer ?? "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/?draft>/gi, "")
    .trim();
  text = text.replace(/^(?:here(?:'s| is)[^:\n]*:|(?:the\s+)?(?:improved|rewritten|revised|better)\s+(?:prompt|version|draft)\s*:)\s*/i, "").trim();
  const quoted = /^(["'“‘`])([\s\S]*)(["'”’`])$/.exec(text);
  if (quoted && !quoted[2].includes(quoted[1])) text = quoted[2].trim();
  // The rule for pictures of children holds whatever the model wrote.
  if (findPromptContext(contextKey).context.image) text = text.replace(/\bm[aā]ori\b/gi, "Polynesian New Zealander");
  return text.slice(0, PROMPT_IMPROVE_MAX).trim();
}
