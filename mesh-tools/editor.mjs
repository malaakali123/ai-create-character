import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('.',import.meta.url)),dir=join(root,'mesh-avatar-studio')
function run(cwd,cmd,...args){
 const r=spawnSync(cmd,args,{cwd,stdio:'inherit',shell:process.platform==='win32'&&cmd==='npm'})
 if(r.error)throw r.error
 if(r.status!==0)process.exit(r.status||1)
}
if(!existsSync(dir)){
 run(root,'git','clone','https://github.com/shinshin86/mesh-avatar-studio.git','mesh-avatar-studio')
 run(dir,'git','checkout','--detach','a1ce643ae4215cbb236e6aead13dd15382add43c')
}
if(!existsSync(join(dir,'node_modules')))run(dir,'npm','ci')
run(dir,'npm','run','dev')
