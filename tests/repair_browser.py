"""Run against public/ on localhost port 3000. Exercise the real editor and trusted player."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import zipfile,json,io,sys,shutil
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
assets=Path(__file__).resolve().parents[1]/'public/studio/assets'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1310,'height':900},device_scale_factor=.75)
 p.set_default_timeout(250000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e: print(e.text[:200]) if e.type=='error' else None)
 def ready():
  p.wait_for_function("!document.querySelector('#compact').disabled")
  print(p.inner_text('#status'),flush=True)
 def click(key):
  p.evaluate("k=>document.getElementById(k).click()",key)
 p.goto('http://127.0.0.1:3000/studio/mesh/create.html?example=momo&repair=1')
 ready()
 p.locator('#repairView').scroll_into_view_if_needed()
 p.screenshot(path=out/'Editor.png')
 rect=p.locator('#repairView').bounding_box()
 assert 150<rect['width']<320 and abs(rect['height']/rect['width']-4/7)<.02
 p.evaluate("""()=>{const $=k=>document.getElementById(k)
 const set=(key,v)=>{const e=$(key);e.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));e.value=v;e.dispatchEvent(new Event('input'))}
 set('finish-feather',11);set('finish-lower',14);set('opacity',73);set('hardness',67);
 $('fCopy').click();$('fr').click();set('finish-lower',4);$('fReset').click()
 if($('finish-lower').value!== '7')throw Error('reset')
 $('undo').click();if($('finish-lower').value!=='4')throw Error('undo')
 $('redo').click();if($('finish-lower').value!=='7')throw Error('redo')
 $('undo').click();$('fl').click();if($('finish-lower').value!=='14')throw Error('isolation')
 }""")
 p.locator('#repairView').click(position={'x':int(rect['width']*.27),'y':int(rect['height']*.52)})
 ready()
 click('save')
 p.wait_for_function("document.querySelector('#status').textContent.includes('Draft saved')")
 key=p.evaluate("""async()=>{const {vault}=await import('./vault.js');const [row]=await vault('getAll');return row.id}""")
 p.goto('http://127.0.0.1:3000/studio/mesh/create.html?repair=1&project='+key)
 ready()
 with p.expect_download() as dl:click('backup')
 backup=out/'Character.tsproj'
 dl.value.save_as(backup)
 p.goto('http://127.0.0.1:3000/studio/mesh/create.html')
 p.set_input_files('#backupFile',backup)
 try:ready()
 except Exception:
  print('Restore status',p.inner_text('#status'),errors,flush=True)
  raise
 print('PASS project import',flush=True)
 with p.expect_download() as dl:click('compact')
 dest=out/'Momo-repair.zip'
 dl.value.save_as(dest)
 assert dest.stat().st_size<=4000000
 with zipfile.ZipFile(dest) as z,zipfile.ZipFile(io.BytesIO(z.read('avatar.mavatar'))) as m:
  left,right=json.loads(m.read('avatar.json'))['eyeFinish']
  print('Finish',left,right,flush=True)
  assert left['lower']==14 and right['lower']==4 and right['strokes']==[]
  assert left['strokes'][0]['opacity']==.73 and left['strokes'][0]['hardness']==.67
 click('rehearse')
 p.wait_for_function("!!document.querySelector('#screen iframe')?.contentWindow.tsMeshStatus?.()?.iris")
 print('PASS exported ZIP mounted',flush=True)
 click('exitBooth')
 assert not errors,errors
 p.goto('http://127.0.0.1:3000/studio/mesh/create.html?example=petal&repair=1')
 ready()
 p.set_input_files('#fFile',assets/'petal-closed.png')
 p.wait_for_function("!document.querySelector('#fLocal').hidden")
 ready()
 click('fLocal')
 ready()
 assert not errors,errors
 print('PASS import and restore local Petal lids',flush=True)
 b.close()
