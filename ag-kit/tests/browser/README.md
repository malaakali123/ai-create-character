# Optional Chromium integration test

Run in a disposable copy of the extracted kit. The test uses a Chromium binary at /usr/bin/chromium. Adapt the executable path to the local environment. The loopback HTTP server only serves the site folder. Run sandboxed when your environment supports it. Remove --no-sandbox from the test launcher outside a disposable isolated container.

From the kit root on Linux with Python Playwright and Node available, use the following commands. The test fixture imports the same MeshView and MeshAdmin as the adapter. It has no dependency on the client's private helper modules.

```sh
cd tests/browser
mkdir -p site
cp -r ../../components .
cp -r ../../public/ts-mesh site/
cp ../../examples/Roselle-Chatbot.zip site/roselle.zip
cp index.html site/
cp main.tsx.fixture main.tsx
npm install --no-save react@19 react-dom@19 esbuild@0.25
./node_modules/.bin/esbuild main.tsx --bundle --outfile=site/test.js
python check.py
```

The client app, TTS endpoint, live call and database are outside this fixture. Sign off each in staging.
