'use strict';

// Reads what Steam says about each game and saves the wording. Nothing is decided here:
// the SteamDB pages match the wording against the keywords in filters.js.
//
//   "page:<id>" -> { t: time, drm, account, kernel, cheat }   from the game's store page
//   "info:<id>" -> { t: time, makers: [names], vac: true, price, year }   from its catalogue
//
// ok: false means Steam has nothing on that game. The pages watch storage, so every open
// SteamDB tab updates by itself.
//
// A page hands over its whole list once. From then on the list is worked through here, no
// matter what the page does: without scrolling, with the tab in the background, after it is
// closed, and after the browser is restarted ("list" in storage is what was still to do).

if (typeof importScripts === 'function') importScripts('common.js'); // Chromium

const STORE = 'https://store.steampowered.com';
const API = 'https://api.steampowered.com';

// Browsers open six connections to Steam's store at most, which gives about 16 game pages a
// second. Steam allows about 40 (December 2026). Asking for more at once would only make a
// queue inside the browser.
const LANES = 6;
const TRIES = 3;

// Adult-only games have no page without a Steam login. A second source knows them, but it
// refuses after about 200 questions in 5 minutes, so they wait in a slow line of their own
// and never hold up the rest.
const SIDE_GAP_MS = 1600;
const SIDE_PAUSE_MS = 60 * 1000;

const INFO_AT_ONCE = 200; // Steam refuses 400
const INFO_LANES = 8; // 10,000 games in 3 seconds

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// The toolbar button opens the filters on a SteamDB list, or a list if there is none.
(browser.action ?? browser.browserAction).onClicked.addListener(async (tab) => {
  try {
    await browser.tabs.sendMessage(tab.id, { toggle: true });
  } catch {
    browser.tabs.create({ url: 'https://steamdb.info/sales/' });
  }
});

// Answers are saved together, a few times a second, so that reading never waits for a save.
let unsaved = {};
let saving = null;

function save(entries) {
  Object.assign(unsaved, entries);
  saving ??= (async () => {
    while (Object.keys(unsaved).length) {
      await sleep(100);
      const entries = unsaved;
      unsaved = {};
      await browser.storage.local.set(entries);
    }
    saving = null;
  })();
}

// --- the list ---

const todo = new Set(); // ids whose store page still has to be read
const last = new Set(); // those of them that can wait: an old answer to renew, or a failed try
const sideTodo = new Set(); // ids without a page of their own
const failures = new Map(); // id -> how often reading it failed
const done = new Set(); // ids read since this started
const infoTodo = new Set();
const infos = new Map(); // id -> { makers, price, year }
const noticed = new Set(); // ids that have a notice
const makers = new Set(); // names that turned up on a game with a notice
const views = new Map(); // port -> { screen, next }: ids on screen and just below

browser.runtime.onMessage.addListener((message) => {
  if (message.list) add(message.list);
});

browser.runtime.onConnect.addListener((port) => {
  views.set(port, { screen: new Set(), next: new Set() });
  port.onDisconnect.addListener(() => views.delete(port));
  port.onMessage.addListener(({ screen, next, list }) => {
    views.set(port, { screen: new Set(screen), next: new Set(next) });
    queue = [];
    if (list.length) add(list);
  });
  if (resting) port.postMessage({ resting: true });
});

// Goes on where it left off when the browser starts, or when Chromium unloaded this.
browser.runtime.onStartup.addListener(() => {});
browser.storage.local.get('list').then(({ list }) => {
  if (list?.length) add(list);
});

async function add(ids) {
  const saved = await browser.storage.local.get(null);
  for (const id of ids) {
    const page = saved[`page:${id}`];
    const info = saved[`info:${id}`];
    if (info) infos.set(id, info);
    if (page) learn(id, page);
    if (!infos.has(id) || (info && !isFresh(info))) infoTodo.add(id);
    if (done.has(id) || (page && isFresh(page))) continue;
    if (page) last.add(id);
    if (!busy.has(id) && !sideTodo.has(id)) todo.add(id);
  }
  queue = [];
  readInfo();
  readPages();
  save({ list: [...busy, ...todo, ...sideTodo] });
}

function learn(id, page) {
  if (page && (page.drm || page.account || page.kernel || page.cheat)) noticed.add(id);
  if (noticed.has(id)) for (const name of infos.get(id)?.makers ?? []) makers.add(name);
}

// Steam only says these things one game at a time, about 16 a second. So the likeliest games
// go first: dearer and newer ones, and those by a maker that already turned up with a notice.
// Games on screen count for more. The numbers did best in a simulation of someone scrolling a
// list of 2,037 games at four different speeds.
function worth(id) {
  const { makers: by = [], price = 25, year = 0 } = infos.get(id) ?? {};
  let score = price * (year >= 2014 ? 1 : 0.4);
  if (by.some((name) => makers.has(name))) score *= 3;
  if (last.has(id)) score /= 1000;
  for (const { screen, next } of views.values()) {
    if (screen.has(id)) return score * 8;
    if (next.has(id)) return score * 4;
  }
  return score;
}

let queue = []; // the best few, worked out again when they run out or something changes

function takeBest() {
  while (queue.length) {
    const id = queue.shift();
    if (todo.delete(id)) return id;
  }
  const scores = new Map([...todo].map((id) => [id, worth(id)]));
  queue = [...todo].sort((a, b) => scores.get(b) - scores.get(a)).slice(0, 32);
  const id = queue.shift();
  todo.delete(id);
  return id;
}

// --- breaks, for when Steam refuses or cannot be reached ---

class Refused extends Error {}

let resting = null;
let pause = 5; // seconds; doubles when one break was not enough
let sinceBreak = Infinity; // pages read since
let failedInARow = 0;

function rest() {
  resting ??= (async () => {
    pause = sinceBreak < 200 ? Math.min(pause * 2, 60) : 5;
    sinceBreak = 0;
    tellPages({ resting: true });
    const until = Date.now() + pause * 1000;
    while (Date.now() < until) {
      await sleep(Math.min(until - Date.now(), 10 * 1000));
      await browser.storage.local.get('settings'); // Chromium unloads an idle background
    }
    resting = null;
    tellPages({ resting: false });
  })();
  return resting;
}

function tellPages(message) {
  for (const port of views.keys()) port.postMessage(message);
}

function wentWell() {
  failedInARow = 0;
  sinceBreak++;
}

// One odd game is no reason to stop. A refusal is, and so are failures one after another,
// which mean there is no connection. Returns whether it was the game itself that failed.
async function wentWrong(error) {
  const everything = error instanceof Refused || ++failedInARow >= LANES;
  if (everything) await rest();
  return !everything;
}

async function get(url) {
  const answer = await fetch(url, { credentials: 'omit' });
  if ([403, 420, 429].includes(answer.status)) throw new Refused();
  if (answer.status >= 500) throw new Error(`Steam answered ${answer.status}`);
  return answer;
}

// --- store pages, one game each ---

const busy = new Set(); // ids being read right now
let lanes = 0;

function readPages() {
  while (lanes < LANES && lanes < todo.size) {
    lanes++;
    lane().finally(() => {
      lanes--;
      finish();
    });
  }
}

function finish() {
  if (!lanes && !sideRunning && !todo.size && !sideTodo.size) save({ list: [] });
}

async function lane() {
  while (todo.size) {
    await resting;
    const id = takeBest();
    if (!id) return;
    busy.add(id);
    try {
      const entry = await readPage(id);
      wentWell();
      if (entry) keep(id, entry);
      else {
        sideTodo.add(id);
        readSide();
      }
    } catch (error) {
      if (await wentWrong(error)) {
        failures.set(id, (failures.get(id) ?? 0) + 1);
        last.add(id);
      }
      if ((failures.get(id) ?? 0) < TRIES) todo.add(id);
    } finally {
      busy.delete(id);
    }
  }
}

function keep(id, entry) {
  save({ [`page:${id}`]: { t: Date.now(), ...entry } });
  done.add(id);
  last.delete(id);
  learn(id, entry);
}

// Returns the notices, or null when the game has no page that can be read.
async function readPage(id) {
  const answer = await get(`${STORE}/app/${id}/?l=english`);
  const html = answer.ok ? await answer.text() : '';
  return html.includes('apphub_AppName') ? readNotices(html) : null;
}

// --- games without a page, one at a time ---

let sideRunning = false;

async function readSide() {
  if (sideRunning) return;
  sideRunning = true;
  while (sideTodo.size) {
    const [id] = [...sideTodo].sort((a, b) => worth(b) - worth(a));
    try {
      keep(id, await readDetails(id));
      sideTodo.delete(id);
      await sleep(SIDE_GAP_MS);
    } catch {
      const times = (failures.get(id) ?? 0) + 1;
      failures.set(id, times);
      last.add(id); // so another one is tried next
      if (times > 9) sideTodo.delete(id);
      for (const until = Date.now() + SIDE_PAUSE_MS; Date.now() < until; ) {
        await sleep(Math.min(SIDE_PAUSE_MS, 10 * 1000));
        await browser.storage.local.get('settings'); // Chromium unloads an idle background
      }
    }
  }
  sideRunning = false;
  finish();
}

// This source has everything except anti-cheat.
async function readDetails(id) {
  const details = await get(`${STORE}/api/appdetails?appids=${id}&filters=basic&l=english`);
  const app = details.ok ? (await details.json())?.[id] : null;
  if (!app?.success) return { ok: false };
  return tidy({
    drm: plainText(app.data.drm_notice),
    account: plainText(app.data.ext_user_account_notice),
  });
}

// Chromium's background has no DOM, so this reads the notices from the text of the page.
function readNotices(html) {
  const found = { drm: [], account: [], kernel: [], cheat: [] };
  for (const open of html.matchAll(/<div\b[^>]*\bclass="([^"]*\bDRM_notice\b[^"]*)"[^>]*>/g)) {
    const start = open.index + open[0].length;
    const tags = /<(\/?)div\b[^>]*>/g;
    tags.lastIndex = start;
    let depth = 1;
    let tag;
    while (depth && (tag = tags.exec(html))) depth += tag[1] ? -1 : 1;

    const text = plainText(html.slice(start, tag?.index));
    const drm = /^Incorporates 3rd-party DRM:?/i;
    const account = /^Requires 3rd-Party Account:?/i;
    if (/\banticheat_section\b/.test(open[1])) found[/kernel/i.test(text) ? 'kernel' : 'cheat'].push(text);
    else if (drm.test(text)) found.drm.push(text.replace(drm, ''));
    else if (account.test(text)) found.account.push(text.replace(account, ''));
  }
  return tidy(Object.fromEntries(Object.entries(found).map(([key, texts]) => [key, texts.join(' / ')])));
}

// Most games have no notices at all, so empty ones are not kept.
function tidy(texts) {
  return Object.fromEntries(
    Object.entries(texts).map(([key, text]) => [key, text.trim()]).filter(([, text]) => text)
  );
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", reg: '®', trade: '™', copy: '©' };

function plainText(html) {
  return (html ?? '')
    .replace(/<br\s*\/?>/gi, ' / ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))
    .replace(/&([a-z]+);/gi, (_, name) => ENTITIES[name] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// --- developers, publishers, VAC and price, many games at once ---

const VAC = 8; // Steam's number for "Valve Anti-Cheat enabled"
let infoLanes = 0;

function readInfo() {
  while (infoLanes < INFO_LANES && infoLanes * INFO_AT_ONCE < infoTodo.size) {
    infoLanes++;
    infoLane().finally(() => infoLanes--);
  }
}

async function infoLane() {
  while (infoTodo.size) {
    const ids = [...infoTodo].slice(0, INFO_AT_ONCE);
    for (const id of ids) infoTodo.delete(id);
    let entries;
    try {
      await resting;
      entries = await readCatalogue(ids);
    } catch (error) {
      const batch = `info:${ids[0]}`;
      if (await wentWrong(error)) failures.set(batch, (failures.get(batch) ?? 0) + 1);
      if ((failures.get(batch) ?? 0) < TRIES) for (const id of ids) infoTodo.add(id);
      continue;
    }
    save(entries);
    for (const id of ids) {
      infos.set(id, entries[`info:${id}`]);
      learn(id);
    }
    queue = [];
  }
}

async function readCatalogue(ids) {
  const question = {
    ids: ids.map((id) => ({ appid: Number(id) })),
    context: { language: 'english', country_code: 'US' },
    data_request: { include_basic_info: true, include_release: true },
  };
  const answer = await get(
    `${API}/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(question))}`
  );
  if (!answer.ok) throw new Error(`Steam answered ${answer.status}`);
  const items = new Map();
  for (const item of (await answer.json()).response.store_items) items.set(String(item.id), item);

  const t = Date.now();
  return Object.fromEntries(ids.map((id) => {
    const item = items.get(id);
    if (item?.success !== 1) return [`info:${id}`, { t, ok: false }];
    const { developers = [], publishers = [] } = item.basic_info ?? {};
    const entry = { t, makers: [...new Set([...developers, ...publishers].map((maker) => maker.name))] };
    if (item.categories?.feature_categoryids?.includes(VAC)) entry.vac = true;
    const offer = item.best_purchase_option;
    const price = Number(offer?.original_price_in_cents ?? offer?.final_price_in_cents ?? 0) / 100;
    if (price) entry.price = price;
    const released = item.release?.original_steam_release_date ?? item.release?.steam_release_date;
    if (released) entry.year = new Date(released * 1000).getFullYear();
    return [`info:${id}`, entry];
  }));
}
