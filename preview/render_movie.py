from playwright.sync_api import sync_playwright
import json,subprocess,os
from pathlib import Path
from tempfile import TemporaryDirectory
work=TemporaryDirectory()
temp=Path(work.name)
os.chdir(Path(__file__).resolve().parents[1]/'public/studio/mesh')
path=Path('companion/audio')
clips=[('hello','What are you reading?', [('Look up',2.4),('Curious',2.8),('Listening',0)]),('low','I had a rough day.', [('Listening',1.15),('Sad',3.65),('Listening',0)]),('relief','I feel a little better now.',[('Relieved',3.8),('Happy',0)]),('rose','I brought you a rose.',[('Surprised',1.5),('Shy',3.4),('Reading',0)]),('tea','Stay for tea?', [('Greeting',2.5),('Tea',0)])]
lines=json.loads(Path('companion/lines.json').read_text())
intervals=[];fps=24
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':485,'height':785})
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on('console',lambda m:print(m.text[:250]) if m.type=='error' or 'FRAME' in m.text else None)
 p.set_default_timeout(600000)
 p.goto('http://localhost:3000/studio/mesh/companion.html')
 p.wait_for_function("!!window.roselle")
 for idx,(key,user,poses) in enumerate(clips):
  if key=='tea':
   p.evaluate("async()=>{await roselle.wear('tea');roselle.actor.setMotion({comfort:'calm',energy:.78,physics:1,light:0})}")
  voice=(path/(key+'.mp3'))
  audio=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(voice),'-ar','24000','-ac','1','-f','s16le','-'])
  count=round((len(audio)/48000+1.45)*fps)
  intervals.append(bytes(24000)+audio+bytes(int(48000*count/fps)-24000-len(audio)))
  schedule=[]
  for name,sec in poses:schedule.append(dict(name=name,count=round(sec*fps) if sec else count-sum(x['count'] for x in schedule)))
  cues=json.loads(voice.with_suffix('.json').read_text())
  for c in cues:c['time']+=.5
  opts=dict(size=1080,fps=fps,music=False,room=True,effects=False,labels=False,list=[],name='Roselle',schedule=schedule,cues=cues,zoom=1.016,user=user,words=lines[key],duration=count/fps)
  print('render',idx,count)
  with p.expect_download() as d:
   print(p.evaluate("""async opts=>{
    await Promise.all([document.fonts.load('24px DM'),document.fonts.load('italic 53px Rose')])
    const stops=opts.words.match(/[^.!?]+[.!?]+/g)||[opts.words]
    opts.overlay=(c,s,t)=>{
     c.save();c.scale(s/1080,s/1080)
     const glow=c.createLinearGradient(0,818,0,1080)
     glow.addColorStop(0,'rgba(22,10,33,0)');glow.addColorStop(.85,'rgba(22,10,33,.89)');glow.addColorStop(1,'rgba(22,10,33,.97)')
     c.fillStyle=glow;c.fillRect(0,818,1080,262)
     c.shadowColor='#211226';c.shadowBlur=10;c.textAlign='left'
     c.fillStyle='#ffe1ad';c.font='17px DM';c.fillText('T S U K I N A G I',46,62)
     c.fillStyle='#fff7ef';c.font='italic 53px Rose';c.fillText('Roselle',44,123)
     c.textAlign='center';c.shadowBlur=0
     c.font='25px DM';c.fillStyle='#ffbad3';c.fillText('You   ·   '+opts.user,540,939,958)
     let passage=stops.at(-1),sum=0
     for(const sentence of stops){sum+=sentence.length/opts.words.length;if(sum>(t-.43)/(opts.duration-1.25)){passage=sentence;break}}
     c.fillStyle='#fff5f0';c.font='34px DM'
     const words=passage.trim().split(' '),lines=['']
     for(const word of words){const i=lines.length-1;if(c.measureText(lines[i]+' '+word).width>940)lines.push(word);else lines[i]+=' '+word}
     for(const [i,line] of lines.entries())c.fillText(line.trim(),540,1010-(lines.length-1)*19+i*42,960)
     c.restore()
    }
    const out=await roselle.actor.frame.contentWindow.tsFilm.render(opts,(i,total,n)=>{if(i%48===1)console.log('FRAME',i,total,n)},new AbortController().signal)
    const a=document.createElement('a');a.href=URL.createObjectURL(out);a.download='clip.mp4';a.click();return out.size
   }""",opts))
  d.value.save_as(str(temp/('letter%d.mp4'%idx)))
 b.close()
(temp/'letters.pcm').write_bytes(b''.join(intervals))
(temp/'letters.txt').write_text(''.join("file 'letter%d.mp4'\n"%i for i in range(len(clips))))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',str(temp/'letters.txt'),'-f','s16le','-ar','24000','-ac','1','-i',str(temp/'letters.pcm'),'-c:v','copy','-c:a','aac','-b:a','112k','-movflags','+faststart','companion/Roselle-Companion.mp4'],check=True)
