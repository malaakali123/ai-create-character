"""Render the actual calibrated eyelid layers without running an animation loop."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64,shutil
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'))
 page=b.new_page()
 page.goto(f'http://127.0.0.1:{sys.argv[2]}/studio/mesh/LICENSE.txt')
 for name in 'momo leo yuzu roselle petal stella mirei'.split():
  result=page.evaluate("""async name=>{
  const {surface}=await import('./forge.js'),{eyelids}=await import('./contours.js')
  const img=await createImageBitmap(await (await fetch('../assets/'+name+'.png')).blob())
  const original=surface(img.width,img.height);original.drawImage(img,0,0)
  if(name==='petal')await (await import('./petal-lids.js')).preparePetal(original)
  const key=name==='stella'?'gift':name
  const {fit:f,points}=name==='leo'?{points:[[416,274],[529,236],[497,344]],fit:{lw:.47,rw:.48,lh:.138,rh:.14}}:await (await import('./'+key+'.js'))[name==='momo'?'portrait':key](img.width,img.height)
  const d=points[1][0]-points[0][0],out=surface(960,300)
  for(const i of [0,1]){
   const [x,y]=points[i],w=f[i?'rw':'lw']*d, sprites={layers:{}}
   const crop=(a,b,r)=>[Math.floor(a-r),Math.floor(b-r),Math.ceil(2*r+1),Math.ceil(2*r+1)]
   const add=(path,c)=>{
    const j=['open','wide','half','quarter','closed'].indexOf(path.split('_')[1]);if(j<0)return
    out.save();out.translate(j*192+96,i*150+75);out.scale(110/w,110/w);out.beginPath();out.rect(-96*w/110,-75*w/110,192*w/110,150*w/110);out.clip()
    out.drawImage(img,-x,-y)
    if(c){const [a,b]=sprites.layers[path.slice(8)];out.drawImage(c.canvas,a-x,b-y)}
    out.restore()
   }
   add('eyes_open')
   eyelids({i,points,f,original,surface,scale:1,d,rig:{eyes:[]},meta:{eyes:[],layers:{}},sprites,crop,add})
  }
  return out.canvas.toDataURL().split(',')[1]}""",name)
  (out/(name+'.png')).write_bytes(base64.b64decode(result))
 b.close()
