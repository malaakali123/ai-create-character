const limit=(v,min,max)=>Math.max(min,Math.min(max,v))

export function bindCamera(stage, state, apply, moveDress, commit) {
  const touches=new Map()
  let distance=0
  function zoomAt(factor,x=.5,y=.5) {
    const {zoom=1,panX=0,panY=0}=state()
    const next=limit(zoom*factor,.4,4)
    const ratio=next/zoom
    apply({zoom:next,panX:limit((panX+.5-x)*ratio+x-.5,-2,2),
      panY:limit((panY+.5-y)*ratio+y-.5,-2,2)})
  }
  stage.addEventListener('wheel',event=>{
    if(event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const rect=stage.getBoundingClientRect()
    zoomAt(Math.exp(-event.deltaY*.0015),(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height)
    commit()
  },{passive:false})
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0 || event.target.closest('button')) return
    stage.setPointerCapture(event.pointerId)
    touches.set(event.pointerId,[event.clientX,event.clientY])
    distance=0
  })
  stage.addEventListener('pointermove',event=>{
    const last=touches.get(event.pointerId)
    if(!last) return
    const {clientX:x,clientY:y}=event
    touches.set(event.pointerId,[x,y])
    const rect=stage.getBoundingClientRect()
    if(touches.size===2) {
      const [a,b]=touches.values()
      const d=Math.hypot(a[0]-b[0],a[1]-b[1])
      if(distance>5 && d>5) zoomAt(d/distance,((a[0]+b[0])/2-rect.left)/rect.width,((a[1]+b[1])/2-rect.top)/rect.height)
      distance=d
      return
    }
    const dx=(x-last[0])/rect.width,dy=(y-last[1])/rect.height
    if(moveDress?.(dx,dy)) return
    const {panX=0,panY=0}=state()
    apply({panX:limit(panX+dx,-2,2),panY:limit(panY+dy,-2,2)})
  })
  stage.addEventListener('lostpointercapture',event=>{
    if(touches.delete(event.pointerId)) commit()
    distance=0
  })
  return factor=>{ zoomAt(factor); commit() }
}
