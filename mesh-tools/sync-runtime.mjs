// Run from the repository root. The studio owns the renderer and shared sources.
import {readFile,writeFile,readdir} from 'node:fs/promises'
const check=process.argv.includes('--check')
async function sync(path,data){
 if(check){
  if(!data.equals(await readFile(path)))throw Error('Runtime drift in '+path)
 }else await writeFile(path,data)
}
const dir='public/ts-mesh/'
for(const name of ['performance','engine','preferences','live','package','universal','audio-bridge','motion','speech','export']){
 const root=['audio-bridge','motion','speech','export'].includes(name)?'public/studio/':'public/studio/mesh/'
 const source=await readFile(root+name+'.js','utf8')
 await sync(dir+name+'.js',Buffer.from(source.replace(/^import (.*) from '\.\.\//gm,"import $1 from './").replaceAll('../assets/voice.mp3','./voice.mp3')))
}
for(const name of await readdir(dir))await sync('ag-kit/'+dir+name,await readFile(dir+name))
await sync('ag-kit/validate-upload.mjs',await readFile('validate-upload.mjs'))
console.log(check?'Runtime parity verified':'Runtime synchronized')
