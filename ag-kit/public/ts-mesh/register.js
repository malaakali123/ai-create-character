import {mountAvatar} from './universal.js'
import {unlockSpeech} from './audio-bridge.js'
import {preferences,switches,bounds,choices} from './preferences.js'
window.TsukinagiMesh={version:'mesh-3',mountAvatar,unlockSpeech,preferences,switches,bounds,choices}
window.dispatchEvent(new Event('ts-mesh-ready'))
