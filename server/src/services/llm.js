import Groq from 'groq-sdk';

// Groq retires models from time to time. If the configured model is gone,
// the next one in this list is tried instead.
const FALLBACK_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

let client = null;
let workingModel = null;

export function llmEnabled() {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

function getClient() {
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY.trim(), timeout: 30_000, maxRetries: 1 });
  return client;
}

function modelsToTry() {
  const configured = process.env.GROQ_MODEL?.trim();
  const list = workingModel ? [workingModel] : [];
  for (const m of [configured, ...FALLBACK_MODELS]) if (m && !list.includes(m)) list.push(m);
  return list;
}

const isModelGone = (err) => err?.status === 404 || err?.error?.error?.code === 'model_not_found';

/**
 * Ask the model for a JSON object. Returns the parsed object, or null when
 * no key is configured or the call fails (callers fall back to curated data).
 */
export async function askJSON(system, user, { temperature = 0.85 } = {}) {
  if (!llmEnabled()) return null;
  for (const model of modelsToTry()) {
    try {
      const completion = await getClient().chat.completions.create({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        temperature,
        // gpt-oss defaults to high effort (~20s). Medium takes ~3-6s; low takes ~1s but invents about half the titles.
        // The 20b backup only returns valid JSON at low effort.
        ...(model.startsWith('openai/gpt-oss') && { reasoning_effort: model.endsWith('20b') ? 'low' : 'medium' }),
      });
      if (workingModel !== model) {
        workingModel = model;
        console.log(`[llm] using ${model}`);
      }
      return JSON.parse(completion.choices[0]?.message?.content ?? 'null');
    } catch (err) {
      if (isModelGone(err)) {
        console.warn(`[llm] model "${model}" is not available, trying the next one`);
        if (workingModel === model) workingModel = null;
        continue;
      }
      // Each model has its own per-minute quota, so a busy one can hand over to the next.
      if (err?.status === 429) {
        console.warn(`[llm] "${model}" is rate limited, trying the next one`);
        continue;
      }
      console.error('[llm] request failed:', err.message);
      return null;
    }
  }
  console.error('[llm] no available model. Set GROQ_MODEL to one listed at https://console.groq.com/docs/models');
  return null;
}
