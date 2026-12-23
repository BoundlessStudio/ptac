# Save links

The game keeps ten format 4 journeys in the existing browser storage namespace. A player can explicitly send an encrypted snapshot of one valid slot. Local autosaves, preferences and Community League data stay on the device. File-based play keeps the JSON backup controls and makes no transfer requests.

## Transfer flow

1. [The sender](../src/save-transfer.js) checks the same format and size rules as Export. It generates a random 256-bit identifier and a separate six-digit code. The URL fragment and QR contain only `#save=` and the identifier.
2. Web Crypto derives a proof and an AES-GCM key with HKDF. The browser compresses and encrypts the save with a fresh IV. Only a lookup digest, proof and encrypted payload go to the same-origin `POST /api/save-links` endpoint. The database keeps a digest of the proof. The URL, code and plaintext stay out of server storage.
3. Opening a link shows the code prompt. `POST /api/save-links/open` checks expiry and spends incorrect attempts atomically. The browser decrypts the result, bounds decompression to the 32 MiB file limit, then validates the journey before showing the slot picker.
4. Confirmation rechecks the chosen slot against what the player saw. A quota error, blocked storage, changed slot or cancellation keeps the original and the transfer available. A successful write sets Continue to the chosen slot and requests removal through `POST /api/save-links/remove`. The sender can use the same endpoint to disable the link. A copy already unlocked on another device cannot be recalled.

Links become inaccessible after 24 hours or six wrong codes. Expired rows are removed on attempted access and in bounded batches on later uploads. The Worker accepts up to 24 uploads per 15-minute window per client, using a rotating address digest. Transfers are limited to 1 MiB compressed. Larger files can still use JSON export. Keep transfer bodies, codes, proofs and full link URLs out of logs.

## Build and verify

- Run `npm run build` and `npm start` with Node 24. The loopback preview runs the same [request handler](save-links.js) against a separate in-memory SQLite database. It resets on restart. Loopback links work only on the same computer.
- Run `npm run test:save-links` for service checks and browser tests. To test the hosted client bundle, run `npm run build:candidate` followed by `node tests/save-sharing.mjs --candidate --all`. Add `--capture` to inspect local test layouts under `.work/save-links/screens`.
- The linked Site uses its existing project ID, `"d1": "DB"` and no `static` configuration. `npm run build:site` writes the game under `dist/client`, the Worker under `dist/server/index.js`, and the ordered [schema migrations](drizzle) under `drizzle/`. A separate unlinked staging build can use `TACTICS_SITE_DIR` and `node tools/site.mjs --worker` after `npm run build`.
- Apply the migrations to the D1 binding before serving the Worker. Sites applies them during deployment. Keep the database and server files outside the public asset directory. Keep the same public game origin so existing browser saves remain accessible.
