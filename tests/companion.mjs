import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {privateRoute} from '../lib/roselle.mjs'
import {validateUpload} from '../validate-upload.mjs'
import {sentiment} from '../public/ts-mesh/companion.js'

for(const file of ['Roselle-Chatbot.zip','Roselle-Tea-Chatbot.zip']){
 const data=await readFile(new URL('../public/studio/mesh/'+file,import.meta.url))
 const meta=await validateUpload(new Blob([data]))
 assert.ok(meta.size<=4000000&&meta.hasRoom)
 const corrupted=new Uint8Array(data);corrupted[20000]^=1
 await assert.rejects(validateUpload(new Blob([corrupted])))
 console.log('Validated',meta.name,meta.size)
}
assert.equal(sentiment('I feel better now','Sad'),'Relieved')
assert.equal(sentiment('I had a rough day'),'Sad')
assert.equal(sentiment('I won!'),'Excited')

const token='test-only'
process.env.STUDIO_ACCESS_TOKEN=token
process.env.OPENAI_API_KEY='mock'
let requests=0
global.fetch=async(url,opts)=>{
 requests++
 if(url.endsWith('transcriptions')){
  assert.equal((await opts.body.get('file').arrayBuffer()).byteLength,244)
  return Response.json({text:'Hey Roselle'})
 }
 if(url.endsWith('/speech'))return new Response(new Uint8Array([123,65]))
 return Response.json({choices:[{message:{content:'Welcome to the library.'}}]})
}
async function check(route,body,auth='Bearer '+token){
 const response={statusCode:200,status(code){this.statusCode=code;return this},json(v){this.data=v},setHeader(){},end(){}}
 await privateRoute(route)({method:'POST',body,headers:{authorization:auth}},response)
 return response
}
assert.equal((await check('companion',{},'')).statusCode,401)
assert.equal((await check('voice',{text:''})).statusCode,400)
assert.equal((await check('listen',Buffer.alloc(640002))).statusCode,400)
assert.equal((await check('listen',Buffer.alloc(200))).data.text,'Hey Roselle')
assert.ok((await check('voice',{text:'Hi'})).data.audio.startsWith('data:audio/mpeg'))
assert.equal((await check('companion',{text:'Hi'})).data.text,'Welcome to the library.')
assert.equal(requests,3)
console.log('Passed mood, auth, validation and mocked provider tests')
