import {createCompanion,sentiment} from '../companion.js'
import {unlockSpeech} from '../../audio-bridge.js'
import {call} from './call.js'
const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const lines=await (await fetch('./companion/lines.json')).json()
let originalWeather,live,request,serial=0,phone,permission=false,noticeTimer,voice=true,paused=false,show=0,history=[],lastMood='',lastTap=0,remoteKey='',noting=false
let pref={sky:'Twilight',weather:'Stars',comfort:'calm',dim:false,track:true}
let memory={name:'',page:'',roses:0,notes:[],visits:0,tea:0}
const load=(key,state)=>{try{return {...state,...JSON.parse(localStorage.getItem(key))}}catch{return state}}
pref=load('roselle:settings',pref);memory=load('roselle:journal',memory)
function store(){
 try{localStorage.setItem('roselle:journal',JSON.stringify(memory));localStorage.setItem('roselle:settings',JSON.stringify(pref))}
 catch{notify('Storage is unavailable. This visit will stay in this tab.')}
}
const reduced=()=>pref.comfort!=='calm'||matchMedia('(prefers-reduced-motion: reduce)').matches
function notify(text){clearTimeout(noticeTimer);$('toast').hidden=false;$('toast').textContent=text;noticeTimer=setTimeout(()=>$('toast').hidden=true,4000)}
function label(text){$('state').textContent=text}
function state(phase){
 $('cancel').hidden=!['speaking','thinking','acting'].includes(phase)
 label(({speaking:'Speaking',listening:'Listening',thinking:'Thinking…',acting:'With you',idle:phone?'On call':'Online',changing:'Changing outfit…'})[phase])
}
function prime(){
 try{unlockSpeech()?.catch(()=>{})}catch{}
}
window.addEventListener('pointerdown',prime,{once:true})
window.addEventListener('keydown',prime,{once:true})
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))
async function api(name,value,signal){
 const pcm=name==='listen'
 const headers={'Content-Type':pcm?'application/octet-stream':'application/json'}
 if(remoteKey)headers.Authorization='Bearer '+remoteKey
 const r=await fetch('/api/'+name,{method:'POST',signal,headers,body:pcm?value:JSON.stringify(value)})
 if(!r.ok)throw Error(r.status===401?'Enter the Studio token in settings.':'Companion service unavailable.')
 return r.json()
}
function weather(){
 document.body.dataset.sky=pref.sky
 document.body.classList.toggle('dim',pref.dim)
 document.body.classList.toggle('reduced',reduced())
 $('time').textContent=pref.weather==='Stars'||pref.weather==='Off'?pref.sky:pref.weather
 $('ambience').querySelector('use').setAttribute('href',pref.weather==='Rain'?'#rain':pref.sky==='Morning'?'#sun':'#moon')
 const fx=$('weather');fx.replaceChildren();fx.className=pref.weather.toLowerCase()
 if(!reduced()&&pref.weather!=='Off'){
  const stars=pref.weather==='Stars',rain=pref.weather==='Rain'
  for(let i=0;i<(rain?85:48);i++){
   const el=document.createElement('i')
   el.style.cssText='left:'+Math.random()*105+'%;top:'+(stars?Math.random()*100:0)+'%;animation-duration:'+((rain?.68:stars?3:6)*(1+Math.random()))+'s;animation-delay:-'+Math.random()*15+'s'
   fx.append(el)
  }
 }
 if(live){
  live.actor.setBackground('transparent')
  live.actor.setWeather('Off')
  live.actor.setMotion({eyesOnly:true,follow:pref.track,pinShoulders:true,comfort:pref.comfort,interactive:true,tapLoop:false,accents:false,indicator:false,wind:pref.weather==='Rain'?.44:.23,physics:.9,breath:.54,energy:.77,light:0})
 }
}
weather()
function petals(){
 if(reduced())return
 for(let i=0;i<17;i++){
  const el=document.createElement('i');el.style.cssText='left:'+Math.random()*86+'%;top:'+Math.random()*85+'%;animation-delay:'+Math.random()*.76+'s;opacity:0'
  $('effect').append(el);setTimeout(()=>el.remove(),5000)
 }
}
function row(node){const t=$('thread');t.append(node);t.scrollTop=t.scrollHeight}
function bubble(text,mine=false,key='',mood='Listening'){
 const el=document.createElement('div');el.className='bubble'+(mine?' mine':'')
 if(!mine){
  const by=document.createElement('div');by.className='by';by.textContent='Roselle'
  const btn=document.createElement('button');btn.className='replay';btn.innerHTML=icon('sound');btn.title='Play this reply';btn.setAttribute('aria-label',btn.title)
  btn.onclick=()=>{if(!live)return;enableVoice(true);const n=start();speak(n,{text,key,mood})}
  by.append(btn);el.append(by)
 }
 el.append(document.createTextNode(text));row(el)
}
function choice(title,fn){
 const btn=document.createElement('button');btn.textContent=title;btn.onclick=fn;$('choices').append(btn)
}
const destinations={start:'The brass key',garden:'Paper roses',light:'The lighthouse',lightOpen:'The wish boats',gardenOpen:'The last star',gardenListen:'Time to bloom',lightListen:'The familiar song'}
const finished=()=>/Open|Listen/.test(memory.page)
function letter(){
 document.querySelector('.letter')?.remove()
 const el=document.createElement('button');el.className='letter'
 el.innerHTML='<img src="companion/letter.svg" alt=""><div><span class="micro">A library story</span><strong></strong><span class="open"></span></div>'
 el.querySelector('strong').textContent=destinations[memory.page]||'A letter for you'
 el.querySelector('.open').innerHTML=(memory.page?'Return to the page':'Open the letter')+icon('forward')
 if(memory.roses)el.querySelector('.micro').textContent='✿  Pressed rose'
 el.onclick=()=>story()
 row(el)
}
function endShow(){
 if(show&&originalWeather){pref.weather=originalWeather;originalWeather=null;weather()}
 show=0;$('demo').innerHTML=icon('play')+'<span>Play preview</span>'
}
function abort(){
 serial++;request?.abort();live?.interrupt()
}
function start(demo=false){
 if(!demo)endShow()
 $('message').placeholder='Message Roselle…'
 abort();request=new AbortController()
 $('choices').replaceChildren();noting=false
 return serial
}
const beats={
 hello:[[2000,'Curious',2400]],start:[[2700,'Look up',1900],[5100,'Reading',2500]],
 light:[[2800,'Window',2900]],garden:[[2700,'Curious',2600]],rose:[[1800,'Shy',2900],[4900,'Reading',2000]],
 tea:[[1700,'Tea',3400]],low:[[2500,'Listening',4100]],saved:[[2300,'Look up',1800]],relief:[[2600,'Happy',2300]]
}
async function speak(n,{text,key,mood,track}){
 if(n!==serial||!live)return
 if(!voice){live.perform({text,emotion:mood,beats:beats[key]});return}
 const signal=request.signal
 try{
  let audio,cues
  if(lines[key]===text){
   audio=new Audio('./companion/audio/'+key+'.mp3')
   cues=await fetch('./companion/audio/'+key+'.json',{signal}).then(r=>r.json())
  }else{
   label('Preparing voice…');$('cancel').hidden=false
   const r=await api('voice',{text},signal)
   if(!r.audio)throw Error('Empty speech')
   audio=new Audio(r.audio);cues=r.cues
  }
  if(n!==serial)return
  if(!voice){live.perform({text,emotion:mood,beats:beats[key]});return}
  const done=new Promise(ok=>{
   audio.addEventListener('ended',ok,{once:true})
   audio.addEventListener('error',ok,{once:true})
   signal.addEventListener('abort',ok,{once:true})
  })
  await live.perform({text,emotion:mood,audio,cues,beats:track||beats[key],duration:4200})
  await done
 }catch(e){
  if(n===serial){live.perform({text,emotion:mood});notify('Voice unavailable. The reply is in the chat.')}
 }
}
async function say(n,key,mood='Listening',text=lines[key],custom){
 if(n!==serial)return
 if(!text)return
 bubble(text,false,key,mood)
 history.push({role:'assistant',content:text});history=history.slice(-10)
 await speak(n,{text,key,mood,track:custom})
}
async function wear(key){
 if(!live||live.changing)return false
 if(live.actor.outfit===key)return true
 try{await live.wear(key);document.body.classList.toggle('tea',key==='tea');weather();return true}
 catch(e){console.error(e);notify('Could not load that portrait. Try again.');return false}
}
function storyChoices(){
 if(memory.page==='start'){
  choice('The lighthouse',()=>story('light','The lighthouse'))
  choice('The rose garden',()=>story('garden','The rose garden'))
 }else if(['light','garden'].includes(memory.page)){
  choice('Turn the key',()=>story(memory.page+'Open','Turn the key'))
  choice('Listen first',()=>story(memory.page+'Listen','Listen first'))
 }else if(finished()){
  choice('Save a keepsake',keepsake)
  choice('Try another path',()=>story('start','Let’s take another path.'))
 }
}
async function story(page=memory.page||'start',title,demo=false){
 if(!live||live.changing)return
 const n=start(demo)
 if(title)bubble(title,true)
 if(!await wear('default')||n!==serial)return
 memory.page=page;store();document.querySelector('.letter')?.remove()
 if(page==='light'){pref.weather='Stars';pref.sky='Midnight';weather()}
 if(page==='garden')petals()
 live.actor.play('Reading',1700)
 await sleep(310)
 if(n!==serial)return
 storyChoices()
 return say(n,page,finished()?'Relieved':'Reading')
}
async function act(key,demo=false){
 if(!live||live.changing)return
 if(key==='pen'&&noting)return
 const n=start(demo)
 const item={
  tea:['Let’s have tea.','Happy'],read:['Let’s go back to the book.','Look up'],
  rose:['A rose for you.','Surprised'],pen:['What’s your pen for?','Writing'],
  hair:['Your ribbon…','Shy'],cheek:['Roselle?','Wink'],quiet:['Just sit with me.','Relieved'],
  listen:['I’d like to talk.','Listening'],rain:['Let’s listen to the rain.','Window']
 }[key]
 if(!item)return
 bubble(item[0],true)
 if(key==='tea'){
  if(live.actor.outfit==='tea')key='chai'
  else if(!await wear('tea'))return
  memory.tea++
 }
 if(key==='read'&&!await wear('default'))return
 if(n!==serial)return
 if(key==='pen'){noting=true;$('message').placeholder='Write a journal note…';$('message').focus()}
 if(key==='rose'){
  if(memory.roses++)key='pressed'
  petals()
  document.querySelector('.letter .micro')?.replaceChildren('✿  Pressed rose')
 }
 if(key==='rain'){pref.weather='Rain';weather()}
 store()
 return say(n,key,item[1])
}
function touch({zone,x,y}){
 if(performance.now()-lastTap<1400||!live||live.changing||x<0||x>1||y<0||y>1)return
 lastTap=performance.now()
 if(zone==='Book'||(y>.76&&live.actor.outfit==='default'))return story()
 if(zone==='Teacup')return act('tea')
 if(zone==='Pen')return act('pen')
 if(/charm|Ponytail|bow|curl/.test(zone)||y<.21)return act('hair')
 if(y<.48)return act('cheek')
}
function enableVoice(on){
 voice=on;$('soundToggle').innerHTML=icon(voice?'sound':'mute')
 $('soundToggle').title=voice?'Mute voice':'Enable voice'
 $('soundToggle').setAttribute('aria-label',$('soundToggle').title)
 if(!voice&&live?.state==='speaking')abort()
}
async function submit(raw){
 const t=raw.trim()
 if(!t||!live||live.changing)return
 const note=noting
 $('message').value='';$('message').placeholder='Message Roselle…'
 if(!note){
  if(/^(can we have tea|let.?s have tea|tea|share tea|chai)[?.! ]*$/i.test(t))return act('tea')
  if(/^(a rose for you|i brought you a rose|give a rose)[!. ]*$/i.test(t))return act('rose')
  if(/^(i.?d like to talk|please listen)[!. ]*$/i.test(t))return act('listen')
  if(/^(quiet company|just sit with me)[!. ]*$/i.test(t))return act('quiet')
  if(/^(open (the )?letter|read( together| to me)?|tell me a story)$/i.test(t))return story()
  if(memory.page==='start'&&/garden|lighthouse/i.test(t))return story(/garden/i.test(t)?'garden':'light',t)
  if(['garden','light'].includes(memory.page)&&/turn the key|listen first|open the door/i.test(t))return story(memory.page+(/listen/i.test(t)?'Listen':'Open'),t)
 }
 const n=start();bubble(t,true)
 if(note||/^remember (that )?/i.test(t)){
  const value=t.replace(/^remember (that )?/i,'').trim().slice(0,160)
  if(value){memory.notes=[...memory.notes,value].slice(-10);store();return say(n,'saved','Writing')}
 }
 const name=t.match(/^(?:my name is|call me|mera naam)\s+([\p{L}'-]{1,28})/iu)?.[1]
 if(name){memory.name=name;store();return say(n,'','Greeting','Welcome, '+name+'. I’ll keep your place in our book.')}
 if(/what('s| is) my name|remember my name|mera naam (kia|kya)/i.test(t))return say(n,'','Happy',memory.name?'Of course, '+memory.name+'. I wrote your name on the bookmark.':'What would you like me to call you?')
 if(/what (did i ask you to remember|do you remember)|last note/i.test(t))return say(n,'','Reading',memory.notes.length?'Here’s the last note you left. '+memory.notes.at(-1):'My margins are empty. Tell me what to remember.')
 const mood=sentiment(t,lastMood);lastMood=mood
 const phrase=/^(h(i|ello)|hey|salam|hello roselle)[!. ]*$/i.test(t)?'greet':/^(who are you|introduce yourself)[?.! ]*$/i.test(t)?'intro':/^(good ?night|bye|sleep well)[!. ]*$/i.test(t)?'bye':/^(i( am|[’']m)? (so |very )?(sad|lonely|upset|tired)|i had a (bad|rough) day|feeling (sad|low))[.! ]*$/i.test(t)?'low':mood==='Relieved'?'relief':/^(hahaha|haha|lol|😂)[! ]*$/i.test(t)?'laugh':/^(thanks|thank you)[!. ]*$/i.test(t)?'thanks':''
 const prev=history.slice(-6);history.push({role:'user',content:t})
 if(phrase){
  live.listen();await sleep(380)
  if(n!==serial)return
  if(phrase==='low'){choice('I’d like to talk',()=>act('listen'));choice('Quiet company',()=>act('quiet'))}
  return say(n,phrase,({low:'Sad',greet:'Greeting',intro:'Happy',bye:'Sleepy',relief:'Relieved',laugh:'Laughing',thanks:'Shy'})[phrase])
 }
 live.think()
 if(mood==='Sad')live.actor.play('Listening',4000)
 const timeout=setTimeout(()=>{if(serial===n)request.abort()},28000)
 try{
  const context=JSON.stringify({name:memory.name,note:memory.notes.at(-1),story:destinations[memory.page],outfit:live.actor.outfit,weather:pref.weather,roses:memory.roses,visitorEmotion:mood})
  const answer=await api('companion',{text:t,history:prev,context},request.signal)
  clearTimeout(timeout)
  if(n!==serial)return
  if(!answer.text)throw Error('No reply.')
  live.actor.setThinking(false)
  const feel=answer.emotion||(['Sad','Concerned','Laughing','Excited','Shy','Happy'].includes(mood)?mood:sentiment(answer.text))
  await say(n,'',feel,answer.text)
 }catch(e){
  if(n!==serial)return
  abort();notify(e.message.includes('token')?e.message:'Live chat is unavailable. Try the voiced story or reconnect.')
  choice('Retry',()=>submit(t));choice('Open story',()=>story())
 }finally{clearTimeout(timeout)}
}
function modal(title){
 const node=$('content');node.innerHTML='<span class="micro">Tsukinagi</span><h3></h3>'
 node.querySelector('h3').textContent=title
 $('sheet').showModal()
 return node
}
function text(parent,s){const p=document.createElement('p');p.textContent=s;parent.append(p)}
function wardrobe(){
 const node=modal('Wardrobe')
 node.insertAdjacentHTML('beforeend','<div class="looks"><button data-look="default"><img src="../assets/roselle.png" alt="">Library rose</button><button data-look="tea"><img src="../assets/tea.png" alt="">Starlight tea</button></div>')
 node.querySelectorAll('button').forEach(btn=>{
  btn.setAttribute('aria-pressed',live?.actor.outfit===btn.dataset.look)
  btn.onclick=()=>{$('sheet').close();act(btn.dataset.look==='tea'?'tea':'read')}
 })
}
function downloads(){
 const node=modal('Downloads')
 text(node,'For your client')
 node.insertAdjacentHTML('beforeend','<div class="row"><a class="link" download href="companion/Roselle-Companion.mp4">Download MP4</a><a class="link" href="companion/Roselle-Companion.mp4" target="_blank" rel="noopener">Watch</a></div>')
 text(node,'Admin uploads · one ZIP per look')
 node.insertAdjacentHTML('beforeend','<div class="row"><a class="link" href="Roselle-Chatbot.zip" download>Library · 3.71 MB</a><a class="link" href="Roselle-Tea-Chatbot.zip" download>Tea · 3.95 MB</a></div>')
 const area=document.createElement('div');area.className='row';node.append(area)
 const builds=[['Studio source','Tsukinagi-Studio-Live.zip'],['Player Kit','Tsukinagi-Player-Kit.zip'],['Setup','Roselle-Setup.md']]
 for(const [name,path] of builds){
  const link=document.createElement('a');link.href='/'+path;link.className='link';link.textContent=name;link.download=path;link.hidden=true;area.append(link)
  fetch(link.href,{method:'HEAD'}).then(r=>{if(r.ok&&!r.headers.get('content-type')?.includes('text/html'))link.hidden=false}).catch(()=>{})
 }
 text(node,'The developer installs the shared player once, then connects chat and voice events. The character ZIPs contain artwork and rig data only.')
}
function settings(){
 const node=modal('Companion settings')
 node.insertAdjacentHTML('beforeend','<label>Movement<select id="comfort"><option value="calm">Gentle</option><option value="reduced">Reduced</option><option value="still">Face only</option></select></label><label>Follow with eyes<input type="checkbox" id="follow"></label><label>Voice replies<input type="checkbox" id="talk"></label><div class="row"><a class="link" href="roselle.html">Motion studio</a><a class="link" href="create.html?example='+(live?.actor.outfit==='tea'?'tea':'roselle')+'">Edit rig</a></div><div class="row"><a class="link" href="Roselle-Chatbot.zip" download>Library ZIP</a><a class="link" href="Roselle-Tea-Chatbot.zip" download>Tea ZIP</a></div><details><summary>Private deployment</summary><label>Access token<input type="password" id="access" autocomplete="off" placeholder="Optional"></label><small>For a protected Vercel installation only. This tab keeps the token in memory.</small></details>')
 $('access').value=remoteKey;$('access').oninput=e=>remoteKey=e.target.value.trim()
 $('comfort').value=pref.comfort;$('comfort').onchange=e=>{pref.comfort=e.target.value;weather();store()}
 $('follow').checked=pref.track;$('follow').onchange=e=>{pref.track=e.target.checked;weather();store()}
 $('talk').checked=voice;$('talk').onchange=e=>enableVoice(e.target.checked)
 const more=document.createElement('button');more.textContent='Downloads & video';more.onclick=()=>{$('sheet').close();downloads()};node.append(more)
 text(node,'Chat history clears on reload. Voice and chat requests go to the configured server. For the private preview, English voice runs on the preview machine.')
}
function ambience(){
 const node=modal('The library')
 for(const [title,key,items] of [['Light','sky',['Morning','Sunset','Twilight','Midnight']],['Weather','weather',['Stars','Rain','Snow','Off']]]){
  text(node,title)
  const group=document.createElement('div');group.className='row';node.append(group)
  for(const opt of items){
   const b=document.createElement('button');b.textContent=opt;b.setAttribute('aria-pressed',opt===pref[key]);group.append(b)
   b.onclick=()=>{
    pref[key]=opt;pref.dim=false;weather();store()
    for(const x of group.children)x.setAttribute('aria-pressed',x===b)
    if(key==='weather'&&opt!=='Off'&&live&&!live.changing){
     $('sheet').close();say(start(),({Stars:'star',Rain:'rain',Snow:'snow'})[opt],'Window')
    }
   }
  }
 }
 text(node,'Weather animation pauses in reduced motion and face only modes.')
}
function journal(){
 const node=modal('Your journal')
 text(node,(memory.name?memory.name+' · ':'')+'Visits '+memory.visits+'    ✦    Roses '+memory.roses+'    ✦    Tea '+memory.tea)
 if(memory.page)text(node,'Bookmark · '+destinations[memory.page])
 if(!memory.notes.length)text(node,'Tap Roselle’s pen, or write “Remember …” in chat to leave a note.')
 memory.notes.forEach(t=>text(node,'“'+t+'”'))
 node.insertAdjacentHTML('beforeend','<form id="memo"><label>Note<input required maxlength="160" id="entry" placeholder="Something to remember"></label><div class="row"><button>Save note</button><button type="button" id="card">Save keepsake</button></div></form><p>Your name, notes, bookmark and visit counts stay in this browser. The chat service receives your name, latest note and story context with new questions.</p><button id="clearMemory">Clear journal</button>')
 $('memo').onsubmit=e=>{e.preventDefault();$('sheet').close();noting=true;submit($('entry').value)}
 $('card').onclick=keepsake
 $('clearMemory').onclick=()=>{
  if(!confirm('Clear all saved notes, name, gifts and bookmark on this device?'))return
  localStorage.removeItem('roselle:journal');location.reload()
 }
}
async function keepsake(){
 const img=new Image();img.src=live?.actor.outfit==='tea'?'../assets/tea.png':'../assets/roselle.png';await img.decode();await document.fonts.ready
 const paper=document.createElement('canvas');paper.width=1000;paper.height=1320
 const c=paper.getContext('2d')
 const g=c.createLinearGradient(0,0,0,1320);g.addColorStop(0,'#60334e');g.addColorStop(1,'#201627')
 c.fillStyle=g;c.fillRect(0,0,1000,1320)
 c.drawImage(img,8,20,984,1312)
 const f=c.createLinearGradient(0,660,0,1150);f.addColorStop(0,'#170d2200');f.addColorStop(.68,'#201627e5');f.addColorStop(1,'#201627')
 c.fillStyle=f;c.fillRect(0,660,1000,660);c.strokeStyle='#f8cc99';c.strokeRect(32,32,936,1256)
 c.textAlign='center';c.fillStyle='#ffe2b9';c.font='26px DM';c.fillText('T S U K I N A G I    ✦    R O S E L L E',500,980)
 c.font='italic 80px Rose';c.fillStyle='white';c.fillText(destinations[memory.page]||'The Moonlit Library',500,1090,840)
 c.font='32px DM';c.fillStyle='#ffd0db'
 c.fillText(memory.name?'For '+memory.name+', with love from the library':'Until we meet again, between the pages.',500,1170,850)
 c.font='22px DM';c.fillText(new Date().toLocaleDateString(undefined,{dateStyle:'long'}),500,1230)
 const a=document.createElement('a');a.download='Roselle-keepsake.png';a.href=paper.toDataURL();a.click()
}
function hangup(){
 phone?.();phone=null;endShow();abort()
 $('phone').classList.remove('active');$('phone').querySelector('span').textContent='Call';$('phone').setAttribute('aria-label','Start voice call')
}
async function connect(){
 if(permission)return
 if(phone)return hangup()
 const d=modal('Call Roselle')
 text(d,'Speak in English, then pause for a reply. You can interrupt by talking again. Use headphones to reduce echo.')
 text(d,'The microphone turns on only during this call. Speech goes to the configured server for transcription. In this preview, audio is processed without saving a recording.')
 d.insertAdjacentHTML('beforeend','<button id="beginCall">Start voice call</button>')
 $('beginCall').onclick=async()=>{
  $('sheet').close();permission=true;enableVoice(true);start();label('Connecting…')
  try{
   const finish=()=>{hangup();notify('Call ended. Check microphone access and the speech service.')}
   phone=await call({onStart(){if(!phone)return;start();live.listen()},
    async onPhrase(data){
     const n=serial;label('Transcribing…')
     try{
      const {text}=await api('listen',data,request.signal)
      if(n!==serial||!phone)return
      if(text?.trim())submit(text);else{label('On call');notify('I didn’t catch that. Please repeat.')}
     }catch{if(n===serial)finish()}
    },onError:finish,isSpeaking:()=>live.state==='speaking'})
   if(document.hidden)return hangup()
   $('phone').classList.add('active');$('phone').querySelector('span').textContent='End';$('phone').setAttribute('aria-label','End call')
   live.listen();label('On call')
  }catch{hangup();notify('Allow microphone access in a secure browser to call. You can still type.')}
  finally{permission=false}
 }
}
async function demo(){
 if(!live)return
 if(show){endShow();abort();return}
 if(phone)hangup()
 enableVoice(true)
 const n=start(true);show=n
 $('demo').innerHTML=icon('stop')+'<span>Stop preview</span>'
 if(!await wear('default')||show!==n){if(show===n)endShow();return}
 const sequence=[
  ['hello','Greeting','What are you reading?'],
  ['low','Sad','I had a rough day.'],
  ['relief','Relieved','I feel a little better now.'],
  ['rose','Surprised','I brought you a rose.'],
  ['rain','Window','Can we listen to the rain?'],
  ['tea','Happy','Stay for tea?']
 ]
 originalWeather=pref.weather
 const mark=document.createElement('div');mark.className='day';mark.textContent='Preview';row(mark)
 for(const [key,mood,line] of sequence){
  if(show!==n)return
  bubble(line,true);live.listen();await sleep(510)
  if(show!==n)return
  if(key==='rose')petals()
  if(key==='tea'&&!await wear('tea')){endShow();return}
  if(key==='rain'){pref.weather='Rain';weather()}
  if(show!==n)return
  bubble(lines[key],false,key,mood)
  await speak(n,{text:lines[key],key,mood})
  await sleep(350)
 }
 if(show===n){endShow();letter()}
}
$('sheet').querySelector('.close').onclick=()=>$('sheet').close()
$('options').onclick=settings;$('ambience').onclick=ambience;$('journal').onclick=journal;$('dress').onclick=wardrobe
$('lighting').onclick=()=>{pref.dim=!pref.dim;weather();store()}
$('story').onclick=()=>story();$('tea').onclick=()=>act('tea');$('rose').onclick=()=>act('rose')
$('compose').onsubmit=e=>{e.preventDefault();submit($('message').value)}
$('cancel').onclick=()=>{abort();endShow()}
$('soundToggle').onclick=()=>enableVoice(!voice)
$('phone').onclick=connect;$('demo').onclick=demo
$('message').oninput=()=>{
 if(!live||live.changing)return
 if(live.state!=='listening'){abort();endShow()}
 live.listen()
}
window.addEventListener('pagehide',()=>{hangup();endShow()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(phone)hangup();endShow();abort()}})
const day=document.createElement('div');day.className='day';day.textContent='Today';row(day)
memory.visits+=1;store()
if(location.hash==='#downloads')downloads()
window.addEventListener('hashchange',()=>{if(location.hash==='#downloads'&&!$('sheet').open)downloads()})
const welcome=memory.page||memory.notes.length||memory.roses?'back':'hello'
bubble(lines[welcome],false,welcome,'Greeting')
if(memory.name||memory.notes.length){
 const message=(memory.name?'Welcome back, '+memory.name+'. ':'')+(memory.notes.length?'You wrote this in the margin. “'+memory.notes.at(-1)+'”':'')
 bubble(message,false,'','Reading')
}
letter()
const ctrls=['demo','phone','dress','story','tea','rose','message','sendBtn']
const lock=b=>ctrls.forEach(id=>$(id).disabled=b)
lock(true)
try{
 live=await createCompanion($('portrait'),{character:'Roselle-Chatbot.zip',outfits:{tea:'Roselle-Tea-Chatbot.zip'},title:'Roselle, keeper of the moonlit library',onTouch:touch,onState(v){state(v);lock(v==='changing')}})
 window.roselle=live
 $('portrait').classList.add('loaded');weather();live.actor.play('Look up',2800);lock(false)
}catch(e){label('Portrait unavailable');notify('Could not load Roselle. Enable WebGL 2 and reload.');console.error(e)}
