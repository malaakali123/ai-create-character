import assert from 'node:assert/strict'
import {irisShift,gazeResponse,gazeAxis,gazeLimits} from '../public/ts-mesh/engine.js'
import {preferences} from '../public/ts-mesh/preferences.js'
const cfg=Object.fromEntries(Object.entries(gazeLimits).map(([k,v])=>[k,v[2]]))
const eyes=[22,18].map(r=>({r,left:r*1.3,right:r*1.4,span:r*2.7,height:1.3*r}))
const gaze=(x,y,patch={})=>irisShift(eyes,{...cfg,gazeX:x,gazeY:y,...patch},20)
for(const [x,y,k] of [[-1,0,'gazeLeft'],[1,0,'gazeRight'],[0,1,'gazeUp'],[0,-1,'gazeDown']]){
 const i=x?0:1
 const travel=p=>gaze(x,y,{[k]:p})[i]
 assert.equal(Math.abs(travel(0)),0)
 assert.equal(Math.sign(travel(100)),x||-y)
 assert.equal(travel(50),travel(100)*.5)
 assert.deepEqual(gaze(-x,-y,{[k]:0}),gaze(-x,-y))
 assert.ok(Math.abs(travel(100))<=18*(x?.68:.46))
}
assert.equal(gaze(1,1,{gazeUp:0})[0],gaze(1,0)[0])
assert.ok(gaze(1,1)[0]<gaze(1,0)[0])
assert.equal(gazeResponse(.01,cfg),0)
assert.equal(gazeResponse(-1,cfg),-1)
assert.equal(gazeAxis(120,120,340),0)
assert.equal(gazeAxis(340,120,340),1)
assert.deepEqual(preferences({gazeUp:123,gazeLeft:-5,gazeDown:'x'}),{gazeUp:100,gazeLeft:0})
console.log('PASS four limits, diagonal, asymmetric eyes, origin, dead zone, validation')
const {irisFactor}=await import('../public/ts-mesh/engine.js')
const edge=Array(12).fill(1)
edge[3]=1.35
for(let k=0;k<12;k++){
 assert.ok(Math.abs(irisFactor(edge,k*Math.PI/6)-edge[k])<1e-8)
}
assert.equal(irisFactor(undefined,0),1)
for(let k=-360;k<=360;k++){
 const value=irisFactor(edge,Math.PI*k/180)
 assert.ok(value>=.42&&value<=1.65)
}
console.log('PASS editable contour, lower edge and legacy fallback')
