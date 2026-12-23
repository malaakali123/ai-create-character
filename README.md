# Tsukinagi Character Studio
See [setup and deployment](STUDIO-RELEASE.md), [Roman Urdu guide](GUIDE-ROMAN-URDU.md) and [release handover](HANDOVER.md).

### Mirei · Keeper of the tides

The Studio header and Mesh Creator feature Mirei. Use `/studio/mesh/mirei.html` as the visitor link on your deployed domain. This page uses the actual downloadable character archive. It includes a Japanese voice sample and a local audio picker. Open `/studio/mesh/?example=mirei` for full controls and video recording, or `/studio/mesh/create.html?example=mirei` for the eye and mouth editor. Original portrait and backdrop are under `public/studio/assets/`. The browser needs WebGL2.

Upload only `public/studio/mesh/Mirei-Chatbot.zip` in the chatbot admin. The host requires the shared Tsukinagi player and audio bridge. The archive contains a rig, settings and backdrop. Voice comes from the application. Run `node tests/mirei.mjs` from the package root to check the supplied archive. Mesh Creator saves edited drafts on the current device. Re-export after making changes.

Read [Roselle setup](Roselle-Setup.md) for the interactive companion, private preview, voice services and admin uploads. Open /studio/mesh/companion.html to begin.
Visibility and setup for the new mesh player, local editing, and chat test are documented in [MESH.md](MESH.md).

A local-first editor for static browser-based 2D avatars. Choose a template, upload portrait art, or enable the optional server route to generate new portraits from prompts. Face anchor detection runs in the browser with MediaPipe. Drafts and uploaded art are saved in IndexedDB on the current browser. Export each finalized character before switching devices.

## Deploy the Studio on Vercel

1. Extract this package and import the folder as a new project in Vercel. Use the Other framework preset. Keep the included output directory and function configuration.
2. The editor, upload workflow, and auto-rig work immediately.
3. To enable **Generate with AI**, add the server-side environment variables `OPENAI_API_KEY` and `STUDIO_ACCESS_TOKEN`, then redeploy. Use a private, random value for the access token. Enter that token in the Studio generation form. Image generation uses your OpenAI API account and requires access to the image model. The API key stays server-side. Keep the Studio token private and rotate it if shared.
4. Export a character. For your live Tsukinagi site, copy the exported `public/characters/` folder into the app repository. Follow the exported README to mount the iframe and connect the existing reply audio player. Use your existing Tsukinagi Vercel configuration when adding character folders.

For local editing without the generation API, serve the static directory with `python -m http.server 3000 --directory public`. To work on the API locally, use `vercel dev` with your server-side variables.

## Portrait and motion workflow

Use front-facing, approximately 9:16 waist-up artwork with both eyes and the lips visible. Open **Face rig** and use Auto-place anchors or adjust them manually. Test blinking, gaze and speech before exporting. Upload outfit art with the same pose and crop for the cleanest blend. The Rose and Jade buttons tint eligible garment pixels rather than replace geometry.

Character exports bundle their own runtime, art, configuration, preview audio, and reply audio bridge. They run without the Studio, the AI key, or MediaPipe. The motion uses 2D image deformation and audio amplitude. The exact result depends on the portrait and face-anchor placement.

## Third-party vision assets

The bundled MediaPipe Tasks Vision runtime and Face Landmarker model are loaded only to place face anchors in the editor. The folder `public/vision` includes the Apache 2.0 license and source references. Face images are processed in the browser for this operation.

## Live portrait controls

Use Full body for the complete transparent Koharu artwork. Portrait view zooms into the face. Scene controls let you choose a separate background color, image or transparency. Download character PNG saves the source cutout. Export character bundles the animated viewer, active look, separate background and speech bridge.

For other artwork, use a transparent PNG or Remove portrait background. Inspect hair and fine details before exporting. The segmentation model can miss accessories or retain nearby scenery. Restore original art is available. Use a matching transparent outfit image when changing costumes.

The Face rig settings control eyelid width, eye travel, blink duration and mouth width. Return to Customize for cursor following. Speech uses spectral estimates or optional timed mouth cues supplied by the chat audio integration. See the character ZIP for the timing format.

## Wardrobe, camera and hair

Select Koharu and choose Wardrobe → Celestial to try the alternate full gown. Use the Customization tab to pan the character. In Wardrobe, dragging a selected dress moves that dress. Scroll or pinch to zoom and press the zoom percentage to restore the original view. Full body resets framing.

- For complete costume replacements, select Full character and upload a front-facing portrait in the new clothing. Match the original pose, image proportions and face position. The outfit blends in below the chin.
- For accessories or overlays, choose Dress only and upload a cropped transparent PNG or WebP. Adjust size, position, angle and opacity. The original outfit remains visible around a smaller overlay.
- Select a dress thumbnail to edit its fit. Lock proportions links width and height. Each outfit keeps independent settings. The PNG button renders a full-resolution still with the current clothes and no scene. Export character saves all outfits, framing and live motion controls in the viewer.
- Hair sway uses a region on either side of the face and a damped spring. Adjust length, sway and breeze for each portrait. On short hairstyles or busy backgrounds, reduce sway to avoid moving adjacent details. The editor stores drafts locally in the browser.

The exported viewer supports drag, pinch, wheel zoom and double-click reset. For an embedded viewer, keep chat and viewer on the same origin. The audio bridge supports dress-0, dress-1 and subsequent saved outfit IDs.

## Easy and Pro workflow

1. Click New character and choose a template, portrait upload, or generation. Generate with AI can request up to three portraits, billed separately by the image provider. Use Wardrobe → AI outfit fitting for the two-image edit flow.
2. Easy mode includes a personality preset, resting expression, reactions, voice selection and automatic face and shoulder detection. Voice file adds a recording to the local voice list. Templates include a Japanese preview. Personality affects motion and expression defaults. Your app owns the conversation prompt and TTS.
3. In Pro → Face rig, click Scan face & body. Review alignment and enable Joint & mesh editor to move detected control points. Eye, mouth and shoulder anchors drive the current portrait renderer. The remaining mesh and joint data can be exported for additional rig work. Extract portrait layers produces confidence masks applied to the original pixels, with a JSON landmark file. It cannot reconstruct details hidden behind another layer.
4. In Pro → Customize, add timed gestures and expressions, loop a sequence, or save it to Library. History saves up to twelve explicit local checkpoints per character. Project ↓ and Import move editable projects between browsers. A project file can include all uploaded voices. The playable export includes only the selected voice.
5. 3D Lab opens a separate GLB editor. Upload a self-contained glTF 2.0 binary with embedded motions. The bundled CC0 character includes 14 clips. The exported viewer loads the model and selected clip using the bundled model-viewer runtime. The 2D speech rig applies to the portrait viewer only.

## Publishing

Publish locally writes a snapshot in the browser. Open its URL in another tab in the same browser profile and origin. Publishing again updates the same ID. Cloud publishing requires the server configuration below.

Use a dedicated Supabase project. Run setup.sql in its SQL editor. It creates a public read bucket called characters and a server-managed shared motion table. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and a strong random STUDIO_ACCESS_TOKEN in Vercel server settings. Only the Studio owner should have the token. OPENAI_API_KEY enables images. Deploy the extracted directory with the included Vercel configuration. Keep credentials out of browser code and character packages. Cloud publishing sends a public character snapshot including the selected audio and wardrobe to the bucket by signed upload. Shared motions are public free presets. No billing or individual user identity service is included.

For automatic updates inside Tsukinagi, serve the Studio static files under /studio/ on the same origin as the chat app and place the supplied server functions under /api/. Adjust the client paths from ./api/ to /api/ for this layout. Use the URL provided by Publish to cloud in your chat iframe. Import connectKoharu from audio-bridge.js in the parent page and attach the reply player on playback. Send avatar.react('Listening') on typing and avatar.react(reply.emotion,3500) on a response using the supported names. Your chat service provides emotion labels. A separately hosted viewer will display but the same-origin voice bridge requires a matching origin.

Third-party assets include MediaPipe, Google model-viewer and Robot Expressive. Source and license files are included under public/vision and public/assets.

## Live lip calibration

1. Select Pro → Face rig. Click Focus lips. Use Rest while positioning the center on the seam between the upper and lower lips. Place the turquoise handles at both corners. The mouth initially follows the eye angle. Tilt correction is relative to that angle.
2. Set Smile curve and Asymmetry to trace the original lip line. Inspect the magnified preview. Use A, E, I, O, U to hold a mouth pose, or Live to follow the audio. Loop voice repeats the sample in the editor.
3. Adjust opening height, upper lip share, corner taper, teeth visibility and jaw movement while listening. Hide guides for a clear view. The current tuning travels with the project, published profile and exported viewer. The test pose and guide visibility are editor-only.
4. For artwork with parted lips or facial hair, check the original seam carefully. A single static portrait does not contain the hidden teeth, tongue and side views. The viewer estimates the mouth interior procedurally.

## Rigged portrait export and account setup

Scan face and body, enable Joint & mesh editor, and move the detected joints before using Open rig in 3D Lab. The conversion uses the original full portrait, its alpha and body joints. The GLB contains a depth-curved, skinned front surface with 15 joints. The rear repeats the same artwork. Idle, Tilt, Nod and Turn are embedded. A full sculpted character and the 2D speech shader are separate from this relief asset. The optional cloud reconstruction route needs MESHY_API_KEY and STUDIO_ACCESS_TOKEN. Meshy bills for approved jobs. The returned model is provider-generated and may require retopology or rigging.

For sign-in and free listings, run the complete setup.sql on the configured Supabase project. Set SUPABASE_ANON_KEY to the public anon or publishable key, enable email and password authentication, and configure your deployed site URL in Supabase Auth. Accounts use session-scoped access tokens. Sign in again after expiry. Guest drafts and account drafts occupy separate local libraries. Cloud snapshots are explicitly saved under Marketplace → Save private cloud version. The marketplace is a free copy library. Publishing a public listing shares included artwork, clothing, motion settings and selected voice. Unlisting removes future public reads. Existing downloaded copies remain with their holders. The owner token is still needed for billable image generation and direct production character publishing.

## Eye studio and complete looks

Open Eyes and choose Focus eyes. Drag the dots to the pupil centers. Arrow keys nudge a focused point by one image pixel, Shift moves five. Choose Both or a single image side. Use Half and Closed to inspect the seam and hide guides for a clean check. Live resumes tracking. Focus eyes and Focus lips temporarily magnify the work area without changing exported framing.

In Wardrobe, Full look accepts a complete portrait in a different pose. A transparent PNG or WebP works best. Check anchors after automatic placement, especially on stylized faces. Use Adjust eyes and Adjust lips for manual calibration. Each full look has its own camera and face settings. Layers and matching-body outfits use the original rig. For AI wardrobe, deploy with OPENAI_API_KEY and STUDIO_ACCESS_TOKEN and supply a garment photo and optional pose direction. Provider requests can incur charges.

The exported bridge switches by wardrobe order. For the default Koharu use avatar.setOutfit('dress-1') for Sakura and avatar.setOutfit('original') to switch back.
