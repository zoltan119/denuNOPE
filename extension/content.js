'use strict';

(async () => {
  const ROWS = 'tr.app[data-appid]';
  const NEXT_ROWS = 40; // how far below the screen counts as coming up

  // --- settings ---

  const settings = { on: ['drm:denuvo', 'kernel:denuvo', 'cheat:denuvo'], show: false, open: ['drm'] };
  // The background is already saving answers, so listen before reading what is there.
  const early = [];
  let receive = (changes) => early.push(changes);
  browser.storage.onChanged.addListener((changes) => receive(changes));
  const saved = await browser.storage.local.get(null);
  Object.assign(settings, saved.settings);
  let enabled = new Set(settings.on);

  // Every save is signed, so this page can tell its own saves from another tab's.
  // Its own are already applied, and by the time they are reported back they can be
  // older than what was clicked since.
  const thisPage = `${Date.now()}-${Math.random()}`;
  function saveSettings() {
    const { show, open } = settings;
    browser.storage.local.set({ settings: { on: [...enabled], show, open: [...open], from: thisPage } });
  }

  // --- what Steam says about each game ---

  const pages = new Map(); // app id -> the notices on its store page
  const infos = new Map(); // app id -> its developers, publishers and VAC
  const matches = new Map(); // app id -> the filters its wording matches

  function remember(key, entry) {
    const [kind, id] = key.split(':');
    const target = { page: pages, info: infos }[kind];
    if (!target || !entry) return;
    target.set(id, entry);
    matches.delete(id);
  }
  for (const [key, value] of Object.entries(saved)) remember(key, value);

  // Earlier versions saved their conclusions instead of the wording.
  const old = Object.keys(saved).filter((key) => key.startsWith('app:'));
  if (old.length) browser.storage.local.remove(old);

  function matchesOf(id) {
    let found = matches.get(id);
    if (!found) matches.set(id, (found = classify({ ...pages.get(id), ...infos.get(id) })));
    return found;
  }

  // --- the button and the panel ---

  const host = document.createElement('div');
  host.id = 'denunope';

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  const pill = make('button', 'pill');
  pill.type = 'button';
  pill.setAttribute('aria-expanded', 'false');
  pill.setAttribute('aria-controls', 'denunope-panel');
  const pillCount = make('span', 'pill-count');
  pill.append(make('span', 'pill-name', 'denuNOPE'), pillCount);

  const panel = make('section', 'panel');
  panel.id = 'denunope-panel';
  panel.hidden = true;
  panel.tabIndex = -1;
  panel.setAttribute('aria-label', 'denuNOPE filters');

  const head = make('header', 'head');
  const summary = make('p', 'summary');
  const showLabel = make('label', 'show');
  const showBox = make('input');
  showBox.type = 'checkbox';
  showBox.checked = settings.show;
  showBox.addEventListener('change', () => {
    settings.show = showBox.checked;
    saveSettings();
    refresh();
  });
  showLabel.append(showBox, make('span', '', 'Dim matches instead of hiding them'));
  head.append(make('h2', '', 'Hide games with'), showLabel);

  const list = make('div', 'list');
  const boxes = new Map(); // tag -> its checkbox
  const groups = [];

  for (const category of CATEGORIES) {
    const group = make('details', 'group');
    group.open = settings.open.includes(category.id);
    group.addEventListener('toggle', () => {
      settings.open = groups.filter((g) => g.group.open).map((g) => g.category.id);
      saveSettings();
    });

    const title = make('summary', 'group-title');
    const state = make('span', 'group-state');
    title.append(make('span', 'group-name', category.name), state);

    const tags = category.filters.map((filter) => `${category.id}:${filter.id}`);
    const all = make('button', 'all');
    all.type = 'button';
    all.addEventListener('click', () => {
      const turnOn = !tags.every((tag) => enabled.has(tag));
      for (const tag of tags) turnOn ? enabled.add(tag) : enabled.delete(tag);
      saveSettings();
      refresh();
    });

    const body = make('div', 'filters');
    if (category.note) body.append(make('p', 'note', category.note));
    body.append(all);
    category.filters.forEach((filter, i) => {
      const tag = tags[i];
      const row = make('label', 'filter');
      const box = make('input');
      box.type = 'checkbox';
      box.addEventListener('change', () => {
        if (box.checked) enabled.add(tag);
        else enabled.delete(tag);
        saveSettings();
        refresh();
      });
      row.append(box, make('span', 'filter-name', filter.name));
      body.append(row);
      boxes.set(tag, box);
    });

    group.append(title, body);
    list.append(group);
    groups.push({ category, group, state, all, tags });
  }

  panel.append(head, list, summary);
  host.append(panel, pill);

  function openPanel(open, fromToolbar = false) {
    panel.hidden = !open;
    pill.setAttribute('aria-expanded', String(open));
    host.classList.toggle('from-toolbar', open && fromToolbar);
    refresh();
  }
  browser.runtime.onMessage.addListener((message, sender, answer) => {
    if (!message.toggle) return;
    answer(true);
    openPanel(panel.hidden, true);
    if (!panel.hidden) panel.focus();
  });
  pill.addEventListener('click', () => openPanel(panel.hidden));
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      openPanel(false);
      pill.focus();
    }
    event.stopPropagation(); // keeps typing here from triggering SteamDB's shortcuts
  });
  document.addEventListener('pointerdown', (event) => {
    if (!panel.hidden && !host.contains(event.target)) openPanel(false);
  });

  let resting = false;
  const number = new Intl.NumberFormat();

  // The button has the only number: how many games are hidden on this page right now. The
  // user asked for no others, because they are never final while games are being checked.
  function updatePanel(total, hidden, unknown, ahead) {
    host.hidden = total === 0 && panel.hidden;
    pillCount.textContent = settings.show
      ? `${number.format(hidden)} dimmed`
      : `${number.format(hidden)} hidden`;

    for (const [tag, box] of boxes) box.checked = enabled.has(tag);
    for (const { state, all, tags } of groups) {
      state.textContent = tags.some((tag) => enabled.has(tag)) ? 'on' : '';
      all.textContent = tags.every((tag) => enabled.has(tag)) ? 'Turn all off' : 'Turn all on';
    }

    if (!total) {
      summary.textContent = 'There is no list of games on this page.';
    } else if (!unknown && !ahead) {
      summary.textContent = 'Every game in this list has been checked.';
    } else if (resting) {
      summary.textContent = 'Steam is not answering right now. Checking goes on by itself in a moment.';
    } else if (unknown) {
      summary.textContent = 'Still checking this list on Steam, so more games may disappear.';
    } else {
      summary.textContent = 'This page is done. Still checking the other pages.';
    }
  }

  // --- marking rows and asking about unknown ones ---

  const onScreen = new Set();
  const watched = new WeakSet();
  const screenWatcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) onScreen.add(target);
      else onScreen.delete(target);
    }
    schedule();
  }, { rootMargin: '400px' });

  // The background works through the list by itself. This only tells it what is on screen,
  // and about games that were not in the list when the page loaded. Chromium unloads the
  // background when it is idle, which closes the port. It is opened again when needed.
  let port = null;
  let lastTold = '';
  const handedOver = new Set();

  function hangUp() {
    port = null;
    lastTold = '';
    setTimeout(schedule, 1000);
  }

  function tellBackground(message) {
    if (!browser.runtime?.id) return; // the extension was updated or removed
    try {
      if (!port) {
        port = browser.runtime.connect();
        port.onMessage.addListener((message) => {
          resting = message.resting;
          schedule();
        });
        port.onDisconnect.addListener(hangUp);
      }
      port.postMessage(message);
      for (const id of message.list) handedOver.add(id);
    } catch {
      hangUp();
    }
  }

  function refresh() {
    const rows = document.querySelectorAll(ROWS);
    let hidden = 0;
    let unknown = 0;
    for (const row of rows) {
      const id = row.dataset.appid;
      const match = matchesOf(id).some((tag) => enabled.has(tag));
      const mark = match ? (settings.show ? 'dim' : 'hide') : null;
      if (row.getAttribute('data-denunope') !== mark) {
        if (mark) row.setAttribute('data-denunope', mark);
        else row.removeAttribute('data-denunope');
      }
      if (match) hidden++;
      if (!pages.has(id) || !infos.has(id)) unknown++;
      if (!watched.has(row)) {
        watched.add(row);
        screenWatcher.observe(row);
      }
    }

    const here = [...rows].map((row) => row.dataset.appid);
    const below = [...rows].findLastIndex((row) => onScreen.has(row)) + 1;
    const unread = (ids) => ids.filter((id) => !pages.has(id));
    const message = {
      screen: unread([...onScreen].filter((row) => row.isConnected).map((row) => row.dataset.appid)),
      next: unread(here.slice(below, below + NEXT_ROWS)),
      list: here.filter((id) => !handedOver.has(id)),
    };
    const told = JSON.stringify(message);
    if (told !== lastTold && (port || message.screen.length || message.next.length || message.list.length)) {
      lastTold = told;
      tellBackground(message);
    }
    const ahead = unread(listed).length;

    updatePanel(rows.length, hidden, unknown, ahead);
  }

  // On a page with thousands of rows a refresh takes a while, so there it happens less often.
  let timer = 0;
  let took = 0;
  function schedule() {
    timer ||= setTimeout(() => {
      const start = performance.now();
      timer = 0;
      refresh();
      took = performance.now() - start;
    }, Math.min(Math.max(50, took * 10), 1000));
  }

  receive = (changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key === 'settings' && newValue) {
        if (newValue.from === thisPage) continue;
        settings.show = newValue.show;
        enabled = new Set(newValue.on);
        showBox.checked = settings.show;
      } else {
        remember(key, newValue);
      }
    }
    schedule();
  };
  early.forEach(receive);

  // SteamDB swaps rows in and out when you sort, filter or change page.
  new MutationObserver((changes) => {
    if (changes.some((change) => !host.contains(change.target))) schedule();
  }).observe(document.body, { childList: true, subtree: true });

  host.hidden = true;
  document.body.append(host);
  refresh();
})();
