<p align="center"><img src="docs/banner.png" alt="denuNOPE. Hide DRM'd games on SteamDB." width="760"></p>

<p align="center"><b>Hide games on SteamDB by DRM, anti-cheat, launcher or publisher.</b><br>
A free, open source extension for Firefox and chromium browsers.</p>

**[Get it for Firefox](https://addons.mozilla.org/firefox/addon/denunope/)** · **[Get it for Chrome](https://chromewebstore.google.com/detail/denunope/haegmojciikpbbkgmbdaljfhblciacgn)** · [Privacy policy](PRIVACY.md) · [Report a problem](../../issues)

![SteamDB's sales page with the denuNOPE menu open. Denuvo is ticked, and the button says 14 games are hidden.](docs/menu.jpg)

SteamDB can't filter its lists by Denuvo. denuNOPE adds a switch for it, and 114 more.

## What it does

Open any list on SteamDB, such as Sales, and click the denuNOPE button in the bottom-left corner. Tick what you don't want to see. Matching games disappear from the list, or fade if you prefer.

| Category | Some of the switches |
|---|---|
| DRM | Denuvo, EA online activation, Enigma, SecuROM |
| Kernel-level anti-cheat | Easy Anti-Cheat, BattlEye, EA Javelin |
| Other anti-cheat | VAC |
| Launchers and accounts | Ubisoft Connect, EA app, Rockstar, Battle.net |
| Developers and publishers | Activision, Bethesda, Blizzard, Capcom, EA, Konami, Rockstar, Sega, Ubisoft |

Only Denuvo is on at first. The number on the button is how many games are hidden on the page.

## Install

- **Firefox and Zen** (Firefox 142 or newer): [denuNOPE on Firefox Add-ons](https://addons.mozilla.org/firefox/addon/denunope/)
- **Chrome, Brave, Edge and other Chromium browsers** (version 120 or newer): [denuNOPE on the Chrome Web Store](https://chromewebstore.google.com/detail/denunope/haegmojciikpbbkgmbdaljfhblciacgn)

### Without the Chrome Web Store

1. Download the Chromium zip from the [latest version](../../releases/latest) and unzip it into a folder you want to keep.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

**To update,** put the new files in the same folder and press the reload button on that page. Removing the extension deletes everything it has looked up.

If you switch to the store version later, remove this one, or both will run. The store version starts its first scan again.

## How it works

SteamDB doesn't show DRM in its lists. denuNOPE takes the game IDs from the list, reads each game's page on the Steam store and searches it for keywords. There is no built-in list of games.

- **The first scan takes a while.** Browsers open six connections to Steam's store, which comes to about 15 games a second. SteamDB's longest lists have 10,000 games. That takes ten minutes or more and downloads about 300 MB.
- **You don't have to wait for it.** The likeliest games are checked first. The scan runs in the background and continues after you close SteamDB.
- **Results are kept for 30 days,** so the next visit is quick.

## Privacy

denuNOPE sends the IDs of the games in the list to Steam, without your login or cookies. The results and your settings stay in your browser, and nothing goes to the developer. It doesn't run in private windows. The [privacy policy](PRIVACY.md) has the details.

## Known limits

- Some games use DRM, anti-cheat or a launcher without saying so on Steam. Those stay visible.
- A game is visible until it has been checked. If you scroll fast on your first visit, you can still see some that disappear a moment later.
- Adult-only games take the longest, because their Steam pages need a login and denuNOPE has to look them up another way.
- Of the Chromium browsers, only Brave has been tested.

## Changing it

Every switch and its keyword is in [`extension/filters.js`](extension/filters.js). To pack both versions, run `python build.py`. The code has no dependencies.

If a name is missing or a game is hidden by mistake, please [report it](../../issues) with a link to the game on Steam.

## Licence

Copyright (C) 2026 the denuNOPE author.

denuNOPE is free software under the [GNU General Public License, version 3](LICENSE). You may use, study, share and change it. If you pass on a changed version, it has to come with its source code under the same licence. There is no warranty.

denuNOPE is an independent project. It is not made or endorsed by SteamDB, Valve or Denuvo.
