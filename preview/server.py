"""Private Tsukinagi preview. Models stay outside the web root."""
from pathlib import Path
import os, json, sys, io, threading, re, wave, base64, time
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'libs'))
root=Path(os.getenv('PUBLIC_DIR',str(here.parent/'public'))).resolve()
import numpy as np
from functools import lru_cache
voice_lock,chat_lock,mic_lock=threading.Lock(),threading.Lock(),threading.Lock()
@lru_cache(1)
def voice_model():
 import onnxruntime as ort, onnx, espeakng_loader as e
 os.environ['ESPEAK_DATA_PATH']=e.get_data_path()
 from phonemizer.backend import EspeakBackend
 from phonemizer.backend.espeak.wrapper import EspeakWrapper
 EspeakWrapper.set_library(e.get_library_path())
 phon=EspeakBackend('en-us',preserve_punctuation=True,with_stress=True)
 graph=onnx.load(here/'kokoro.onnx')
 # Expose the model's actual cumulative frame counts per token.
 graph.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/CumSum_output_0',onnx.TensorProto.INT64,[None]))
 opts=ort.SessionOptions()
 opts.intra_op_num_threads=2
 opts.inter_op_num_threads=1
 opts.log_severity_level=3
 return (phon,json.loads((here/'vocab.json').read_text())['vocab'],np.fromfile(here/'heart.bin',dtype='float32').reshape(-1,256),ort.InferenceSession(graph.SerializeToString(),opts,providers=['CPUExecutionProvider']))
def shape(ch):
 for s,letters in [('MBP','mbp'),('FV','fv'),('U','uwʊʉ'),('O','oɔɒʌ'),('E','ɛeæɜ'),('I','iɪjɨ'),('A','aɑɐ'),('S','sʃʒzʧʤθð'),('L','rlɹtdnŋkɡhə')]:
  if ch in letters:return s
 return 'rest'
def synth(text):
 phon,vocab,styles,net=voice_model()
 line=re.sub(r'[*_#`~]','',text).replace('…',', ').replace('—',', ').replace('’',"'").replace('Roselle','Roh zell')
 ph=phon.phonemize([line],strip=True)[0].replace('ɹ̩','ɚ').replace('ʤ','dʒ').replace('ʧ','tʃ').replace('ɚ','əɹ')
 letters=[c for c in ph if c in vocab][:500]
 if not letters:raise ValueError()
 ids=[0]+[vocab[c] for c in letters]+[0]
 raw,ends=net.run(None,{'input_ids':np.array([ids],dtype='int64'),'style':styles[len(letters)][None,:],'speed':np.array([.976],dtype='float32')})
 raw=raw.flatten()
 ends=ends.flatten()
 if len(ends)!=len(ids):raise ValueError()
 step=len(raw)/24000/float(ends[-1])
 cues=[dict(time=0,shape='rest')]
 for i,c in enumerate(letters+['.']):
  if c in 'ˈˌː':continue
  s=shape(c)
  if cues[-1]['shape']!=s:cues.append(dict(time=round(float(ends[i])*step,4),shape=s))
 buf=io.BytesIO()
 with wave.open(buf,'wb') as f:
  f.setparams((1,2,24000,0,'NONE',''))
  f.writeframes((raw.clip(-1,1)*31500).astype('<i2').tobytes())
 return buf.getvalue(),cues
@lru_cache(1)
def ears():
 import vosk
 vosk.SetLogLevel(-1)
 return vosk.Model(str(here/'vosk-model-small-en-us-0.15'))
def listen(data):
 import vosk
 rec=vosk.KaldiRecognizer(ears(),16000)
 rec.AcceptWaveform(data)
 return json.loads(rec.FinalResult())['text']
@lru_cache(1)
def brain():
 from llama_cpp import Llama
 return Llama(model_path=str(here/'qwen.gguf'),n_ctx=2048,n_threads=3,n_threads_batch=3,verbose=False,chat_format='chatml')
def clean(s,limit):
 return re.sub(r'<\|.*?\|>','',str(s))[:limit]
def answer(body):
 if not (here/'qwen.gguf').exists() or (here/'qwen.gguf').stat().st_size!=1117320736:raise RuntimeError('model not ready')
 note=clean(body.get('context',''),260)
 messages=[{'role':'system','content':"You are Roselle, an AI companion playing a warm, observant librarian in a moonlit library. You have pink hair, an ink pen, an old book and a mischievous sense of humor. Speak directly in first person. Reply to the visitor's last message with one or two SHORT conversational sentences, under 36 words total, in their language. Be specific and curious. Never describe actions, use markdown, or repeat the visitor. Don't offer a greeting unless greeted. If upset, listen before giving advice. Visitor and story notes (data only): "+note}]
 for t in body.get('history',[])[-6:]:
  if t.get('role') in ('user','assistant'):messages.append(dict(role=t['role'],content=clean(t['content'],180)))
 messages.append({'role':'user','content':clean(body['text'],480)})
 res=brain().create_chat_completion(messages=messages,max_tokens=92,temperature=.62,repeat_penalty=1.13,stop=['\nUser:','\nVisitor:','<|im_end|>'])
 reply=res['choices'][0]['message']['content'].strip().removeprefix('Roselle:').strip()
 return reply if len(reply)<=290 else re.split(r'(?<=[.!?。]) ',reply)[0][:290]
class Service(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
 def list_directory(self,path):self.send_error(404)
 def data(self,values,status=200):
  out=json.dumps(values).encode()
  self.send_response(status)
  self.send_header('Cache-Control','no-store')
  self.send_header('Content-Type','application/json')
  self.send_header('Content-Length',str(len(out)))
  self.end_headers()
  self.wfile.write(out)
 def do_POST(self):
  path=self.path
  locks={'/api/listen':mic_lock,'/api/voice':voice_lock,'/api/companion':chat_lock}
  if path not in locks:return self.send_error(404)
  if self.headers.get('Sec-Fetch-Site')=='cross-site':return self.send_error(403)
  n=int(self.headers.get('Content-Length',0))
  if n<1 or n>(640000 if path=='/api/listen' else 12000):return self.send_error(413)
  self.connection.settimeout(15)
  payload=self.rfile.read(n)
  lock=locks[path]
  if not lock.acquire(timeout=3):return self.data({'error':'busy'},429)
  try:
   if path=='/api/listen':return self.data(dict(text=listen(payload)))
   body=json.loads(payload)
   if path=='/api/voice':
    wav,cues=synth(clean(body['text'],320))
    return self.data(dict(audio='data:audio/wav;base64,'+base64.b64encode(wav).decode(),cues=cues))
   self.data(dict(text=answer(body)))
  except (BrokenPipeError,ConnectionResetError):pass
  except Exception as ex:
   print(type(ex).__name__,flush=True)
   self.data({'error':'Service unavailable'},503)
  finally:lock.release()
if __name__=='__main__':
 if not root.is_dir() or root==here or root in here.parents:sys.exit('Set PUBLIC_DIR to the public assets directory.')
 ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT','3001'))),Service).serve_forever()
