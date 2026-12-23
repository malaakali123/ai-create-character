Petal motion update — replace both trusted public/ts-mesh/engine.js and live.js, invalidate cached runtime files, then import examples/Petal-Chatbot.zip. Check Happy, Ear flick, Tail wag and speech playback after deployment. The old player cannot render the separate tail.

# Petal eyelid playback

Upload only examples/Petal-Chatbot.zip using the compact Mesh character input. The large developer kit belongs in the source tree. Refresh the trusted public/ts-mesh player assets, especially engine.js, and invalidate the older CDN or service worker copy. Use the same engine in admin preview and chat.

Petal uses nine opening levels and separate smiling, sad and angry eye poses. The partial eyelids have a transparent opening over the live iris. The updated engine keeps the moving iris underneath. Older players may skip several frames and suppress iris travel while blinking. The visual review controls belong to the Studio demo. The ZIP contains data and artwork and uses the host's voice player.

Check blink, wink, left and right gaze, voice audio and changing the background in a real chat. Run node tests/verify.mjs and node tests/gaze.mjs from the extracted kit. The demo artwork is an edited version. To preserve the exact client art, import its untrimmed PNG in Petal's Studio demo and use the regenerated ZIP.
