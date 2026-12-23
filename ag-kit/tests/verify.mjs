import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {validateUpload} from '../validate-upload.mjs'
import {saveControls,cleanControls} from '../server/controls.mjs'
import {speechReader,timedSpeech} from '../public/ts-mesh/speech.js'
import {readCharacter} from '../public/ts-mesh/package.js'
for(const path of ['../examples/Petal-Chatbot.zip','../examples/Mirei-Chatbot.zip','../examples/Roselle-Chatbot.zip','../public/ts-mesh/sample.zip']){
 const data=await readFile(new URL(path,import.meta.url))
 const info=await validateUpload(new Blob([data]))
 assert.ok(info.hasRoom)
 console.log(info.name,info.size)
 data[200]^=15
 await assert.rejects(()=>readCharacter(new Blob([data])))
}
const profile={gazeLeft:0,gazeRight:68,gazeUp:33,gazeDown:100,deadZone:3,gazeDrift:0,follow:false,rangeX:1.4,disabledMoves:['Nod'],skip:['Sad'],scene:'Clear'}
assert.deepEqual(cleanControls(profile),profile)
for(const input of [{gazeUp:101},{gazeRight:-1},{deadZone:21},{physics:99},{follow:'false'},{url:'x'},{skip:['Neutral']},{unknown:true},null])assert.throws(()=>cleanControls(input))
const req=body=>new Request('https://test.invalid/',{method:'PUT',headers:{'content-type':'application/json','if-match':'"3"'},body:JSON.stringify(body)})
const deps={authorize:async()=>({tenantId:'t',userId:'u'}),write:async row=>{assert.equal(row.tenantId,'t');assert.equal(row.characterId,'a');assert.equal(row.expectedVersion,3);assert.deepEqual(row.controls,profile);return 4}}
assert.equal((await saveControls(req(profile),'a',deps)).status,200)
assert.equal((await saveControls(req(profile),'a',{...deps,authorize:async()=>null})).status,403)
assert.equal((await saveControls(req(profile),'a',{...deps,write:async()=>null})).status,409)
assert.equal((await saveControls(req({x:'x'.repeat(9000)}),'a',deps)).status,413)
const reader=amp=>speechReader({fftSize:1024,frequencyBinCount:512,context:{sampleRate:48000},getFloatTimeDomainData:a=>a.fill(amp),getFloatFrequencyData:a=>a.fill(-60)})()
assert.equal(reader(0)[0],0);assert.ok(reader(.2)[0]>0)
const cues=timedSpeech([{time:0,shape:'A'},{time:.5,shape:'rest'}])
assert.ok(cues(.2)[0]>0);assert.equal(cues(.6)[0],0)
console.log('PASS · ZIP integrity, settings validation, authorization boundary, version conflict, audio and cues')
