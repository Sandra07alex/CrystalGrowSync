import "server-only";

// The only file that knows which AI provider we use (Google Gemini, free tier).
// To switch provider, reimplement generateJson().
// API: https://ai.google.dev/gemini-api/docs/structured-output

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/**
 * Tried in order. The lite model answers in seconds. The larger free models are
 * often overloaded (503s and long stalls), so one is only the fallback.
 */
const DEFAULT_MODELS = "gemini-3.5-flash-lite,gemini-4-hydrogen";
/** Per attempt. Two attempts must fit inside the pages' maxDuration (60s). */
const TIMEOUT_MS = 20_000;

export type AiErrorCode = "no_key" | "bad_key" | "quota" | "timeout" | "unavailable" | "bad_output";

const MESSAGES: Record<AiErrorCode, string> = {
  no_key: "AI is not set up yet. Add AI_API_KEY to the server environment.",
  bad_key: "The AI key was rejected. Check AI_API_KEY.",
  quota: "The free AI limit has been reached for now. Please try again later.",
  timeout: "The AI took too long to answer. Please try again.",
  unavailable: "The AI service is unavailable right now. Please try again.",
  bad_output: "The AI returned an answer we could not use. Please try again.",
};

export class AiError extends Error {
  constructor(public code: AiErrorCode) {
    super(MESSAGES[code]);
  }
}

/** Safe, user-facing text for anything thrown by the AI layer. */
export function aiErrorMessage(e: unknown): string {
  return e instanceof AiError ? e.message : MESSAGES.unavailable;
}

interface Interaction {
  steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
}

/**
 * Asks for JSON matching `schema`, then runs `parse` on it. `parse` must
 * validate and throw AiError("bad_output") if the answer is unusable.
 */
export async function generateJson<T>(opts: {
  system: string;
  input: string;
  schema: object;
  parse: (json: unknown) => T;
}): Promise<T> {
  const key = process.env.AI_API_KEY?.trim();
  if (!key) throw new AiError("no_key");

  const models = (process.env.AI_MODEL?.trim() || DEFAULT_MODELS).split(",").map((m) => m.trim()).filter(Boolean);
  let last: AiError = new AiError("unavailable");

  for (const model of models.slice(0, 2)) {
    try {
      return opts.parse(await callGemini(key, model, opts));
    } catch (e) {
      last = e instanceof AiError ? e : new AiError("unavailable");
      // Log the code only: never the prompt, the answer or the key.
      console.error(`[ai] ${model} failed: ${last.code}`);
      if (last.code === "bad_key") break; // another model will not help
    }
  }
  throw last;
}

async function callGemini(
  key: string,
  model: string,
  { system, input, schema }: { system: string; input: string; schema: object },
): Promise<unknown> {
  let text: string;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": API_REVISION },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        store: false, // do not keep the interaction on Google's side
        generation_config: { thinking_level: "low" },
        response_format: { type: "text", mime_type: "application/json", schema },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = await res.text();
      if (res.status === 401 || res.status === 403 || /API_KEY_INVALID|api key not valid/i.test(body)) {
        throw new AiError("bad_key");
      }
      throw new AiError(res.status === 429 ? "quota" : "unavailable");
    }

    const data = (await res.json()) as Interaction;
    text = (data.steps ?? [])
      .filter((s) => s.type === "model_output")
      .flatMap((s) => s.content ?? [])
      .map((c) => c.text ?? "")
      .join("");
  } catch (e) {
    if (e instanceof AiError) throw e;
    throw new AiError(e instanceof Error && e.name === "TimeoutError" ? "timeout" : "unavailable");
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("bad_output");
  }
}
