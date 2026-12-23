// Optional: the user’s own key, sent only to the provider they picked, only when they ask.
import { http } from './native.js';

const PROVIDER = {
  gemini: {
    host: 'generativelanguage.googleapis.com',
    base: 'https://generativelanguage.googleapis.com/v1beta',
  },
  openai: { host: 'api.openai.com', base: 'https://api.openai.com/v1' },
  anthropic: { host: 'api.anthropic.com', base: 'https://api.anthropic.com/v1' },
  compatible: { host: '', base: '' },
};
export const PROVIDERS = Object.keys(PROVIDER);
export function endpoint(cfg) {
  if (cfg.provider !== 'compatible') return PROVIDER[cfg.provider] || PROVIDER.gemini;
  const u = new URL(cfg.baseUrl); // throws on a bad address
  if (u.protocol !== 'https:') throw new Error('https only');
  return { host: u.host, base: cfg.baseUrl.replace(/\/+$/, '') };
}
const headers = (cfg, key) =>
  cfg.provider === 'gemini'
    ? { 'x-goog-api-key': key }
    : cfg.provider === 'anthropic'
      ? {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        }
      : { authorization: `Bearer ${key}` };
async function call(url, opts) {
  const r = await http(url, opts);
  if (r.status < 200 || r.status >= 300)
    throw new Error(`${r.status} ${String(r.data?.error?.message || '').slice(0, 160)}`);
  return r.data;
}
export async function listModels(cfg, key) {
  const d = await call(`${endpoint(cfg).base}/models`, { headers: headers(cfg, key) });
  if (cfg.provider === 'gemini')
    return (d.models || [])
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => m.name.replace('models/', ''));
  return (d.data || []).map((m) => m.id);
}
export async function ask(cfg, key, system, messages) {
  const { base } = endpoint(cfg);
  const h = { ...headers(cfg, key), 'content-type': 'application/json' };
  let text;
  if (cfg.provider === 'gemini') {
    const d = await call(`${base}/models/${encodeURIComponent(cfg.model)}:generateContent`, {
      method: 'POST',
      headers: h,
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        })),
      },
    });
    text = d.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
  } else if (cfg.provider === 'anthropic') {
    const d = await call(`${base}/messages`, {
      method: 'POST',
      headers: h,
      body: {
        model: cfg.model,
        max_tokens: 2000,
        system,
        messages: messages.map((m) => ({ role: m.role, content: m.text })),
      },
    });
    text = d.content?.map((p) => p.text || '').join('');
  } else {
    const d = await call(`${base}/chat/completions`, {
      method: 'POST',
      headers: h,
      body: {
        model: cfg.model,
        messages: [
          { role: 'system', content: system },
          ...messages.map((m) => ({ role: m.role, content: m.text })),
        ],
      },
    });
    text = d.choices?.[0]?.message?.content;
  }
  if (!text) throw new Error('empty reply');
  return text;
}
