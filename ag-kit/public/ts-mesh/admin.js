import {mountAvatar} from './universal.js'
import {bounds,switches,choices,preferences} from './preferences.js'
const $=id=>document.getElementById(id),fields=document.querySelector('fieldset')
let actor,key,values
function update(patch){
 Object.assign(values,patch)
 actor.configure(patch)
 $('note').textContent='Preview updated · Unsaved changes'
}
function render(){
 const defaults={gazeLeft:75,gazeRight:75,gazeUp:65,gazeDown:65,deadZone:3,gazeDrift:0,rangeX:1.45,rangeY:1.2,response:1,sensitivity:1.35,returnAfter:0,zoom:1,energy:1,gain:1.15,physics:1,breath:1,wind:.5,tears:1,flush:1,shoulderGuard:.88,light:0,follow:true,eyesOnly:true,blink:true,lips:true,interactive:true,indicator:true,accents:true,disabledMoves:[],skip:[]}
 values=preferences({...defaults,...actor.settings})
 $('name').textContent=actor.name
 for(const id of ['switches','eyes','motion','choices','actions'])$(id).replaceChildren()
 for(const [id,label] of Object.entries(switches)){
  const el=document.createElement('label'),i=document.createElement('input')
  i.type='checkbox';i.checked=!!values[id];i.id=id
  i.onchange=()=>update({[id]:i.checked})
  el.append(i,label);$('switches').append(el)
 }
 for(const [id,[min,max,label]] of Object.entries(bounds)){
  const el=document.createElement('label'),i=document.createElement('input'),v=document.createElement('span')
  Object.assign(i,{id,type:'range',min,max,step:max>=20?1:.01,value:values[id]})
  v.textContent=i.value;i.oninput=()=>{v.textContent=i.value;update({[id]:+i.value})}
  el.append(label,v,i);$(['gazeLeft', 'gazeRight', 'gazeUp', 'gazeDown', 'deadZone', 'gazeDrift','rangeX','rangeY','sensitivity','response','returnAfter'].includes(id)?'eyes':'motion').append(el)
 }
 for(const [id,items] of Object.entries(choices)){
  const el=document.createElement('label'),s=document.createElement('select')
  s.id=id
  for(const item of items)s.add(new Option(item,item))
  s.value=values[id]||items[0]
  s.disabled=id==='scene'&&!actor.settings.hasRoom
  s.onchange=()=>update({[id]:s.value})
  el.append(id,s);$('choices').append(el)
 }
 for(const name of actor.moves.filter(n=>n!=='Neutral')){
  const row=document.createElement('div'),i=document.createElement('input'),b=document.createElement('button')
  i.type='checkbox';i.setAttribute('aria-label','Allow '+name);i.checked=!values.disabledMoves.includes(name)
  b.textContent=name;b.disabled=!i.checked;b.onclick=e=>{e.preventDefault();actor.play(name)}
  const allow=document.createElement('label'),loop=document.createElement('label'),repeat=document.createElement('input')
  repeat.type='checkbox';repeat.setAttribute('aria-label','Loop '+name)
  const sync=()=>{repeat.disabled=b.disabled=!i.checked;repeat.checked=i.checked&&!values.skip.includes(name)}
  i.onchange=()=>{update({disabledMoves:i.checked?values.disabledMoves.filter(m=>m!==name):[...values.disabledMoves,name]});sync()}
  repeat.onchange=()=>update({skip:repeat.checked?values.skip.filter(m=>m!==name):[...values.skip,name]})
  sync();allow.append(i,'Allow');loop.append(repeat,'Loop');row.className='move'
  row.append(b,allow,loop);$('actions').append(row)
 }
}
async function openPack(file){
 fields.disabled=$('sample').disabled=$('zip').disabled=true
 $('status').textContent='Loading character…'
 try{
  if(!file){const r=await fetch('./sample.zip');if(!r.ok)throw Error('Sample unavailable');file=await r.blob()}
  if(file.size>4000000)throw Error('Open a Chatbot ZIP up to 4 MB.')
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))
  const id='ts.admin.'+Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')
  let saved=null
  try{saved=JSON.parse(localStorage.getItem(id))}catch{}
  const next=await mountAvatar(document.querySelector('main'),{character:file,controls:saved})
  actor?.destroy();actor=next;key=id;render()
  $('status').textContent=actor.settings.hasRoom?'Embedded background · Ready':'Transparent · No background in ZIP'
  $('note').textContent=saved?'Restored settings from this device.':'Using ZIP defaults · Save on this device or export JSON.'
 }catch(e){$('status').textContent=e.message}
 finally{fields.disabled=!actor;$('zip').disabled=$('sample').disabled=false}
}
$('zip').onchange=e=>{const f=e.target.files[0];if(f)openPack(f);e.target.value=''}
$('sample').onclick=()=>openPack()
$('play').onclick=()=>actor.playAllMoves()
$('stop').onclick=()=>actor.stopAllMoves()
$('save').onclick=()=>{
 try{localStorage.setItem(key,JSON.stringify(values));$('note').textContent='Saved on this device for '+actor.name}
 catch{$('note').textContent='Storage unavailable. Download JSON to keep your settings.'}
}
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(values,null,2)],{type:'application/json'}))
 a.download=(actor.name.replace(/[^a-z0-9_-]+/gi,'-')||'character')+'-settings.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
await openPack()
