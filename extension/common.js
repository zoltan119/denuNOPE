'use strict';

// Chromium calls this "chrome".
globalThis.browser ??= globalThis.chrome;

// How long an answer is trusted before Steam is asked again.
function isFresh(entry) {
  const days = entry.ok === false ? 3 : 30;
  return Date.now() - entry.t < days * 24 * 60 * 60 * 1000;
}
