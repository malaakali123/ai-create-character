from playwright.sync_api import sync_playwright
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os
os.chdir('site')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':730,'height':520},device_scale_factor=.6)
 p.set_default_timeout(75000)
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on("response",lambda r:print(r.status,r.url) if r.status>=400 else None)
 p.on('console',lambda m:print(m.text[:160]) if m.type=='error' else None)
 p.goto('http://localhost:'+str(srv.server_port))
 wait=p.wait_for_function
 ev=p.evaluate
 wait("!!window.actor")
 assert p.locator('iframe').count()==1
 print(ev("actor.getState()"))
 assert not ev('actor.getState().follow')
 assert ev("actor.play('Nod')")=='Disabled'
 ev("render({isThinking:true})")
 wait("actor.getState().mood==='Thinking'")
 ev("render({isThinking:false,latestReply:{id:'1',text:'happy',emotion:'Happy'}})")
 wait("actor.getState().mood==='Happy'")
 ev("render({controls:{follow:true,rangeX:1.8,scene:'Clear'}})")
 wait("actor.getState().follow&&actor.getState().rangeX===1.8&&actor.getState().scene==='Clear'")
 ev("render({isSpeaking:true});window.jaw=0;window.peak=0;window.meter=setInterval(()=>{window.peak=Math.max(peak,actor.getState().level);window.jaw=Math.max(jaw,actor.getState().mouthOpen)},15)")
 p.wait_for_timeout(300)
 assert ev("peak===0")
 p.click('#play')
 wait('peak>0.03&&jaw>0.03',timeout=20000)
 print('audio and mouth',ev('[peak,jaw]'))
 ev('media.pause();clearInterval(meter)')
 wait('actor.getState().level===0')
 assert not ev('issues')
 print('PASS real audio -> mouth signal, pause, no artificial pulses, follow toggle, reactions, scene')
 ev('admin()')
 wait("!!document.querySelector('input[aria-label=\"Allow Nod\"]')")
 ev("""document.querySelector('input[aria-label="Allow Nod"]').click()""")
 p.get_by_text('Save character settings',exact=True).click()
 wait("window.saved?.disabledMoves?.includes('Nod')")
 print('admin save',ev('saved'))
 assert p.locator('iframe').count()==1
 b.close()
