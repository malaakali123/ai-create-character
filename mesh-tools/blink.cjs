const fs=require('node:fs'),file='packages/runtime/src/engine/sprites.js'
let s=fs.readFileSync(file,'utf8')
if(!s.includes('eyes_quarter_')){
 const from='const want = frameFor('
 if(!s.includes(from))throw Error('Use the pinned runtime checkout.')
 s=s.replace(from,"const want = items['eyes_quarter_'+i] ? (open<.13?(smile>.5?'eyes_smile':'eyes_closed'):open<.38?'eyes_quarter':open<.63?'eyes_half':open<.88?'eyes_wide':drawn||'open') : frameFor(")
 s=s.replace('st.t = dt > 0 ?', "st.t = items['eyes_quarter_'+i] ? 1 : dt > 0 ?")
 fs.writeFileSync(file,s)
}
