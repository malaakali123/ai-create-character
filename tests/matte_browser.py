"""Check ear coverage, opt-in cutout, saved strokes and open smile on a controlled canvas."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import shutil

public=Path(__file__).resolve().parents[1]/'public'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(public)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        page=browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/studio/mesh/create.html?scan=sunlit')
        result=page.evaluate("""async()=>{
         const {sunlit,smileRegion}=await import('./sunlit.js')
         const {surface,forge}=await import('./forge.js')
         const {checkedExport}=await import('./creator-checks.js')
         const {readCharacter}=await import('./package.js')
         const {unpackAvatar}=await import('./engine.js')
         const c=surface(1080,1080),obj=sunlit(1080,1080)
         Object.assign(obj,{name:'matte fixture',sourceWidth:1080,sourceHeight:1080,mask:new Uint8Array(1080*1080).fill(255)})
         c.fillStyle='#fce7d2';c.fillRect(0,0,1080,1080)
         c.fillStyle='#aa8855';c.fillRect(325,35,75,116);c.fillRect(820,33,70,115)
         c.fillStyle='#da6a66';c.beginPath();c.ellipse(649,549,41,35,-.2,0,Math.PI*2);c.fill()
         if(!smileRegion(c,...obj.points))throw Error('open smile missing')
         const original=c.getImageData(0,0,1080,1080).data
         const out=[]
         for(const cut of [false,true]){
           obj.cut=cut
           obj.strokes=[{keep:true,size:30,path:[[95,70],[105,80]]},{keep:false,size:22,path:[[370,100]]}]
           const blob=await forge(c,obj)
           const {archive}=await checkedExport(blob,obj,cut)
           const {cfg,avatar}=await readCharacter(archive)
           if(cfg.hasRoom!==cut)throw Error('room flag')
           const files=unpackAvatar(avatar)
           const base=await createImageBitmap(new Blob([files['built/base.png']]))
           const g=surface(1080,1080);g.drawImage(base,0,0)
           const pixels=g.getImageData(0,0,1080,1080).data
           for(const [x,y] of [[360,66],[416,132],[850,77],[793,132],[99,74],[615,400],[720,447],[500,870],[165,495]]){
            const a=(y*1080+x)*4
            if(!pixels.slice(a,a+4).every((v,i)=>v===original[a+i]))throw Error('lost artwork '+[x,y])
           }
           for(const [x,y] of [[370,100],[4,4]])if(pixels[(y*1080+x)*4+3]!== (cut?0:255))throw Error('matte order')
           if(!cut&&pixels[(564*1080+650)*4+1]<180)throw Error('mouth remains open')
           const sprite=await createImageBitmap(new Blob([files['built/sprites/mouth_smile.png']]))
           const [x,y]=JSON.parse(new TextDecoder().decode(files['built/sprites/sprites.json'])).layers.mouth_smile
           g.drawImage(sprite,x,y)
           if(!cut&&g.getImageData(650,564,1,1).data[1]>140)throw Error('lost source smile')
           out.push([cut,archive.size])
          }
          return out
        }""")
        print('Passed original scene, ear protection, stroke priority, smile and ZIP checks',result)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
