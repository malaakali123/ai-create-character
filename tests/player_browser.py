"""Load real downloaded packages in the trusted renderer. Capture a 4 x 3 pose grid."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,shutil
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
 page=b.new_page()
 page.goto('http://127.0.0.1:3000/ts-mesh/LICENSE.txt')
 page.evaluate("""()=>{document.body.innerHTML='<input type=file>';window.input=document.querySelector('input')}""")
 for name in sys.argv[2:]:
  path=Path(name)
  assert path.stat().st_size<=4000000
  page.set_input_files('input',path)
  data=page.evaluate("""async()=>{
   const {readCharacter}=await import('./package.js'),{loadMeshAvatar,openAvatar}=await import('./engine.js')
   const pack=await readCharacter(input.files[0]),pkg=await openAvatar(pack.avatar)
   const canvas=document.createElement('canvas'),sheet=document.createElement('canvas')
   sheet.width=1440;sheet.height=720
   const c=sheet.getContext('2d')
   const [x,y]=pkg.rig.view.gazeCenter,d=pkg.rig.eyes[1].x0-pkg.rig.eyes[0].x0
   const scale=360/(d*2.43)
   canvas.filmSize=360;canvas.filmView={scale,x:180-x*scale,y:146-y*scale}
   const player=await loadMeshAvatar(canvas,pkg,{manual:true,preserveMouthForm:true})
   player.setAutoIdle(false);player.setAutoMotion(false)
   c.fillStyle='#241e32';c.fillRect(0,0,1440,720)
   for(const [i,label] of ['Open','75%','50%','25%','Closed','Left','Right','Up','Down','Smile','Talk','Laugh'].entries()){
    const open=i===11?0:i<5?1-i/4:1
    player.setExpression(i===9||i===11?'smile':'neutral',{parameters:false})
    player.setParameters({eyeLOpen:open,eyeROpen:open,eyeSmile:+(i===11),eyeSmileL:+(i===11),motionScale:0,shoulderGuard:1,mouthOpen:i===10?.8:i===11?.6:0,mouthForm:i===11?-.5:0,gazeX:i===5?-1:i===6?1:0,gazeY:i===7?1:i===8?-1:0})
    player.advance(1/30,30)
    const a=i%4*360,h=Math.floor(i/4)*240
    c.drawImage(canvas,0,57,360,240,a,h,360,240)
    const sample=c.getImageData(a,h,360,240).data
    if(new Set(sample).size<16)throw Error("Blank render "+label)
    c.fillStyle='#191621cf';c.fillRect(a,h,70,26);c.fillStyle='white';c.font='15px sans-serif';c.fillText(label,a+10,h+18)
   }
   player.destroy();pkg.release()
   return sheet.toDataURL('image/jpeg',.94).split(',')[1]
  }""")
  (out/(path.stem+'.jpg')).write_bytes(base64.b64decode(data))
  print('PASS',path.name,path.stat().st_size,flush=True)
 b.close()
