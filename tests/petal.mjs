import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {validateUpload} from '../validate-upload.mjs'
import {readCharacter} from '../public/ts-mesh/package.js'
import {unpackAvatar,irisShift} from '../public/ts-mesh/engine.js'
const bytes=s=>readFile(new URL('../public/studio/'+s,import.meta.url))
const file=new Blob([await bytes('mesh/Petal-Chatbot.zip')])
const summary=await validateUpload(file)
assert.equal(summary.name,'Petal')
assert.ok(summary.hasRoom&&file.size<=4000000)
const {cfg,avatar}=await readCharacter(file)
assert.ok(cfg.blink&&cfg.lips&&cfg.follow&&cfg.pageFollow&&cfg.eyesOnly&&cfg.pinShoulders)
assert.deepEqual(Buffer.from(avatar),await bytes('mesh/petal.mavatar'))
const parts=unpackAvatar(avatar)
assert.deepEqual(Buffer.from(parts['built/base.png']),await bytes('assets/petal.png'))
const json=key=>JSON.parse(new TextDecoder().decode(parts[key+'.json']))
assert.equal(json('avatar').motion.length,12)
assert.ok(parts['built/petalTail.png']);assert.ok(cfg.zones.some(z=>z.name==='Tail'&&z.power))
const rig=json('rig'),meta=json('built/layers')
assert.equal(rig.strands.length,6)
const eyes=meta.eyes.map(({iris:[x,y,r],irisEdge,x0,x1,top,bot})=>{
 assert.equal(irisEdge.length,12)
 assert.ok(top.every((v,i)=>v<=bot[i]+.1))
 return {left:x-x0,right:x1-x,r,span:x1-x0,height:Math.max(...bot)-Math.min(...top)}
})
for(const [gazeX,gazeY] of [[-1,0],[1,0],[0,-1],[0,1]]){
 const [dx,dy]=irisShift(eyes,{...cfg,gazeX,gazeY},rig.view.irisTravel)
 assert.ok(dx*gazeX-dy*gazeY>0)
}
for(const v of ['a','a_half','i','u','e','o','smile','shy','angry','sad'])assert.ok(parts['built/sprites/mouth_'+v+'.png'])
for(const side of [0,1])for(const v of ['closed','quarter','half','wide','eighth','three','five','seven','smile','angry','sad'])assert.ok(parts['built/sprites/eyes_'+v+'_'+side+'.png'])
console.log('PASS Petal · original artwork, layer data, movement limits, voice poses and ZIP',file.size)
