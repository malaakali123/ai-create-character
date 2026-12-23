'use client'
import React,{useState,useEffect} from 'react'
import MeshView from './MeshView'
import {loadPlayer,type Controls,type Runtime,type TsukinagiAvatar} from './mesh-runtime'

type Props={
  characterId:string
  url:string
  initial?:Controls|null
  save:(id:string,controls:Controls)=>Promise<void>
}
export default function MeshAdmin(props:Props){
  return <Editor key={JSON.stringify([props.characterId,props.url])} {...props}/>
}
function Editor({characterId,url,initial,save}:Props){
  const [runtime,setRuntime]=useState<Runtime>()
  const [actor,setActor]=useState<TsukinagiAvatar|null>(null)
  const [draft,set]=useState<Controls>(initial??{})
  const [busy,setBusy]=useState(false),[note,status]=useState('')
  useEffect(()=>{loadPlayer().then(setRuntime).catch(e=>status(e.message))},[])
  const v:Record<string,unknown>={...actor?.defaults,...draft}
  function patch(key:string,value:unknown){
    set(old=>({...old,[key]:value}))
    status('Unsaved changes')
  }
  function toggle(key:'disabledMoves'|'skip',name:string,on:boolean){
    const list=draft[key]??actor?.defaults[key]??[]
    patch(key,on?list.filter(x=>x!==name):Array.from(new Set([...list,name])))
  }
  async function commit(){
    if(!runtime||busy)return
    setBusy(true)
    try{const clean=runtime.preferences(draft) as Controls & {pageFollow?:boolean};delete clean.pageFollow;await save(characterId,clean);status('Saved')}
    catch{status('Save failed. Your edits are still here.')}
    finally{setBusy(false)}
  }
  return <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,310px),1fr))',gap:18}}>
    <div style={{height:'min(64vh,650px)',minHeight:340}}>
      <MeshView url={url} characterId={characterId} controls={draft} onActor={setActor}/>
    </div>
    <div>
      <fieldset disabled={busy||!actor} style={{border:0,padding:6,maxHeight:'56vh',overflowY:'auto'}}>
        {runtime&&actor&&<>
          <strong>{actor.name}</strong>
          <p>{actor.settings.hasRoom?'Embedded background available':'Transparent ZIP. Add a background in Studio and re-export to use scenes.'}</p>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            {Object.entries(runtime.switches).map(([k,label])=><label key={k}>
              <input type="checkbox" checked={!!v[k]} onChange={e=>patch(k,e.target.checked)}/> {label}
            </label>)}
            {Object.entries(runtime.choices).map(([k,items])=><label key={k}>{k} <select disabled={k==='scene'&&!actor.settings.hasRoom} value={String(v[k]??items[0])} onChange={e=>patch(k,e.target.value)}>
              {items.map(x=><option key={x}>{x}</option>)}
            </select></label>)}
          </div>
          <details open><summary>Tracking, motion and voice</summary>
            {Object.entries(runtime.bounds).map(([k,[min,max,label]])=><label key={k} style={{display:'grid',gridTemplateColumns:'1fr auto',marginTop:8}}>
              {label}<output>{Number(v[k]??min).toFixed(2)}</output>
              <input style={{gridColumn:'span 2'}} type="range" min={min} max={max} value={Number(v[k]??min)} aria-label={label} step={max>=20?1:.01} onChange={e=>patch(k,e.target.valueAsNumber)}/>
            </label>)}
          </details>
          <details open><summary>Allowed reactions and loop</summary>
            <p>Allow controls the named action. Loop includes it in All moves. Auto blink and voice lip-sync have separate switches.</p>
            {actor.moves.filter(n=>n!=='Neutral').map(n=>{
              const allow=!(draft.disabledMoves??actor.defaults.disabledMoves)?.includes(n)
              const loop=allow&&!(draft.skip??actor.defaults.skip)?.includes(n)
              return <div key={n} style={{display:'grid',gridTemplateColumns:'1fr auto auto',gap:12,paddingBlock:5}}>
                <button type="button" disabled={!allow} onClick={()=>actor.play(n)}>{n}</button>
                <label><input type="checkbox" aria-label={'Allow '+n} checked={allow} onChange={e=>toggle('disabledMoves',n,e.target.checked)}/> Allow</label>
                <label><input type="checkbox" aria-label={'Loop '+n} checked={loop} disabled={!allow} onChange={e=>toggle('skip',n,e.target.checked)}/> Loop</label>
              </div>
            })}
          </details>
        </>}
      </fieldset>
      <button type="button" disabled={!actor||busy} onClick={commit}>{busy?'Saving…':'Save character settings'}</button>{' '}
      <button type="button" disabled={busy} onClick={()=>{set({});status('ZIP defaults restored. Save to apply.')}}>Use ZIP defaults</button>
      <div role="status">{note}</div>
    </div>
  </div>
}
