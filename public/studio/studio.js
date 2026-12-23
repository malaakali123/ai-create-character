import {movePlayer} from './moves.js'
import {accountPanel,browse,share,workspaceId} from './community.js'
import {expressions} from './performance.js'
import {record,portable,unpack,cloudPublish} from './projects.js'
import {bindCamera} from './camera.js'
import { mountAvatar, DEFAULT_POINTS, poseOf, portraitOf } from './runtime.js'
import { createVoiceMeter } from './motion.js'
import { prepareCharacter,downloadCharacter,makeZip } from './export.js'

const $ = (id) => document.getElementById(id)
const asset = (file) => new URL(`assets/${file}`, import.meta.url).href
const audio = $('audio')
const stage = $('avatar-stage')
const avatar = mountAvatar($('avatar'),stage)
const lipDefaults={mouthScale:1,lipAngle:0,lipCurve:-.085,lipHeight:1,upperLift:.24,lipAsymmetry:0,lipShape:.78,jaw:1,teeth:.75}
const templateDefaults = {
  ...lipDefaults,
  exposure:1,sideLight:0,expressionPower:1,secondary:.8,interactive:true,loopTimeline:false,personality:"Friendly",expression:"Neutral",
  zoom:1,panX:0,panY:0,hair:.95,wind:1,hairLength:7,blinkInterval:1,breath:1,
  eyeScale:1,mouthScale:1,gazeScale:1,blinkSpeed:1,fullBody:false,
  outfit:'original',warmth:0,contrast:1,framing:1040,follow:true,blink:true,lips:true,motion:.85,lipStrength:1,
}
const starter = [
  {...templateDefaults,id:'koharu-live',name:'Koharu',role:'Full-body puppet',image:asset('koharu-full.png'),
    puppet:true,points:[[405/887,236/1774],[482/887,236/1774],[444/887,296/1774]]},
  {...templateDefaults,id:'koharu',name:'Koharu Classic',role:'Moonlit companion',image:asset('koharu.webp'),
    blinkImage:asset('blink.webp'),speechImage:asset('speech.webp'),outfitImage:asset('rose.webp'),outfitName:'Embroidered',points:DEFAULT_POINTS.map(point=>[...point])},
  {...templateDefaults,id:'akari',name:'Akari',role:'Shrine archivist',image:asset('akari.webp'),
    points:[[.409,.26],[.558,.26],[.484,.332]]},
  {...templateDefaults,id:'ren',name:'Ren',role:'Forest guardian',image:asset('ren.webp'),
    points:[[.457,.255],[.605,.254],[.531,.31]]},
  {...templateDefaults,id:'koharu-chibi',name:'Koharu Chibi',role:'Classic rig',image:asset('chibi.png'),fullBody:true,points:[[640/1254,540/1254],[844/1254,486/1254],[766/1254,594/1254]],mouthScale:.46,eyeScale:1.32,lipCurve:-.2},
]
let characters = []
let current
const movesUI=movePlayer(avatar,$('reactions'),$('stage-body'),()=>current,update,()=>{if(rigOpen)setTab(false)})
let selectionVersion = 0
let templateId = starter[0].id
let rigOpen = false, eyeOpen=false, eyeSide=-1, inspection=null
let notifyTimer
let saveVersion = 0
let db
let faceTask
const sound = createVoiceMeter(audio,(level,round,spread)=>{
  avatar.setLevel(level,round,spread)
  for(const [index,bar] of [...$('meter').children].entries()) bar.classList.toggle('active',level*7>index && level>0)
})
for(const event of ['play','pause','ended']) audio.addEventListener(event,()=>{
  const active = !audio.paused && !audio.ended
  $('lip-play').textContent=active?'Pause voice':'Play voice'
  $('play-voice').setAttribute('aria-pressed',String(active))
  $('voice-label').textContent=active?'Pause voice':'Play voice'
  $('voice-icon').textContent=active?'Ⅱ':'▶︎'
  $('preview-status').textContent=active?'Speaking':avatar.animated?'Live preview':'Still preview'
})

function database() {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('tsukinagi-character-studio'+workspaceId(),1)
    open.onupgradeneeded=()=>open.result.createObjectStore('characters',{keyPath:'id'})
    open.onsuccess=()=>resolve(open.result)
    open.onerror=()=>reject(open.error)
  })
}
function savedCharacters() {
  return new Promise((resolve,reject)=>{
    const request=db.transaction('characters').objectStore('characters').getAll()
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
}
function rigState(c) {
  const keys=['points','mesh','joints','shoulder','puppet','eyes','eyeScale','gazeScale','blinkSpeed','blinkInterval','zoom','panX','panY','framing','fullBody',...Object.keys(lipDefaults)]
  return structuredClone(Object.fromEntries(keys.map(k=>[k,c[k]??templateDefaults[k]??null])))
}
function save(character) {
  const look=poseOf(character)
  if(look) look.rig=rigState(character)
  if(!db) return
  const version=++saveVersion
  $('save-status').textContent='Saving…'
  const tx=db.transaction('characters','readwrite')
  tx.objectStore('characters').put(structuredClone(character))
  tx.oncomplete=()=>{if(version===saveVersion)$('save-status').textContent='Saved on this device'}
  tx.onerror=()=>{if(version===saveVersion) $('save-status').textContent='Local save failed'}
}
function notice(message) {
  clearTimeout(notifyTimer)
  $('notice').textContent=message
  $('notice').hidden=false
  notifyTimer=setTimeout(()=>$('notice').hidden=true,4500)
}
function renderLibrary() {
  $('character-list').replaceChildren(...characters.map((character)=>{
    const button=document.createElement('button')
    button.type='button'
    button.className='character-card'
    button.setAttribute('aria-current',String(character.id===current?.id))
    const img=document.createElement('img')
    img.src=portraitOf(character); img.alt=''
    const description=document.createElement('span')
    const name=document.createElement('b')
    name.textContent=character.name
    const role=document.createElement('small')
    role.textContent=character.role || 'Portrait avatar'
    description.append(name,role)
    button.append(img,description)
    button.addEventListener('click',()=>select(character))
    return button
  }))
}
const ranges=['exposure','sideLight','expressionPower','secondary','hair','wind','hairLength','blinkInterval','breath','eyeScale',...Object.keys(lipDefaults),'gazeScale','blinkSpeed','warmth','contrast','framing','motion','lipStrength']
const switches=['interactive','loopTimeline','follow','blink','lips']
function updateLabels() {
  $('reset-camera').textContent=Math.round((inspection||current).zoom*100)+'%'
  $("isolate").textContent=current.originalArt?'Restore original art':'Remove portrait background'
  $("isolate").hidden=!!current.puppet || !!poseOf(current)
  $('full-body').setAttribute('aria-pressed',String(!!current.fullBody))
  $('full-body').textContent=current.fullBody?'Portrait view':'Full body'
  $('bg-color').value=current.bgColor||'#292538'
  $('character-title').textContent=current.name
  $('character-type').textContent=poseOf(current)?.name || current.role || 'Portrait avatar'
  $('preview-status').textContent=!audio.paused&&!audio.ended?'Speaking':avatar.animated?'Live preview':'Still preview'
  $('custom-outfit').hidden=!current.outfitImage
  $('outfit-label').textContent=current.outfitName || 'Custom'
  for(const button of $('outfits').querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.outfit===current.outfit))
  for(const name of ranges) {
    const percent=name==='hairLength'?current[name]*100/7:name==='warmth' ? current[name]*100 : name==='framing' ? 1040/current[name]*100 : current[name]*100
    $(`${name}-value`).value=name==='lipAngle'?current[name].toFixed(1)+'°':Math.round(percent)+'%' 
  }
}
function positionAnchors() {
  if(!current) return
  drawSkeleton()
  drawLipGuide()
  for(const button of $('anchors').children) {
    const point=current.points[Number(button.dataset.point)]
    const [x,y]=avatar.coordinates(...point)
    button.style.left=`${x}%`
    button.style.top=`${y}%`
    button.title=`${button.getAttribute('aria-label')} · ${Math.round(point[0]*100)}%, ${Math.round(point[1]*100)}%`
  }
}
async function select(character) {
  const version=++selectionVersion
  for(const [key,value] of Object.entries(templateDefaults)) character[key]??=value
  stopFocus()
  current=character
  movesUI.reset()
  chooseShape("Live")
  prepareDresses(character)
  syncEyes()
  refreshPerformance()
  renderDresses()
  audio.pause()
  audio.src=character.voice || asset('voice.mp3')
  $('play-voice').disabled=true
  $('name').value=character.name
  $('role').value=character.role || ''
  for(const name of ranges) $(name).value=character[name]
  for(const name of switches) $(name).checked=character[name]
  updateLabels()
  $('preview-status').textContent='Loading preview'
  renderLibrary()
  try {
    if(await avatar.setCharacter(structuredClone(character)) && version===selectionVersion) {
      updateLabels()
      positionAnchors()
      $('play-voice').disabled=false
    }
  } catch (error) {
    if(version===selectionVersion) { $('preview-status').textContent='Preview unavailable'; notice(error.message) }
  }
}
function update(values) {
  if(!current) return
  Object.assign(current,values)
  avatar.update(values)
  updateLabels()
  positionAnchors()
  save(current)
}
function setTab(rig,eyes=false) {
  stopFocus()
  if(rig)movesUI.reset()
  eyeOpen=eyes
  stage.classList.toggle('eye-edit',eyes)
  $('eye-tab').setAttribute('aria-pressed',eyes)
  $('eye-panel').hidden=!eyes
  if(eyes) {syncEyes();$('tests').firstChild.click()}
  else avatar.inspectEyes(null,null)
  $('dress-panel').hidden=true
  $('dress-tab').setAttribute('aria-pressed','false')
  stage.classList.remove('fitting')
  rigOpen=rig
  chooseShape('Live')
  audio.loop=rig && !eyes && $('loop-voice').checked
  $('rig-panel').parentElement.scrollTop=0
  $('customize-tab').setAttribute('aria-pressed',String(!rig))
  $('rig-tab').setAttribute('aria-pressed',String(rig&&!eyes))
  $('customize-panel').hidden=rig
  $('rig-panel').hidden=!rig || eyes
  $('anchors').hidden=!rig || !$('guide-toggle').checked
  stage.classList.toggle('rigging',rig)
  $('stage-help').textContent=eyes?'Drag pupils · Arrow keys to fine-tune':rig?'Drag the face anchors to align the rig':'Move to look · Drag to pan · Scroll to zoom'
  positionAnchors()
}
$('customize-tab').onclick=()=>setTab(false)
$('rig-tab').onclick=()=>setTab(true)
for(const key of ['name','role']) $(key).addEventListener('input',()=>{
  const value=$(key).value.trim()
  if(key==='name' && !value) return
  update({[key]:value})
  renderLibrary()
})
for(const key of ranges) $(key).addEventListener('input',()=>update({[key]:Number($(key).value)}))
for(const key of switches) $(key).addEventListener('change',()=>update({[key]:$(key).checked}))
for(const button of $('outfits').querySelectorAll('button')) button.onclick=()=>wear(null,button.dataset.outfit)
$('test-blink').onclick=()=>{if(eyeOpen) $('tests').firstChild.click();avatar.blink()}
$('play-voice').onclick=async()=>{
  if(!audio.paused && !audio.ended) audio.pause()
  else {
    chooseShape("Live")
    try { await sound.play() } catch(error) { notice(`Voice preview failed. ${error.message}`) }
  }
}

function readData(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
}
async function portraitData(file) {
  if(!file || !['image/webp','image/png','image/jpeg'].includes(file.type) || file.size>15*1024*1024) {
    throw new Error('Choose a PNG, JPG or WebP image under 15 MB.')
  }
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,4096/Math.max(image.width,image.height))
  if(ratio===1 && file.type!=='image/jpeg') {
    image.close()
    return readData(file)
  }
  canvas.width=Math.max(1,Math.round(image.width*ratio)); canvas.height=Math.max(1,Math.round(image.height*ratio))
  const context=canvas.getContext('2d')
  context.drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  return canvas.toDataURL('image/png')
}
function prepareDresses(character) {
  if(!character.dresses) {
  character.dresses=[]
  if(character.image===asset('koharu-full.png')) {
    character.dresses.push({name:'Celestial',image:asset('celestial.png'),fit:{},initial:{}})
  }
  if(character.outfitImage) {
    character.dresses.push({name:character.outfitName||'Custom',image:character.outfitImage,fit:{},initial:{}})
    character.dressIndex=character.dresses.length-1
  }
  }
  if(character.image===asset('koharu-full.png') && !character.sakuraAdded) {
    character.sakuraAdded=true
    const points=[[350/887,234/1774],[423/887,223/1774],[393/887,286/1774]]
    character.dresses.push({name:'Sakura',image:asset('sakura.png'),pose:true,fit:{},initial:{},anchors:points,
      rig:rigState({...templateDefaults,puppet:true,points,lipAngle:2,mouthScale:.91,lipCurve:-.14,fullBody:true})})
  }
}
function activeDress() {
  return current.outfit==='custom'?current.dresses[current.dressIndex]:null
}
function displayFit() {
  const dress=activeDress()
  $('fit-panel').classList.toggle('pose-mode',!!dress?.pose)
  $('fit-panel').querySelector('h2').textContent=dress?.pose?'Full look':'Fit outfit'
  $('pose-actions').hidden=!dress?.pose
  const fitting=!!dress && !dress.pose && !$('dress-panel').hidden
  $('fit-panel').hidden=!dress
  stage.classList.toggle('fitting',fitting)
  $('stage-help').textContent=rigOpen?'Drag the face anchors to align the rig':fitting?'Drag to fit outfit · Scroll to zoom':'Move to look · Drag to pan · Scroll to zoom'
  if(!dress) return
  const defaults={width:1,height:1,x:.5,y:.5,angle:0,opacity:1}
  for(const key of Object.keys(defaults)) {
    const value=dress.fit[key]??defaults[key]
    $(key).value=value
    $(key+'-value').value=key==='angle'?Math.round(value)+'°':Math.round(value*100)+'%'
  }
}
function renderDresses() {
  $('dress-list').replaceChildren(...current.dresses.map((dress,index)=>{
    const button=document.createElement('button')
    const image=document.createElement('img')
    image.alt=''
    image.src=dress.image
    const name=document.createElement('span')
    name.textContent=dress.name
    const type=document.createElement('small')
    type.textContent=dress.pose?'Full pose':dress.fit?.layer?'Layer':'Outfit'
    type.setAttribute('aria-hidden','true')
    button.append(image,name,type)
    button.setAttribute('aria-pressed',String(dress===activeDress()))
    button.onclick=()=>wear(index)
    return button
  }))
  $('dress-name').value=activeDress()?.name || ''
  displayFit()
}
async function wear(index,tone='original') {
  const character=current
  const dress=character.dresses[index]
  if(dress && dress===activeDress()) return
  const previous=poseOf(character)
  if(previous) previous.rig=rigState(character)
  const base=previous?character.baseRig:rigState(character)
  const values={...structuredClone(dress?.pose?dress.rig:base),baseRig:dress?.pose?base:null,
    outfit:dress?'custom':tone,dressIndex:index,outfitImage:dress?.image||null,outfitName:dress?.name||'',fit:dress?.fit||null}
  try {
    if(!await avatar.setCharacter({...character,...values}) || current!==character) return
    update(values)
    for(const key of ranges) $(key).value=current[key]
    syncEyes()
    renderDresses()
    renderLibrary()
    return true
  } catch(error) { notice(error.message) }
}
async function addPose(character,image,name) {
  notice('Finding eyes and lips…')
  const capture={}
  const face=await detectAnchors(image,null,capture).catch(()=>null)
  if(character!==current) return
  const points=face || structuredClone(starter[0].points)
  character.dresses.push({name,image,pose:true,fit:{},initial:{},anchors:points,
    rig:rigState({...templateDefaults,points,...fitMesh(capture.mesh,capture.size),mesh:capture.mesh,fullBody:true})})
  if(await wear(character.dresses.length-1)) {
    notice(face?'New look saved. Check eyes and lips.':'Face not detected. Drag the eye and lip anchors into place.')
    if(!face) $('eye-tab').click()
  }
}
function adjustFit(changes) {
  const dress=activeDress()
  if(!dress) return
  dress.fit={...dress.fit,...changes}
  current.fit=dress.fit
  avatar.update({fit:dress.fit})
  displayFit()
}
for(const key of ['width','height','x','y','angle','opacity']) {
  $(key).oninput=()=>{
    const value=Number($(key).value)
    const change={[key]:value}
    if($('lock').checked && ['width','height'].includes(key)) {
      const other=key==='width'?'height':'width'
      const fit=activeDress().fit
      change[other]=Math.min(2,Math.max(.04,value*(fit[other]??1)/(fit[key]??1)))
    }
    adjustFit(change)
  }
  $(key).onchange=()=>save(current)
}
$('dress-name').onchange=()=>{
  const dress=activeDress()
  if(!dress) return
  dress.name=$('dress-name').value.trim() || dress.name
  update({outfitName:dress.name})
  renderDresses()
}
$('reset-fit').onclick=()=>{
  const dress=activeDress()
  dress.fit={...dress.initial}
  adjustFit({})
  save(current)
}
$('remove-dress').onclick=async()=>{
  const dress=activeDress()
  if(!dress || !confirm('Remove this outfit from the saved wardrobe?')) return
  const index=current.dressIndex
  if(!await wear(null)) return
  current.dresses.splice(index,1)
  save(current)
  renderDresses()
}
$('upload-kind').onchange=()=>{
  $('upload-hint').textContent=$('upload-kind').value==='pose'?'Drop a complete character with a new outfit and pose. Use a transparent PNG or WebP with both eyes visible.':$('upload-kind').value==='layer'
    ? 'Drop a front-facing dress cutout here. Transparent areas reveal the original clothing.'
    : 'Use a full portrait with the same head position and pose. The body is replaced below the chin.'
}
async function importDress(file) {
  if(!file) return
  const character=current
  const kind=$('upload-kind').value, layer=kind==='layer'
  try {
    if(layer && !['image/png','image/webp'].includes(file.type)) throw new Error('Choose a transparent PNG or WebP for a dress layer.')
    const image=await portraitData(file)
    if(kind==='pose') return await addPose(character,image,file.name.replace(/\.[^.]+$/,'').slice(0,32)||'New look')
    const dress=new Image(), base=new Image()
    dress.src=image
    base.src=character.image
    await Promise.all([dress.decode(),base.decode()])
    if(character!==current) return
    const width=Math.min(.86,.58*base.height/base.width*dress.width/dress.height)
    const height=width*base.width/base.height*dress.height/dress.width
    const fit=layer?{layer:true,width,height,x:(character.baseRig||character).points[2][0],y:(character.baseRig||character).points[2][1]+.05+height/2}:{}
    character.dresses.push({name:file.name.replace(/\.[^.]+$/,'').slice(0,32)||'New dress',image,fit,initial:{...fit}})
    await wear(character.dresses.length-1)
    notice('Outfit added. Drag it into place and adjust the fit.')
  } catch(error) { notice(error.message) }
}
$('choose-outfit').onclick=()=>$('outfit-file').click()
$('outfit-file').onchange=event=>{
  importDress(event.target.files[0])
  event.target.value=''
}
for(const element of [stage,$('dress-panel')]) {
  element.ondragover=event=>{event.preventDefault();$('dress-panel').classList.add('dragging')}
  element.ondragleave=()=>$('dress-panel').classList.remove('dragging')
  element.ondrop=event=>{
    event.preventDefault()
    $('dress-panel').classList.remove('dragging')
    $('dress-tab').click()
    importDress(event.dataTransfer.files[0])
  }
}
$('dress-tab').onclick=()=>{
  setTab(false)
  $('dress-tab').setAttribute('aria-pressed','true')
  $('customize-tab').setAttribute('aria-pressed','false')
  $('customize-panel').hidden=true
  $('dress-panel').hidden=false
  renderDresses()
}
function stopFocus() {
  if(!inspection) return
  inspection=null
  avatar.update({zoom:current.zoom,panX:current.panX,panY:current.panY})
  $('eye-focus').textContent='Focus eyes'
  $('focus-lips').textContent='Focus lips'
  updateLabels()
}
function inspectAt(x,y,target) {
  if(inspection) {
    stopFocus()
    positionAnchors()
    return
  }
  const [u,v]=avatar.coordinates(x,y)
  const factor=4/current.zoom
  inspection={}
  moveCamera({zoom:4,panX:(current.panX+.5-u/100)*factor,panY:(current.panY+.5-v/100)*factor})
  $(target).textContent='Restore view'
}
function moveCamera(values) {
  Object.assign(inspection||current,values)
  avatar.update(values)
  $('reset-camera').textContent=Math.round((inspection||current).zoom*100)+'%'
  positionAnchors()
}
const zoomBy=bindCamera(stage,()=>inspection||current,moveCamera,(dx,dy)=>{
  if(!stage.classList.contains('fitting')) return false
  const [sx,sy]=avatar.dragScale()
  const {x=.5,y=.5}=activeDress().fit
  const bound=value=>Math.max(-.3,Math.min(1.3,value))
  adjustFit({x:bound(x+dx*sx),y:bound(y+dy*sy)})
  return true
},()=>save(current))
$('plus').onclick=()=>zoomBy(1.2)
$('minus').onclick=()=>zoomBy(1/1.2)
$('reset-camera').onclick=()=>{stopFocus();update({zoom:1,panX:0,panY:0})}
$('focus').onclick=()=>{
  const expanded=document.querySelector('.stage').classList.toggle('expanded')
  $('focus').title=expanded?'Exit expanded view':'Expand preview'
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && document.querySelector('.stage.expanded')) $('focus').click()
})
$('voice-file').onchange=async(event)=>{
  const character=current
  const file=event.target.files[0]
  if(!file) return
  try {
    if(!file.type.startsWith('audio/') || file.size>15*1024*1024) throw new Error('Choose a supported audio file under 15 MB.')
    const voice=await readData(file)
    if(current!==character) return
    const voices=[...(current.voices||[]),{name:file.name,data:voice}]
    update({voice,voices,voiceIndex:voices.length-1})
    refreshPerformance()
    audio.pause()
    audio.src=voice
    notice(`Voice loaded: ${file.name}`)
  } catch(error) { notice(error.message) }
  finally { event.target.value='' }
}
new ResizeObserver(positionAnchors).observe(stage)
for(const button of $('anchors').children) {
  const index=Number(button.dataset.point)
  function move(point) {
    const points=current.points.map((value,i)=>i===index?point:value)
    Object.assign(current,{points})
    avatar.update({points})
    positionAnchors()
  }
  button.onpointerdown=(event)=>{
    event.stopPropagation()
    button.setPointerCapture(event.pointerId)
    button.onpointermove=(drag)=>move(avatar.sourcePoint(drag.clientX,drag.clientY))
  }
  button.onlostpointercapture=()=>{
    button.onpointermove=null
    save(current)
  }
  button.onkeydown=(event)=>{
    const axis=['ArrowLeft','ArrowRight'].includes(event.key)?0:['ArrowUp','ArrowDown'].includes(event.key)?1:-1
    if(axis===-1) return
    event.preventDefault()
    const point=[...current.points[index]]
    const step=(event.shiftKey?5:1)/avatar.dimensions()[axis]
    point[axis]=Math.min(1,Math.max(0,point[axis]+(['ArrowUp','ArrowLeft'].includes(event.key)?-step:step)))
    move(point)
    save(current)
  }
}
$('reset-anchors').onclick=()=>{
  const points=poseOf(current)?.anchors || starter.find(item=>item.image===current.image)?.points || DEFAULT_POINTS
  update({points:structuredClone(points)})
}
async function detectAnchors(imageURL,box=null,target=null) {
  if(!faceTask) {
    faceTask=(async()=>{
      const {FaceLandmarker,FilesetResolver}=await import('./vision/vision_bundle.mjs')
      const files=await FilesetResolver.forVisionTasks(new URL('vision/wasm',import.meta.url).href)
      return FaceLandmarker.createFromOptions(files,{baseOptions:{
        modelAssetPath:new URL('vision/face_landmarker.task',import.meta.url).href,delegate:'CPU'
      },runningMode:'IMAGE',numFaces:1,minFaceDetectionConfidence:.35,minFacePresenceConfidence:.35})
    })().catch(error=>{faceTask=null;throw error})
  }
  const image=new Image()
  image.src=imageURL
  await image.decode()
  let source=image
  if(box) {
    source=document.createElement('canvas')
    source.width=source.height=512
    source.getContext('2d').drawImage(image,box.x*image.width,box.y*image.height,box.w*image.width,box.h*image.height,0,0,512,512)
  }
  const result=(await faceTask).detect(source).faceLandmarks[0]
  if(!result) throw new Error('A face could not be located. Place the three anchors manually.')
  if(box) for(const point of result) {
    point.x=box.x+point.x*box.w
    point.y=box.y+point.y*box.h
  }
  const eyes=[468,473].sort((left,right)=>result[left].x-result[right].x)
  const mouth=[(result[13].x+result[14].x)/2,(result[13].y+result[14].y)/2]
  const points=[...eyes.map(index=>[result[index].x,result[index].y]),mouth]
  if(target) target.size=[image.width,image.height]
  if(target || portraitOf(current)===imageURL) (target||current).mesh=result.map(p=>[p.x,p.y])
  return points
}
$('auto-rig').onclick=async()=>{
  const character=current
  $('auto-rig').disabled=true
  $('auto-rig').textContent='Finding face…'
  try {
    const art=portraitOf(character)
    const points=await detectAnchors(art)
    if(current===character && portraitOf(current)===art) { update({points,...fitMesh(current.mesh)}); notice('Face anchors placed. Check alignment before export.') }
  } catch(error) { notice(error.message) }
  finally { $('auto-rig').disabled=false; $('auto-rig').textContent='Auto-place anchors' }
}
function renderTemplates() {
  $('template-list').replaceChildren(...starter.map((character)=>{
    const button=document.createElement('button')
    button.type='button'
    button.setAttribute('aria-pressed',String(templateId===character.id))
    const image=document.createElement('img')
    image.src=portraitOf(character); image.alt=''
    const name=document.createElement('span')
    name.textContent=character.name
    button.append(image,name)
    button.onclick=()=>{templateId=character.id;renderTemplates()}
    return button
  }))
}
function openCreate() {
  $('create-form').reset()
  $('create-status').textContent=''
  templateId=starter[0].id
  renderTemplates()
  $('create-source').dispatchEvent(new Event('change'))
  $('create-dialog').showModal()
}
$('new-character').onclick=openCreate
$('new-character-full').onclick=openCreate
$('close-dialog').onclick=()=>$('create-dialog').close()
$('create-source').onchange=()=>{
  const source=$('create-source').value
  for(const type of ['template','upload','ai']) $(`${type}-source`).hidden=type!==source
  $('create-submit').textContent=source==='ai'?'Generate portrait':'Create character'
}
$('create-form').onsubmit=async(event)=>{
  event.preventDefault()
  const name=$('new-name').value.trim()
  if(!name) { $('create-status').textContent='Enter a character name.'; $('new-name').focus(); return }
  const source=$('create-source').value
  $('create-submit').disabled=true
  $('create-status').textContent=source==='ai'?'Generating portrait…':'Preparing portrait…'
  try {
    let draft
    if(source==='template') draft=structuredClone(starter.find(item=>item.id===templateId))
    else {
      let file=$('new-portrait').files[0]
      if(source==='ai') {
        const prompt=[...$('visual-brief').querySelectorAll('select')].map(select=>select.value).join(', ')+'. '+$('prompt').value.trim()
        if(prompt.length<8) throw new Error('Describe the portrait in at least eight characters.')
        const count=Number($('variation-count').value)
        const choices=[]
        for(let i=0;i<count;i++) {
          $('create-status').textContent='Generating portrait '+(i+1)+' of '+count+'…'
          try {choices.push(await requestArt({prompt},$('ai-token').value))}
          catch(error) { if(!choices.length) throw error; break }
        }
        const result={image:choices[0]}
        if(choices.length>1) {
          $('create-status').textContent='Choose a portrait'
          result.image=await pickPortrait(choices)
        }
        const blob=await fetch(result.image).then(result=>result.blob())
        file=new File([blob],'generated.webp',{type:blob.type})
      }
      draft={...templateDefaults,image:await portraitData(file),points:structuredClone(DEFAULT_POINTS),role:''}
    }
    if(!$('create-dialog').open) return
    const character={...draft,id:crypto.randomUUID(),name}
    characters.push(character)
    save(character)
    $('create-dialog').close()
    await select(character)
    if(current!==character) return
    $('character-list').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
    setTab(source!=='template' && !document.body.classList.contains('easy'))
    if(source!=='template') $('smart').click()
    notice(`${name} created.`)
  } catch(error) { $('create-status').textContent=error.message }
  finally { $('create-submit').disabled=false }
}
let exportJob,prepared
function cancelExport(){
  exportJob?.abort()
  prepared=null
  $('download-zip').disabled=true
}
async function previewExport(){
  cancelExport()
  exportJob=new AbortController()
  const {signal}=exportJob
  const limit=Number($('zip-limit').value)
  const c=structuredClone(current)
  const status=$('export-status')
  const meter=$('zip-meter')
  meter.max=limit
  meter.removeAttribute('value')
  $('zip-size').textContent='Calculating…'
  status.textContent='Reading assets…'
  const selected=[...$('zip-looks').querySelectorAll('input')].map(el=>el.checked)
  if(c.outfit==='custom') c.dressIndex=selected.slice(0,c.dressIndex).filter(Boolean).length
  c.dresses=c.dresses.filter((d,i)=>selected[i])
  if(!$('zip-bg').checked) c.background=null
  const voice=$('zip-voice').checked
  if(!voice) delete c.voice
  try {
    const result=await prepareCharacter(c,voice?asset('voice.mp3'):null,{limit,signal,
      progress:text=>{if(!signal.aborted) status.textContent=text}})
    if(signal.aborted) return
    prepared=result
    meter.value=result.zip.size
    $('zip-size').textContent=(result.zip.size/1e6).toFixed(2)+' MB / '+limit/1e6+' MB'
    status.textContent=(result.scale===1?'Full resolution':Math.round(result.scale*100)+'% resolution')+
      (result.converted?(result.originalFace?' · Original face':'')+' · WebP setting ≥ '+Math.round(result.quality*100)+'%':' · Original images')+
      ' · '+result.zip.size.toLocaleString()+' bytes'
    $('download-zip').disabled=false
  } catch(error) {
    if(signal.aborted) return
    meter.value=0
    $('zip-size').textContent='Export blocked'
    status.textContent=error.message
  }
}
$('export').onclick=()=>{
  if(!current) return
  $('export-description').textContent=current.name+' · Vercel viewer, rig and chatbot audio bridge'
  $('zip-looks').replaceChildren(...current.dresses.map((dress,i)=>{
    const label=document.createElement('label')
    const input=document.createElement('input')
    input.type='checkbox'
    input.checked=true
    input.disabled=i===current.dressIndex && current.outfit==='custom'
    label.append(input,dress.name+(input.disabled?' · active':''))
    return label
  }))
  $('zip-bg').parentElement.hidden=!current.background
  $('zip-bg').checked=$('zip-voice').checked=true
  $('export-dialog').showModal()
  previewExport()
}
$('zip-settings').onchange=previewExport
$('export-dialog').onclose=cancelExport
$('close-export').onclick=()=>$('export-dialog').close()
$('download-zip').onclick=()=>{
  if(prepared) downloadCharacter(prepared)
}
try {
  db=await database()
  const saved=await savedCharacters()
  characters=[...starter.map(item=>saved.find(value=>value.id===item.id)||structuredClone(item)),
    ...saved.filter(item=>!starter.some(template=>template.id===item.id))]
} catch {
  characters=structuredClone(starter)
  $('save-status').textContent='Session only'
}
initEyes()
initLipPanel()
initPerformance()
await select(characters[0])

$('full-body').onclick=()=>{stopFocus();update({fullBody:!current.fullBody,zoom:1,panX:0,panY:0})}
$('clear-bg').onclick=()=>update({background:null,bgColor:null})
$('bg-color').oninput=event=>update({bgColor:event.target.value,background:null})
$('choose-bg').onclick=()=>$('scene-file').click()
$('scene-file').onchange=async event=>{
  const file=event.target.files[0]
  if(!file) return
  const selected=current
  try {
    const background=await portraitData(file)
    if(selected===current) update({background,bgColor:null})
  } catch(error) { notice(error.message) }
  event.target.value=''
}
$('png').onclick=async()=>{
  const character=structuredClone(current)
  $('png').disabled=true
  const container=document.createElement('div')
  const canvas=document.createElement('canvas')
  let snapshot
  try {
    const image=new Image()
    image.src=portraitOf(character)
    await image.decode()
    container.style.cssText='position:fixed;top:0;left:-5000px;visibility:hidden'
    container.style.width=image.width+'px'
    container.style.height=image.height+'px'
    document.body.append(container)
    snapshot=mountAvatar(canvas,container,true)
    await snapshot.setCharacter({...character,fullBody:true,zoom:1,panX:0,panY:0,hair:0,breath:0})
    const link=document.createElement('a')
    link.href=snapshot.snapshotPNG()
    link.download=character.name+'.png'
    link.click()
  } catch(error) { notice(error.message) }
  finally {
    snapshot?.destroy()
    container.remove()
    $('png').disabled=false
  }
}
let segmenter
$('isolate').onclick=async()=>{
  const selected=current
  if(current.originalArt) {
    const original=current.originalArt
    update({image:original,originalArt:null})
    await select(current)
    return
  }
  $('isolate').disabled=true
  try {
    await initSegmenter()
    const image=new Image()
    image.src=selected.image
    await image.decode()
    const result=segmenter.segment(image)
    const mask=result.confidenceMasks[0].getAsFloat32Array()
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    const pixels=ctx.getImageData(0,0,image.width,image.height)
    for(let i=0;i<mask.length;i++) pixels.data[i*4+3]*=Math.max(0,Math.min(1,(.78-mask[i])*2))
    // Reject isolated scenery picked up outside the main silhouette.
    const connected=new Uint8Array(mask.length)
    const queue=new Int32Array(mask.length)
    let largest=[]
    for(let i=0;i<mask.length;i++) {
      if(connected[i] || pixels.data[i*4+3]<48) continue
      let count=1
      queue[0]=i
      connected[i]=1
      for(let j=0;j<count;j++) {
        const k=queue[j]
        for(const n of [k-1,k+1,k-image.width,k+image.width]) {
          if(n<0 || n>=mask.length || connected[n] || pixels.data[n*4+3]<48) continue
          connected[n]=1
          queue[count++]=n
        }
      }
      if(count>largest.length) largest=queue.slice(0,count)
    }
    result.close()
    if(largest.length<mask.length*.03) throw new Error('Could not isolate this portrait. Try a transparent PNG.')
    connected.fill(0)
    for(const index of largest) connected[index]=1
    for(let i=0;i<connected.length;i++) {
      if(!connected[i]) pixels.data[i*4+3]=0
    }
    ctx.putImageData(pixels,0,0)
    if(current!==selected) return
    update({originalArt:selected.image,image:canvas.toDataURL('image/png')})
    await select(selected)
  } catch(error) { notice(error.message) }
  finally { $('isolate').disabled=false }
}

function button(text,fn) {
  const el=document.createElement('button')
  el.className='secondary'
  el.type='button'
  el.textContent=text
  el.onclick=async()=>{
    el.disabled=true
    try { await fn() }
    catch(error) { $('utility-message').textContent=error.message; notice(error.message) }
    finally { el.disabled=false }
  }
  return el
}
function utility(title) {
  $('utility-title').textContent=title
  $('utility-message').textContent=''
  $('utility-body').replaceChildren()
  $('utility').showModal()
  return $('utility-body')
}
function refreshPerformance() {
  $('personality').value=current.personality
  $('expression').value=current.expression
  $('voices').replaceChildren(new Option('Studio sample','-1'))
  for(const [index,voice] of (current.voices||[]).entries()) $('voices').add(new Option(voice.name,index))
  if(current.voice && !current.voices?.length) $('voices').add(new Option('Imported sample','0'))
  $('voices').value=current.voice?String(current.voiceIndex??0):'-1'
  const frames=current.timeline||[]
  $('frames').replaceChildren(...frames.map((frame,index)=>{
    const item=button(`${frame.pose} · ${frame.duration}s   ×`,()=>{
      update({timeline:frames.filter((_,i)=>i!==index)})
      refreshPerformance()
    })
    item.title='Remove this keyframe'
    return item
  }))
  $('sequence').disabled=!frames.length
}
async function smartRig() {
  const character=current
  const art=portraitOf(character)
  let face=await detectAnchors(art).catch(()=>null)
  let joints
  try {
    const {PoseLandmarker,FilesetResolver}=await import('./vision/vision_bundle.mjs')
    const files=await FilesetResolver.forVisionTasks(new URL('vision/wasm',import.meta.url).href)
    const detector=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:asset('pose.task')},runningMode:'IMAGE'})
    try {
      const image=new Image()
      image.src=portraitOf(character)
      await image.decode()
      joints=detector.detect(image).landmarks[0]?.map(({x,y,visibility})=>[x,y,visibility])
      if(!face && joints?.[0]?.[2]>.5) {
        const w=Math.min(1,Math.max(.22,Math.abs(joints[7][0]-joints[8][0])*2.15))
        const h=Math.min(1,w*image.width/image.height)
        const box={x:Math.min(1-w,Math.max(0,joints[0][0]-w/2)),y:Math.min(1-h,Math.max(0,joints[0][1]-h/2)),w,h}
        face=await detectAnchors(portraitOf(character),box).catch(()=>null)
      }
    } finally {detector.close()}
  } catch(error) { console.warn(error.message) }
  if(current!==character || art!==portraitOf(current)) return
  const settings={}
  if(face && !character.puppet) Object.assign(settings,{points:face},fitMesh(character.mesh))
  if(joints && joints[11][2]>.4 && joints[12][2]>.4) {
    settings.joints=joints
    settings.shoulder=[(joints[11][0]+joints[12][0])/2,(joints[11][1]+joints[12][1])/2]
  }
  if(face || settings.shoulder) update(settings)
  notice((character.puppet?'Calibrated face retained. ':face?'Face aligned. ':'Check face anchors in Pro. ')+(settings.shoulder?'Shoulders aligned.':'Body pose unavailable.'))
}
function initPerformance() {
  function mode(easy) {
    document.body.classList.toggle('easy',easy)
    $('easy').setAttribute('aria-pressed',easy)
    $('pro').setAttribute('aria-pressed',!easy)
    setTab(false)
    localStorage.setItem('ts-mode',easy?'easy':'pro')
  }
  $('easy').onclick=()=>mode(true)
  $('pro').onclick=()=>mode(false)
  mode(localStorage.getItem('ts-mode')!=='pro')
  $('bones').onchange=()=>positionAnchors()
  $('dismiss').onclick=()=>$('utility').close()
  const names=Object.keys(expressions)
  for(const name of names) $('expression').add(new Option(name,name))
  for(const name of [...names,'Greeting','Nod','Shake','Sway']) $('action').add(new Option(name,name))
  for(const name of ['Greeting','Happy','Shy','Thinking','Surprised','Laughing','Nod','Sad','Angry','Sleepy','Reading','Listening','Shake','Sway','Sleeping']) {
    $('reactions').append(button(name,()=>{movesUI.run(false);avatar.react(name,2400)}))
  }
  $('scan-body').onclick=()=>$('smart').click()
  $('smart').onclick=async()=>{
    $('smart').disabled=true
    $('smart').textContent='Locating face and shoulders…'
    try {await smartRig()}
    finally {$('smart').disabled=false;$('smart').textContent='Auto-rig portrait'}
  }
  $('voices').onchange=()=>{
    const voiceIndex=Number($('voices').value)
    const voice=current.voices?.[voiceIndex]?.data || null
    update({voice,voiceIndex})
    audio.pause()
    audio.src=voice||asset('voice.mp3')
  }
  $('personality').onchange=()=>{
    const personality=$('personality').value
    const [expression,motion,blinkInterval]={
      Friendly:['Listening',.85,1],Cheerful:['Happy',1.12,.85],Shy:['Shy',.65,.88],
      Calm:['Neutral',.5,1.38],Serious:['Neutral',.61,1.22]
    }[personality]
    update({personality,expression,motion,blinkInterval})
    $('expression').value=expression
    $('motion').value=motion
    $('blinkInterval').value=blinkInterval
  }
  $('expression').onchange=()=>update({expression:$('expression').value})
  $('add-frame').onclick=()=>{
    const duration=Number($('seconds').value)
    if(duration<.25 || duration>12) return notice('Choose a duration between 0.25 and 12 seconds.')
    update({timeline:[...(current.timeline||[]),{pose:$('action').value,duration}]})
    refreshPerformance()
  }
  $('sequence').onclick=()=>avatar.react('Sequence',current.timeline.reduce((sum,f)=>sum+f.duration*1000,0))
  $('clear-seq').onclick=()=>{update({timeline:[]});refreshPerformance()}
  $('presets').onclick=async()=>{
    const box=utility('Motion library')
    const motions=[
      ['Welcome',['Greeting','Happy','Listening']],['Consider a reply',['Reading','Thinking','Nod']],
      ['Delighted',['Surprised','Laughing','Happy']],['Quiet evening',['Sway','Sleepy','Sleeping']]
    ]
    const saved=await record('motions'+workspaceId())||[]
    for(const [name,frames] of [...motions,...saved]) {
      box.append(button(name,()=>{
        update({timeline:frames.map(f=>typeof f==='string'?{pose:f,duration:1.8}:f)})
        refreshPerformance()
        $('utility').close()
        $('sequence').click()
      }))
    }
    const cloud=button('Browse shared motions',async()=>{
      const response=await fetch('./api/motions')
      if(!response.ok) throw new Error('Shared motions require the configured deployment.')
      const items=await response.json()
      if(!items.length) $('utility-message').textContent='No shared motions yet.'
      for(const {name,frames} of items) {
        box.append(button(name,()=>{
          update({timeline:frames})
          refreshPerformance()
          $('utility').close()
          $('sequence').click()
        }))
      }
      cloud.remove()
    })
    box.append(cloud)
    if(current.timeline?.length) {
      const token=document.createElement('input')
      token.type='password'
      token.placeholder='Studio access token'
      const name=document.createElement('input')
      name.placeholder='Name for shared motion'
      name.maxLength=64
      box.append(name,token,button('Share sequence publicly',async()=>{
        const response=await fetch('./api/motions',{method:'POST',headers:{Authorization:'Bearer '+token.value,'Content-Type':'application/json'},body:JSON.stringify({name:name.value,frames:current.timeline})})
        const data=await response.json().catch(()=>null)
        if(!response.ok) throw new Error(data?.error||'Shared motions require the configured deployment.')
        $('utility-message').textContent='Motion shared.'
      }))
    }
    if(current.timeline?.length) box.append(button('Save current sequence',async()=>{
      await record('motions'+workspaceId(),[...saved,[current.name+' · '+new Date().toLocaleTimeString(),current.timeline]])
      $('utility').close()
    }))
  }
  $('account').onclick=()=>{
    accountPanel(utility('Creator account'),button,$('utility-message'))
  }
  $('market').onclick=()=>{
    const box=utility('Free character marketplace')
    const listing=document.createElement('section')
    const load=async project=>{
      const copy={...structuredClone(project),id:crypto.randomUUID()}
      characters.push(copy)
      save(copy)
      await select(copy)
      $('utility').close()
    }
    const starterList=()=>{
      listing.className='templates'
      listing.replaceChildren(...starter.map(item=>{
        const el=button('Use '+item.name,()=>load(item))
        const img=new Image()
        img.src=item.image
        img.alt=''
        el.prepend(img)
        return el
      }))
    }
    const tabs=document.createElement('div')
    tabs.className='scene'
    for(const [name,own] of [['Community',false],['My cloud',true]]) tabs.append(button(name,async()=>{
      await browse(listing,button,load,own)
      listing.className='cloud-list'
    }))
    tabs.prepend(button('Starters',starterList))
    box.append(tabs,listing)
    for(const listed of [false,true]) box.append(button(listed?'List current character for free':'Save private cloud version',async()=>{
      if(await share(current,listed)) $('utility-message').textContent=listed?'Listed publicly.':'Private cloud version saved.'
    }))
    starterList()
  }
  $('duplicate').onclick=async()=>{
    const copy={...structuredClone(current),id:crypto.randomUUID(),name:current.name+' copy'}
    characters.push(copy)
    save(copy)
    await select(copy)
  }
  $('versions').onclick=async()=>{
    const character=current
    const box=utility('Version history')
    const key='history:'+workspaceId()+character.id
    const saved=await record(key)||[]
    box.append(button('Save checkpoint',async()=>{
      await record(key,[{date:new Date().toLocaleString(),data:character},...saved].slice(0,12))
      $('utility').close()
      notice('Checkpoint saved on this device.')
    }))
    for(const item of saved) box.append(button('Restore · '+item.date,async()=>{
      if(!confirm('Restore this checkpoint over the current draft?')) return
      characters[characters.indexOf(character)]=item.data
      save(item.data)
      await select(item.data)
      $('utility').close()
    }))
  }
  $('backup').onclick=async()=>{
    try {
      const project=await portable(current)
      const a=document.createElement('a')
      a.download=project.name+'.studio.json'
      a.href=URL.createObjectURL(new Blob([JSON.stringify(project)],{type:'application/json'}))
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),20000)
    } catch(error){notice(error.message)}
  }
  $('import').onclick=()=>$('project-file').click()
  $('project-file').onchange=async event=>{
    const file=event.target.files[0]
    if(!file) return
    try {
      const project=unpack(JSON.parse(await file.text()))
      project.id=crypto.randomUUID()
      characters.push(project)
      await select(project)
      save(project)
    } catch(error){notice(error.message)}
    event.target.value=''
  }
  $('publish').onclick=()=>{
    const box=utility('Publish character')
    const note=document.createElement('p')
    note.textContent='Local playback works in this browser. Cloud publishing creates a public character URL on your configured deployment.'
    const token=document.createElement('input')
    token.type='password'
    token.placeholder='Studio access token for cloud'
    const character=structuredClone(current)
    async function publish(cloud) {
      $('utility-message').textContent='Preparing avatar…'
      const project=await portable(character)
      delete project.voices
      if(cloud) await cloudPublish(project,token.value)
      else await record('published:'+project.id,project)
      const link=document.createElement('a')
      link.target='_blank'
      link.rel='noopener'
      link.href=new URL('player.html?'+(cloud?'cloud':'local')+'='+encodeURIComponent(project.id),location.href)
      link.textContent='Open '+project.name+' ↗'
      const code=document.createElement('textarea')
      code.readOnly=true
      code.rows=4
      code.value='<iframe title="Live character" src="'+link.href+'" style="border:0;width:100%;height:100%"></iframe>'
      const chat=link.cloneNode()
      chat.href=new URL('chat.html'+new URL(link.href).search,location.href)
      chat.textContent='Test chat reactions ↗'
      box.replaceChildren(link,chat,code,button('Copy embed code',async()=>{
        await navigator.clipboard.writeText(code.value)
        $('utility-message').textContent='Copied.'
      }))
      $('utility-message').textContent=cloud?'Published to your cloud storage.':'Published on this device.'
    }
    box.append(note,button('Publish locally',()=>publish(false)),token,button('Publish to cloud',()=>publish(true)))
  }
  const choices={
    Style:['Anime','Semi-realistic','Realistic','Fantasy illustration'],
    Subject:['Adult woman','Adult man','Adult fantasy character'],
    Hair:['Long brown hair','Short silver hair','Curly red hair','Straight black hair'],
    Eyes:['Amber eyes','Green eyes','Blue eyes','Brown eyes'],
    Outfit:['Fantasy gown','Casual clothing','Traditional robes','Formal suit'],
    Accessories:['Gold pendant','Round glasses','Pearl earrings','No accessories']
  }
  for(const [label,options] of Object.entries(choices)) {
    const field=document.createElement('label')
    field.className='field'
    field.textContent=label
    const select=document.createElement('select')
    for(const value of options) select.add(new Option(value))
    field.append(select)
    $('visual-brief').append(field)
  }
}

async function initSegmenter(){
    if(!segmenter) {
      const {ImageSegmenter,FilesetResolver}=await import('./vision/vision_bundle.mjs')
      const files=await FilesetResolver.forVisionTasks(new URL('vision/wasm',import.meta.url).href)
      segmenter=await ImageSegmenter.createFromOptions(files,{
        baseOptions:{modelAssetPath:new URL('vision/segment1.tflite',import.meta.url).href},
        runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false
      })
    }
}

async function requestArt(body,token) {
  const res=await fetch('./api/generate',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const data=await res.json().catch(()=>null)
  if(!res.ok || !data?.image) throw new Error(data?.error || 'AI image generation requires the configured Vercel endpoint.')
  return data.image
}

function pickPortrait(images) {
  return new Promise((resolve,reject)=>{
    const choices=document.createElement('div')
    choices.className='templates'
    const cancel=()=>{choices.remove();reject(new Error('Selection closed.'))}
    $('create-dialog').addEventListener('close',cancel,{once:true})
    for(const src of images) {
      const choice=button('Use portrait',()=>{
        $('create-dialog').removeEventListener('close',cancel)
        choices.remove()
        resolve(src)
      })
      const image=new Image()
      image.src=src
      choice.prepend(image)
      choices.append(choice)
    }
    $('create-status').after(choices)
  })
}

async function resizedArt(url) {
  const img=new Image()
  img.src=url
  await img.decode()
  const scale=Math.min(1,1400/Math.max(img.width,img.height))
  const canvas=document.createElement('canvas')
  canvas.width=img.width*scale
  canvas.height=img.height*scale
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/webp',.91)
}
$('try-on').onclick=()=>{
  const box=utility($('upload-kind').value==='pose'?'AI full look':'AI outfit fitting')
  const tip=document.createElement('p')
  tip.textContent='Select a garment photo. The deployment sends this image and your portrait to the image provider. Review and adjust the result in Wardrobe.'
  const upload=document.createElement('input')
  upload.type='file'
  upload.accept='image/png,image/jpeg,image/webp'
  const token=document.createElement('input')
  token.type='password'
  token.placeholder='Studio access token'
  const character=current
  const direction=document.createElement('input')
  direction.placeholder='New pose, e.g. waving with one hand'
  direction.maxLength=500
  const pose=$('upload-kind').value==='pose'
  direction.hidden=!pose
  box.append(tip,upload,direction,token,button(pose?'Generate full look':'Generate fitted outfit',async()=>{
    const file=upload.files[0]
    if(!file) throw new Error('Choose an outfit photo first.')
    $('utility-message').textContent='Preparing outfit…'
    const portrait=await resizedArt(pose?portraitOf(character):character.image)
    const garment=await resizedArt(await portraitData(file))
    const image=await requestArt({edit:true,portrait,garment,pose,prompt:pose?('Pose requested — '+(direction.value.trim() || 'One hand raised in a friendly wave.')):'Preserve all facial features and head position.'},token.value)
    if(current!==character) return
    if(pose) {
      $('utility').close()
      return addPose(character,image,'AI pose')
    }
    character.dresses.push({name:'AI look',image,fit:{},initial:{}})
    await wear(character.dresses.length-1)
    $('utility').close()
  }))
}

$('layers').onclick=async()=>{
  const character=current
  $('layers').disabled=true
  $('layers').textContent='Separating layers…'
  try {
    await initSegmenter()
    const image=new Image()
    image.src=portraitOf(character)
    await image.decode()
    const result=segmenter.segment(image)
    const files=[]
    const layers=['background','hair','skin','face','clothes','accessories']
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(image,0,0)
    const source=ctx.getImageData(0,0,image.width,image.height)
    try {
      for(const [i,mask] of result.confidenceMasks.entries()) {
        const confidence=mask.getAsFloat32Array()
        const copy=new ImageData(source.data.slice(),image.width,image.height)
        for(let k=0;k<confidence.length;k++) copy.data[k*4+3]*=Math.max(0,Math.min(1,(confidence[k]-.2)/.6))
        ctx.putImageData(copy,0,0)
        const blob=await new Promise(resolve=>canvas.toBlob(resolve))
        files.push([layers[i]+'.png',new Uint8Array(await blob.arrayBuffer())])
      }
    } finally { result.close() }
    files.push(['landmarks.json',JSON.stringify({face:character.points,mesh:character.mesh||[],body:character.joints||[]},null,2)])
    const link=document.createElement('a')
    link.href=URL.createObjectURL(makeZip(files))
    link.download=character.name+'-layers.zip'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),20000)
  } catch(error) {notice(error.message)}
  finally { $('layers').disabled=false; $('layers').textContent='Extract portrait layers' }
}

function drawSkeleton() {
  const overlay=$('skeleton')
  overlay.hidden=eyeOpen || !rigOpen || !$('bones').checked
  if(overlay.hidden || !current) return
  const joints=current.joints||[]
  const mesh=current.mesh||[]
  const ctx=overlay.getContext('2d')
  overlay.width=stage.clientWidth
  overlay.height=stage.clientHeight
  const point=([x,y])=>{
    const [px,py]=avatar.coordinates(x,y)
    return [px*overlay.width/100,py*overlay.height/100]
  }
  ctx.strokeStyle='#c9ffed'
  ctx.lineWidth=1.5
  for(const [a,b] of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]]) {
    if(!joints[a]||!joints[b]) continue
    ctx.beginPath()
    ctx.moveTo(...point(joints[a]))
    ctx.lineTo(...point(joints[b]))
    ctx.stroke()
  }
  for(const vertices of [mesh,joints]) {
    ctx.fillStyle=vertices===mesh?'#fde2ff':'#8bf5df'
    for(const vertex of vertices) {
      ctx.beginPath()
      ctx.arc(...point(vertex),vertices===mesh?1.25:4,0,Math.PI*2)
      ctx.fill()
    }
  }
  overlay.onpointerdown=event=>{
    const rect=overlay.getBoundingClientRect()
    let nearest=null,distance=14
    for(const vertex of [...joints,...mesh]) {
      const [x,y]=point(vertex)
      const d=Math.hypot(x-event.clientX+rect.left,y-event.clientY+rect.top)
      if(d<distance) {distance=d;nearest=vertex}
    }
    if(!nearest) return
    event.stopPropagation()
    overlay.setPointerCapture(event.pointerId)
    overlay.onpointermove=drag=>{
      const [x,y]=avatar.sourcePoint(drag.clientX,drag.clientY)
      nearest[0]=x
      nearest[1]=y
      if(joints.length) current.shoulder=[(joints[11][0]+joints[12][0])/2,(joints[11][1]+joints[12][1])/2]
      avatar.update({shoulder:current.shoulder})
      drawSkeleton()
    }
    overlay.onlostpointercapture=()=>{
      overlay.onpointermove=null
      save(current)
    }
  }
}

function lipFrame(points=current.points,size=avatar.dimensions()) {
  const [w,h]=size
  const dx=(points[1][0]-points[0][0])*w
  const dy=(points[1][1]-points[0][1])*h
  const baseAngle=Math.atan2(dy,dx)
  const angle=baseAngle+current.lipAngle*Math.PI/180
  const unit=Math.max(12,Math.hypot(dx,dy))*.297
  const radius=unit*current.mouthScale
  const center=points[2]
  function at(x) {
    const y=current.lipCurve*x*x+current.lipAsymmetry*x*(1-Math.abs(x))
    return [center[0]+radius*(x*Math.cos(angle)-y*Math.sin(angle))/w,
      center[1]+radius*(x*Math.sin(angle)+y*Math.cos(angle))/h]
  }
  return {at,center,w,h,unit,baseAngle}
}
function calibrateCorners(left,right,points=current.points,size) {
  const {w,h,unit,baseAngle}=lipFrame(points,size)
  const dx=(right[0]-left[0])*w
  const dy=(right[1]-left[1])*h
  const angle=Math.atan2(dy,dx)
  const radius=Math.hypot(dx,dy)/2
  if(radius<unit*.2 || radius>unit*2.1 || Math.abs(angle-baseAngle)>Math.PI/3) return null
  const mx=(right[0]+left[0])*.5,my=(right[1]+left[1])*.5
  const offset=-(mx-points[2][0])*w*Math.sin(angle)+(my-points[2][1])*h*Math.cos(angle)
  const curve=Math.min(.6,Math.max(-.6,offset/radius))
  const center=[mx+curve*radius*Math.sin(angle)/w,my-curve*radius*Math.cos(angle)/h]
  return {points:[points[0],points[1],center],mouthScale:radius/unit,lipAngle:(angle-baseAngle)*180/Math.PI,lipCurve:curve}
}
function fitMesh(mesh,size) {
  if(!mesh?.[468] || !mesh[473]) return {}
  const eyes=[mesh[468],mesh[473]].sort((a,b)=>a[0]-b[0])
  const center=mesh[13].map((v,i)=>(v+mesh[14][i])/2)
  return calibrateCorners(mesh[61],mesh[291],[...eyes,center],size) || {}
}
function drawLipGuide() {
  const canvas=$('lip-guide')
  if(eyeOpen) return drawEyeGuide(canvas)
  const visible=rigOpen && $('guide-toggle').checked
  canvas.hidden=$('corners').hidden=$('anchors').hidden=!visible
  if(!visible || !current) return
  const {at}=lipFrame()
  canvas.width=stage.clientWidth*2
  canvas.height=stage.clientHeight*2
  const ctx=canvas.getContext('2d')
  ctx.lineWidth=2
  ctx.strokeStyle='#a6ffe5'
  ctx.shadowBlur=3
  ctx.shadowColor='#15131d'
  ctx.beginPath()
  for(let i=0;i<=40;i++) {
    const [x,y]=avatar.coordinates(...at(i/20-1))
    ctx.lineTo(x*canvas.width/100,y*canvas.height/100)
  }
  ctx.stroke()
  for(const el of $('corners').children) {
    const [x,y]=avatar.coordinates(...at(Number(el.dataset.side)))
    el.style.left=x+'%'
    el.style.top=y+'%'
  }
}
function applyLipFit(values) {
  if(!values) return
  Object.assign(current,values)
  avatar.update(values)
  for(const key of Object.keys(lipDefaults)) $(key).value=current[key]
  updateLabels()
  positionAnchors()
}
function chooseShape(name) {
  const shapes={Live:null,Rest:[0,0,0],A:[.95,0,.1],E:[.56,0,.95],I:[.28,0,1],O:[.77,1,0],U:[.38,1,0]}
  avatar.testShape(shapes[name])
  for(const el of $('shapes').children) el.setAttribute('aria-pressed',String(el.textContent===name))
}
function initLipPanel() {
  avatar.inspectLips($('lip-monitor'))
  for(const name of ['Live','Rest','A','E','I','O','U']) {
    const el=document.createElement('button')
    el.textContent=name
    el.onclick=()=>chooseShape(name)
    $('shapes').append(el)
  }
  $('guide-toggle').onchange=drawLipGuide
  $('loop-voice').onchange=()=>audio.loop=$('loop-voice').checked
  $('lip-play').onclick=()=>$('play-voice').click()
  $('reset-lips').onclick=()=>{applyLipFit(lipDefaults);save(current)}
  $('fit-mouth').onclick=async()=>{
    const character=current
    if(!character.mesh) await smartRig()
    if(current!==character) return
    const fit=fitMesh(character.mesh)
    if(!fit.points) return notice('No reliable lip corners found. Use the two turquoise handles.')
    applyLipFit(fit)
    save(current)
  }
  $('focus-lips').onclick=()=>{
    inspectAt(...current.points[2],'focus-lips')
  }
  for(const el of $('corners').children) {
    const side=Number(el.dataset.side)
    function move(point) {
      const other=lipFrame().at(-side)
      applyLipFit(side===-1?calibrateCorners(point,other):calibrateCorners(other,point))
    }
    el.onpointerdown=event=>{
      event.stopPropagation()
      el.setPointerCapture(event.pointerId)
      el.onpointermove=drag=>move(avatar.sourcePoint(drag.clientX,drag.clientY))
    }
    el.onlostpointercapture=()=>{el.onpointermove=null;save(current)}
    el.onkeydown=event=>{
      if(!event.key.startsWith('Arrow')) return
      event.preventDefault()
      const frame=lipFrame()
      const point=frame.at(side)
      const axis=['ArrowLeft','ArrowRight'].includes(event.key)?0:1
      point[axis]+=(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1)/(axis?frame.h:frame.w)
      move(point)
      save(current)
    }
  }
}

$('rig-model').onclick=async()=>{
  const selected=current
  $('rig-model').disabled=true
  try {
    if(!selected.joints) await smartRig()
    if(selected!==current) return
    const modelKey=crypto.randomUUID()
    await record('rig:'+modelKey,{image:selected.image,joints:selected.joints,name:selected.name})
    location.assign('./models.html?rig='+modelKey)
  } catch(error) {notice(error.message)}
  finally { $('rig-model').disabled=false }
}

function initEyes(){
  $('upload-kind').onchange()
  $('eye-tab').onclick=()=>setTab(true,true)
  $('pose-eye').onclick=()=>$('eye-tab').click()
  $('pose-lip').onclick=()=>{$('pro').click();$('rig-tab').click()}
  $('eye-guides').onchange=positionAnchors
  $('eye-scan').onclick=async()=>{
    const art=portraitOf(current)
    const scan=$('eye-scan')
    scan.disabled=true
    try {
      const [a,b]=await detectAnchors(art)
      if(art!==portraitOf(current)) return
      stopFocus()
      update({points:[a,b,current.points[2]]})
      $('eye-focus').click()
    } catch { notice('Could not locate both eyes. Drag the pupil markers manually.') }
    finally {scan.disabled=false}
  }
  $('eye-focus').onclick=()=>{
    const [a,b]=current.points
    inspectAt((a[0]+b[0])/2,(a[1]+b[1])/2,'eye-focus')
  }
  for(const [name,mode] of Object.entries({
    Live:{live:true},Center:{},Half:{hold:[.5,.5]},Closed:{hold:[1,1]},'Wink L':{hold:[1,0]},
    'Look L':{gaze:[-1,0]},Up:{gaze:[0,-1]},Down:{gaze:[0,1]},'Look R':{gaze:[1,0]},'Wink R':{hold:[0,1]}
  })) {
    const el=document.createElement('button')
    el.textContent=name
    el.onclick=()=>{
      for(const btn of $('tests').children) btn.setAttribute('aria-pressed',btn===el)
      avatar.inspectEyes($('eye-monitor'),mode)
    }
    $('tests').append(el)
  }
  for(const [i,btn] of [...$('eye-side').children].entries()) btn.onclick=()=>{
    eyeSide=i-1
    syncEyes()
    positionAnchors()
  }
  for(const [key,title,min,max,initial,motion] of [
    ['width','Lid width',.4,1.85,1],['height','Lid height',.35,2,1],['tilt','Tilt',-40,40,0],
    ['curve','Closed curve',-.3,.45,.2],['seam','Closing line',-.25,.22,0],['lash','Lash weight',.1,2.5,1],
    ['horizontal','Horizontal gaze',0,2,1,true],['vertical','Vertical gaze',0,2,1,true],
    ['blinkSpeed','Blink duration',.55,1.6,1,true],['blinkInterval','Blink interval',.4,2,1,true]
  ]) {
    const lab=document.createElement('label')
    lab.className='range'
    lab.innerHTML='<span>'+title+'<output></output></span><input type="range" id="eye-'+key+'">'
    const input=lab.querySelector('input')
    Object.assign(input,{min,max,step:key==='tilt'?.25:.01})
    input.dataset.key=key
    input.dataset.initial=initial
    input.oninput=()=>{
      const value=Number(input.value)
      if(key.startsWith('blink')) {
        $(key).value=value
        update({[key]:value})
      } else changeEyes(e=>({...e,[key]:value}))
      syncEyes()
    }
    $(motion?'eye-motion':'eye-fit').append(lab)
  }
  $('eye-reset').onclick=()=>changeEyes(()=>({}))
  $('eye-copy').onclick=()=>{
    const eyes=structuredClone(current.eyes||[{},{}])
    const from=eyes[eyeSide]
    eyes[1-eyeSide]={...from,tilt:-(from.tilt||0)}
    update({eyes})
    syncEyes()
  }
}
function changeEyes(edit) {
  const eyes=[0,1].map(i=>{
    const e=current.eyes?.[i]||{}
    return eyeSide<0 || eyeSide===i ? edit(e):e
  })
  update({eyes})
  syncEyes()
}
function syncEyes(){
  for(const [i,btn] of [...$('eye-side').children].entries()) btn.setAttribute('aria-pressed',eyeSide===i-1)
  $('eye-copy').disabled=eyeSide<0
  for(const input of $('eye-panel').querySelectorAll('[data-key]')) {
    const {key,initial}=input.dataset
    const get=i=>current.eyes?.[i]?.[key]??Number(initial)
    const global=key.startsWith('blink')
    const v=global?current[key]:get(Math.max(0,eyeSide))
    input.value=v
    input.previousElementSibling.querySelector('output').value=!global && eyeSide<0 && get(0)!==get(1)?'Mixed':key==='tilt'?v+'°':Math.round(v*100)+'%'
  }
}
function drawEyeGuide(canvas) {
  $('corners').hidden=true
  canvas.hidden=$('anchors').hidden=!$('eye-guides').checked
  if(canvas.hidden) return
  canvas.width=stage.clientWidth*2
  canvas.height=stage.clientHeight*2
  const ctx=canvas.getContext('2d')
  const {w,h,baseAngle}=lipFrame()
  const [a,b]=current.points
  const radius=Math.max(12,Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h))*(current.puppet?.278:.257)*current.eyeScale
  for(const i of [0,1]){
    const e=current.eyes?.[i]||{},[cx,cy]=current.points[i]
    const angle=baseAngle+(e.tilt||0)*Math.PI/180
    ctx.strokeStyle=eyeSide<0||eyeSide===i?'#91ffe0':'#ffffff75'
    ctx.lineWidth=2.5
    ctx.shadowColor='#211436'
    ctx.shadowBlur=4
    for(const k of [-.53,.30,e.curve??.2].entries()) {
      ctx.beginPath()
      ctx.setLineDash(k[0]===2?[6,5]:[])
      for(let n=-32;n<=32;n++){
        const t=n/32
        const x=t*radius*(e.width??1)*(i?1:-1)
        const y=((k[0]===2?.105+(e.seam||0):.13)+k[1]*(1-t*t)-.105*t)*radius*(e.height??1)
        const [u,v]=avatar.coordinates(cx+(x*Math.cos(angle)-y*Math.sin(angle))/w,cy+(x*Math.sin(angle)+y*Math.cos(angle))/h)
        ctx.lineTo(u*canvas.width/100,v*canvas.height/100)
      }
      ctx.stroke()
    }
  }
}
