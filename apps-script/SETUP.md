# Life RPG Apps Script sync setup

This is a one-time setup in Ali’s Google account. After it is done, the phone and laptop only need the same sync code or QR.

The deployed web app URL is already set in `js/sync-config.js`. Devices read it from the app config.

## Deploy the web app

1. Open [https://script.google.com](https://script.google.com) while signed in as Ali.
2. Create a new project named `Life RPG Sync`.
3. Replace the default `Code.gs` with `apps-script/Code.gs` from this repo.
4. Open Project Settings and paste `apps-script/appsscript.json` into the manifest, or copy the same fields: execute as the deploying user, Drive scope.
5. Click **Deploy → New deployment → Web app**.
6. Set **Execute as: Me**.
7. Set **Who has access: Anyone**.
8. Authorize Drive access when Google asks. The script creates a private folder named `Life RPG Sync` in Ali’s Drive and stores only ciphertext files there.
9. Copy the web app URL. It looks like `https://script.google.com/macros/s/DEPLOYMENT_ID/exec`.

## Put the URL in the app

`SYNC_WEBAPP_URL` in `js/sync-config.js` already holds the deployed `/exec` URL. After this branch is published, every device will use that URL from the app config. Ali does not paste the URL, a GitHub token, or a Google token on each device.

## What the server stores

- A private Drive file per sync slot
- A capability hash, a revision number, and the encrypted envelope
- No sync code, no plaintext logs, goals, or profile data
