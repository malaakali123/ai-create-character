import {portable,unpack} from './projects.js'

const sessionKey='ts-studio-account'
let session=JSON.parse(sessionStorage.getItem(sessionKey)||'null')
let provider
export function workspaceId() {
  return session?.user?.id || ''
}
export async function connectProvider() {
  if(provider) return provider
  const result=await fetch('./api/account',{cache:'no-store'})
  if(!result.ok) throw Error('Cloud accounts require Supabase on the deployed Studio. The device library is available now.')
  provider=await result.json()
  return provider
}
async function request(path,method='GET',body) {
  const {url,key}=await connectProvider()
  const headers={apikey:key,'Content-Type':'application/json'}
  if(session) headers.Authorization='Bearer '+session.access_token
  const response=await fetch(url+path,{method,headers,body:body?JSON.stringify(body):undefined})
  const data=await response.json().catch(()=>null)
  if(!response.ok) throw Error(data?.msg||data?.message||data?.error_description||'Cloud request failed. Sign in again or check the Studio configuration.')
  return data
}
export function accountPanel(box,button,message) {
  const info=document.createElement('p')
  box.append(info)
  if(session) {
    info.textContent=session.user.email
    box.append(button('Sign out',async()=>{
      try {await request('/auth/v1/logout','POST')} finally {
        sessionStorage.removeItem(sessionKey)
        location.reload()
      }
    }))
    return
  }
  info.textContent='Sign in to keep private cloud snapshots or share a character in the free marketplace. Guest drafts stay in the guest workspace.'
  const email=document.createElement('input')
  email.type='email'
  email.placeholder='Email'
  email.autocomplete='username'
  const password=document.createElement('input')
  password.type='password'
  password.autocomplete='current-password'
  password.placeholder='Password'
  async function login(signup) {
    if(!email.value.trim() || !email.checkValidity() || password.value.length<8) throw Error('Enter your email and at least eight password characters.')
    const result=await request(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email:email.value.trim(),password:password.value})
    password.value=''
    if(!result?.access_token) {message.textContent='Check your email to confirm the account, then sign in.';return}
    sessionStorage.setItem(sessionKey,JSON.stringify({user:{id:result.user.id,email:result.user.email},access_token:result.access_token}))
    location.reload()
  }
  const signIn=button('Sign in',()=>login(false))
  const register=button('Create account',()=>login(true))
  box.append(email,password,signIn,register)
  for(const item of [email,password,signIn,register]) item.disabled=true
  connectProvider().then(()=>{
    for(const item of [email,password,signIn,register]) item.disabled=false
  }).catch(error=>message.textContent=error.message)
}

export async function share(character,listed) {
  if(!session) throw Error('Sign in to save a cloud version.')
  const artwork=await portable(character)
  delete artwork.voices
  if(listed && !confirm('Share this artwork, wardrobe and selected voice publicly for others to copy?')) return
  await request('/rest/v1/avatar_gallery','POST',{title:character.name,artwork,listed})
  return true
}

export async function browse(container,button,load,own=false) {
  if(own&&!session) throw Error('Sign in to access private cloud versions.')
  let offset=0
  const list=document.createElement('section')
  const more=button('Load more',next)
  async function next() {
    const filter=own?'owner=eq.'+workspaceId():'listed=eq.true'
    const rows=await request('/rest/v1/avatar_gallery?select=id,title,owner,listed,created_at&'+filter+'&order=created_at.desc,id.desc&limit=20&offset='+offset)
    if(!rows.length&&!offset) list.textContent='No characters here yet.'
    for(const row of rows) {
      const item=document.createElement('div')
      item.className='scene'
      item.append(button('Import · '+row.title,async()=>{
        const records=await request('/rest/v1/avatar_gallery?select=artwork&id=eq.'+encodeURIComponent(row.id))
        await load(unpack(records[0]?.artwork))
      }))
      if(own) {
        const action=button(row.listed?'Unlist':'Make public',async()=>{
          if(!row.listed&&!confirm('Share this version and its selected voice publicly?')) return
          await request('/rest/v1/avatar_gallery?id=eq.'+row.id,'PATCH',{listed:!row.listed})
          row.listed=!row.listed
          action.textContent=row.listed?'Unlist':'Make public'
        })
        item.append(action,button('Delete',async()=>{
          if(!confirm('Permanently delete this cloud version?')) return
          await request('/rest/v1/avatar_gallery?id=eq.'+row.id,'DELETE')
          item.remove()
          offset--
        }))
      }
      list.append(item)
    }
    offset+=rows.length
    more.hidden=rows.length<20
  }
  await next()
  container.replaceChildren(list,more)
}
