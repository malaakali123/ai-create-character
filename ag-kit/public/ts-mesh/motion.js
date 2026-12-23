import { speechReader } from './speech.js'
export function createVoiceMeter(audio, onLevel) {
  let context, analyser, read, frame = 0
  function tick() {
    if (audio.paused || audio.ended) {
      onLevel(0)
      return
    }
    onLevel(...(audio.muted?[0,0,0]:read()))
    frame = requestAnimationFrame(tick)
  }
  function stop() {
    cancelAnimationFrame(frame)
    onLevel(0)
  }
  audio.addEventListener('pause', stop)
  audio.addEventListener('ended', stop)
  return {
    async play() {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)()
        analyser = context.createAnalyser()
        analyser.fftSize = 1024
        analyser.smoothingTimeConstant=.28
        read=speechReader(analyser)
        context.createMediaElementSource(audio).connect(analyser)
        analyser.connect(context.destination)
      }
      cancelAnimationFrame(frame)
      await Promise.all([context.resume(), audio.play()])
      tick()
    },
    stop,
  }
}
