'use strict';

// SteamDB sends its whole list with the page, but its own script then keeps only the rows
// of the current page. This notes every game just before that happens, and hands the list
// to the background right away.
const listed = [];

document.addEventListener('readystatechange', () => {
  for (const row of document.querySelectorAll('tr.app[data-appid]')) listed.push(row.dataset.appid);
  if (listed.length) browser.runtime.sendMessage({ list: listed }).catch(() => {});
}, { once: true });
