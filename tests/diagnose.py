"""Run only the generic detector and geometry checks. Does not load preset modules."""
from playwright.sync_api import sync_playwright
import sys,shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 page=b.new_page()
 page.goto('http://127.0.0.1:3000/studio/mesh/LICENSE.txt')
 for name in sys.argv[1:]:
  print(name,page.evaluate("""async name=>{
   const {surface,lipSeam}=await import('./forge.js'),{detectAnime,fitAnime}=await import('./detect.js')
   const pic=await createImageBitmap(await(await fetch('../assets/'+name+'.png')).blob())
   const src=surface(pic.width,pic.height)
   src.drawImage(pic,0,0)
   const data=await detectAnime(src)
   const result=fitAnime(src,{info:'',points:[null,null,null,[0,0],[0,0]]},data,lipSeam)
   const {score,eye,mouth,box,pts}=data
   return {score,eye,mouth,box,anchors:[pts[12],pts[18],pts[25]],info:result?.info??'Review'}
  }""",name),flush=True)
 b.close()
