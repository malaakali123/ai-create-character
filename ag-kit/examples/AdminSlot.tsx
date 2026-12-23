'use client'
import React,{useRef} from 'react'
import MeshAdmin from '../components/MeshAdmin'
import type {Controls} from '../components/mesh-runtime'
type RecordProps={id:string,url:string,version:number,settings:Controls,csrfToken:string,onSaved:(id:string,settings:Controls,version:number)=>void}
// Mount as <AdminSlot key={record.id} .../> after loading the authorized record.
export function AdminSlot(p:RecordProps){
  const version=useRef(p.version)
  return <MeshAdmin characterId={p.id} url={p.url} initial={p.settings} save={async(id,controls)=>{
    const res=await fetch('/api/admin/characters/'+encodeURIComponent(id)+'/mesh-controls',{
      method:'PUT', credentials:'same-origin',headers:{
        'Content-Type':'application/json','X-CSRF-Token':p.csrfToken,'If-Match':'"'+version.current+'"'
      },body:JSON.stringify(controls)
    })
    if(!res.ok)throw Error('Unable to save settings. Reload on version conflict.')
    const data=await res.json()
    version.current=data.version
    p.onSaved(id,data.controls,data.version)
  }}/>
}
