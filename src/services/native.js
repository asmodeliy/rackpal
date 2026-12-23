// Phone features, with browser fallbacks for development and the UI check.
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

export const native = Capacitor.isNativePlatform();
const dir = Directory.Data;
const MAIN = 'rackpal.json';
const TMP = 'rackpal.tmp.json';

export const files = {
  // Returns the main copy, then an unfinished write if there is one. Throws when a file exists but cannot be read,
  // so the app never mistakes that for a fresh install and overwrites it.
  async read() {
    if (!native) return [localStorage.getItem(MAIN)].filter(Boolean);
    const names = (await Filesystem.readdir({ path: '', directory: dir })).files.map((f) => f.name);
    const out = [];
    for (const p of [MAIN, TMP])
      if (names.includes(p))
        out.push((await Filesystem.readFile({ path: p, directory: dir, encoding: Encoding.UTF8 })).data);
    return out;
  },
  async write(text) {
    if (!native) return localStorage.setItem(MAIN, text);
    await Filesystem.writeFile({ path: TMP, data: text, directory: dir, encoding: Encoding.UTF8 });
    await Filesystem.rename({ from: TMP, to: MAIN, directory: dir, toDirectory: dir });
  },
};
export const photos = {
  async save(id, dataUrl) {
    if (!native) return localStorage.setItem(`photo.${id}`, dataUrl);
    await Filesystem.writeFile({
      path: `photos/${id}.jpg`,
      data: dataUrl.split(',')[1],
      directory: dir,
      recursive: true,
    });
  },
  async url(id) {
    if (!native) return localStorage.getItem(`photo.${id}`) || '';
    try {
      return `data:image/jpeg;base64,${(await Filesystem.readFile({ path: `photos/${id}.jpg`, directory: dir })).data}`;
    } catch {
      return '';
    }
  },
  async remove(id) {
    if (!native) return localStorage.removeItem(`photo.${id}`);
    await Filesystem.deleteFile({ path: `photos/${id}.jpg`, directory: dir }).catch(() => {});
  },
};
export async function exportText(filename, text) {
  if (native) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    return Share.share({ files: [uri] }).catch(() => {});
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename;
  a.click();
}
export function vibrate(ms = 40) {
  if (native) Haptics.vibrate({ duration: ms }).catch(() => {});
  else navigator.vibrate?.(ms);
}
export const notify = {
  ask: () => (native ? LocalNotifications.requestPermissions().catch(() => {}) : null),
  async show(id, title, body = '', at = null) {
    if (!native) return;
    if (Capacitor.getPlatform() === 'android')
      await LocalNotifications.createChannel({
        id: 'rackpal',
        name: 'Rackpal',
        importance: 5,
        vibration: true,
      }).catch(() => {});
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title,
          body,
          channelId: 'rackpal',
          ...(at ? { schedule: { at: new Date(at), allowWhileIdle: true } } : {}),
        },
      ],
    }).catch(() => {});
  },
  cancel: (id) => {
    if (native) LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
  },
};
export const secret = {
  async get(key) {
    if (!native) return sessionStorage.getItem(key) || '';
    try {
      return (await SecureStoragePlugin.get({ key })).value;
    } catch {
      return '';
    }
  },
  async set(key, value) {
    if (!native) return sessionStorage.setItem(key, value);
    await SecureStoragePlugin.set({ key, value });
  },
  async remove(key) {
    if (!native) return sessionStorage.removeItem(key);
    await SecureStoragePlugin.remove({ key }).catch(() => {});
  },
};
export async function http(url, { method = 'GET', headers = {}, body } = {}) {
  if (native) {
    const r = await CapacitorHttp.request({
      url,
      method,
      headers,
      data: body,
      connectTimeout: 20000,
      readTimeout: 90000,
    });
    return { status: r.status, data: typeof r.data === 'string' ? safeJson(r.data) : r.data };
  }
  const r = await fetch(url, {
    method,
    headers,
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(90000),
  });
  return { status: r.status, data: safeJson(await r.text()) };
}
function safeJson(s) {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}
