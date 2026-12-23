// Used by both the original preview and the validated, portable character pack.
export function tuning(f){
 const style=f.style||'Friendly',quiet=f.comfort==='still'
 const gain=quiet?0:f.motionMode==='expressive'?1.15:f.motionMode==='custom'?Math.max(0,Math.min(1.2,f.motionGain??.65)):1
 const energy={Calm:.67,Shy:.77,Friendly:.81,Playful:.92,Energetic:.99,Serious:.72}[style]??.8
 return {comfort:f.comfort||'calm',personality:style,shoulderGuard:1,pinShoulders:true,eyesOnly:true,
   energy:energy*(f.motionMode==='expressive'?1.12:1),headGain:gain,breath:.46*gain,physics:.84*gain,wind:.22*gain}
}
