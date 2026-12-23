import './assets/model-viewer.min.js'
import {makeZip} from './export.js'
const $=id=>document.getElementById(id)
const model=document.querySelector('model-viewer')
let local
model.addEventListener('load',()=>{
  const clips=model.availableAnimations
  $('clips').replaceChildren(...clips.map(name=>new Option(name,name)))
  $('clips').disabled=$('pause').disabled=!clips.length
  $('model-status').textContent=clips.length?clips.length+' animation clips':'Static model'
  $('clips').value=clips.includes('Idle')?'Idle':clips[0]
  if(clips.length) {
    model.animationName=$('clips').value
    model.play()
  }
  $('pause').textContent='Pause'
  $('save-model').disabled=false
})
model.addEventListener('error',()=>{$('model-status').textContent='Cannot display this model. Choose a self-contained GLB.'})
$('model-file').onchange=async event=>{
  const file=event.target.files[0]
  if(!file) return
  try {
    const head=new DataView(await file.slice(0,20).arrayBuffer())
    if(head.getUint32(0,true)!==0x46546c67 || head.getUint32(4,true)!==2) throw Error()
    const meta=JSON.parse(await file.slice(20,20+head.getUint32(12,true)).text())
    if([...(meta.buffers||[]),...(meta.images||[])].some(item=>item.uri&&!item.uri.startsWith('data:'))) throw Error()
    if(local) URL.revokeObjectURL(local)
    $('raw-glb').hidden=true
    $('rig-type').textContent=''
    local=URL.createObjectURL(file)
    $('save-model').disabled=true
    $('model-name').textContent=file.name
    model.src=local
  } catch { $('model-status').textContent='Choose a GLB 2.0 with all images and buffers embedded.' }
}
$('clips').onchange=()=>{
  model.animationName=$('clips').value
  model.play()
  $('pause').textContent='Pause'
}
$('pause').onclick=()=>{
  if(model.paused) model.play()
  else model.pause()
  $('pause').textContent=model.paused?'Play':'Pause'
}
$('speed').oninput=()=>model.timeScale=Number($('speed').value)
$('exposure').oninput=()=>model.exposure=Number($('exposure').value)
$('orbit').onchange=()=>model.autoRotate=$('orbit').checked
$('save-model').onclick=async()=>{
  const files=[]
  const settings={animationName:model.animationName||'',timeScale:model.timeScale,exposure:model.exposure,autoRotate:model.autoRotate}
  const source=local||'assets/robot.glb'
  const entries=[[source,'character.glb'],['assets/model-viewer.min.js','model-viewer.min.js'],['assets/model-viewer-LICENSE','LICENSE.txt']]
  if(!local) entries.push(['assets/robot-license.txt','robot-license.txt'])
  for(const [url,path] of entries) {
    const response=await fetch(url)
    if(!response.ok) throw Error('Model asset unavailable')
    files.push([path,new Uint8Array(await response.arrayBuffer())])
  }
  files.push(['index.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>3D Character</title><style>body{margin:0}model-viewer{width:100vw;height:100dvh}</style><model-viewer src="./character.glb" camera-controls autoplay shadow-intensity="1"></model-viewer><script type="module" src="./start.js"></script>'])
  files.push(['start.js',`import './model-viewer.min.js'\nObject.assign(document.querySelector('model-viewer'),${JSON.stringify(settings)})`])
  const link=document.createElement('a')
  link.href=URL.createObjectURL(makeZip(files))
  link.download='tsukinagi-3d.zip'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

const imageFile=$('portrait-file')
imageFile.onchange=async()=>{
  const file=imageFile.files[0]
  if(!file) return
  imageFile.disabled=true
  $('model-status').textContent='Detecting body landmarks…'
  const url=URL.createObjectURL(file)
  try {
    const image=new Image()
    image.src=url
    await image.decode()
    const {portraitMesh}=await import('./relief.js')
    const {PoseLandmarker,FilesetResolver}=await import('./vision/vision_bundle.mjs')
    const files=await FilesetResolver.forVisionTasks(new URL('vision/wasm',import.meta.url).href)
    const pose=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/pose.task',import.meta.url).href},runningMode:'IMAGE'})
    let joints
    try {joints=pose.detect(image).landmarks[0]?.map(p=>[p.x,p.y,p.visibility])}
    finally {pose.close()}
    const {blob,body}=await portraitMesh(image,joints,Number($('relief-depth').value))
    if(local) URL.revokeObjectURL(local)
    local=URL.createObjectURL(blob)
    $('model-name').textContent=file.name
    $('rig-type').textContent=body?'Body landmarks detected · 15 joints':'Estimated joint positions · 15 joints'
    model.src=local
    $('raw-glb').hidden=false
    $('raw-glb').href=local
  } catch(error) { $('model-status').textContent=error.message }
  finally {URL.revokeObjectURL(url);imageFile.disabled=false;imageFile.value=''}
}

let poll
async function reconstruction(id,image) {
  const path='./api/reconstruct'+(id?'?id='+encodeURIComponent(id):'')
  const response=await fetch(path,{method:id?'GET':'POST',headers:{
    Authorization:'Bearer '+$('mesh-token').value,'Content-Type':'application/json'
  },body:id?undefined:JSON.stringify({image})})
  const data=await response.json().catch(()=>null)
  if(!response.ok || !data) throw Error(data?.error || 'Cloud reconstruction needs a configured Vercel endpoint.')
  return data
}
async function checkJob() {
  clearTimeout(poll)
  const id=$('mesh-id').value.trim()
  if(!id) return
  try {
    const result=await reconstruction(id)
    $('mesh-status').textContent=result.status+' · '+(result.progress||0)+'%'
    if(result.status==='SUCCEEDED' && result.url?.startsWith('https://')) {
      $('mesh-result').href=result.url
      $('mesh-result').hidden=false
    } else if(['PENDING','IN_PROGRESS'].includes(result.status)) {
      poll=setTimeout(checkJob,10000)
    }
  } catch(error) {$('mesh-status').textContent=error.message}
}
$('mesh-id').value=sessionStorage.getItem('ts-reconstruction')||''
$('mesh-check').onclick=checkJob
$('mesh-generate').onclick=async()=>{
  const file=$('mesh-file').files[0]
  if(!file || !$('mesh-token').value) {
    $('mesh-status').textContent='Choose a portrait and enter a Studio token.'
    return
  }
  if(!confirm('Send this portrait to Meshy for a paid 3D generation job?')) return
  $('mesh-generate').disabled=true
  $('mesh-result').hidden=true
  try {
    const img=await createImageBitmap(file)
    const scale=Math.min(1,1200/Math.max(img.width,img.height))
    const canvas=document.createElement('canvas')
    canvas.width=img.width*scale
    canvas.height=img.height*scale
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    img.close()
    const result=await reconstruction(null,canvas.toDataURL('image/jpeg',.94))
    if(!result.id) throw Error('Provider returned no job ID.')
    sessionStorage.setItem('ts-reconstruction',result.id)
    $('mesh-id').value=result.id
    await checkJob()
  } catch(error) {$('mesh-status').textContent=error.message}
  finally {$('mesh-generate').disabled=false}
}

const key=new URLSearchParams(location.search).get('rig')
if(key) {
  try {
    const {record}=await import('./projects.js')
    const draft=await record('rig:'+key)
    if(!draft) throw Error('Open this model from a saved Studio rig.')
    const image=new Image()
    image.src=draft.image
    await image.decode()
    const {portraitMesh}=await import('./relief.js')
    const mesh=await portraitMesh(image,draft.joints,Number($('relief-depth').value))
    local=URL.createObjectURL(mesh.blob)
    $('rig-type').textContent=mesh.body?'Studio joints applied':'Estimated joint positions'
    $('model-name').textContent=draft.name
    model.src=local
    $('raw-glb').href=local
    $('raw-glb').hidden=false
  } catch(error) { $('rig-type').textContent=error.message }
}
