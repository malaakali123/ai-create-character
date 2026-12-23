# Tsukinagi Mesh Live

Deploy the extracted folder with Vercel using the Other preset. For your own site copy public/characters/ts-mesh into the same folder in your app. Use one unique folder per avatar. Serve over HTTPS with WebGL2 enabled. The iframe and parent need the same origin. Never run untrusted user JavaScript on your domain. Use the trusted player and validated assets for user uploads.

    <iframe title="Koharu" id="actor" src="/characters/ts-mesh/index.html?embed" style="width:100%;height:680px;border:0"></iframe>

    import {connectChat} from '/characters/ts-mesh/audio-bridge.js'
    const actor = connectChat(document.querySelector('#actor'))
    actor.react('Listening', 2000)
    actor.react('Thinking', 2500)
    actor.reply({text:'Hahaha!', emotion:'Laughing', duration:2800})
    actor.setAllMoves(true)
    actor.setAllMoves(false)
    actor.setMotion({blink:true,lips:true,follow:true,interactive:true,tapLoop:false})
    actor.blink()
    // On user gesture, bind your existing TTS player. Your app supplies the voice.
    await actor.attachAudio(replyAudio)
    // Alternatively monitor assistant-only WebRTC audio without playing it twice
    await actor.attachStream(assistantStream)
    // On interruption pause TTS in your app, then
    actor.detachVoice()
    actor.react('Listening')
    // On unmount
    actor.destroy()

Use application-provided mood labels for reliable responses. Text fallback is heuristic. Treat each .mavatar as one look. Switch complete mesh outfits by loading the corresponding exported iframe URL. The setOutfit API is for the standard Studio player only. Microphone needs a secure context and permission. Session interaction count is local. No cloud model, calls, user database or voice provider is bundled.

Uses mesh-avatar by Yuki Shindo with a custom optional per-vertex motion-zone extension and fflate. See LICENSE.txt.

Open chat-demo.html next to index.html to test a reply, attach your own voice file, interrupt speech and run the playlist. If you omitted the sample voice, load an audio file before playback.

In this standalone export, same-origin chat embeds inherit the exported room, weather and follow settings. For a transparent character, deselect Room artwork before exporting. The parent document can supply pointer events automatically when the iframe is served on the chat origin. For a reusable player with a data-only upload format and setOutfit support, choose Chatbot ZIP in Mesh Live and install the shared Tsukinagi Player Kit.
