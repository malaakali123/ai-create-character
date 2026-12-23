# Tsukinagi Mesh Live
Open /studio/mesh/ for the mesh character, /studio/mesh/compare.html to compare both players, or /studio/mesh/chat-demo.html for the audio bridge. All three work with the static server from README.md. A WebGL2 browser is required. Use HTTPS or localhost for a microphone.

## Chatbot and standalone exports

Choose Chatbot ZIP for an admin upload to a site that already has the shared player. Use /ts-mesh/demo.html to try a local ZIP before uploading it. See Antigravity.md for installation. A shared player and sample are included in public/ts-mesh. The upload contains manifest.json, avatar.mavatar, and optionally room.webp. Chatbot ZIP has a hard cap of 4,000,000 bytes.

Select Room artwork and Full-page follow in Export character. Deselect Room artwork to let your chatbot background show. All moves autoplay starts the sequence when the character loads. Tap to play / stop enables toggling the sequence with a tap. The default interaction is a region-specific reaction. The voice comes from your chatbot.

Choose Standalone for an independent Vercel player and its own chat-demo.html. This ZIP contains scripts. Do not upload a standalone ZIP as character data.

## Browser Mesh Creator

Open /studio/mesh/create.html. For a local copy run `python -m http.server 3000 --directory public` at the root of the extracted Studio, then open http://localhost:3000/studio/mesh/create.html. For Vercel use the included public directory as the output and enable HTTPS. No API key or local AI agent is required for this workflow.

1. Choose Try Leo for a calibrated example, or upload a portrait with both eyes visible and closed lips. PNG transparency works best. Use one subject per file. The input limit is 25 MB. Images above 2048 px on their longest side are resized before rigging.
2. MediaPipe estimates face, pose and segmentation locally. The teal dots belong on the eye centers, the pink dot on the closed mouth seam, and the gold dots on the shoulders. A detection message does not guarantee correct alignment. Drag dots, use Face zoom and refine widths and heights. Switch off background removal if it clips hair or clothing.
3. The browser samples the artwork, builds a weighted mesh, separates eye textures, draws blink and mouth variants and applies hair motion using a segmentation mask. The sprite shapes are procedural. Mouth shapes and eye coverage need visual review on each illustration. Hands and overlapping ornaments are not automatically cut into independent layers.
4. Test Blink and Talk. Save draft keeps artwork and controls in this browser's IndexedDB. Open in Mesh Live also saves. Tune the optional accessory motion zones using Rig and Tune. Earring and pendant strengths start at zero for uploads. Position them and raise the sliders as needed. Save tuning is device-specific. Edit rig returns to your source controls.
5. In Mesh Live use Export character and choose Standalone for the complete ZIP. The browser optimizes larger rigs to leave room for the player. Compact blocks ZIPs over 4,000,000 bytes. HD removes that cap but does not undo earlier resizing. Keep the original image for future revisions. Save rig only is a playback archive without the source image.
6. For standalone integration read README.md in the character ZIP. For shared integration see Antigravity.md. Test chat-demo.html through a server. The app must supply reply audio, mood labels if available, and the assistant's audio stream for calls. The bridge uses same-origin messaging. These character files are distinct from the full source package.

## Other workflows
1. For a fast draft, use /studio/ and New character. Upload a transparent PNG, tune the eyes and lips and try an outfit. The standard editor exports its own WebGL player.
2. For detailed mesh work, install Git and Node.js 22.17+ locally. Run `node mesh-tools/editor.mjs` from the extracted folder. This downloads the pinned MIT Mesh Avatar Studio from GitHub, installs packages and starts its local editor. Keep the dev server private. Open project → Import .mavatar → mesh-tools/Koharu-Editable.mavatar. Follow the editor's setup check for Python and layer tools if rebuilding.
3. For another illustration, from mesh-tools/mesh-avatar-studio run `npm run doctor` and review `npm run create -- --help`. With the Codex CLI configured, use `npm run create -- "/path/to/your-image.png"`. Review the prompts and approve only artwork you are allowed to send. AI variants may send artwork to OpenAI and use account credits. The local workflow is separate from generating portraits in Vercel. Check the eye boundaries, hair and closed mouth, then rebuild changed layers. Keep a full .mavatar with source privately. Export a second copy without source for web playback.
4. In Mesh Live choose Open .mavatar. Custom imported models use their own rig. The eight extra zones are a Tsukinagi extension for the built-in Koharu. Tune → Save tuning stores the built-in model settings in this browser. Release pose before checking animations. Export character saves motion and scene preferences. Save rig only saves the original loaded file.
5. Compact checks the final archive against 4,000,000 bytes. Remove optional room or voice if necessary. HD lifts this limit without changing the artwork. If the rig alone is larger, reduce its assets or host it separately. Never upload the full Studio source package as a character.

## Chatbot
Use the exported README.md and chat-demo.html in the character folder. For multiple looks, copy each trusted export to a different character folder. Keep the iframe element mounted and change its src to the next folder's index.html?embed on the same origin. Use separate looks for new poses or dresses. Feed only assistant audio. Reply emotion labels take priority over the text heuristic. No voice synthesis or call provider is included. Use verified assets and a fixed player when accepting uploads. Do not execute arbitrary user ZIPs.

## Runtime development
The prebuilt runtime includes the MIT Mesh Avatar Studio engine with an extra optional Gaussian displacement for motion zones. To rebuild from the pinned checkout run `node ../extend.cjs` then `npm run build:runtime` from mesh-tools/mesh-avatar-studio. Copy packages/runtime/dist/index.js to public/studio/mesh/engine.js and retain LICENSE.txt. Do not commit the downloaded development checkout or private artwork into the web root.

## Precision blink editor

Open /studio/mesh/create.html?example=mini for the calibrated sample. Open a saved draft or upload a new image for your own character. Older exported ZIPs remain unchanged. Reopen the source draft and export again.

Quick Auto estimates landmarks when detection succeeds. For a missed face, position the anchors on the eyes, lips and shoulders. Pro → Reference presets → Fox maid · basket places approximate anchors for the original 1024 × 1537 image with the basket. A different crop needs manual adjustment.

Select Left eye or Right eye under the source. Match the two corners first. The teal curve follows the top of the opening, immediately below the lashes. The orange curve follows the lower edge. Drag any of the 16 handles. Fit upper lashes searches nearby contrast and may pick up bangs. Undo restores the last shape. Use Lid shape to change lash depth and where the lids meet. Use Iris & brows for pupil movement and brow position. Test all five positions on Eyes open and return to Auto. Inspect Lips with Talk. Geometry checks flag crossed curves, overlap and points outside the canvas. These checks cannot judge artistic quality.

AI Art is optional. Configure OPENAI_API_KEY and STUDIO_ACCESS_TOKEN in Vercel. STUDIO_IMAGE_MODEL can override the image edit model. Generate sends a 768 px face crop and mask to the authenticated endpoint and the configured OpenAI image service. Review the candidate before accepting. Closed eyes and the open A mouth can use generated art. Other shapes use local drawing. Regenerate if details shift. Use local discards an accepted layer. Never put the provider key in the browser. The static preview has no AI backend.

The supplied engine.js also selects eyes_quarter and eyes_wide for rigs with the added eyelid frames. When rebuilding the runtime apply the additional changes in mesh-tools/blink.cjs before building.

## Verify portrait tracking before publishing

Open /studio/mesh/showcase.html with Follow and Eyes only enabled. Move from the top left to the bottom right in Neutral. Check that the pupils move in both axes while the head and shoulders stay steady. Turn Eyes only off to allow slight head turns. Switch to Face only to suppress head gestures. Test Reduced motion and Shoulder lock separately. Try a chat reply with audio and then interrupt it.

Open /studio/mesh/create.html and upload a portrait. The local detector searches multiple crops and checks lip contrast. It can miss stylized faces, hidden features and unusual poses. Review both eyelids, mouth and shoulders using the preview. Save a draft after correcting anchors. A later upload of the exact same bytes can reuse the most recently saved fit in this browser on this origin. Re-encoding, clearing site data or changing domains breaks that match. Original Momo, Mini and Leo files have built-in calibrations. The browser does not train a model on uploads.

For production use the matching shared player. Validate the compact ZIP before accepting it. Check the deployed chatbot on mobile and desktop with real reply audio before release.

## Live fit in Mesh Creator

Drag a slider or anchor and watch the center preview. Use Face zoom and set Eyes open to 0%, 25%, 50%, 75% or 100% to hold an eyelid pose. Auto resumes blinking. During fixed eyelid adjustments the editor can paint just the current eyelids at source resolution. Other adjustments use an in-memory mesh at preview resolution. Wait for Ready before saving or opening Mesh Live. Check fit indicates a build issue. Invalid contours leave the previous valid preview on screen until corrected.

## Amber

Open /studio/mesh/amber.html for the interactive demo, /studio/mesh/?example=amber for the performance editor, or /studio/mesh/create.html?example=amber to adjust feature contours and save an independent draft. Amber uses a recreated transparent portrait. The source and prebuilt rig are assets/amber.png and mesh/amber.mavatar under public/studio. Her preset is in mesh/amber.js. The alternate original square preset is a starting fit for the earlier user illustration and needs visual review.

For a chatbot install the matching shared player once and upload only Amber-Chatbot.zip. The tail and 11 other zones are embedded. The preview voice is a sample. Connect actual reply audio to the player for production. The separate standalone export is a complete viewer for hosting.

## Yuzu

Open /studio/mesh/yuzu.html to test Yuzu, /studio/mesh/?example=yuzu to adjust animation or /studio/mesh/create.html?example=yuzu to edit her rig. The reference-based portrait is public/studio/assets/yuzu.png. The hand-fitted contours and fourteen motion zones are in public/studio/mesh/yuzu.js.

The Basket zone anchors the lower pose. Keep its name and adjust its power to tune stabilization. Eye tracking leaves head movement to expressions. Use the included shared player and upload Yuzu-Chatbot.zip in the admin panel. The standalone Vercel ZIP is a separate viewer. The demo uses sample audio. Verify the real voice stream in the deployed chatbot.

## Roselle

Open /studio/mesh/roselle.html for the interactive demo, /studio/mesh/?example=roselle for performance tuning and /studio/mesh/create.html?example=roselle for facial adjustments. This portrait is a transparent recreation of the supplied reference. The uncut preset retains the full original generated PNG in the rig. The Book zone holds the lower pose steady and the Pen zone protects the hand and shaft. Tap the book for Reading, pen for Thinking or hair for Ponytail. Roselle replaces Ear flick and Tail wag with Ponytail and Look up. Use the matching shared player. Verify the production voice source in the host chatbot.
