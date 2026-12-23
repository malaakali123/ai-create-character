"""Capture real creator renders against a running static server."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os,base64
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
assets=Path(__file__).resolve().parents[1]/'public/studio/assets'
url=os.getenv('STUDIO_URL','http://127.0.0.1:3000/studio/mesh/')
failures=[]
with sync_playwright() as pw:
 import shutil
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
 for mode in ('fresh','smart'):
  for name in (sys.argv[2:] or 'momo leo yuzu roselle petal stella mirei'.split()):
   page=b.new_page(viewport={'width':1100,'height':760},device_scale_factor=.55)
   page.on('pageerror',lambda e:failures.append((mode,name,str(e))))
   try:
    page.goto(url+'create.html?scan='+mode)
    page.set_input_files('#file',assets/(name+'.png'))
    page.wait_for_function("!document.querySelector('#compact').disabled",timeout=int(os.getenv('QA_TIMEOUT','240000')))
    print(mode,name,page.inner_text('#status'),page.inner_text('#scanNote'),flush=True)
    with page.expect_download() as event:page.evaluate("document.querySelector('#compact').click()")
    event.value.save_as(out/f'{mode}-{name}.zip')
    page.evaluate("document.querySelector('#finishBox').open=true")
    page.wait_for_timeout(300)
    for side in ('fl','fr'):
     page.evaluate('s=>document.getElementById(s).click()',side)
     for value in (100,75,50,25,0):
      img=page.evaluate("""async v=>{const el=document.querySelector('#openness');el.value=v;el.dispatchEvent(new Event('input'));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return document.querySelector('#repairView').toDataURL().split(',')[1]}""",value)
      (out/f'{mode}-{name}-{side}-{value}.png').write_bytes(base64.b64decode(img))
   except Exception as e:failures.append((mode,name,str(e)));print(mode,name,str(e)[:130],page.inner_text('#status'),flush=True)
   finally:page.close()
 b.close()
if failures:raise AssertionError(failures)
