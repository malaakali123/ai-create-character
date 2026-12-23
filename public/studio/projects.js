function openVault() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('tsukinagi-vault',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('snapshots')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
}
export async function record(key,value) {
  const db=await openVault()
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('snapshots',value===undefined?'readonly':'readwrite')
      const store=tx.objectStore('snapshots')
      const request=value===undefined?store.get(key):store.put(value,key)
      tx.oncomplete=()=>resolve(request.result)
      tx.onabort=()=>reject(tx.error)
    })
  } finally { db.close() }
}

export async function portable(character) {
  const project=structuredClone(character)
  delete project.originalArt
  delete project.blinkImage
  delete project.speechImage
  delete project.outfitImage
  async function embed(url) {
    if(!url || url.startsWith('data:')) return url
    const response=await fetch(url)
    if(!response.ok) throw new Error('Unable to package a local asset.')
    const data=await response.blob()
    return new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result)
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(data)
    })
  }
  project.image=await embed(project.image)
  project.background=await embed(project.background)
  project.voice=await embed(project.voice || new URL('./assets/voice.mp3',import.meta.url).href)
  for(const dress of project.dresses) dress.image=await embed(dress.image)
  return project
}

export function unpack(project) {
  const valid=url=>typeof url==='string' && /^data:image\/(webp|png|jpeg);base64,/.test(url)
  if(!project || !valid(project.image) || typeof project.name!=='string' ||
    !Array.isArray(project.points) || project.points.length!==3 ||
    !project.points.every(point=>Array.isArray(point)&&point.length===2&&point.every(v=>Number.isFinite(v)&&v>=0&&v<=1)) ||
    !Array.isArray(project.dresses) || project.dresses.some(d=>!valid(d.image)) ||
    (project.background&&!valid(project.background)) ||
    (project.voice&&!/^data:audio\/[a-z0-9.+-]+;base64,/i.test(project.voice))) throw new Error('Choose a Studio project JSON with embedded artwork.')
  delete project.originalArt
  delete project.blinkImage
  delete project.speechImage
  project.outfitImage=project.dresses[project.dressIndex]?.image
  return project
}

export async function cloudPublish(project,token) {
  const response=await fetch('./api/publish',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id:project.id})})
  const data=await response.json().catch(()=>null)
  if(!response.ok || !data?.upload) throw new Error(data?.error || 'Cloud publishing needs the configured Vercel server. Use Publish locally for this preview.')
  const result=await fetch(data.upload,{method:'PUT',headers:{'content-type':'application/json','x-upsert':'true'},body:JSON.stringify(project)})
  if(!result.ok) throw new Error('Cloud upload failed. Check the bucket size limit and upload policy.')
  return data.id
}

export async function loadPublished(query) {
  if(query.has('local')) {
    const project=await record('published:'+query.get('local'))
    if(!project) throw new Error('Open this local preview in the browser where it was published.')
    return unpack(project)
  }
  const info=await fetch('./api/publish?id='+encodeURIComponent(query.get('cloud')),{cache:'no-store'})
  if(!info.ok) throw new Error('Cloud character unavailable.')
  const {url}=await info.json()
  const response=await fetch(url,{cache:'no-store'})
  if(!response.ok) throw new Error('Cloud version unavailable.')
  return unpack(await response.json())
}
