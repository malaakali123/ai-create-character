const fs=require('fs'),path='packages/runtime/src/engine/rig.js'
let s=fs.readFileSync(path,'utf8')
if(!s.includes('tsWeights')) {
s=s.replace('      head: headWeight(x, y),',`      tsWeights:rig.tsZones?.map(z=>gaussian(x,y,z)),
      head: headWeight(x, y),`).replace('    const g = phys.gain;',`    if(w.tsWeights) for(let j=0;j<w.tsWeights.length;j++){
      const zone=rig.tsZones[j], amount=(P['zone'+j]||0)*w.tsWeights[j]
      p[0]+=amount*zone.dx
      p[1]+=amount*zone.dy
    }
    const g = phys.gain;`)
fs.writeFileSync(path,s)
}
