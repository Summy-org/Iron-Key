# Iron Key Remake hosting

The browser engine needs a top-level HTTPS page, WebGPU, shared WebAssembly memory, and the
COOP/COEP headers. GitHub Pages cannot run this Node service or set the required response
headers. The product page on GitHub Pages links to the separately hosted player.

## What is included

This service adapts the Node streaming server and browser player from
[Summy-org/gta-web-port](https://github.com/Summy-org/gta-web-port/tree/copilot/iron-key-remake-branding)
at revision `e1eeee4b6a218302f4406f6d9db6c77d80b0890d`. The upstream package
declares MIT for its server code. The upstream page credits
[shadany7824](https://github.com/shadany7824/iron-key-remake) for the original port.
Game assets are separate and retain their respective rights. Obtain permission for
public distribution before hosting them.

The included index describes one specific archive. No game bundle or credentials are
included. The service fails at startup if no authorized bundle is configured.

## Deploy

1. In Render, create a Node web service from **Summy-org/Iron-Key** on `main`.
   Set the root directory to `services/iron-key-remake`, build command to
   `npm install --omit=dev`, start command to `npm start`, and health check to
   `/__status`. The optional Blueprint is at
   `services/iron-key-remake/render.yaml`. See
   [Render Blueprint documentation](https://render.com/docs/infrastructure-as-code).
2. The Blueprint points `IRON_KEY_BUNDLE_URL` at the exact Archive.org bundle used by
   the upstream project. The server verifies the total size and range response at
   startup. A matching size alone does not verify archive contents. If you use another
   authorized copy, replace the URL in the host's environment settings. Keep signed
   URLs and credentials in host settings, never in the repository.
3. Alternatively, set `IRON_KEY_MIRROR_DIR` to an extracted
   `mirror/iron-key-remake.com` directory on the server. This requires enough persistent
   disk for the extracted files. The mirror option takes precedence over the URL.
4. After deployment, visit the service's `/__status` and `/play` on HTTPS. Test in
   recent Chrome or Edge with WebGPU and hardware acceleration. Confirm the actual
   engine reaches its title screen.
5. Set the public `playUrl` in the repository's `remake-config.json` to the service's
   HTTPS `/play` URL. Commit that change to enable the product's launch button.

The game streams large amounts of data on first use. Plan for bandwidth, cache space,
and memory. The default cache is a 256 MiB temporary directory and can be lost on
restart. Set `IRON_KEY_CACHE_DIR` to a writable directory if needed. Do not assume
the free hosting tier can support public traffic. No WebSocket service is required by
this port. The server uses HTTP ranges and `POST /data/batch`.

## Local checks

Use Node 20 or newer. Set one of the bundle environment variables, then run
`npm start` from this directory. Open `http://localhost:10000/play`. Localhost is a
secure context for browser development. Run `npm test` for offline server and UI
checks. Full gameplay requires the authorized bundle and a compatible GPU.

