# denuNOPE privacy policy

Last updated: 29 December 2026

denuNOPE is a browser extension that hides games in SteamDB's lists. It reads game IDs from the SteamDB lists you open and asks Steam about those games. The answers stay in your browser. Nothing is sent to the developer.

## What it reads

On steamdb.info, denuNOPE reads the ID number of each game in the lists you open. It reads nothing else from the page, and it does not run on any other website.

## What it sends, and to whom

denuNOPE sends the game IDs to Steam, which is run by Valve, to look up each game's DRM, anti-cheat, account requirements, developer, publisher, price and release date. The addresses are store.steampowered.com and api.steampowered.com, always over HTTPS.

These requests carry no cookies, so they do not include your Steam login. As with any website, Steam can see your IP address and which browser you use. [Valve's privacy policy](https://store.steampowered.com/privacy_agreement/) covers what Steam does with that.

denuNOPE works through the whole list in the background. It continues after you close SteamDB and after you restart the browser, until the list is done. A list of 10,000 games downloads about 300 MB.

## What it keeps in your browser

- What Steam says about each game that was looked up, and when it was looked up
- Which switches you turned on, and how you left the menu
- Which games still have to be looked up

This takes about 2 MB for 10,000 games. An answer older than 30 days is looked up again the next time you open a list with that game. Removing denuNOPE deletes everything it has saved.

## Private windows

denuNOPE does not run in private or incognito windows.

## What the developer receives

Nothing. denuNOPE has no server, no analytics and no advertising, and your data is not sold or shared.

The use of information received from websites through denuNOPE complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements.

## Changes

If denuNOPE starts to handle data differently, this page will be updated first, and the change will be mentioned in the release notes.

## Contact

Open an issue at https://github.com/zoltan119/denuNOPE/issues. Issues are public, so please leave out anything personal.
