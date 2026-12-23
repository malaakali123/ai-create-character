# Roselle in the Moonlit Library

Open /studio/mesh/companion.html in a WebGL 2 browser. Use Play preview for a directed, voiced sequence. Press Stop preview or type to interrupt. Open the envelope to enter an interactive story. Tap the book, pen or ribbon, give a rose, change the lighting or share tea. Turn sound on before starting a call. Headphones help with echo.

The MP4 is a directed performance rendered from the two rigs with timed speech. It illustrates the intended reactions. It does not measure the latency of a network call.

## What ships where

| Package | Destination |
| --- | --- |
| Roselle-Chatbot.zip | Library look, Tsukinagi Mesh v1 admin uploader |
| Roselle-Tea-Chatbot.zip | Separate Starlight look linked to the same character |
| Tsukinagi-Player-Kit.zip | Developer install with the headless controller, validator and Next.js example |
| Tsukinagi-Studio-Live.zip | Full authoring site, companion UI, private APIs and local preview server |

Keep the two character uploads separate. Each one is below 4,000,000 bytes and includes a background. Audio, conversations and the shared renderer live outside those files. For the production site, wire actual chatbot events as described in Antigravity.md under Roselle companion integration. Existing RigForge uploads should keep their existing renderer.

## Modes

1. The static room works with no API key. The interactive story, gifts, outfit changes, journal, weather and pre-recorded English lines with timed mouth shapes are included. The guided scenes are authored. Free conversation, speech recognition and new speech require an API.
2. The private local preview uses a small Qwen2.5 1.5B model, the Kokoro af_heart English voice with timing from the duration predictor, and English Vosk speech recognition. New replies can take several seconds on a CPU. The model may give inaccurate or repetitive answers. Use English for the call. Recognition waits for a pause, then sends mono PCM audio. Speaking again can interrupt playback.
3. The supplied Vercel routes use OpenAI if configured. Use a private Studio deployment for review. The Vercel voice endpoint returns audio, so the player falls back to an audio analyser for generated lines. The included story recordings retain their phoneme timing. An existing chatbot may provide its own assistant voice stream or exact cue times.

## Run a local private preview

Extract the full source. The following commands assume Python 3.12, Linux and a CPU wheel compatible with your system. The optional models download separately and require about 1.3 GB plus dependencies. The installer verifies each model against the provided checksums. The first installation may need build tools for llama-cpp-python if a matching wheel is unavailable.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r preview/requirements.txt
python preview/install.py
PORT=3000 python preview/server.py
```

Open http://localhost:3000/studio/mesh/companion.html. Serve on a trusted private network. The server is for local review, with no account isolation or public traffic controls. The API does not save conversation or microphone recordings on disk. A deliberately saved note, name, story bookmark, visit count, gift totals and settings persist in browser storage. Free conversation shares the latest note and name with the configured model. Clear the journal on shared devices. Local storage is per browser origin and is separate from a signed-in chatbot account.

To replace a recorded line, edit public/studio/mesh/companion/lines.json, remove the corresponding timing file in companion/audio, and run python preview/record.py with FFmpeg on PATH. To render the provided five scripted exchanges again, run the local server on port 3000, install the optional Python playwright package, run playwright install chromium and run python preview/render_movie.py. This replaces the included MP4 in your local copy. The renderer requires a WebGL2 and H.264 capable Chromium build and FFmpeg. Run node tests/companion.mjs from the project root on Node 24 for archive validation and mock API checks.

## Private Vercel review

Use the extracted Studio source folder as the Vercel project root. Leave the static output directory as public. Exclude .venv, downloaded models, audio captures and secret files from deployments. Set OPENAI_API_KEY and a long random STUDIO_ACCESS_TOKEN in the deployment’s server environment. Open Settings, Private deployment, and enter the Studio token for this tab. Never share the OpenAI key with a browser. Requests to this service may incur provider charges. Optional server settings are ROSELLE_MODEL, ROSELLE_VOICE_MODEL, ROSELLE_VOICE and ROSELLE_STT_MODEL.

Do not expose the authoring access token to customers. For a public rollout use the chatbot’s authenticated and rate-limited backend, implement account-scoped memory with consent and deletion, apply conversation safety policies, and test actual phones, audio routing, latency and load with production credentials. Close the mic when the app leaves the foreground. The client demonstration uses an English AI voice. Inform customers that the character and voice are synthetic.

## Authoring

Start with /studio/mesh/create.html?example=roselle or ?example=tea. Use Test motion for blinks, gaze, speech and a smile. Chatbot ZIP validates the final archive before saving. New images use local detection where possible. Review the curves and shoulders on every new character. A blocked or extreme profile may need manual anchors. The two provided rigs have hand-fitted contours and motion zones. A single illustration cannot show every hidden surface, arbitrary body pose or full 3D rotation. Choose separate portraits for major outfit and pose changes.

## Software and model sources

The mesh renderer is adapted from shinshin86/mesh-avatar-studio under the included MIT license. Keep the renderer, font and component licenses with distribution. The Story UI uses DM Sans and Cormorant Garamond under the OFL. Optional model sources and pinned file hashes are in preview/install.py and preview/checksums. Review the provider model cards and voice rights before commercial use.

- https://github.com/shinshin86/mesh-avatar-studio
- https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF
- https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
- https://huggingface.co/hexgrad/Kokoro-82M
- https://alphacephei.com/vosk/models
