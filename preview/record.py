from server import *
import subprocess
assets=root/'studio/mesh/companion'
for k,v in json.loads((assets/'lines.json').read_text()).items():
 dest=assets/'audio'/k
 if dest.with_suffix('.json').exists():continue
 wav,cues=synth(v)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i','pipe:0','-c:a','libmp3lame','-b:a','112k',str(dest.with_suffix('.mp3'))],input=wav,check=True)
 dest.with_suffix('.json').write_text(json.dumps(cues,separators=(',',':')))
 print(k,len(wav),len(cues))
