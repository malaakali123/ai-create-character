// Same validator on server, host and iframe. No code, URLs or rig data.
export const switches={follow:'Mouse follow',eyesOnly:'Eyes only',blink:'Auto blink',lips:'Voice lip-sync',pinShoulders:'Shoulder lock',interactive:'Tap reactions',tapLoop:'Tap to loop',indicator:'Thinking dots',accents:'Expression effects',autoplay:'Autoplay loop'}
export const bounds={
 blinkRate:[.4,2,'Blink frequency'],irisSoft:[-1,30,'Iris feather (% · −1 uses artwork)'],headGain:[0,1.4,'Head movement'],earGain:[0,1.5,'Ear movement'],tailGain:[0,1.5,'Tail movement'],
 gazeLeft:[0,100,'Left limit (%)'],gazeRight:[0,100,'Right limit (%)'],gazeUp:[0,100,'Up limit (%)'],gazeDown:[0,100,'Down limit (%)'],deadZone:[0,20,'Center dead zone (%)'],gazeDrift:[0,100,'Idle glances (%)'],
 rangeX:[0,2,'Horizontal gaze'],rangeY:[0,2,'Vertical gaze'],response:[.25,2,'Eye response'],sensitivity:[.25,3,'Mouse sensitivity'],returnAfter:[0,8,'Return delay (s)'],
 zoom:[.6,3.6,'Zoom'],energy:[0,2,'Expression intensity'],gain:[0,2,'Voice gain'],physics:[0,2,'Hair physics'],breath:[0,2,'Breathing'],wind:[0,2,'Breeze'],tears:[0,1,'Tears'],flush:[0,1,'Flush'],shoulderGuard:[0,1,'Shoulder stability'],light:[0,1,'Light']
}
export const choices={comfort:['calm','reduced','still'],scene:['Twilight','Morning','Sunset','Midnight','Clear'],weather:['Stars','Snow','Rain','Off'],personality:['Friendly','Calm','Shy','Playful','Energetic','Serious']}
export function preferences(values){
 const out={}
 if(!values||typeof values!=='object')return out
 for(const key of Object.keys(switches))if(typeof values[key]==='boolean')out[key]=values[key]
 for(const [key,[min,max]] of Object.entries(bounds))if(Number.isFinite(values[key]))out[key]=Math.min(max,Math.max(min,values[key]))
 for(const [key,list] of Object.entries(choices))if(list.includes(values[key]))out[key]=values[key]
 for(const key of ['disabledMoves','skip'])if(Array.isArray(values[key]))out[key]=[...new Set(values[key].slice(0,50).filter(v=>typeof v==='string'&&v!=='Neutral'&&v.length<=30))]
 if('follow' in out)out.pageFollow=out.follow
 return out
}
