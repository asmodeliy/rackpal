import { t, getLang, LANG_NAMES } from '../../i18n/index.js';
import { isDone } from '../../core/calc.js';
import { PROVIDERS, endpoint, listModels, ask } from '../../services/ai.js';
import { secret } from '../../services/native.js';
import { h, raw } from '../dom.js';
import { ctx, save, unit, nameOf, weight, setText, toast, confirmSheet } from '../ctx.js';

export function summaryText(sessions) {
  return sessions
    .map(
      (s) =>
        `${s.date} ${s.title || ''}\n${s.exercises
          .map(
            (e) =>
              `${nameOf(e.ex)}: ${e.sets
                .filter(isDone)
                .map(
                  (x) =>
                    `${setText(x)}${x.type === 'wu' ? ` (${t('warmup')})` : ''}${x.rir != null ? ` RIR ${x.rir}` : ''}${x.assist ? ` +${x.assist} ${t('forced_reps')}` : ''}`,
                )
                .join(', ')}`,
          )
          .join('\n')}${s.note ? `\n${s.note}` : ''}`,
    )
    .join('\n\n');
}
function context() {
  const recent = [...ctx.db.sessions].sort((a, b) => a.date.localeCompare(b.date)).slice(-10);
  const d = ctx.db.direction;
  const g = ctx.db.goal;
  return `Training direction: ${d.style}, ${d.phase}, ${d.days} days a week.${g ? ` Goal: ${nameOf(g.ex)} estimated 1RM ${weight(g.kg)} by ${g.date || 'no date'}.` : ''}\nRecent workouts:\n${summaryText(recent)}`;
}
const system = () =>
  `You are a strength training coach. Reply in ${LANG_NAMES[getLang()]}. Use ${unit()} for weights. Give one rep number per set, not ranges. For partner help suggest only forced reps, never heavy negatives. Be brief.\n\n${context()}`;

let key = null;
let models = [];
let busy = false;
export async function loadKey() {
  key = await secret.get('aiKey');
}
// Before the first request to a host, show what is sent where and ask.
async function ready() {
  if (key == null) await loadKey();
  const cfg = ctx.db.ai;
  if (!key || !cfg.model) {
    toast(t('need_key'));
    location.hash = 'ai';
    return null;
  }
  let host;
  try {
    host = endpoint(cfg).host;
  } catch {
    location.hash = 'ai';
    return null;
  }
  if (cfg.consent !== host) {
    const ok = await confirmSheet(t('ai_coach'), t('agree'), h`<p>${t('consent_text', { host })}</p>`);
    if (!ok) return null;
    cfg.consent = host;
    save();
  }
  return cfg;
}
async function run(messages) {
  const cfg = await ready();
  if (!cfg || busy) return null;
  busy = true;
  toast(t('thinking'));
  try {
    return await ask(cfg, key, system(), messages);
  } catch (e) {
    toast(t('ai_failed', { detail: e.message.slice(0, 120) }));
    return null;
  } finally {
    busy = false;
  }
}
export async function reviewSession(s) {
  const text = await run([
    { role: 'user', text: `Review this workout and say what to change next time.\n${summaryText([s])}` },
  ]);
  if (text) {
    s.review = text.slice(0, 8000);
    save();
    ctx.render();
  }
}

function aiScreen() {
  const cfg = ctx.db.ai;
  const opts = models.length ? models : cfg.model ? [cfg.model] : [];
  return h`<header class="top"><h1>${t('ai_coach')}</h1><a class="btn quiet" href="#more">${t('back')}</a></header>
    <label class="field"><span>${t('provider')}</span><select data-change="provider">${PROVIDERS.map((p) => h`<option value="${p}" ${p === cfg.provider ? raw('selected') : ''}>${p === 'compatible' ? t('compatible') : { gemini: 'Google Gemini', openai: 'OpenAI', anthropic: 'Anthropic' }[p]}</option>`)}</select></label>
    ${cfg.provider === 'compatible' ? h`<label class="field"><span>${t('server_url')}</span><input data-change="baseUrl" type="url" value="${cfg.baseUrl}" placeholder="https://"></label>` : ''}
    <label class="field"><span>${t('api_key')}</span><input data-change="apiKey" type="password" autocomplete="off" placeholder="${key ? t('key_saved') : ''}"></label>
    ${key ? h`<div class="acts two"><button data-act="models">${t('load_models')}</button><button class="quiet" data-act="removeKey">${t('remove_key')}</button></div>` : ''}
    ${opts.length ? h`<label class="field"><span>${t('model')}</span><select data-change="model"><option value=""></option>${opts.map((m) => h`<option ${m === cfg.model ? raw('selected') : ''}>${m}</option>`)}</select></label>` : ''}
    ${ctx.db.chat.map((m) => h`<p class="reply ${m.role}">${m.text}</p>`)}
    <label class="field"><span>${t('ask_coach')}</span><textarea id="msg" rows="3"></textarea></label>
    <div class="acts"><button class="go" data-act="send">${t('send')}</button></div>`;
}
// Forgets the key and the consent, so neither ever carries over to another host.
function switchHost(patch) {
  ctx.db.ai = { ...ctx.db.ai, ...patch, consent: '' };
  models = [];
  key = '';
  secret.remove('aiKey');
  save();
  ctx.render();
}

export const routes = { ai: aiScreen };
export const changes = {
  provider: (el) => switchHost({ provider: el.value, model: '' }),
  baseUrl: (el) => switchHost({ baseUrl: el.value.trim() }),
  async apiKey(el) {
    const v = el.value.trim();
    if (!v) return;
    await secret.set('aiKey', v);
    key = v;
    ctx.render();
    actions.models();
  },
  model(el) {
    ctx.db.ai.model = el.value;
    save();
  },
};
export const actions = {
  async models() {
    try {
      models = await listModels(ctx.db.ai, key);
    } catch (e) {
      return toast(t('ai_failed', { detail: e.message.slice(0, 120) }));
    }
    ctx.render();
  },
  async removeKey() {
    await secret.remove('aiKey');
    key = '';
    models = [];
    ctx.db.ai.model = '';
    save();
    ctx.render();
  },
  async send() {
    const box = document.querySelector('#msg');
    const text = box.value.trim();
    if (!text) return;
    const history = [...ctx.db.chat.slice(-10), { role: 'user', text }];
    const reply = await run(history);
    if (!reply) return;
    ctx.db.chat = [...history, { role: 'assistant', text: reply.slice(0, 8000) }].slice(-30);
    save();
    ctx.render();
  },
};
