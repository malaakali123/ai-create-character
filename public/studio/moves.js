import {expressions} from './performance.js'

const moves=['Blink','Lips','Shy','Greeting','Happy','Nod','Thinking','Surprised','Laughing','Shake','Sway',
  ...Object.keys(expressions).filter(name=>!['Neutral','Shy','Happy','Thinking','Surprised','Laughing'].includes(name))]
export function movePlayer(avatar,host,overlay,read,save,prepare=()=>{}) {
  const row=document.createElement('div')
  row.className='move-player'
  row.innerHTML='<button type="button" id="all-moves" aria-pressed="false">▶ All Moves</button><button type="button" aria-label="Choose moves" aria-expanded="false" id="move-options">☷</button>'
  host.prepend(row)
  const panel=document.createElement('div')
  panel.className='move-panel'
  panel.hidden=true
  panel.innerHTML='<header><strong>All Moves</strong><button type="button" aria-label="Close moves">×</button></header><p>Choose which moves play in the loop.</p><div class="move-list"></div><label><input type="checkbox" id="tap-loop"> Tap character to start or stop</label><footer><button type="button">Select all</button><button type="button">Play loop</button></footer>'
  overlay.append(panel)
  const [toggle,options]=row.children
  const list=panel.querySelector('.move-list'),tap=panel.querySelector('#tap-loop')
  const [all,play]=panel.querySelector('footer').children
  let playing=false,timer,active
  function selected(){return moves.filter(n=>!read()?.skipMoves?.includes(n))}
  function render(){
    const names=selected()
    for(const input of list.querySelectorAll('input')) input.checked=names.includes(input.value)
    tap.checked=!!read()?.tapLoop
    toggle.disabled=play.disabled=!names.length
    toggle.setAttribute('aria-pressed',playing)
    toggle.textContent=playing?'Ⅱ '+active:'▶ All Moves'
    toggle.setAttribute('aria-label',playing?'Stop All Moves':'All Moves')
    play.textContent=playing?'Stop loop':'Play loop'
  }
  function show(open){
    panel.hidden=!open
    options.setAttribute('aria-expanded',open)
    if(open) render()
  }
  function next(){
    const names=selected()
    if(!names.length) return run(false)
    active=names[(names.indexOf(active)+1)%names.length]
    const ms=active==='Blink'?950:active==='Lips'?2100:2300
    avatar.demo(active,ms)
    render()
    timer=setTimeout(next,ms)
  }
  function run(on){
    clearTimeout(timer)
    playing=!!on && !!selected().length
    active=null
    if(playing) {prepare();next()}
    else {avatar.demo(null);render()}
  }
  for(const name of moves){
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox'
    box.value=name
    label.append(box,name)
    list.append(label)
  }
  list.onchange=()=>{
    save({skipMoves:[...list.querySelectorAll('input:not(:checked)')].map(el=>el.value)})
    if(playing && !selected().includes(active)) run(true)
    else render()
  }
  tap.onchange=()=>save({tapLoop:tap.checked})
  all.onclick=()=>{save({skipMoves:[]});render()}
  options.onclick=()=>show(panel.hidden)
  toggle.onclick=play.onclick=()=>{show(false);run(!playing)}
  panel.querySelector('header button').onclick=()=>show(false)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')show(false)})
  overlay.addEventListener('toggle-moves',()=>run(!playing))
  for(const node of [panel,row]) for(const event of ['pointerdown','pointerup','pointermove','wheel','click']) node.addEventListener(event,e=>e.stopPropagation())
  return {run,reset(){show(false);run(false)}}
}
