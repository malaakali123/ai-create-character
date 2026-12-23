// Estimate articulation from the balance of vowel and fricative bands.
export function speechReader(analyser) {
  const samples=new Float32Array(analyser.fftSize)
  const spectrum=new Float32Array(analyser.frequencyBinCount)
  const binWidth=analyser.context.sampleRate/analyser.fftSize
  const clamp=x=>Math.max(0,Math.min(1,x))
  function energy(lo,hi) {
    let total=0
    for(let i=Math.ceil(lo/binWidth);i<Math.min(spectrum.length,hi/binWidth);i++) {
      total+=10**(spectrum[i]/10)
    }
    return Math.sqrt(total)
  }
  return function read() {
    analyser.getFloatTimeDomainData(samples)
    let power=0
    for(const x of samples) power+=x*x
    const rms=Math.sqrt(power/samples.length)
    if(rms<.006) return [0,0,0]
    analyser.getFloatFrequencyData(spectrum)
    const low=energy(140,510)
    const vowel=energy(510,1080)
    const mid=energy(1080,2050)
    const bright=energy(2050,4100)
    const hiss=energy(4100,8500)
    const total=low+vowel+mid+bright+hiss+.0001
    const rounded=clamp((low+vowel-mid-bright*1.7)/total)
    const spread=clamp((bright*3+mid*.5)/total)
    const jaw=clamp(.36+1.4*vowel/total-.55*hiss/total)
    return [clamp(Math.log1p((rms-.006)*34)/1.85)*jaw,rounded,spread]
  }
}

// Timings use seconds on the media clock. Each entry holds until the next cue.
export function timedSpeech(cues) {
  const shapes = {
    rest:[0,0,0], MBP:[0,0,0], FV:[.12,0,.45], S:[.16,.05,1],
    A:[.94,.06,.18], E:[.49,0,.39], I:[.24,0,1],
    O:[.67,.54,0], U:[.30,1,0], L:[.37,.05,.42]
  }
  if(!Array.isArray(cues) || !cues.length) return null
  if(cues.length>24000)throw new RangeError('Too many speech cues')
  const timeline=cues.map(({time,shape,phone})=>{
    shape??=phoneShape(phone)
    if(!Number.isFinite(time) || time<0 || !Object.hasOwn(shapes,shape)) {
      throw new TypeError('Invalid speech cue. Check time and mouth shape.')
    }
    return {time,values:shapes[shape]}
  }).sort((a,b)=>a.time-b.time)
  let index=0
  return function sample(seconds) {
    const target=seconds+.035
    while(index>0 && target<timeline[index].time) index--
    while(index+1<timeline.length && timeline[index+1].time<=target) index++
    if(target<timeline[index].time) return shapes.rest
    const here=timeline[index],next=timeline[index+1]
    if(!next||!here.values[0]||!next.values[0])return here.values
    const ramp=Math.min(.042,(next.time-here.time)*.42)
    if(!ramp||target<=next.time-ramp)return here.values
    const w=(target-next.time+ramp)/ramp
    return here.values.map((v,j)=>v+(next.values[j]-v)*w*w*(3-2*w))
  }
}

// Accept aligned phones or single kana/Hangul syllables from the TTS provider.
// No estimated per-character timings or transcript transmission.
export function phoneShape(input){
 if(typeof input!=='string')throw TypeError('Expected an aligned phoneme')
 const phone=input.trim().normalize('NFC').replace(/[012]$/,'')
 const code=phone.codePointAt(0)
 if(phone.length===1&&code>=0xac00&&code<=0xd7a3)
  return 'AEAEOEOEOAEIOUEEIUUII'[Math.floor((code-0xac00)/28)%21]
 const kana=code>=0x30a1&&code<=0x30f6?String.fromCodePoint(code-96):phone
 for(const [shape,group] of Object.entries({A:'ぁあかがさざただなはばぱまゃやらわゎ',E:'ぇえけげせぜてでねへべぺめれゑ',I:'ぃいきぎしじちぢにひびぴみりゐ',O:'ぉおこごそぞとどのほぼぽもょよろを',U:'ぅうくぐすずつづぬふぶぷむゅゆるゔ',MBP:'んっ'})){
  if(kana.length===1&&group.includes(kana))return shape
 }
 const key=phone.toLowerCase()
 for(const [shape,phones] of Object.entries({
  rest:'sil sp pau rest _',MBP:'m b p mbp',FV:'f v fv',S:'s z sh zh ch jh ʃ ʒ ts dz ɕ',
  A:'a aa ah ae aw ay ɑ ɐ ʌ æ aɪ aʊ',E:'e eh ey er ɛ eɪ ɜ',I:'i iy ih y ɪ j',
  O:'o ao ow oy ɒ ɔ oʊ',U:'u uw uh w ʊ ɯ',L:'l r n ng t d k g h hh ɹ ɾ θ ð ŋ ə'
 }))if(phones.split(' ').includes(key))return shape
 throw TypeError('Unsupported phoneme. Supply an explicit shape instead.')
}
