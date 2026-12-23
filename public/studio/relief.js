// Build a textured relief mesh. The source portrait supplies front-facing color and alpha.
const encoder=new TextEncoder()
function align4(n) {return Math.ceil(n/4)*4}
function pack(meta,parts) {
  const json=encoder.encode(JSON.stringify(meta))
  const jsonLength=align4(json.length)
  const binaryLength=meta.buffers[0].byteLength
  const bytes=new Uint8Array(28+jsonLength+binaryLength)
  const header=new DataView(bytes.buffer)
  const word=(offset,value)=>header.setUint32(offset,value,true)
  word(0,0x46546c67)
  word(4,2)
  word(8,bytes.length)
  word(12,jsonLength)
  word(16,0x4e4f534a)
  bytes.fill(32,20,20+jsonLength)
  bytes.set(json,20)
  word(20+jsonLength,binaryLength)
  word(24+jsonLength,0x004e4942)
  for(const {data,offset} of parts) bytes.set(data,28+jsonLength+offset)
  return new Blob([bytes],{type:'model/gltf-binary'})
}

export async function portraitMesh(image,landmarks,depth=.23) {
  const ratio=image.naturalWidth/image.naturalHeight
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight))
  canvas.width=Math.round(image.naturalWidth*scale)
  canvas.height=Math.round(image.naturalHeight*scale)
  const context=canvas.getContext('2d')
  context.drawImage(image,0,0,canvas.width,canvas.height)
  const png=await new Promise(resolve=>canvas.toBlob(resolve))
  const meta={
    asset:{version:'2.0',generator:'Tsukinagi portrait relief'},
    buffers:[{byteLength:0}],bufferViews:[],accessors:[],nodes:[],animations:[],
    scene:0,scenes:[{nodes:[0,1]}],textures:[{source:0}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1},
      alphaMode:'MASK',alphaCutoff:.35,doubleSided:true,extensions:{KHR_materials_unlit:{}}}],
    extensionsUsed:['KHR_materials_unlit']
  }
  const parts=[]
  function buffer(array) {
    const offset=meta.buffers[0].byteLength
    const data=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
    parts.push({offset,data})
    meta.buffers[0].byteLength+=align4(data.length)
    return meta.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1
  }
  function accessor(array,type,extra={}) {
    const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type]
    const componentType=array instanceof Float32Array?5126:5123
    return meta.accessors.push({bufferView:buffer(array),type,componentType,count:array.length/size,...extra})-1
  }
  meta.images=[{bufferView:buffer(new Uint8Array(await png.arrayBuffer())),mimeType:'image/png'}]
  const body=landmarks?.[11]?.[2]>.45 && landmarks?.[12]?.[2]>.45
  const point=(id,fallback)=>body && landmarks[id]?.[2]>.35?landmarks[id].slice(0,2):fallback
  const midpoint=(a,b,fallback)=>body && landmarks[a][2]>.45 && landmarks[b][2]>.45?
    [(landmarks[a][0]+landmarks[b][0])/2,(landmarks[a][1]+landmarks[b][1])/2]:fallback
  const shoulders=midpoint(11,12,[.5,.29])
  const hips=midpoint(23,24,[.5,.54])
  const joints=[['Root',hips,-1],['Spine',shoulders,0],['Neck',[shoulders[0],shoulders[1]-.03],1]]
  for(const [side,i,x] of [['Left',0,.68],['Right',1,.32]]) {
    let k=joints.length
    joints.push([side+' shoulder',point(11+i,[x,.30]),1],[side+' elbow',point(13+i,[x,.4]),k],[side+' wrist',point(15+i,[x,.49]),k+1])
    joints.push([side+' hip',point(23+i,[x*.6+.2,.55]),0],[side+' knee',point(25+i,[x*.6+.2,.74]),k+3],[side+' ankle',point(27+i,[x*.6+.2,.93]),k+4])
  }
  const world=([x,y])=>[(x-.5)*ratio,1-y,0]
  const inverse=[]
  meta.nodes.push({name:'Portrait',mesh:0,skin:0})
  for(const [name,pos,parent] of joints) {
    const v=world(pos)
    const origin=parent===-1?[0,0,0]:world(joints[parent][1])
    const node=meta.nodes.push({name,translation:v.map((c,i)=>c-origin[i])})-1
    if(parent>=0) (meta.nodes[parent+1].children??=[]).push(node)
    inverse.push(1,0,0,0,0,1,0,0,0,0,1,0,-v[0],-v[1],-v[2],1)
  }
  meta.skins=[{joints:joints.map((_,i)=>i+1),skeleton:1,inverseBindMatrices:accessor(new Float32Array(inverse),'MAT4')}]
  const cols=116,rows=180
  const positions=[],tex=[],indices=[],bones=[],weights=[]
  const small=document.createElement('canvas')
  small.width=cols+1
  small.height=rows+1
  const ctx=small.getContext('2d')
  ctx.drawImage(image,0,0,cols+1,rows+1)
  const data=ctx.getImageData(0,0,cols+1,rows+1).data
  let peak=0
  for(let j=0;j<=rows;j++) {
    let lo=cols,hi=0
    const row=j*(cols+1)
    for(let i=0;i<=cols;i++) if(data[(row+i)*4+3]>90) {lo=Math.min(lo,i);hi=i}
    for(let i=0;i<=cols;i++) {
      const x=i/cols,y=j/rows,k=row+i
      const curve=Math.sqrt(Math.max(0,(i-lo)*(hi-i)))/cols
      const z=curve*ratio*depth
      peak=Math.max(peak,z)
      positions.push((x-.5)*ratio,1-y,z)
      tex.push(x,y)
      const distances=joints.map(([,pos],id)=>({id,d:((x-pos[0])*ratio)**2+(y-pos[1])**2}))
      if(y<shoulders[1]-.04) distances[2].d=.0001
      if(Math.abs(x-.5)<.095 && y>shoulders[1] && y<hips[1]) distances[1].d*=.12
      const nearest=distances.sort((a,b)=>a.d-b.d).slice(0,4)
      const influence=nearest.map(item=>1/(item.d+.0006)**2)
      const sum=influence.reduce((a,b)=>a+b,0)
      bones.push(...nearest.map(item=>item.id))
      weights.push(...influence.map(n=>n/sum))
      if(i<cols && j<rows) {
        const below=k+cols+1
        if([k,k+1,below,below+1].some(n=>data[n*4+3]>16)) indices.push(k,below,k+1,k+1,below,below+1)
      }
    }
  }
  if(!indices.length) throw Error('The image appears empty.')
  const attributes={
    POSITION:accessor(new Float32Array(positions),'VEC3',{min:[-ratio/2,0,0],max:[ratio/2,1,peak]}),
    TEXCOORD_0:accessor(new Float32Array(tex),'VEC2'),
    JOINTS_0:accessor(new Uint16Array(bones),'VEC4'),
    WEIGHTS_0:accessor(new Float32Array(weights),'VEC4')
  }
  meta.meshes=[{primitives:[{attributes,indices:accessor(new Uint16Array(indices),'SCALAR'),material:0}]}]
  function clip(name,bone,axis,angles,duration) {
    const rotations=[],times=[]
    angles.forEach((angle,i)=>{
      const q=[0,0,0,Math.cos(angle/2)]
      q[axis]=Math.sin(angle/2)
      rotations.push(...q)
      times.push(i*duration/(angles.length-1))
    })
    const input=accessor(new Float32Array(times),'SCALAR',{min:[0],max:[duration]})
    const output=accessor(new Float32Array(rotations),'VEC4')
    meta.animations.push({name,samplers:[{input,output,interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:bone+1,path:'rotation'}}]})
  }
  clip('Idle',1,2,[0,.023,.033,.021,0,-.021,-.033,-.023,0],5)
  clip('Nod',2,0,[0,.1,.18,.1,0,-.04,0],1.65)
  clip('Tilt',2,2,[0,.08,.12,.08,0,-.08,-.12,-.08,0],4)
  clip('Turn',0,1,[0,.32,.46,.32,0,-.32,-.46,-.32,0],6)
  return {blob:pack(meta,parts),body:!!body}
}
