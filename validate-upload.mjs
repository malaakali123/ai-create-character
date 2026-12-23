// Server only. Place next to public/ or adjust these relative imports.
// For a Next.js project prefer a server module outside public and configure
// these imports to match the trusted package directory.
import {readCharacter} from './public/ts-mesh/package.js'

export async function validateUpload(file) {
  if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>4000000)throw Error('Maximum character upload is 4,000,000 bytes')
  const pack=await readCharacter(file)
  // readCharacter enforces the same archive, texture and rig budgets on both sides.
  return {format:'tsukinagi.mesh.v1',name:pack.cfg.name,hasRoom:pack.cfg.hasRoom,size:file.size}
}
