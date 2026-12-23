export function poseOf(c) { 
  const dress=c.outfit==='custom' && c.dresses?.[c.dressIndex]
  return dress?.pose ? dress : null
}
export const portraitOf=c=>poseOf(c)?.image || c.image
import {performanceRig} from './performance.js'
const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = (position * vec2(1., -1.) + 1.) * .5;
  gl_Position = vec4(position, 0., 1.);
}
`

const fragmentSource = `
precision highp float;
varying vec2 uv;
uniform sampler2D baseImage;
uniform vec2 viewSize;
uniform float originY;
uniform float panX;
uniform vec4 garmentFit;
uniform vec3 garmentPose;
uniform vec4 dynamics;
uniform float hairLag;
uniform vec4 expression;
uniform vec4 gesture;
uniform vec3 lighting;
uniform vec2 shoulders;
uniform vec2 look;
uniform float blink;
uniform vec4 fitL,fitR,travelL,travelR;
uniform vec2 hold;
uniform float mouth;
uniform float time;
uniform vec3 tint;
uniform vec3 flags;
uniform vec2 eyeL;
uniform vec2 eyeR;
uniform vec2 lipsAt;
uniform float outfitMix;
uniform sampler2D outfitImage;
uniform vec3 artColor;

uniform vec2 headTurn;
uniform vec2 articulation;
uniform float eyeScale;
uniform float mouthScale;
uniform vec4 lipFit;
uniform vec4 lipShape;
uniform float gazeScale;
uniform float precise;
uniform vec2 imageSize;
uniform vec2 pixelStep;
// Integrate four subpixels when the image is reduced, to soften shimmer in fine hair.
vec4 filtered(sampler2D tex, vec2 coord,vec2 stepUV) {
  if(pixelStep.y<1.35) return texture2D(tex,coord);
  vec2 d=stepUV*.25;
  return .25*(texture2D(tex,coord+d)+texture2D(tex,coord-d)
      +texture2D(tex,coord+vec2(d.x,-d.y))+texture2D(tex,coord+vec2(-d.x,d.y)));
}

vec4 sampleArt(vec2 p) {
  return texture2D(baseImage,p/imageSize);
}
float smoothOval(vec2 q) {
  return 1.-smoothstep(.60,1.,length(q));
}

// The lid and lash travel over the iris. The lower lid rises slightly at closure.
vec3 eyeLayer(vec3 base,vec2 p,vec2 center,float radius,float side) {
  vec4 fit=side<0.?fitL:fitR;
  vec4 tuning=side<0.?travelL:travelR;
  float closure=max(blink,side<0.?hold.x:hold.y);
  float c=cos(fit.z),s=sin(fit.z);
  mat2 axes=mat2(c,s,-s,c);
  vec2 size=radius*fit.xy;
  vec2 q=((p-center)*axes)/size;
  q.x*=side;
  if(abs(q.x)>1.38 || abs(q.y)>1.08) return base;
  float x=q.x;
  float arc=max(0.,1.-x*x);
  float upper=-.31*arc+.13-.22*arc-.105*x;
  float lower=.13+.30*arc-.105*x;
  float closeLine=clamp(.105+tuning.z*arc-.11*x+tuning.w,upper-.04,lower+.04);
  float travel=clamp(closure+look.y*.075*(1.-closure)*closure,0.,1.);
  float lid=mix(upper,closeLine,travel);
  float floorY=mix(lower,closeLine,closure);
  float sides=1.-smoothstep(.79,1.11,abs(x));
  float dy=q.y-lid;
  float behind=smoothstep(-.025,.07,dy)*(1.-smoothstep(floorY-.06,floorY+.03,q.y))*sides;
  vec2 shift=look*vec2(.215,.116)*gazeScale;
  float irisMask=1.-smoothstep(.45,.92,abs(x));
  vec3 iris=sampleArt(p-axes*(size*shift*tuning.xy)*irisMask).rgb;
  vec3 result=mix(base,iris,behind);
  float seal=smoothstep(.005,.17,travel);
  float skinMask=smoothstep(upper-.40,upper-.17,q.y)*(1.-smoothstep(lid-.07,lid+.05,q.y));
  vec3 skin=sampleArt(center+axes*(size*vec2((x*.69)*side,-.85+.08*x*x))).rgb;
  vec3 cheek=sampleArt(center+axes*(size*vec2(x*.72*side,.84))).rgb;
  skin=mix(skin,cheek,.57)*vec3(1.,.973,.978);
  float edge=1.-smoothstep(.84,1.20,abs(x));
  result=mix(result,skin,skinMask*edge*seal);
  float lashWidth=fit.w*(.014+.036*arc+.026*max(x,0.));
  float shadow=(1.-smoothstep(.06,.28,abs(dy)))*seal*edge;
  result*=1.-shadow*vec3(.07,.16,.13);
  float crease=(1.-smoothstep(.0,.075,abs(dy+.24+.05*arc)))*seal*arc;
  result*=1.-crease*vec3(.045,.11,.09);
  float lash=(1.-smoothstep(lashWidth,lashWidth+.052,abs(dy)))*edge;
  vec3 ink=sampleArt(center+axes*(size*vec2(0.,-.36))).rgb;
  result=mix(result,min(ink,vec3(.25,.125,.12)),lash*seal*.94);
  float flick=(1.-smoothstep(.017,.056,abs(dy+(x-.64)*.53)))*smoothstep(.61,.76,x)*(1.-smoothstep(.76,1.12,x));
  result=mix(result,vec3(.19,.08,.06),flick*seal*.86);
  float lowerFill=smoothstep(.5,1.,closure)*smoothstep(closeLine,closeLine+.08,q.y)
    *(1.-smoothstep(.39,.66,q.y))*sides;
  return mix(result,cheek,lowerFill);
}

// Split the lips at their resting seam. The upper lip lifts less than the jaw.
vec3 mouthLayer(vec3 base,vec2 p,float radius) {
  float c=cos(lipFit.x),s=sin(lipFit.x);
  mat2 plane=mat2(c,s,-s,c);
  vec2 q=((p-lipsAt)*plane)/max(radius,1.);
  if(abs(q.x)>1.7 || abs(q.y)>1.7 || mouth<.001) return base;
  float roundness=articulation.x;
  float spread=articulation.y;
  float width=1.+mouth*(.075*spread-.23*roundness);
  float influence=smoothOval(q/vec2(1.55,1.55));
  float x=q.x/mix(1.,width,influence);
  float seam=lipFit.y*x*x+lipShape.x*x*(1.-abs(x));
  float curve=max(0.,1.-x*x);
  float opening=mouth*(.44+.12*roundness-.13*spread)*pow(curve,lipShape.y)*lipFit.z;
  float top=seam-opening*lipFit.w;
  float bottom=top+opening;
  float upper=1.-smoothstep(top-.02,top+.02,q.y);
  float lower=smoothstep(bottom-.02,bottom+.02,q.y);
  float y=q.y+(upper*lipFit.w-lower*(1.-lipFit.w))*opening;
  // Move the original seam apart, keeping the skin outside the contour stationary.
  vec2 source=vec2(x,y);
  vec3 lips=sampleArt(lipsAt+plane*source*radius).rgb;
  float inside=smoothstep(-.034,.026,min(q.y-top,bottom-q.y))*smoothstep(0.,.052,opening);
  float depth=clamp((q.y-top)/max(.001,opening),0.,1.);
  vec3 cavity=mix(vec3(.19,.048,.078),vec3(.56,.188,.20),smoothstep(.42,.98,depth));
  float teeth=(1.-smoothstep(.105,.245,depth))*smoothstep(.1,.3,opening)*(.56+.27*spread);
  cavity=mix(cavity,vec3(.97,.825,.756),teeth*lipShape.z);
  return mix(base,mix(lips,cavity,inside),influence);
}
void main() {
  vec2 p=(uv-vec2(.5,0.))*viewSize+vec2(imageSize.x*.5+panX,originY);
  vec2 eyes=(eyeL+eyeR)*.5;
  float distanceEyes=max(12.,length(eyeR-eyeL));
  vec2 axis=(eyeR-eyeL)/distanceEyes;
  mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
  vec2 local=(p-eyes)*basis;
  vec2 relative=local/distanceEyes;
  float head=1.-smoothstep(1.12,2.58,length(relative*vec2(.83,.86)));
  float torso=1.-smoothstep(.9,5.,abs(relative.y-1.9));
  float breath=sin(time*1.55)+.14*sin(time*3.1);
  // Loose ends respond after the roots and swing farther from the face.
  float side=abs(relative.x);
  float root=smoothstep(.05,2.9,relative.y+.82);
  float outer=smoothstep(1.1+root*.96,1.74+root*1.08,side);
  float lengthMask=1.-smoothstep(dynamics.z*.68,dynamics.z,relative.y);
  float hair=outer*root*lengthMask;
  float wave=sin(time*dynamics.y*1.83-relative.y*.64+sign(relative.x)*.78);
  float ripple=sin(time*dynamics.y*3.2+side*2.8-relative.y)*.24;
  local.x-=hair*distanceEyes*dynamics.x*(.058*(wave+ripple)+hairLag*.19);
  local.y-=hair*distanceEyes*dynamics.x*.014*wave;
  breath*=dynamics.w;
  float roll=headTurn.x*.032*head;
  local-=vec2(-local.y,local.x)*roll;
  local-=distanceEyes*(headTurn*vec2(.068,.053)*head+vec2(.002,.012)*breath*torso);
  float shoulderMask=smoothOval((p-shoulders)/vec2(distanceEyes*3.,distanceEyes*2.3));
  local.x-=gesture.x*distanceEyes*(.13*head+.08*shoulderMask);
  local.y-=gesture.y*distanceEyes*.14*head;
  local-=vec2(-local.y,local.x)*gesture.z*.115*head;
  float ear=smoothOval((abs(relative)-vec2(1.28,1.87))/vec2(.93,1.09))*step(relative.y,-.7);
  local.x+=distanceEyes*ear*gesture.w*sign(relative.x)*.041*sin(time*3.2+relative.x);
  local.x+=distanceEyes*gesture.w*.026*sin(time*2.2+relative.x)*smoothstep(3.,6.,relative.y)*(1.-smoothstep(7.,10.,relative.y));
  float chin=smoothOval((local-(lipsAt-eyes)*basis-vec2(0.,distanceEyes*.4))/vec2(distanceEyes*.72,distanceEyes*.49));
  local.y-=mouth*distanceEyes*.027*chin*lipShape.w;
  p=eyes+basis*local;
  vec2 lips=(p-lipsAt)/distanceEyes;
  float corner=smoothOval(lips/vec2(.57,.36))*min(1.,abs(lips.x)*3.7);
  p.y+=expression.x*corner*distanceEyes*.052;
  vec2 brow=vec2(abs(relative.x)-.5,relative.y+.37);
  p.y+=expression.y*distanceEyes*.06*smoothOval(brow/vec2(.41,.188));
  vec2 coord=p/imageSize;
  bool outside=any(lessThan(coord,vec2(0.))) || any(greaterThan(coord,vec2(1.)));
  vec4 pixel=filtered(baseImage,coord,pixelStep/imageSize);
  if(outside) pixel.a=0.;
  float eyeRadius=distanceEyes*mix(.257,.278,precise)*eyeScale;
  vec3 color=eyeLayer(pixel.rgb,p,eyeL,eyeRadius,-1.);
  color=eyeLayer(color,p,eyeR,eyeRadius,1.);
  color=mouthLayer(color,p,distanceEyes*.297*mouthScale);
  float garment=smoothstep(.48,1.16,(p.y-lipsAt.y)/distanceEyes);
  float fabric=(1.-smoothstep(.065,.2,color.r-color.b))*(1.-smoothstep(.36,.71,color.r));
  color=clamp(color+tint*garment*fabric,0.,1.);
  if(flags.z>.5) {
    float angle=garmentPose.x;
    mat2 rotation=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    vec2 garmentUV=rotation*((coord-garmentFit.xy)*imageSize)/imageSize/garmentFit.zw+.5;
    vec4 outfit=filtered(outfitImage,clamp(garmentUV,0.,1.),pixelStep/imageSize/garmentFit.zw);
    if(any(lessThan(garmentUV,vec2(0.))) || any(greaterThan(garmentUV,vec2(1.)))) outfit.a=0.;
    float opacity=garmentPose.y*outfitMix;
    if(garmentPose.z>.5) {
      float alpha=opacity*outfit.a;
      float combined=alpha+pixel.a*(1.-alpha);
      color=(color*pixel.a*(1.-alpha)+outfit.rgb*alpha)/max(.0001,combined);
      pixel.a=combined;
    } else {
      float change=opacity*garment;
      color=mix(color,outfit.rgb,change);
      pixel.a=mix(pixel.a,outfit.a,change);
    }
  }
  color=clamp((color-.5)*artColor.y+.5+vec3(artColor.x,0.,-artColor.x),0.,1.);
  float cheeks=smoothOval((vec2(abs(relative.x),relative.y)-vec2(.57,.33))/vec2(.43,.23));
  color=mix(color,vec3(.94,.33,.39),cheeks*expression.z*.27);
  color*=lighting.x+lighting.y*clamp(relative.x*.35,-1.,1.);
  gl_FragColor=vec4(color,pixel.a);
}

`

export const DEFAULT_POINTS = [[.458,.288],[.633,.299],[.529,.377]]

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = () => reject(new Error('Portrait image could not be loaded.'))
  image.src = src
})

export function mountAvatar(canvas, container, snapshot=false) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer:snapshot })
  const acting=performanceRig(container,()=>performance.now())
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let config = {}, bounds, sourceWidth = 720, sourceHeight = 980, portrait
  let imageVersion = 0, destroyed = false, raf, touchRelease
  let level = 0, open = 0, nextBlink = 2300, forcedBlink = -1000
  let lastDraw = performance.now(), began = lastDraw
  const aim = [0, 0], gaze = [0, 0]
  let frameOutfit = 0, panX=0, hairX=0, velocity=0
  let imageWidth=720, imageHeight=1280, originY=0
  let rounded=0, wide=0, roundTarget=0, wideTarget=0
  let headX=0, headY=0, idleX=0, idleY=0, nextGlance=0
  let lastInput=-10000
  const controller = new AbortController()
  const listener = { signal: controller.signal }
  const program = gl ? gl.createProgram() : null
  const samplers = ['baseImage','outfitImage']
  const textures = []
  let uniforms

  if (gl) {
    for (const [type, code] of [[gl.VERTEX_SHADER, vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program,'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0)
    uniforms = Object.fromEntries(['pixelStep','fitL','fitR','travelL','travelR','hold','lipFit','lipShape','expression','gesture','lighting','shoulders','panX','garmentFit','garmentPose','dynamics','hairLag','originY','viewSize','headTurn','precise','eyeScale','mouthScale','gazeScale','articulation','imageSize','look','blink','mouth','time','tint','flags','eyeL','eyeR','lipsAt','outfitMix','artColor'].map(name => [name,gl.getUniformLocation(program,name)]))
    samplers.forEach((name,index) => {
      const texture = gl.createTexture()
      textures.push(texture)
      gl.activeTexture(gl.TEXTURE0 + index)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.uniform1i(gl.getUniformLocation(program,name),index)
    })
  }

  function applyBackground() {
    container.style.backgroundImage=config.background ? `url(${JSON.stringify(config.background)})` : 'none'
    container.style.backgroundColor=config.bgColor || 'transparent'
  }
  function resize() {
    bounds = container.getBoundingClientRect()
    const aspect = Math.max(.25, bounds.width / Math.max(1,bounds.height))
    const full = config.fullBody
    const zoom = (config.framing || 1040)/1040
    sourceHeight = full ? Math.max(imageHeight,imageWidth/aspect)*(snapshot?1:1.025) :
      Math.max(imageHeight*(config.puppet ? .39 : .79)*zoom, imageWidth*(config.puppet ? .57 : .82)/aspect)
    const center=full ? imageHeight*.5 : sourceHeight*.5-imageHeight*.014
    sourceHeight/=config.zoom || 1
    sourceWidth=sourceHeight*aspect
    originY=center-sourceHeight*.5-(config.panY || 0)*sourceHeight
    panX=-(config.panX || 0)*sourceWidth
    const density = snapshot?1:Math.min(devicePixelRatio,2.5,4096/Math.max(1,bounds.width,bounds.height),Math.sqrt(5000000/Math.max(1,bounds.width*bounds.height)))
    const nextWidth=Math.max(1,Math.round(bounds.width*density))
    if(canvas.width!==nextWidth) canvas.width=nextWidth
    const nextHeight=Math.max(1,Math.round(bounds.height*density))
    if(canvas.height!==nextHeight) canvas.height=nextHeight
    gl?.viewport(0,0,canvas.width,canvas.height)
  }

  function track(event) {
    lastInput=performance.now()
    const rect = container.getBoundingClientRect()
    aim[0] = clamp(((event.clientX - rect.left)/rect.width-.5)*2.9,-1,1)
    aim[1] = clamp(((event.clientY - rect.top)/rect.height-((config.points?.[0]?.[1] || .29)*imageHeight-originY)/sourceHeight)*2.55,-1,1)
  }
  function reset() { aim[0]=0; aim[1]=0 }
  container.addEventListener('pointermove', track, listener)
  container.addEventListener('pointerdown', (event) => { clearTimeout(touchRelease); track(event) }, listener)
  container.addEventListener('pointerleave', (event) => { if(event.pointerType==='mouse') reset() }, listener)
  container.addEventListener('pointercancel', reset, listener)
  container.addEventListener('pointerup', (event) => {
    if(event.pointerType!=='mouse') touchRelease=setTimeout(reset,750)
  }, listener)
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  let demoName=null,demoStart=0,lastSpeech=-Infinity
  let preview=null,inspect=null,eyeCanvas=null,trial=null
  function draw(now) {
    if (destroyed || !gl) return
    if(!snapshot) raf = requestAnimationFrame(draw)
    if (!portrait) return
    const dt = Math.min(.08,(now-lastDraw)/1000)
    lastDraw = now
    const blend = 1-Math.exp(-dt*11)
    const elapsed = now-began
    const pose=container.classList.contains("rigging")?[0,0,0,0,0,0,0]:acting.sample(config,now,dt)
    const rigging=container.classList.contains('rigging')
    const moves=!snapshot && config.follow!==false && (!rigging || trial?.live) && !container.classList.contains('fitting')
    const strength=(config.motion ?? .85)*(reduced.matches?.4:1)
    if(now>nextGlance) {
      idleX=(Math.random()-.5)*.23
      idleY=(Math.random()-.5)*.15
      nextGlance=now+700+Math.random()*2100
    }
    const drift=moves && !reduced.matches && now-lastInput>1400
    for(let i=0;i<2;i++) {
      const goal=trial?.gaze?.[i] ?? (moves?aim[i]+(drift?(i?idleY:idleX):0):0)+(rigging?0:pose[i+4])
      gaze[i]+=(clamp(goal,-1,1)-gaze[i])*(1-Math.exp(-dt*22))
    }
    headX+=(gaze[0]*strength-headX)*(1-Math.exp(-dt*5.5))
    headY+=(gaze[1]*strength-headY)*(1-Math.exp(-dt*4.9))
    const seconds=(now-demoStart)/1000
    const lipDemo=demoName==='Lips' && !rigging && !level && now-lastSpeech>500
    const syllable=lipDemo?Math.max(0,Math.sin(seconds*12.6))*(.55+.23*Math.sin(seconds*7)):0
    const target=lipDemo?syllable:config.lips===false?0:clamp(level*(config.lipStrength??1)+Math.max(0,pose[1]-.7)*.84+Math.max(0,pose[3]+pose[0]-1.5)*.9)
    open+=(target-open)*(1-Math.exp(-dt*(target>open?26:18)))
    rounded+=((lipDemo?Math.max(0,Math.sin(seconds*5)):roundTarget)-rounded)*blend
    wide+=((lipDemo?Math.max(0,-Math.sin(seconds*5)):wideTarget)-wide)*blend
    if(elapsed>=nextBlink) {
      if(!demoName && config.blink!==false && (!rigging || trial?.live) && now-forcedBlink>450) forcedBlink=now
      nextBlink=elapsed+(2400+Math.random()*3700)*(config.blinkInterval??1)
    }
    const age=(now-forcedBlink)/(config.blinkSpeed || 1)
    const phase=age<85?age/85:1-(age-111)/154
    const t=clamp(phase)
    const blink=Math.max(t*t*(3-2*t),rigging?0:clamp(pose[3]))
    gl.uniform4f(uniforms.expression,...pose.slice(0,4))
    gl.uniform4f(uniforms.gesture,...pose.slice(4),reduced.matches?0:config.secondary??.8)
    gl.uniform3f(uniforms.lighting,config.exposure??1,config.sideLight??0,0)
    const shoulder=config.shoulder || [.5,.38]
    gl.uniform2f(uniforms.shoulders,shoulder[0]*imageWidth,shoulder[1]*imageHeight)
    const outfitEnabled = config.outfit === 'custom' && !!config.outfitImage && !poseOf(config)
    frameOutfit+=((outfitEnabled?1:0)-frameOutfit)*blend
    const points=config.points || DEFAULT_POINTS
    const color = config.outfit==='rose' ? [.22,-.035,.054] : config.outfit==='jade' ? [-.08,.2,.136] : [0,0,0]
    const fit=config.fit || {}
    const step=Math.min(.04,dt)
    velocity+=((headX-hairX)*72-velocity*10)*step
    hairX+=velocity*step
    gl.uniform1f(uniforms.hairLag,hairX-headX)
    gl.uniform4f(uniforms.dynamics,rigging || reduced.matches?0:config.hair??.92,config.wind??1,config.hairLength??7,config.breath??1)
    gl.uniform4f(uniforms.garmentFit,fit.x??.5,fit.y??.5,fit.width??1,fit.height??1)
    gl.uniform3f(uniforms.garmentPose,(fit.angle||0)*Math.PI/180,fit.opacity??1,fit.layer?1:0)
    gl.uniform1f(uniforms.panX,panX)
    gl.uniform1f(uniforms.originY,originY)
    gl.uniform2f(uniforms.viewSize,sourceWidth,sourceHeight)
    gl.uniform2fv(uniforms.look,gaze)
    gl.uniform2f(uniforms.headTurn,rigging?0:headX,rigging?0:headY)
    gl.uniform2f(uniforms.articulation,preview?.[1]??rounded,preview?.[2]??wide)
    const dx=(points[1][0]-points[0][0])*imageWidth
    const dy=(points[1][1]-points[0][1])*imageHeight
    const angle=Math.atan2(dy,dx)+(config.lipAngle??0)*Math.PI/180
    gl.uniform2fv(uniforms.hold,trial?.hold || [0,0])
    for(const [i,k] of ['L','R'].entries()) {
      const e=config.eyes?.[i] || {}
      gl.uniform4f(uniforms['fit'+k],e.width??1,e.height??1,Math.atan2(dy,dx)+(e.tilt||0)*Math.PI/180,e.lash??1)
      gl.uniform4f(uniforms['travel'+k],e.horizontal??1,e.vertical??1,e.curve??.2,e.seam??0)
    }
    gl.uniform4f(uniforms.lipFit,angle,config.lipCurve??-.085,config.lipHeight??1,config.upperLift??.24)
    gl.uniform4f(uniforms.lipShape,config.lipAsymmetry??0,config.lipShape??.78,config.teeth??.75,config.jaw??1)
    gl.uniform2f(uniforms.pixelStep,sourceWidth/canvas.width,sourceHeight/canvas.height)
    gl.uniform2f(uniforms.imageSize,imageWidth,imageHeight)
    gl.uniform1f(uniforms.precise,config.puppet?1:0)
    for(const key of ['eyeScale','mouthScale','gazeScale']) gl.uniform1f(uniforms[key],config[key]??1)
    gl.uniform1f(uniforms.blink,blink)
    gl.uniform1f(uniforms.mouth,preview?.[0]??clamp(open))
    gl.uniform1f(uniforms.time,reduced.matches || container.classList.contains('rigging') ? 0 : elapsed/1000)
    gl.uniform3fv(uniforms.tint,color)
    gl.uniform3f(uniforms.flags,0,0,outfitEnabled?1:0)
    gl.uniform3f(uniforms.artColor,config.warmth || 0,config.contrast || 1,0)
    gl.uniform1f(uniforms.outfitMix,frameOutfit)
    for(const [idx,name] of ['eyeL','eyeR','lipsAt'].entries()) gl.uniform2f(uniforms[name],points[idx][0]*imageWidth,points[idx][1]*imageHeight)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    if(eyeCanvas && trial && rigging) {
      const x=(((points[0][0]+points[1][0])/2-.5)*imageWidth-panX)/sourceWidth+.5
      const y=((points[0][1]+points[1][1])/2*imageHeight-originY)/sourceHeight
      const w=Math.max(8,Math.hypot(dx,dy)*2.12*canvas.width/sourceWidth)
      const h=w*eyeCanvas.height/eyeCanvas.width
      const ctx=eyeCanvas.getContext('2d')
      ctx.clearRect(0,0,eyeCanvas.width,eyeCanvas.height)
      ctx.drawImage(canvas,x*canvas.width-w/2,y*canvas.height-h/2,w,h,0,0,eyeCanvas.width,eyeCanvas.height)
    } else if(inspect && rigging) {
      const x=((points[2][0]-.5)*imageWidth-panX)/sourceWidth+.5
      const y=(points[2][1]*imageHeight-originY)/sourceHeight
      const width=Math.max(8,Math.hypot(dx,dy)*1.26*canvas.width/sourceWidth)
      const height=width*inspect.height/inspect.width
      const ctx=inspect.getContext('2d')
      ctx.clearRect(0,0,inspect.width,inspect.height)
      ctx.drawImage(canvas,x*canvas.width-width/2,y*canvas.height-height/2,width,height,0,0,inspect.width,inspect.height)
    }
  }
  if (gl && !snapshot) raf=requestAnimationFrame(draw)

  return {
    inspectEyes(canvas,mode) { eyeCanvas=canvas; trial=mode },
    inspectLips(canvas) { inspect=canvas },
    testShape(values) { preview=values },
    dimensions() { return [imageWidth,imageHeight] },
    snapshotPNG() {
      if(!snapshot || !gl || !portrait) throw new Error('WebGL required for PNG export.')
      draw(began)
      return canvas.toDataURL('image/png')
    },
    get animated() { return !!gl },
    async setCharacter(character) {
      const version=++imageVersion
      const urls=[portraitOf(character),poseOf(character)?null:character.outfitImage]
      const assets=await Promise.all(urls.map(url=>url ? loadImage(url) : null))
      if(destroyed || version!==imageVersion) return false
      if(character.id!==config.id) acting.reset()
      config=character
      portrait=assets[0]
      imageWidth=portrait.naturalWidth
      imageHeight=portrait.naturalHeight
      frameOutfit=config.outfit==='custom'?1:0
      applyBackground()
      container.style.setProperty('--portrait-image', `url(${JSON.stringify(portrait.src)})`)
      if(gl) assets.forEach((asset,index)=>{
        gl.activeTexture(gl.TEXTURE0+index)
        gl.bindTexture(gl.TEXTURE_2D,textures[index])
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,asset || portrait)
      })
      container.classList.toggle('still',!gl)
      resize()
      return true
    },
    update(values) { Object.assign(config,values); if(['framing','fullBody','panX','panY','zoom'].some(key=>key in values)) resize(); if('background' in values || 'bgColor' in values) applyBackground() },
    demo(name,ms){
      if(!name && !demoName) return
      demoStart=performance.now()
      demoName=name
      if(!name) {acting.reset();forcedBlink=-1000;return}
      if(name==='Blink') forcedBlink=demoStart+130
      acting.react(name==='Blink'||name==='Lips'?'Neutral':name,ms+80)
    },
    setLevel(value,round=0,spread=0) { if(value>0) lastSpeech=performance.now(); roundTarget=clamp(round); wideTarget=clamp(spread); level=Number.isFinite(value)?clamp(value):0 },
    react:acting.react,
    blink() { forcedBlink=performance.now() },
    coordinates(x,y) {
      return [(.5+((x-.5)*imageWidth-panX)/sourceWidth)*100,(y*imageHeight-originY)/sourceHeight*100]
    },
    dragScale() { return [sourceWidth/imageWidth,sourceHeight/imageHeight] },
    sourcePoint(x,y) {
      const rect=container.getBoundingClientRect()
      return [clamp((((x-rect.left)/rect.width-.5)*sourceWidth+panX+imageWidth/2)/imageWidth),clamp(((y-rect.top)/rect.height*sourceHeight+originY)/imageHeight)]
    },
    destroy() {
      acting.destroy()
      destroyed=true
      controller.abort()
      observer.disconnect()
      clearTimeout(touchRelease)
      cancelAnimationFrame(raf)
      if(gl) {
        textures.forEach(texture=>gl.deleteTexture(texture))
        gl.deleteProgram(program)
        if(snapshot) gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    },
  }
}
