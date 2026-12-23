import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fitAnime} from '../public/studio/mesh/detect.js'
import {validateUpload} from '../validate-upload.mjs'
import {readCharacter} from '../public/ts-mesh/package.js'
import {unpackAvatar} from '../public/ts-mesh/engine.js'
const file=path=>readFile(new URL('../public/studio/mesh/'+path,import.meta.url))
const sums=String(await file('vision/SOURCES.txt')).matchAll(/^([0-9a-f]{64})  (vision\/\S+)$/gm)
let count=0
for(const [,expected,path] of sums){
 assert.equal(createHash('sha256').update(await file(path)).digest('hex'),expected)
 count++
}
assert.equal(count,5)
for(const name of ['Momo','Leo','Yuzu','Roselle']){
 const zip=new Blob([await file('examples/'+name+'.zip')])
 const info=await validateUpload(zip)
 assert.equal(info.name,name)
 assert.ok(info.hasRoom&&info.size<=4000000)
 const {cfg,avatar}=await readCharacter(zip)
 assert.ok(cfg.eyesOnly&&cfg.follow&&cfg.pinShoulders&&cfg.lips&&cfg.blink)
 const unpacked=unpackAvatar(avatar)
 const rig=JSON.parse(new TextDecoder().decode(unpacked['rig.json']))
 assert.equal(rig.eyes.length,2)
 assert.equal(rig.strands.length,6)
 assert.ok(rig.eyes.every(e=>e.x0<e.x1&&e.top.every((y,i)=>y<=e.bot[i]+.11)))
 assert.ok(Object.keys(unpacked).every(k=>!k.endsWith('.onnx')&&!k.endsWith('.wasm')))
 console.log(name,info.size)
}
const src={canvas:{width:900,height:900}}
const mock={pts:Array.from({length:28},()=>[1,2]),eye:.92,mouth:.95,score:.91}
for(const patch of [{},{eye:.35},{mouth:.04},{score:NaN},{pts:[]},{pts:null}]){
 assert.equal(fitAnime(src,{}, {...mock,...patch}),undefined)
}
console.log('Passed detector asset integrity, rejection and four exported ZIP tests.')
