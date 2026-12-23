# Antigravity implementation brief for the Tsukinagi chatbot

Integrate the supplied Tsukinagi Mesh shared player into the existing production codebase. Preserve the current RigForge, legacy Koharu and static image paths. Do not replace unrelated players or route these ZIPs through the RigForge parser. Do not deploy without the site owner's normal release process.

## Install once

1. Extract Tsukinagi-Player-Kit.zip locally as developer code. Copy public/ts-mesh/ to the app's public/ts-mesh/ folder. Serve on the exact chat origin over HTTPS. Verify /ts-mesh/demo.html with the included sample.zip first. The browser needs WebGL2, module scripts, same-origin framing and blob images. Keep the player version pinned. The demo, sample.zip and voice.mp3 may be removed after QA if direct links to the demo are also removed.
2. In Admin add a Tsukinagi Mesh v1 option. Accept only the data-only Chatbot ZIP for this path. Preserve the original ZIP bytes. Do not extract ZIP files into public, execute uploaded code, serve user HTML, rename inner files or re-zip. Standalone Vercel builds and raw .mavatar files are different formats. Existing old uploads should keep their old renderer until re-exported from Studio.
3. Apply normal admin authorization, rate limiting and CSRF protections. Cap the original binary file at 4,000,000 bytes. Use multipart or direct-to-storage uploads, never base64 the ZIP in JSON. Validate server-side before associating it with a character. The included validate-upload.mjs is a Node reference using the trusted JS modules in public/ts-mesh. Adjust server import paths for the project and include them in server builds. It checks the canonical outer stored ZIP, CRCs, fixed entries, format, settings and inner mesh structure. For untrusted public submissions enforce additional image decoding/resource limits and moderation in isolation. The intended uploader here is an authorized admin.
4. Store the original bytes as application/zip under a unique immutable storage key. Record the format tsukinagi.mesh.v1 and asset reference against the selected character or look. The top-level files are manifest.json, avatar.mavatar and optional room.webp. Serve a fetchable authorized URL from this origin or enable narrow CORS on storage. Renew expiring URLs. Do not write uploads to the Vercel function filesystem for persistence.
5. Branch on the validated format in the right-side panel. Mount only the selected character. Keep the host positioned relative with explicit height, pointer events enabled and no overlay intercepting touch. The embedded player paints the exported room by default. Use a transparent host and a dark fallback behind the panel if desired. Avoid forcing white backgrounds, setting pointer-events:none, or sandboxing the trusted player into an opaque origin.
6. Use the supplied TsukinagiPanel.tsx as a Next.js client component example, or the ES module below. Keep a ref to the current actor and clear it on unmount. The script tag in the Next example expects /ts-mesh/register.js. Use the existing product UI for controls. Never put the full Studio or Player Kit ZIP in the character uploader.

## Browser integration

```js
import { mountAvatar } from '/ts-mesh/universal.js'

const actor = await mountAvatar(document.querySelector('#right-panel'), {
  character: characterZipUrl,
  input: document.querySelector('#chat-input'),
  outfits: lookZipUrlsById // optional object, one complete validated ZIP per additional look
})
// Initial settings come from the package. Bind user controls as appropriate.
actor.followMouse(true)
actor.setBackground('Night') // only if actor.settings.hasRoom
actor.setWeather('Stars')
actor.setZoom(1.2)
actor.setMotion({blink:true,lips:true,interactive:true,tapLoop:false,physics:1,breath:1})
actor.play('Head tilt')
actor.setMood('Shy', 2500)
actor.playAllMoves()
actor.stopAllMoves()
```

The calls above illustrate individual controls. Do not run them all at initialization. Read actor.moves and actor.looks to build menus. actor.getState() exposes gaze, target, zoom, mood, scene, follow, playing and voice level for debugging. All Moves cycles the configured list. Manual moods and speech interrupt the loop. Stop returns to idle with natural motion. To resume call playAllMoves(). Set tapLoop to true to toggle the loop on character taps instead of regional reactions. Ear and tail deformations require the corresponding model zones.

Use Afternoon, Evening, Twilight, Night or Transparent for setBackground. Weather accepts Stars, Snow, Rain or Off. Full-page follow includes pointer movement over the parent chat document automatically. Drag, scroll and pinch operate on the character panel. For scene controls include Room artwork when exporting. A transparent-only ZIP has no room to restore.

## Assistant voice and mood

```js
// Assistant receives the question
actor.play('Thinking', 3500)
// On each completed assistant response, or at semantic sentence boundaries
actor.reply({text: reply.text, emotion: reply.emotion, duration: 4000})
// If the app already plays the assistant audio, attach only. Do this during
// a user gesture to unlock Web Audio. Supply the audio URL first.
await actor.attachAudio(replyAudio)
// OR use await actor.speak(replyAudio) if the player should also start playback.
// OR monitor only the remote assistant WebRTC stream once per call.
await actor.attachStream(assistantStream)
// If the app already owns a Web Audio graph use actor.attachAnalyser(analyser).
// On barge-in, stop playback in the app first.
actor.detachVoice()
actor.play('Listening')
// When a complete second look is available
await actor.setOutfit('sakura') // only if this ID was provided
// Reconnect the current voice source after a look change.
// On unmount
actor.destroy()
```

Choose one audio method. Avoid playing voice twice. Prefer same-origin TTS or Blob URLs. For CORS audio set crossOrigin before src and use attachAudio(audio, {allowCorsAudio:true}) with correct provider headers. Use an explicit supported label such as Happy, Laughing, Thinking, Angry, Shy, Sad, Surprised or Listening. The fallback text classifier is heuristic. The player does not provide speech synthesis or a call service.

## Acceptance tests

Test the real Admin upload and a fresh chat reload. Check the right panel on desktop and a phone. Verify room, transparent mode, motion across the left chat area, blink, drag, pinch, All Moves start/stop, interruption, assistant TTS lip-sync and a remote call. Confirm that a second selected character replaces the first without duplicate iframes, and that older avatar formats still work. Reject a corrupted ZIP, standalone bundle and an oversized file. Send the owner the changed file list and test results.

## Expression update for Momo

Refresh the installed ts-mesh directory and invalidate any old player cache. The compact ZIP stores art, rig and settings. The shared player renders the tear film and warm ears. Use actor.play('Sad', 6000) or actor.play('Angry', 4200) for a full reaction. To reduce the effect use actor.setMotion({tears: 0.6, flush: 0.7}). Each accepts 0 through 1. Set both to zero for dry eyes and no ear tint. Ear motion requires named ear zones. For spoken lines pass explicit emotion metadata and attach the actual assistant audio.

## Chat lifecycle and gaze

Refresh public/ts-mesh as a unit, including index.html, live.css, engine.js and the bridge. Pass the message input element to mountAvatar for Listening while typing. If the chat already has its own typing UI, actor.setMotion({indicator:false}) hides the bubble while keeping the gaze. Only start waiting when sending the user message. Use the real response events in production. The showcase timer simulates latency for testing.

```js
// One active request per actor. Ignore stale completions after interruption.
let turn = 0
async function sendMessage(text) {
  const id = ++turn
  actor.setThinking(true)
  try {
    const result = await requestReply(text)
    if (id !== turn) return
    actor.setThinking(false)
    actor.reply({text: result.text, emotion: result.emotion || 'Neutral'})
    if (result.audioElement) await actor.speak(result.audioElement)
  } finally {
    if (id === turn) actor.setThinking(false)
  }
}
function cancelReply() {
  ++turn
  actor.setThinking(false)
  actor.stopAllMoves()
  actor.detachVoice()
  // Also cancel the network request and pause the app-owned audio player.
}
```

For streaming responses clear thinking on the first visible token. Start lip sync on actual assistant audio. Explicit moods include Curious, Confused, Relieved, Excited, Happy, Laughing, Shy, Sad, Angry, Surprised, Sleepy, Listening, Thinking and Reading. actor.play('Thinking') is a timed preview. actor.setThinking(true) stays active until cancelled, replaced or speech begins. Test cancellation, delayed replies and rapid turn changes on your chat host.

## Expression accents

Refresh the shared player folder for the new question marks, sparkles, hearts and sleep cues. Use actor.setMotion({accents:false}) for a clean performance, or actor.setMotion({indicator:false}) for the thinking dots independently. The public chatbot serves the compact character and player. Keep movie export in the trusted Studio on the creator side. Upload only the character ZIP to the character admin.

## Motion comfort

Update the shared player and invalidate stale JS/HTML caches. Calm is the default on existing mesh ZIPs. The player respects the browser reduced-motion preference. Use actor.setMotion({comfort:'reduced',pinShoulders:true}) for gentler motion or actor.setMotion({comfort:'still',pinShoulders:true}) for face-only expressions. For regular usage restore actor.setMotion({comfort:'calm',pinShoulders:false,shoulderGuard:0.88}). Manual test poses can override automatic angles. Store each viewer's preference in your app and reapply on avatar mount.

### Pointer tracking
Use the updated shared player with the compact ZIP. Eyes follow by default. Set `avatar.setMotion({follow:true, eyesOnly:true, pinShoulders:true})` for a stable portrait. Set `eyesOnly:false` to allow a small head turn. Explicit expressions still move the head. Choose `comfort:"still"` to suppress those movements too.

### Roselle
Install the included player update and clear stale static assets. Upload Roselle-Chatbot.zip as data. Use `avatar.play('Reading',3300)`, `avatar.play('Look up',2900)`, `avatar.play('Ponytail',2400)` or `avatar.play('Thinking',3500)` as needed. The book and pen are tap targets. Preserve the Book and Pen motion zones for stabilization. Route reply audio through the same avatar instance.

## Roselle companion integration

The new controller is in public/ts-mesh/companion.js. Use either the controller or the simple mountAvatar panel for one slot. Do not render two players for one avatar. With the controller, retain your own chat, voice provider and call UI. Place the compact Library and Tea data ZIPs at two authorized URLs. Change the sample URLs below to those in your database.

```js
import {createCompanion, sentiment} from '/ts-mesh/companion.js'
import {unlockSpeech} from '/ts-mesh/audio-bridge.js'

const roselle = await createCompanion(document.querySelector('#right-panel'), {
  character: '/characters/roselle/library.zip',
  outfits: {tea: '/characters/roselle/tea.zip'},
  title: 'Roselle',
  onState: state => console.log('Performance state', state),
  onTouch: ({zone, action}) => console.log('Link to your conversation here', zone, action)
})
const tune = () => {
  roselle.actor.setBackground('Twilight')
  roselle.actor.setMotion({eyesOnly:true,pinShoulders:true,comfort:'calm',follow:true})
}
tune()
document.addEventListener('pointerdown', () => unlockSpeech(), {once:true})
let generation = 0
export function onUserStartsTalking() {
  ++generation
  roselle.listen()
}
export function onUserSent() {
  roselle.think()
  return ++generation
}
export async function onAssistantAudio(ticket, reply, actualAudioElement, secondsBasedCues) {
  if (ticket !== generation) return
  await roselle.perform({
    text:reply.text,
    emotion:reply.emotion || sentiment(reply.text),
    audio:actualAudioElement,
    cues:secondsBasedCues
  })
}
export async function changeLook(key) {
  ++generation
  await roselle.wear(key) // 'default' or 'tea'
  tune()
}
export function stop() { ++generation; roselle.interrupt() }
export function unmount() { ++generation; roselle.dispose() }
```

Use the exact same-origin Audio element that should play the reply, with src set and playback stopped. The controller starts it once and pauses it on interruption. Cancel the old network request or TTS stream in your app too. For an already-playing WebRTC call use actor.attachStream(remoteAssistantStream) and actor.detachVoice() instead of perform with audio. Keep microphone input separate. Provide mouth cues as an array such as [{time:0,shape:'rest'},{time:0.12,shape:'MBP'},{time:0.2,shape:'A'}]. Without cues it uses the live audio frequency analyser. Pass approved emotion tags from your model where available. No money, access keys, or assistant backend are stored in the avatar ZIP.

The complete room, journal, call input and interactive fiction are in the Studio source under public/studio/mesh/companion.html and companion/. The Player Kit contains the headless performance controller and runtime. Mirror room activities in the host, or port those UI components alongside the supplied controller. Retain your normal user authentication, consent, tenant-specific storage, rate limits, conversation safety and monitoring. Keep Studio tokens on the private authoring deployment.

## Per-character controls and custom backgrounds

Use the updated Player Kit as one unit. Open /ts-mesh/admin.html for a browser-only example with live preview. Open a compact character ZIP, edit, then download its settings JSON. Local Save uses a hash of the exact file and stores only settings in this browser. Switching ZIPs discards unsaved edits. This demo has no production permissions or database connection. Keep it on staging or remove admin.html and admin.js from the public production build after integrating the controls in your authenticated dashboard.

For production, add an optional JSON settings column per character (or per outfit). Only an authorized admin for that tenant may write it. Check authorization and CSRF on the server, limit JSON size, and take only the result of preferences(body) from public/ts-mesh/preferences.js. Restrict move names to your supported list. Keep ZIP bytes and settings separate. The same ZIP can have distinct settings under different character IDs. Fetch the saved settings with the authorized character record and apply them when mounting. The supplied Next component accepts a controls prop. For slider edits use the live actor ref to avoid remounting on every change.

~~~js
import {mountAvatar} from '/ts-mesh/universal.js'
const actor = await mountAvatar(panel, {
  character: record.zipUrl,
  controls: record.settings ?? {},
  input: messageInput
})
// Preview changes without uploading the ZIP again.
actor.configure({
  follow: true, eyesOnly: true, rangeX: 1.35, rangeY: 1.1,
  response: 1, sensitivity: 1.35, returnAfter: 2,
  blink: true, lips: true, pinShoulders: true,
  disabledMoves: ['Hop','Shake'], skip: ['Sad','Angry'],
  scene: 'Twilight', weather: 'Off'
})
~~~

The switches, bounds and choices exports in preferences.js define the fields. Use actor.moves for the current rig. disabledMoves blocks named commands, taps and loop actions. Neutral remains available. skip excludes moves only from the autoplay loop. Blink and Lips preview actions are separate from auto blinking and voice lip-sync. Use blink and lips to control those effects. The follow option links the canvas and same-origin page pointer. Zero returnAfter keeps gaze on the last pointer position. Pass the final settings to any new mount. To use independent preferences after changing outfits, reapply a complete profile or remount. Avoid overriding saved preferences with hardcoded startup calls.

In Creator or Live → Scene, choose Upload background. The image is included as room.webp when the background checkbox is selected. The character art must have transparency to reveal the scene. Transparent-only exports need a new ZIP to include an image. To hide an embedded room, choose Clear. Restore it with Twilight. Replacing the actual image requires a new export. Compact exports prioritize the character textures, limiting the entire ZIP to 4,000,000 bytes. Keep the same-origin player files in sync and invalidate caches on upgrade.
