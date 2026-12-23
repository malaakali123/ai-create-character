import {strict as assert} from 'node:assert'
import {backup,restore} from '../public/studio/mesh/project.js'
import {preferences} from '../public/ts-mesh/preferences.js'
import {cleanControls} from '../ag-kit/server/controls.mjs'
import {readCharacter} from '../public/ts-mesh/package.js'
import {tuning} from '../public/studio/mesh/performance.js'
import {makeZip} from '../public/studio/export.js'
import {readFile} from 'node:fs/promises'
const image=new Blob([await readFile(new URL('../public/studio/assets/momo.png',import.meta.url))],{type:'image/png'})
const fit={lw:.51,rw:.5,lh:.32,rh:.34,mw:.35,open:.2,finish0:{lower:13,strokes:[{x:.5,y:.05,r:.06,opacity:.7,hardness:.3}]},finish1:{lower:4}}
const settings={fit,room:false,cut:false,points:[[1,1],[10,2],[5,8],[0,10],[12,10]],art:{eyes:{image,x:0,y:0,size:1200}},tracking:{gazeDown:0,follow:false}}
const archive=await backup({name:'Portable',image,settings})
const decoder=async blob=>({close(){assert.equal(blob.type,'image/png')}})
const row=await restore(archive,decoder)
assert.deepEqual(row.settings.fit,fit)
assert.equal(row.settings.art.eyes.image.size,image.size)
assert.equal(row.settings.tracking.gazeDown,0)
assert.equal(row.settings.tracking.follow,false)
await assert.rejects(readCharacter(archive))
await assert.rejects(restore(makeZip([['unwanted.js','alert(1)']]),decoder))
const corrupted=new Uint8Array(await archive.arrayBuffer());corrupted[199]^=1
await assert.rejects(restore(new Blob([corrupted]),decoder))
assert.deepEqual(preferences({irisSoft:35,blinkRate:0,headGain:Infinity,tailGain:99,earGain:-1}),{irisSoft:30,blinkRate:.4,tailGain:1.5,earGain:0})
assert.throws(()=>cleanControls({headGain:3}))
assert.equal(tuning({motionMode:'custom',motionGain:0}).physics,0)
console.log('PASS editable project roundtrip, corruption, isolated eyes, admin bounds and motion')
