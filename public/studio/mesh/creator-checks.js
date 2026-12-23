import {roomBytes} from './backdrop.js'
import {tuning} from './performance.js'
import {makeZip} from '../export.js'
import {unpackAvatar,validateAvatarFiles} from './engine.js'
import {readCharacter} from './package.js'
import {warnings} from './contours.js'

// Use confident side-hair pixels only. When segmentation is sparse, retain the editable default.
export function followHair(hair,w,h,points){
 if(!hair)return
 const [[lx,ly],[rx,ry]]=points,d=rx-lx,x=(lx+rx)/2,y=(ly+ry)/2
 if(d<20)return
 const tips=[]
 for(const sign of [-1,1]){
  let gap=0,tip
  const step=Math.max(2,Math.round(d/16))
  for(let v=Math.floor(y-.28*d);v<h;v+=step){
   let hits=0
   for(let u=.76;u<2.35;u+=.048){
    const px=Math.round(x+u*d*sign)
    if(px>=0&&px<w&&v>=0&&hair[v*w+px]>=165)hits++
   }
   if(hits>=3){gap=0;tip=v}
   else if(++gap>5)break
  }
  if(tip>y)tips.push((tip-y)/d)
 }
 if(!tips.length)return
 const depth=Math.max(...tips)
 return {length:Math.max(.74,Math.min(2.15,(1.12+depth)/1.82)),sway:Math.min(.92,.37+depth*.2)}
}

export async function checkedExport(blob,obj,background=true){
 const bytes=new Uint8Array(await blob.arrayBuffer())
 const files=unpackAvatar(bytes.buffer),issues=validateAvatarFiles(files)
 if(issues.length)throw Error(issues[0])
 const data=k=>JSON.parse(new TextDecoder().decode(files[k+'.json']))
 const {image,body,eyes}=data('rig'),info=data('avatar')
 if(eyes.length!==2||body.shoulders.length!==2)throw Error('Check eye and shoulder placement.')
 const source=obj.points,fit=obj.fit
 const sx=image.width/Math.max(1,obj.sourceWidth),sy=image.height/Math.max(1,obj.sourceHeight)
 const fail=warnings(source,fit,obj.sourceWidth,obj.sourceHeight)
 if(fail.length)throw Error(fail[0])
 if(source[3][0]>=source[4][0]||Math.min(source[3][1],source[4][1])<source[2][1])throw Error('Place the shoulders below the chin, left to right.')
 const flags=[]
 if(/Manual|Check|estimated|uncertain/i.test(obj.info)||obj.scan?.flags?.length)flags.push('Review the estimated anchors')
 if(Math.min(sx,sy)<.75)flags.push('Check fine detail at full size')
 for(const key of ['mouth_a','mouth_i','mouth_o','mouth_u','mouth_e','eyes_closed_0','eyes_closed_1']){
  if(!files['built/sprites/'+key+'.png'])throw Error('Motion texture missing. Rebuild the portrait.')
 }
 const settings={name:obj.name||'Portrait',created:true,custom:false,comfort:'calm',interactive:true,follow:true,pageFollow:true,eyesOnly:true,blink:true,lips:true,physics:.94,wind:.28,breath:.56,energy:.78,gain:1.04,zoom:1.01,shoulderGuard:1,pinShoulders:true,accents:false,indicator:true,tears:.68,flush:.64,scene:background?'Twilight':'Clear',weather:'Off',personality:'Friendly',hasRoom:background,bundled:true,hasVoice:false,autoplay:false,tapLoop:false}
 Object.assign(settings,tuning(fit),obj.tracking)
 if(info.motion)settings.zones=info.motion.map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))
 const entries=[['manifest.json',JSON.stringify({format:'tsukinagi.mesh.v1',settings})],['avatar.mavatar',bytes]]
 if(background){
  const allowance=4000000-makeZip(entries).size-94
  entries.push(['room.webp',await roomBytes(obj.background,allowance)])
 }
 const archive=makeZip(entries)
 if(archive.size>4000000)throw Error('Above 4 MB. Try transparent export.')
 await readCharacter(archive)
 const textures=Object.keys(files).filter(k=>k.endsWith('.png')).length
 return {archive,report:[image.width+' × '+image.height,textures+' textures','2 eyes','5 vowels','Shoulder lock',(archive.size/1e6).toFixed(3)+' MB',...flags].join(' · ')}
}
