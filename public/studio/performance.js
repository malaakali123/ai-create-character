// Pose channels are smile, brow lift, blush, eyelid closure, gaze X/Y and head tilt.
export const expressions={
  Neutral:[0,0,0,0,0,0,0],
  Happy:[1,.25,.3,.09,0,0,.1],
  Sad:[-.8,-.45,0,.22,0,.45,-.18],
  Shy:[.48,.1,1,.24,-.5,.4,-.4],
  Angry:[-.58,-1,.12,.14,0,0,0],
  Surprised:[-.08,1,0,0,0,-.14,0],
  Thinking:[0,.52,0,.05,.56,-.43,.44],
  Sleepy:[0,0,0,.73,0,.47,-.18],
  Laughing:[1,.4,.47,.95,0,0,.32],
  Listening:[.24,.13,0,0,0,0,.24],
  Reading:[0,0,0,.23,-.23,.5,.04],
  Sleeping:[.05,0,0,1,0,.6,-.66]
}

export function performanceRig(container,clock) {
  let transient,until=0,started=0,previousInteraction=clock(),pointer
  let pose=[...expressions.Neutral],cfg={}
  const controller=new AbortController()
  const options={signal:controller.signal}
  function react(name,ms=1900) {
    if(!Object.hasOwn(expressions,name) && !['Nod','Greeting','Sway','Shake','Sequence'].includes(name)) return
    started=clock()
    transient=name
    until=started+ms
  }
  container.addEventListener('pointerdown',event=>{
    if(event.target.tagName==='CANVAS') pointer=[event.clientX,event.clientY]
  },options)
  container.addEventListener('pointerup',event=>{
    if(pointer && cfg.interactive!==false && Math.hypot(event.clientX-pointer[0],event.clientY-pointer[1])<5
      && !container.matches('.fitting,.rigging')) {
      if(cfg.tapLoop) {
        pointer=null
        container.dispatchEvent(new Event('toggle-moves',{bubbles:true}))
        return
      }
      const rect=container.getBoundingClientRect()
      const y=(event.clientY-rect.top)/rect.height
      react(y<.28?'Shy':y<.59?'Happy':'Greeting')
    }
    pointer=null
  },options)
  container.addEventListener('pointermove',()=>{
    if(clock()-previousInteraction>30000 && cfg.interactive!==false) react('Greeting')
    previousInteraction=clock()
  },options)
  function sample(config,now,dt) {
    cfg=config
    let name=now<until?transient:cfg.expression
    let seconds=(now-started)/1000
    if(name==='Sequence' || (now>=until && cfg.loopTimeline)) {
      const frames=cfg.timeline||[]
      const duration=frames.reduce((sum,f)=>sum+f.duration,0)
      if(duration>0 && (cfg.loopTimeline || seconds<duration)) {
        seconds%=duration
        for(const frame of frames) {
          if(seconds<frame.duration) { name=frame.pose; break }
          seconds-=frame.duration
        }
      } else name=cfg.expression
    }
    let desired=[...(expressions[name]||expressions.Neutral)]
    if(name==='Nod'||name==='Greeting') {
      desired[5]=Math.sin(seconds*8)*.66
      desired[0]=name==='Greeting'?.92:.26
      desired[6]=.16
    }
    if(name==='Shake') desired[4]=Math.sin(seconds*10)*.72
    if(name==='Sway') desired[6]=Math.sin(seconds*3.6)*.9
    if(name==='Reading') desired[4]+=.46*((seconds*1.3)%1)
    if(name==='Laughing') desired[5]=Math.sin(seconds*16)*.19
    if(cfg.interactive!==false && now-previousInteraction>28000 && name==='Neutral') desired=expressions.Sleepy
    const amount=cfg.expressionPower??1
    for(let i=0;i<pose.length;i++) pose[i]+=(desired[i]*amount-pose[i])*(1-Math.exp(-dt*10))
    return pose
  }
  return {react,sample,reset(){until=0;started=previousInteraction=clock();pose=[...expressions.Neutral]},destroy:()=>controller.abort()}
}
