// Offline, user-selected narration. Nothing is recorded or sent to a server.
export async function narration(file,duration,signal){
 const config={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:160000}
 if(!window.AudioEncoder||!(await AudioEncoder.isConfigSupported(config)).supported)
  throw Error('AAC encoding is unavailable here. Try desktop Chrome or export without narration.')
 if(file.size>25000000)throw Error('Select audio under 25 MB.')
 const context=new OfflineAudioContext(2,1,48000)
 const buffer=await context.decodeAudioData(await file.arrayBuffer())
 if(buffer.duration>duration+.05)throw Error('Voice is longer than the timeline. Add moves or trim the audio.')
 const left=buffer.getChannelData(0),right=buffer.getChannelData(buffer.numberOfChannels>1?1:0)
 function sample(time){
  const offset=Math.max(0,Math.floor(time*48000)-720)
  let sum=0,crossings=0
  for(let i=offset;i<Math.min(offset+1440,left.length);i++){
   sum+=.5*(left[i]**2+right[i]**2)
   if(i>offset&&left[i]*left[i-1]<0)crossings++
  }
  const rms=Math.sqrt(sum/1440)
  if(rms<.008)return [0,0,0]
  return [Math.min(.95,Math.sqrt(rms-.008)*1.85),Math.max(0,.6-crossings/90),Math.min(.72,crossings/160)]
 }
 async function muxInto(mux){
  let failure
  const encoder=new AudioEncoder({output:(chunk,meta)=>mux.addAudioChunk(chunk,meta),error:e=>failure=e})
  try{
   encoder.configure(config)
   for(let i=0;i<left.length;i+=1024){
    signal.throwIfAborted()
    if(failure)throw failure
    const data=new Float32Array(2048)
    data.set(left.subarray(i,i+1024));data.set(right.subarray(i,i+1024),1024)
    const frame=new AudioData({format:'f32-planar',sampleRate:48000,numberOfChannels:2,numberOfFrames:1024,timestamp:Math.round(i*1e6/48000),data})
    try{encoder.encode(frame)}finally{frame.close()}
    if(encoder.encodeQueueSize>48)await encoder.flush()
   }
   await encoder.flush()
   if(failure)throw failure
  }finally{if(encoder.state!=='closed')encoder.close()}
 }
 return {sample,muxInto}
}
