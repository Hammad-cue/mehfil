import Groq from 'groq-sdk';

let client = null;

export function llmEnabled() {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

function getClient() {
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY.trim(), timeout: 20_000, maxRetries: 1 });
  return client;
}

/**
 * Ask the model for a JSON object. Returns the parsed object, or null when
 * no key is configured or the call fails (callers fall back to curated data).
 */
export async function askJSON(system, user, { temperature = 0.85 } = {}) {
  if (!llmEnabled()) return null;
  try {
    const completion = await getClient().chat.completions.create({
      model: process.env.GROQ_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_object' },
      temperature,
    });
    return JSON.parse(completion.choices[0]?.message?.content ?? 'null');
  } catch (err) {
    console.error('[llm] request failed:', err.message);
    return null;
  }
}
