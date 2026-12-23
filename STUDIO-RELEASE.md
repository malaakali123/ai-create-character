# Tsukinagi Character Studio

This update continues commit d4f6c21 of malaakali123/ai-create-character. It keeps the static Studio, Mesh Live and the trusted player. The downloadable source includes local artwork, trained models, examples, tests and the separate ag-kit directory. The production chatbot is a different application.

## Run locally

1. Extract the source. Use Python 3.10+ for the static server and Node.js 22.12+ for the tests. Run all commands from this directory.
2. Run `python3 -m http.server 3000 --bind 127.0.0.1 --directory public`.
3. Open [Create](http://127.0.0.1:3000/studio/mesh/create.html), [eye editor](http://127.0.0.1:3000/studio/mesh/create.html?example=momo&repair=1) or [Mesh Live](http://127.0.0.1:3000/studio/mesh/). Use current Chromium with WebGL2. Do not open the HTML via file URLs. Localhost or HTTPS is needed for secure browser APIs.
4. For optional server routes use the Vercel CLI and `vercel dev` from the root instead. The static server has no API routes. Avoid exposing a development server or credentials publicly.

No build or paid API is required for local portrait fitting. Models are served from this project's public directory. Preserve MIME types for .mjs and .wasm and use a consistent deployment for models and scripts.

## Deploy to Vercel

Import the repository root as a project with the Other framework, no frontend build step, and public as the output directory. Keep api and lib at the root alongside vercel.json. Deploy a preview first. Check the Creator URL, one Fresh Scan, one saved draft, an exported ZIP in /ts-mesh/admin.html, and all character routes. The 4,000,000-byte limit is for one character, not the source distribution. Check Vercel plan limits for static assets, body size, function duration and bandwidth. Preserve WebGL, worker loading and same-origin framing when configuring response headers. Keep admin and paid routes behind authenticated access, with request quotas and rate limiting in the deployment. Verify 401/503 responses without sending a real provider request. Use a preview deployment for acceptance before promoting it.

### Server-only configuration

| Variable | Use |
| --- | --- |
| STUDIO_ACCESS_TOKEN | A long random operator credential for protected routes. Keep it out of public builds, query strings and character files. |
| OPENAI_API_KEY | Optional masked eye/mouth editing, explicit portrait generation and private companion services. |
| STUDIO_IMAGE_MODEL | Optional image model override. Check provider pricing first. |
| ROSELLE_MODEL, ROSELLE_VOICE_MODEL, ROSELLE_STT_MODEL | Optional companion, voice and transcription model overrides. |
| MESHY_API_KEY | Optional 3D reconstruction service, separate from the local mesh editor. |
| SUPABASE_URL, SUPABASE_ANON_KEY | Optional existing account integration. |
| SUPABASE_SERVICE_ROLE_KEY | Privileged publish and motion routes only. Never expose to a browser. Review setup.sql and access policies before enabling. |

Use separate preview and production secrets in Vercel Project Settings, then redeploy. The token gate is suitable for a trusted operator. Never distribute an operator token to end customers. Add backend authentication and per-user quotas before offering the paid tools to customers. The closed-eye route sends a 768 px square crop and mask. Apply only after comparing the candidate. Local lids and matching closed-eye import remain available without a key.

## Editor and formats

Use Smart fit for registered portraits and saved work. Fresh scan bypasses identity matching and saved geometry. Eye and lip scores are uncalibrated model responses. Inspect both eyes and shoulder pins even at high scores. On failure use 3-point fit in screen order, then scan around the anchors. Keep an original flattened scene on Face only. A single image cannot reveal missing pixels behind the subject. Use a cutout and separate layers for large motions.

Under Eye blending & repair, select a side and compare Closed, Half and the original at several zoom levels. Drag with Pan enabled to reposition the crop. Turn Pan off to paint. The overlay and mask are inspection aids. Copy settings leaves strokes, alignment and shape on the original side. Negative expansion contracts coverage. Highlight retention operates on bright visible parts of the opening. The tint, brush and lash controls affect locally generated lids. A matched imported closed image takes precedence at full closure. Its horizontal and vertical offsets are in percent of eye width. Intermediate poses combine the local eyelid path with aligned imported artwork. Hand-painted Petal and Stella use their original renderer until the selected side receives a lid edit. Reset this eye clears finish edits. Undo and redo use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.

Autosave uses local IndexedDB after a valid full build. Storage is per browser and origin. Save before closing the page. Duplicate creates a separate database entry. Export project writes a .tsproj editable backup with the original image and optional art, not a chatbot upload. Reopening computes derived maps as needed. Chatbot ZIPs are data-only v1 packages containing manifest.json, avatar.mavatar, and optional room.webp. Eye repairs are baked into sprites and retained as eyeFinish in the inner avatar.json. Keep the editable backup for future changes.

The export target is approximately 3.8 MB. If a new base texture is too large, the encoder first reduces precision by at most two levels per opaque color channel away from the face. It may then resample. Check the reported dimensions, edges, lashes and mouth before accepting. The app rejects oversized packages. In Mesh Live use MP4 export on a WebCodecs H.264 browser. Face close-up targets the rig's gaze center. A voice file replaces music, requires AAC encoding and must fit the timeline. Local signal level and zero crossings approximate opening and form. Prefer provided timed phonemes when available. Verify actual audio sync on deployment devices.

## Runtime and tests

The canonical engine, live controller, schema, package reader and mounting code live under public/studio/mesh. Shared voice and speech modules live in public/studio. Run `node mesh-tools/sync-runtime.mjs` after changes, then `node mesh-tools/sync-runtime.mjs --check`. Deploy the whole public/ts-mesh folder together. See ag-kit/START-HERE.md, server/controls.mjs, components, examples and tests. Never execute content from an uploaded ZIP. Validate before storing. The host owns auth, tenant isolation, file storage, CORS and versioned writes.

Run the following in Bash with Chromium on PATH and Python Playwright installed for the browser checks.

```sh
set -e
for file in tests/*.mjs ag-kit/tests/*.mjs; do node "$file"; done
node mesh-tools/sync-runtime.mjs --check
python3 tests/matte_browser.py
QA_TIMEOUT=240000 python3 tests/scan_browser.py
# These tests expect the static server on port 3000
python3 tests/repair_browser.py qa
python3 tests/eyes_browser.py captures
python3 tests/player_browser.py renders captures/*.zip
python3 tests/lid_render.py closeups 3000
python3 tests/diagnose.py stella mirei chibi amber
# Optional with ffmpeg
python3 tests/showreel.py qa/Momo-repair.zip demo.mp4
```

Review the printed scan method, screenshots and player renders. A successful render only verifies load and drawing. It cannot certify aesthetic quality or client comfort. The React fixture setup is in ag-kit/tests/browser/README.md.

## Attribution

The upstream mesh-avatar-studio repository was reviewed at 239565b3b81d4d28ef4f25e720e54d01cdd2d946. Keep the Yuki Shindo MIT notice in the studio and trusted player, the embedded fflate notice and all bundled font, codec and detector licenses. Upstream Miko artwork is separately licensed and was not added. Review rights for supplied character artwork, models, voices, music and any uploaded material before commercial publication.
