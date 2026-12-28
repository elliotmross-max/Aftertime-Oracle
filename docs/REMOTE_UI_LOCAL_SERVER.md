# Open Aftertime Remote Studio directly on the local Move network

The Move package includes a small supervised LAN service. Open **`http://move.local:7731/`** in a browser on the same network. It redirects to Aftertime's Remote Studio and uses the whole browser viewport without the Schwung Manager page around it. The Manager-hosted URL on port 7700 remains available as a fallback.

The service is a narrow reverse proxy to Schwung Manager on the Move. It forwards the browser's same-host session cookie, rewrites the Manager origin for its Remote API, and carries the `/ws/remote-ui` WebSocket. The Remote Studio still talks to the installed Overtake through Schwung; the service does not run audio or touch the audio callback. It is supervised at normal priority by Schwung Manager.

Port 7731 is reserved for Aftertime so it can coexist with Fever Dream's port 7730. `http://move.local:7731/__aftertime/health` reports whether the service is running. A cross-origin request is rejected. The live clean-client test loaded the direct page and reached MOVE LINK ACTIVE without signing in.

## Manager fallback

```text
http://move.local:7700/api/remote-ui/module-assets/aftertime-oracle/web_ui.html?schwungStandalone=1&tool=1
```

Or use `http://move.local:7700/remote-ui` and select the **Tool** tab. The Remote Studio header distinguishes a missing API, an unloaded Oracle and an active link. A working direct page should reach **MOVE LINK ACTIVE** after Aftertime is loaded in a slot.

## Service lifecycle

The module manifest declares `aftertime-server` as a Schwung background service. Schwung owns process supervision and CPU limits; the install step enables the service through Manager's device-local service endpoint. On Move, the service is enabled and running for module 0.20.44. Its health endpoint returned HTTP 200 after the module replacement, and a clean Chrome client loaded the installed page through port 7731, reached MOVE LINK ACTIVE at 390×844, and found all eight Synth page targets inside the viewport at 40 px height. The three main areas were SYNTH, SAMPLER and VISUALIZER. Browser-side live hardware parameter control, mobile Safari acceptance and the user's own browser remain open. If port 7731 is occupied, the service log in `/data/UserData/schwung/services/aftertime-oracle.log` records the bind error.
