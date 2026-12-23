import {Muxer,ArrayBufferTarget} from './mp4-muxer.mjs'
const lengths={'Look up':2.9,Ponytail:2.4,Sad:4.6,Angry:3.5,Thinking:3.8,Curious:2.45,Confused:2.9,Happy:2.45,Excited:2.2,Shy:3.4,Laughing:2.65,Relieved:3,Surprised:2,Sleepy:3.65,Wink:1.35,Listening:2,Reading:2.45,Blink:1.15,Lips:2.75}
export function timeline(list,fps){return list.map(name=>({name,count:Math.round((lengths[name]||1.95)*fps)}))}
export async function encode(opts,progress,abort,draw){
 const {size:s,fps,list}=opts
 if(!window.VideoEncoder||!window.VideoFrame)throw Error('Use current desktop Chrome or Edge over HTTPS for H.264 video.')
 const config={codec:'avc1.420028',width:s,height:s,bitrate:s===1080?11500000:6200000,framerate:fps,avc:{format:'avc'},latencyMode:'realtime'}
 if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('H.264 encoding unavailable. Try Chrome or Edge with hardware acceleration.')
 const cue=opts.schedule??timeline(list,fps),total=cue.reduce((n,i)=>n+i.count,0)
 if(!total)throw Error('Choose at least one move.')
 const mux=new Muxer({...(opts.music||opts.narration?{audio:{codec:'aac',sampleRate:48000,numberOfChannels:2}}:{}),target:new ArrayBufferTarget(),video:{codec:'avc',width:s,height:s,frameRate:fps},fastStart:'in-memory'})
 if(opts.narration)await opts.narration.muxInto(mux)
 else if(opts.music){
  const response=await fetch(new URL('theme.aac',import.meta.url))
  if(!response.ok)throw Error('Music unavailable. Turn off Music to continue.')
  const data=new Uint8Array(await response.arrayBuffer())
  for(let offset=0,n=0;offset<data.length&&n*1024/48000<total/fps;n++){
   if(data[offset]!==255||(data[offset+1]&240)!==240)throw Error('Invalid soundtrack.')
   const size=((data[offset+3]&3)<<11)|(data[offset+4]<<3)|(data[offset+5]>>5)
   if(size<=7||size+offset>data.length)throw Error('Incomplete soundtrack.')
   const ts=Math.round(n*1024e6/48000)
   mux.addAudioChunkRaw(data.subarray(offset+7,offset+size),'key',ts,Math.round((n+1)*1024e6/48000)-ts)
   offset+=size
  }
 }
 const layer=()=>{const el=document.createElement('canvas');el.width=el.height=s;return el.getContext('2d',{alpha:false})}
 const c=layer(),bg=layer()
 if(opts.room){
  const img=new Image();img.src=opts.backgroundUrl||'room.webp';await img.decode()
  const k=s/Math.min(img.width,img.height)
  bg.filter='blur('+s*.004+'px) brightness(.76)';bg.drawImage(img,(s-img.width*k)/2-12,(s-img.height*k)/2-12,img.width*k+24,img.height*k+24);bg.filter='none'
 }else{
  const grad=bg.createLinearGradient(0,0,s*.3,s);grad.addColorStop(0,'#e1d7fc');grad.addColorStop(.56,'#ffedec');grad.addColorStop(1,'#96bcd6');bg.fillStyle=grad;bg.fillRect(0,0,s,s)
 }
 let error,i=0
 const enc=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>error=e})
 enc.configure(config)
 try{
  for(const {name,count} of cue){
   for(let j=0;j<count;j++,i++){
    if(abort.aborted)throw Error('Export cancelled.')
    if(error)throw error
    c.drawImage(bg.canvas,0,0)
    c.save();c.scale(s/1080,s/1080)
    for(let k=1;!opts.quiet&&k<23;k++){
     const x=(k*379+13*Math.sin(i/fps+k))%1080,y=1080-((k*239+10*i/fps)%1080)
     c.fillStyle='rgba(255,250,218,'+(.28+.2*Math.sin(k+1.35*i/fps))+')'
     c.beginPath();c.arc(x,y,1+k%4,0,Math.PI*2);c.fill()
    }
    c.restore()
    draw(i*1000/fps,name,count*1000/fps,j===0,c)
    if(opts.labels){
     c.save();c.scale(s/1080,s/1080)
     const g=c.createLinearGradient(0,840,0,1080);g.addColorStop(0,'#170d2600');g.addColorStop(1,'#150c25dc');c.fillStyle=g;c.fillRect(0,840,1080,240)
     c.fillStyle='#ffd3dd';c.font='bold 19px sans-serif';c.fillText('T S U K I N A G I    /    '+opts.name.toUpperCase(),56,938,760)
     c.fillStyle='white';c.font='56px Georgia,serif';c.fillText(name,54,1006)
     c.textAlign='right';c.font='22px sans-serif';c.fillText(String(cue.findIndex(v=>v.name===name)+1).padStart(2,'0')+'   /   '+String(cue.length).padStart(2,'0'),1024,1001)
     c.fillStyle='#ffffff52';c.fillRect(56,1038,968,3);c.fillStyle='#ffc1d3';c.fillRect(56,1038,968*(i+1)/total,3);c.restore()
    }
    const ts=Math.round(1e6*i/fps),v=new VideoFrame(c.canvas,{timestamp:ts,duration:Math.round(1e6*(i+1)/fps)-ts})
    enc.encode(v,{keyFrame:j===0||i%(fps*2)===0});v.close()
    if(enc.encodeQueueSize>5)await enc.flush()
    if(i%4===0){progress(i+1,total,name,c.canvas);await new Promise(r=>setTimeout(r,0))}
   }
  }
  await enc.flush();if(error)throw error
  mux.finalize()
  return new Blob([mux.target.buffer],{type:'video/mp4'})
 }finally{if(enc.state!=='closed')enc.close()}
}
