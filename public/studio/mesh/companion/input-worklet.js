// Produce 32 ms mono PCM packets at 16 kHz independent of hardware sample rate.
class CallInput extends AudioWorkletProcessor{
 constructor(){super();this.frame=new Int16Array(512);this.at=this.phase=this.sum=this.count=0}
 process(inputs){
  const xs=inputs[0]?.[0]
  if(xs)for(const x of xs){
   this.phase+=16000;this.sum+=x;this.count++
   if(this.phase>=sampleRate){
    this.phase-=sampleRate
    this.frame[this.at++]=Math.max(-32768,Math.min(32767,this.sum/this.count*32767))
    this.sum=this.count=0
    if(this.at===512){this.port.postMessage(this.frame);this.at=0}
   }
  }
  return true
 }
}
registerProcessor('call-input',CallInput)
