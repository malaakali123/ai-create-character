import { speechReader, timedSpeech } from './speech.js'
const channel = 'tsukinagi-koharu-v1'
const mediaGraphs = new WeakMap()
let sharedContext

// Invoke on a user gesture before waiting for a remote voice reply.
export function unlockSpeech(){
 const Ctx=window.AudioContext||window.webkitAudioContext
 if(!Ctx)return
 sharedContext??=new Ctx()
 return sharedContext.resume()
}
function graphFor(audio) {
  const existing = mediaGraphs.get(audio)
  if (existing) return existing

  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) throw new Error('Web Audio is unavailable in this browser.')
  sharedContext ??= new AudioContextClass()

  const analyser = sharedContext.createAnalyser()
  analyser.fftSize = 1024
  analyser.smoothingTimeConstant=.28
  if (sharedContext.state !== 'running') throw new Error('Enable voice from a user click before attaching playback.')
  const source = sharedContext.createMediaElementSource(audio)
  source.connect(analyser)
  analyser.connect(sharedContext.destination)

  const graph = { context: sharedContext, analyser, source }
  mediaGraphs.set(audio, graph)
  return graph
}

function validateAudioURL(audio, allowCorsAudio) {
  if (audio.srcObject) return
  const url = audio.src || audio.currentSrc || audio.querySelector('source[src]')?.src
  if (!url) throw new Error('Set the reply audio URL before attaching Koharu.')
  const parsed = new URL(url, window.location.href)
  if (parsed.origin === window.location.origin || parsed.protocol === 'data:') return
  if (allowCorsAudio && audio.crossOrigin !== null) return
  throw new Error('Use a same-origin TTS URL or Blob URL. CORS audio requires explicit opt-in.')
}

/**
 * Connect the same-origin Koharu iframe to the audio your chat already plays.
 * This bridge only sends animation levels to the iframe.
 */
export function connectKoharu(frame) {
  const origin = new URL(frame.src, window.location.href).origin
  if (origin !== window.location.origin) {
    throw new Error('Serve Koharu from the same origin as the chat page.')
  }

  let animationId = 0, streamSource, lastReaction
  const options={}
  let selectedOutfit,allMoves
  let lastLevel = -1
  let lastSentAt = -Infinity

  function send(type, details) {
    frame.contentWindow?.postMessage({ channel, type, ...details }, origin)
  }

  function publishLevel(level, now = performance.now(), round=0, spread=0) {
    // Send silence immediately, reduce message rate during continuous speech.
    if (level === 0 && lastLevel === 0) return
    if (level > 0 && lastLevel > 0 && now - lastSentAt < 32) return
    lastLevel = level
    lastSentAt = now
    send('voice', { level,round,spread })
  }

  function stopSampling() {
    cancelAnimationFrame(animationId)
    streamSource?.disconnect()
    streamSource=null
    publishLevel(0)
  }

  function attachAnalyser(analyser, isSpeaking = () => true, cueReader = null) {
    stopSampling()
    const read=cueReader || speechReader(analyser)
    function sample(now) {
      const [level,round,spread]=isSpeaking()?read():[0,0,0]
      publishLevel(level,now,round,spread)
      animationId = requestAnimationFrame(sample)
    }
    animationId = requestAnimationFrame(sample)
  }

  function syncFrame() {
    send('options',options)
    if (lastReaction && lastReaction.end>performance.now()) send('react',{expression:lastReaction.expression,duration:lastReaction.end-performance.now()})
    if (allMoves!==undefined) send('moves',{enabled:allMoves})
    if (selectedOutfit) send('outfit', { outfit: selectedOutfit })
    send('voice', { level: Math.max(lastLevel, 0) })
  }

  frame.addEventListener('load', syncFrame)

  return {
    async attachAudio(audio, { allowCorsAudio = false, cues = null } = {}) {
      const timing=timedSpeech(cues)
      validateAudioURL(audio, allowCorsAudio)
      stopSampling()
      const graph = graphFor(audio)
      attachAnalyser(graph.analyser, () => !audio.paused && !audio.ended && !audio.muted && audio.volume > 0, timing ? () => timing(audio.currentTime) : null)
      try {
        await graph.context.resume()
      } catch (error) {
        stopSampling()
        throw error
      }
    },

    // For a player that already routes audio through its own Web Audio graph.
    attachAnalyser,
    // Observe only the assistant audio. The calling application owns playback and tracks.
    async attachStream(stream) {
      if(!stream?.getAudioTracks?.().some(t=>t.readyState==='live')) throw new Error('Provide a live assistant audio track.')
      const Context=window.AudioContext || window.webkitAudioContext
      sharedContext??=new Context()
      const analyser=sharedContext.createAnalyser()
      analyser.fftSize=1024
      analyser.smoothingTimeConstant=.28
      const source=sharedContext.createMediaStreamSource(stream)
      source.connect(analyser)
      attachAnalyser(analyser,()=>stream.active)
      streamSource=source
      try { await sharedContext.resume() }
      catch(error){if(streamSource===source) stopSampling();throw error}
    },
    detachVoice:stopSampling,
    blink(){send('blink',{})},
    setMotion(values) {
      for(const key of ['eyesOnly','blink','follow','lips','interactive','tapLoop','indicator','accents']) {
        if(typeof values[key]==='boolean') options[key]=values[key]
      }
      send('options',options)
    },

    react(expression, duration=2000) {
      lastReaction={expression,end:performance.now()+duration}
      send('react',{expression,duration})
    },
    setAllMoves(enabled) {
      allMoves=!!enabled
      send('moves',{enabled:allMoves})
    },
    setOutfit(outfit) {
      if (!/^dress-\d+$/.test(outfit) && !['midnight', 'original', 'rose', 'jade', 'custom'].includes(outfit)) {
        throw new RangeError('Choose original, rose, jade, or custom.')
      }
      selectedOutfit = outfit
      send('outfit', { outfit })
    },

    destroy() {
      stopSampling()
      frame.removeEventListener('load', syncFrame)
      // Keep the existing player's output connected when the panel is hidden.
    }
  }
}

// Use a supplied emotion label first, then simple cues in the visible reply.
export function replyExpression(text='') {
  const cues=[
    ['Laughing',/😂|🤣|哈哈|笑笑|하하|\b(ha(ha)+|lol|funny|hansi|hasi|mazaq|mazak)\b/i],
    ['Sad',/😢|😭|悲し|슬프|اداس|\b(sad|miss you|afsos|udas)\b/i],
    ['Angry',/😡|怒っ|화가|غصہ|\b(angry|furious|gh?uss?a|gh?uss?ay)\b/i],
    ['Shy',/☺|😳|恥ずかし|부끄|شرم|\b(shy|blush|sharma)\b/i],
    ['Surprised',/😮|😲|びっくり|깜짝|\b(wow|really)\b/i],
    ['Happy',/😊|😍|嬉し|うれし|기뻐|خوش|\b(happy|great|khush|amazing)\b/i],
    ['Confused',/😕|😵|困惑|헷갈|confused|samajh nahi/i],
    ['Curious',/🧐|好奇心|궁금|curious/i],
    ['Relieved',/😌|安心|다행|relieved|sukoon/i],
    ['Excited',/🤩|excited|わくわく|신난/i],
    ['Thinking',/🤔|[?？؟]|سوچ|考え|\b(think|thinking|soch\w*)\b/i]
  ]
  return cues.find(([,pattern])=>pattern.test(text))?.[0] || 'Listening'
}

export function resolveMood(text,emotion) {
  const names=['Wink','Cute smile','Tearful','Curious','Confused','Relieved','Excited','Neutral','Happy','Sad','Angry','Shy','Thinking','Laughing','Surprised','Sleepy','Sleeping','Listening','Reading','Greeting','Nod','Shake','Sway']
  const key=String(emotion||'').trim().toLowerCase()
  const aliases={cute_smile:'Cute smile',smile:'Cute smile',tearful:'Tearful',laugh:'Laughing',joy:'Happy',anger:'Angry',think:'Thinking',funny:'Laughing'}
  return names.find(n=>n.toLowerCase()===key) || (Object.hasOwn(aliases,key)?aliases[key]:replyExpression(text))
}

export function connectChat(frame, input) {
  const avatar=connectKoharu(frame)
  const typing=()=>avatar.react('Listening',2200)
  const welcome=()=>{if(!hasReply) avatar.react('Greeting',2000)}
  let hasReply=false
  input?.addEventListener('input',typing)
  frame.addEventListener('load',welcome)
  return {
    ...avatar,
    reply({text='',mood,emotion=mood,duration=3200}) {
      hasReply=true
      const expression=resolveMood(text,emotion)
      avatar.setAllMoves(false)
      avatar.react(expression,duration)
      return expression
    },
    destroy() {
      input?.removeEventListener('input',typing)
      frame.removeEventListener('load',welcome)
      avatar.destroy()
    }
  }
}
