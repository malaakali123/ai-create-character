export async function call({onStart,onPhrase,onError,isSpeaking}){
 const ctx=new AudioContext()
 let stream,node,source,recording=false,ended=false,noise=.004,hot=0,silence=0,frames=[],lead=[]
 function close(){
  if(ended)return
  ended=true;node?.disconnect();source?.disconnect()
  stream?.getTracks().forEach(t=>t.stop());ctx.close()
 }
 try{
  await ctx.resume()
  await ctx.audioWorklet.addModule(new URL('./input-worklet.js',import.meta.url))
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
  stream.getTracks()[0].onended=onError
  node=new AudioWorkletNode(ctx,'call-input')
  source=ctx.createMediaStreamSource(stream);source.connect(node);node.connect(ctx.destination)
  node.port.onmessage=({data:frame})=>{
   if(ended)return
   let ss=0
   for(const x of frame)ss+=x*x
   const level=Math.sqrt(ss/frame.length)/32768
   const active=level>Math.max(isSpeaking()?.038:.014,noise*3.25)
   if(!recording){
    lead.push(frame);if(lead.length>9)lead.shift()
    if(!active)noise=.97*noise+.03*Math.min(.012,level)
    hot=active?hot+1:0
    if(hot>=(isSpeaking()?6:3)){recording=true;frames=lead;lead=[];silence=0;onStart()}
   }else{
    frames.push(frame)
    silence=active?0:silence+1
    if(silence>=22||frames.length>=475){
     recording=false;hot=0
     const data=new Int16Array(frames.length*512)
     frames.forEach((f,i)=>data.set(f,i*512))
     frames=[];onPhrase(data)
    }
   }
  }
  return close
 }catch(e){close();throw e}
}
