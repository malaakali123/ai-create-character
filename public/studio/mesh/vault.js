export async function vault(method,...args){
 const db=await new Promise((ok,no)=>{
  const r=indexedDB.open('tsukinagi.mesh.v1',1)
  r.onupgradeneeded=()=>{r.result.createObjectStore('characters')}
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
 })
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction('characters','readwrite'),req=tx.objectStore('characters')[method](...args)
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)
 })}finally{db.close()}
}

// Read one record at a time so the entire artwork library never enters memory.
export async function priorFit(signature){
 const db=await new Promise((ok,no)=>{
  const req=indexedDB.open('tsukinagi.mesh.v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('characters')
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
 })
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction('characters'),cursor=tx.objectStore('characters').openCursor()
  let latest=null
  cursor.onsuccess=()=>{
   const c=cursor.result
   if(!c)return
   const row=c.value
   if(row.signature===signature&&(!latest||row.updated>latest.updated))latest={settings:row.settings,updated:row.updated}
   c.continue()
  }
  tx.oncomplete=()=>ok(latest?.settings);tx.onabort=()=>no(tx.error)
 })}finally{db.close()}
}

export async function fitIndex(){
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('tsukinagi.mesh.v1',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('characters')
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
 })
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('characters','readonly'),r=tx.objectStore('characters').openCursor(),rows=[]
  r.onsuccess=()=>{
   const cursor=r.result
   if(!cursor)return
   const {print,w,h,settings,name,updated,id}=cursor.value
   rows.push({print,w,h,settings:{points:settings.points,fit:settings.fit},name,updated,id})
   cursor.continue()
  }
  tx.oncomplete=()=>resolve(rows.sort((a,b)=>(b.updated||0)-(a.updated||0)))
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}

// Built-in portraits have no draft record. Keep their WebP blobs out of localStorage.
export async function savedRoom(key,...write){
 const db=await new Promise((ok,no)=>{
  const r=indexedDB.open('tsukinagi.backgrounds',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('rooms')
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
 })
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction('rooms',write.length?'readwrite':'readonly'),store=tx.objectStore('rooms')
  const req=write.length?(write[0]?store.put(write[0],key):store.delete(key)):store.get(key)
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)
 })}finally{db.close()}
}
