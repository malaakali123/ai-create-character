import {timeline} from './film.js'

export function installMovie(trigger,getRenderer,prepare=()=>{}){
 const dialog=document.createElement('dialog')
 dialog.id='movieExport'
 dialog.innerHTML=`
 <style>
 #movieExport{background:#191720;color:#faf5fc;box-sizing:border-box;border:1px solid #514557;border-radius:23px;width:min(94vw,590px);max-height:92dvh;overflow:auto;padding:clamp(17px,4vw,30px);font:14px system-ui;box-shadow:0 35px 110px #0007;color-scheme:dark}
 #movieExport::backdrop{background:#100b1da8;backdrop-filter:blur(7px)}
 #movieExport [hidden]{display:none!important}
 #movieExport h2{font:34px Georgia;color:white;letter-spacing:-.6px;text-transform:none;margin:4px 0 8px}
 #movieExport .tag{font:600 11px system-ui;color:#ffc2dc;letter-spacing:2.5px}
 #movieExport p{color:#cec3d5;margin:6px 0 15px;line-height:1.54}
 #movieExport button,#movieExport select,#movieExport a{display:inline-block;box-sizing:border-box;color:#f8f3ff;background:#302c39;border:1px solid #514657;border-radius:11px;font:500 14px system-ui;cursor:pointer;padding:11px;text-decoration:none}
 #movieExport .go{background:#ffc6d9;color:#311a2a;width:100%;text-align:center;font-weight:700;line-height:1.5;margin-top:10px}
 #movieExport button:hover{border-color:#ffc6d9}
 #movieExport button:disabled{opacity:.45;cursor:default}
 #movieExport .x{float:right;padding:6px 12px;font-size:20px}
 #movieExport label{display:flex;align-items:center;gap:6px;margin:0;font:14px system-ui;color:#f8f3ff}
 #movieExport select{width:100%;margin-top:6px}
 #movieExport .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}
 #movieExport .pair label{display:block}
 #movieExport .checks{display:flex;flex-wrap:wrap;gap:14px;margin:16px 0}
 #movieExport input{accent-color:#ffbbd5;width:16px;height:16px;padding:0;margin:0}
 #movieExport details{padding:12px 0;border-block:1px solid #393341;margin:10px 0}
 #movieExport summary{cursor:pointer;color:#f1e6f7}
 #movieExport .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:10px;margin-top:14px}
 #movieExport .tiny{font-size:12px;padding:5px 9px;margin:10px 4px 0 0}
 #movieExport progress{width:100%;accent-color:#ffc6d9;height:12px;margin:14px 0}
 #movieExport output{float:none;color:#ffcbdf;font-size:13px;line-height:1.6}
 #movieExport video,#movieExport canvas{position:static;display:block;width:min(100%,42vh);height:auto;aspect-ratio:1;margin:14px auto;border-radius:14px;cursor:default;background:#100e16}
 </style>
 <button class="x" aria-label="Close">×</button>
 <div class="tag">TSUKINAGI　/　FILM</div><h2>Export MP4</h2>
 <div class="setup">
 <p class="who"></p>
 <label>Performance</label><select class="cut" aria-label="Performance"><option value="all">All moves</option><option value="short">Client highlights</option><option value="playlist">Studio playlist</option><option value="custom">Custom selection</option></select>
 <details><summary>Choose moves <span></span></summary><button class="tiny all">Select all</button><button class="tiny none">Clear</button><div class="choices"></div></details>
 <div class="pair"><label>Resolution<select class="quality"><option value="1080">1080 × 1080</option><option value="720">720 × 720</option></select></label>
 <label>Frame rate<select class="rate"><option>30</option><option>24</option></select></label>
 <label>Background<select class="back"><option value="room">Selected background</option><option value="soft">Pastel gradient</option></select></label>
 <label>Framing<select class="crop"><option value="fit">Fit character</option><option value="face">Face close-up</option><option value="current">Current zoom & pan</option></select></label></div>
 <div class="checks"><label><input class="fx" type="checkbox" checked>Effects</label><label><input class="titles" type="checkbox" checked>Move names</label><label><input class="music" type="checkbox" checked>Music</label></div>
 <output class="estimate"></output>
 <label>Voice track <input type="file" accept="audio/*" class="voice"></label>
 <p>Optional local audio replaces the music and drives the mouth. Choose a clip shorter than the timeline. AAC encoding requires browser support.</p>
 <button class="go render">Create MP4</button></div>
 <div class="busy" hidden><canvas width="360" height="360"></canvas><output class="step"></output><progress></progress><button class="cancel">Cancel render</button></div>
 <div class="done" hidden><video controls playsinline></video><a class="go download">Download MP4</a><button class="tiny again">Edit settings</button></div>
 <p role="alert" hidden></p>`
 document.body.append(dialog)
 const q=s=>dialog.querySelector(s),error=q('[role=alert]'),choices=q('.choices')
 let renderer,abort,url,all
 const featured=['Greeting','Thinking','Confused','Excited','Shy','Sad','Angry','Relieved','Wink']
 const chosen=()=>[...choices.querySelectorAll('input:checked')].map(i=>i.value)
 const order=()=>q('.cut').value==='short'?featured.filter(m=>all.includes(m)):chosen()
 function update(){
  const list=order(),fps=Number(q('.rate').value),frames=timeline(list,fps).reduce((n,c)=>n+c.count,0)
  q('summary span').textContent=' · '+list.length+' / '+all.length
  q('.estimate').textContent=list.length+' moves　 ·　'+(frames/fps).toFixed(1)+' sec　 ·　H.264 MP4'
  q('.render').disabled=!list.length
 }
 function select(mode){
  q('.cut').value=mode
  for(const i of choices.querySelectorAll('input'))i.checked=mode==='all'||mode==='short'&&featured.includes(i.value)||mode==='playlist'&&renderer.playlist.includes(i.value)
  update()
 }
 function clear(){
  q('video').pause();q('video').removeAttribute('src');q('video').load()
  if(url)URL.revokeObjectURL(url);url=null
 }
 function edit(){clear();q('.setup').hidden=false;q('.done').hidden=q('.busy').hidden=error.hidden=true;update()}
 function close(){if(abort){abort.abort();return}dialog.close();clear()}
 q('.x').onclick=q('.cancel').onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 q('.again').onclick=edit
 q('.all').onclick=()=>select('all')
 q('.none').onclick=()=>select('custom')
 dialog.onchange=e=>{
  if(e.target===q('.cut')&&e.target.value!=='custom')select(e.target.value)
  if(choices.contains(e.target))q('.cut').value='custom'
  if(e.target===q('.cut')&&e.target.value==='custom')q('details').open=true
  update()
 }
 trigger.onclick=()=>{
  renderer=getRenderer()
  if(!renderer)return
  prepare()
  all=renderer.moves
  q('option[value=playlist]').hidden=renderer.playlist.length===all.length
  q('details').open=false
  q('.who').textContent=renderer.name+'  ·  Clean video without editor controls'
  choices.replaceChildren()
  for(const name of all){
   const label=document.createElement('label'),i=document.createElement('input')
   i.type='checkbox';i.value=name;label.append(i,name);choices.append(label)
  }
  q('.back').options[0].disabled=!renderer.hasRoom
  q('.back').value=renderer.hasRoom?'room':'soft'
  q('.fx').checked=renderer.effects!==false;select('all');edit();dialog.showModal()
 }
 q('.render').onclick=async()=>{
  const opts={list:order(),size:+q('.quality').value,fps:+q('.rate').value,labels:q('.titles').checked,effects:q('.fx').checked,music:q('.music').checked,room:q('.back').value==='room',name:renderer.name}
  if(q('.crop').value==='fit')opts.zoom=1
  opts.face=q('.crop').value==='face'
  opts.voiceFile=q('.voice').files[0]
  if(opts.voiceFile)opts.music=false
  const c=q('canvas').getContext('2d')
  c.clearRect(0,0,360,360)
  q('.step').textContent='Preparing frames…';q('progress').removeAttribute('value')
  q('.setup').hidden=error.hidden=true;q('.busy').hidden=false
  abort=new AbortController()
  const started=performance.now()
  try{
   const result=await renderer.render(opts,(n,total,name,src)=>{
    q('.step').textContent=name+'　 ·　'+Math.floor(n/total*100)+'%　 ·　'+n+' / '+total+' frames'
    if(n>20){
     const left=Math.ceil((performance.now()-started)*(total-n)/n/1000)
     q('.step').textContent+='　 ·　~'+Math.floor(left/60)+'m '+left%60+'s left'
    }
    q('progress').max=total;q('progress').value=n;c.drawImage(src,0,0,360,360)
   },abort.signal)
   if(abort.signal.aborted)throw Error('Cancelled')
   url=URL.createObjectURL(result);q('video').src=q('.download').href=url
   q('.download').download=(renderer.name||'Avatar').replace(/[^a-z0-9_-]+/gi,'-')+'-'+opts.list.length+'-moves.mp4'
   q('.download').textContent='Download MP4　·　'+(result.size/1e6).toFixed(1)+' MB'
   q('.busy').hidden=true;q('.done').hidden=false
  }catch(e){edit();error.hidden=false;error.textContent=abort.signal.aborted?'Render cancelled.':e.message}
  finally{abort=null}
 }
}
