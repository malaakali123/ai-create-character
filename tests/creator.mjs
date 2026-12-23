import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {phoneShape,timedSpeech} from '../public/ts-mesh/speech.js'
import {sentiment} from '../public/ts-mesh/companion.js'
import {transfer} from '../public/studio/mesh/auto-fit.js'
import {tuning} from '../public/studio/mesh/performance.js'
import {warnings} from '../public/studio/mesh/contours.js'
import {readCharacter} from '../public/ts-mesh/package.js'
for (const [word,expected] of [['アキスネオ','AIUEO'],['가니부세소','AIUEO'],['ん','MBP'],['っ','MBP']]){
 assert.equal([...word].map(phoneShape).join(''),expected)
}
assert.equal(phoneShape('IH1'),'I')
assert.throws(()=>phoneShape('unknown'))
const say=timedSpeech([{time:0,phone:'え'},{time:.1,phone:'오'},{time:.2,phone:'m'}])
assert.equal(say(.22)[0],0)
assert.equal(say(.09)[1],.54)
assert.equal(say(.01)[2],.39)
assert.throws(()=>timedSpeech([{time:-1,phone:'a'}]))
assert.equal(sentiment('試験に合格した'),'Excited')
assert.equal(sentiment('너무 속상해'),'Sad')
assert.equal(tuning({comfort:'still'}).physics,0)
for(const key of ['yuzu','roselle','amber','momo','tea','chibi','leo']){
 const src={canvas:{width:1024,height:1400}}
 const ref=await transfer(src,{r:.98,key,scale:.72,x:10,y:15})
 assert.equal(warnings(ref.points,ref.fit,1024,1400).length,0)
 assert.equal(await transfer(src,{r:.35,key,scale:1,x:0,y:0}),undefined)
}
const data=await readFile(new URL('../public/studio/mesh/Roselle-Chatbot.zip',import.meta.url))
const {cfg}=await readCharacter(new Blob([data]))
assert.ok(cfg.pinShoulders&&cfg.eyesOnly&&cfg.hasRoom&&cfg.follow)
console.log('Passed timed phones, moods, fitting geometry, settings and Roselle package checks')
