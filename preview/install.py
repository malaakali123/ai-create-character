"""Run once with Python 3.12 and the packages from requirements.txt."""
import hashlib, pathlib, urllib.request,zipfile
folder=pathlib.Path(__file__).resolve().parent
hf='https://huggingface.co/'
voice=hf+'onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/'
files={
 'qwen.gguf':hf+'Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
 'kokoro.onnx':voice+'onnx/model_quantized.onnx',
 'heart.bin':voice+'voices/af_heart.bin',
 'vocab.json':hf+'hexgrad/Kokoro-82M/resolve/main/config.json',
 'vosk.zip':'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip'}
for row in (folder/'checksums').read_text().splitlines():
 digest,name=row.split()
 dst=folder/name
 if not dst.exists():
  print('Downloading',name,flush=True)
  tmp=folder/(name+'.partial')
  urllib.request.urlretrieve(files[name],tmp)
  with tmp.open('rb') as f:
   if hashlib.file_digest(f,'sha256').hexdigest()!=digest:raise ValueError('Check provider revision of '+name)
  tmp.replace(dst)
 with dst.open('rb') as f:
  if hashlib.file_digest(f,'sha256').hexdigest()!=digest:raise ValueError('Bad checksum for '+name)
with zipfile.ZipFile(folder/'vosk.zip') as z:z.extractall(folder)
