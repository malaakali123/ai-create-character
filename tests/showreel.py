"""Render an exported package with the actual WebGL player and included speech cues."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64,shutil,subprocess
audio=Path(__file__).resolve().parents[1]/'public/studio/mesh/companion/audio/hello.mp3'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.goto('http://127.0.0.1:3000/ts-mesh/LICENSE.txt')
 p.evaluate("document.body.innerHTML='<input type=file>'")
 p.set_input_files('input',Path(sys.argv[1]))
 p.evaluate("""async()=>{
  const {readCharacter}=await import('./package.js'),{openAvatar,loadMeshAvatar}=await import('./engine.js')
  const {timedSpeech}=await import('./speech.js')
  const sample=timedSpeech(await (await fetch('/studio/mesh/companion/audio/hello.json')).json())
  const pack=await readCharacter(document.querySelector('input').files[0]),pkg=await openAvatar(pack.avatar)
  const el=document.createElement('canvas'),scene=document.createElement('canvas'),size=720
  scene.width=scene.height=el.filmSize=size
  const c=scene.getContext('2d'),room=await createImageBitmap(pack.room)
  const player=await loadMeshAvatar(el,pkg,{manual:true,preserveMouthForm:true})
  player.setAutoIdle(false);player.setAutoMotion(false);player.setSwayGain(.22)
  const [x,y]=pkg.rig.view.gazeCenter,scale=size*1.18/pkg.rig.image.width
  el.filmView={scale,x:size*.5-x*scale,y:size*.43-y*scale}
  const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t))
  const blink=t=>1-smooth(Math.min(t/.09,(.27-t)/.15))
  window.framesAt=start=>{
   const frames=[]
   for(let i=start;i<start+12;i++){
    const t=i/24,[voice,round,wide]=sample(Math.max(0,t-.5))
    const eye=blink(t-.24)*blink(t-2.47)*blink(t-4.91)*blink(t-6.48)
    const glance=smooth((t-1.8)/.24)-smooth((t-2.5)/.36)
    player.setExpression(t>6.25?'smile':'neutral',{parameters:false})
    player.setParameters({eyeLOpen:eye,eyeROpen:eye,mouthOpen:t>.5&&t<6.13?voice:0,mouthForm:round-wide,
     gazeX:-.63*glance+.08*Math.sin(t*3),gazeY:.32*glance,angleZ:.65*Math.sin(t*2),motionScale:.13,shoulderGuard:1,breath:.14+.05*Math.sin(1.9*t)})
    player.advance(1/24,24)
    const r=Math.min(room.width,room.height)
    c.drawImage(room,(room.width-r)/2,(room.height-r)/2,r,r,0,0,size,size)
    c.drawImage(el,0,0);c.fillStyle='#21172bd9';c.beginPath();c.roundRect(22,22,155,36,18);c.fill()
    c.fillStyle='#ffffff';c.font='bold 13px sans-serif';c.fillText('T S U K I N A G I',46,45)
    frames.push(scene.toDataURL('image/jpeg',.96).split(',')[1])
   }
   return frames
  }
 }""")
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','24','-i','-','-i',str(audio),'-af','adelay=500:all=1,apad','-t','7.5','-pix_fmt','yuv420p','-vcodec','libx264','-crf','16','-threads','2','-c:a','aac','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
 for i in range(0,180,12):
  for frame in p.evaluate('i=>framesAt(i)',i):proc.stdin.write(base64.b64decode(frame))
  print(i+12,flush=True)
 proc.stdin.close()
 assert proc.wait()==0
 b.close()
