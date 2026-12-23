import assert from 'node:assert/strict'
import {amber} from '../public/studio/mesh/amber.js'
import {yuzu} from '../public/studio/mesh/yuzu.js'
import {roselle} from '../public/studio/mesh/roselle.js'
import {portrait} from '../public/studio/mesh/momo.js'
import {outline,moveLidPoint,repairEyeFit,warnings} from '../public/studio/mesh/contours.js'
const {points,fit}=amber()
fit.path0[9][0]=-.15
fit.path1[15][0]=.15
fit.irisEdge0=Array(12).fill(.94)
const before=structuredClone(fit)
assert.deepEqual(warnings(points,fit,1254,1254),['Left eye handles overlap','Right eye handles overlap'])
const healed=repairEyeFit(points,fit,1254,1254)
assert.deepEqual(healed.fixed,[0,1])
assert.deepEqual(fit,before)
for(const key of Object.keys(fit))if(!['path0','path1'].includes(key))assert.deepEqual(healed.fit[key],fit[key])
assert.deepEqual(warnings(points,healed.fit,1254,1254),[])
const folded=structuredClone(healed.fit)
folded.path1[4]=[0,1.3]
const one=repairEyeFit(points,folded,1254,1254)
assert.deepEqual(one.fixed,[1])
assert.deepEqual(one.fit.path0,folded.path0)
assert.deepEqual(warnings(points,one.fit,1254,1254),[])
let tests=0
for(const preset of [amber,yuzu,roselle,portrait]){
 const {points:p,fit:f}=preset()
 assert.deepEqual(warnings(p,f,2048,2048),[],preset.name)
 assert.deepEqual(repairEyeFit(p,f,2048,2048).fixed,[])
 for(const i of [0,1])for(const {id} of outline(p,f,i).nodes)for(const goal of [[1,0],[-1,0],[0,2],[0,-2]]){
  const {value}=moveLidPoint(p,f,i,id,goal,2048,2048)
  assert.ok(value,preset.name+' '+i+' '+id)
  const name='path'+i
  const edited={...f,[name]:{...f[name],[id]:value}}
  assert.deepEqual(warnings(p,edited,2048,2048),[],preset.name+' '+i+' '+id+' '+goal)
  tests++
 }
}
console.log('PASS eyelid repair and',tests,'drag cases')
