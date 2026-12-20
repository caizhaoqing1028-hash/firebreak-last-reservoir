import * as T from './vendor/three.module.min.js';
import {terrain,clamp,dice} from './valley.js';

const cloudsGLSL=`
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){
  return noise(p)*.52+noise(p*2.1)*.26+noise(p*4.3)*.133+noise(p*8.8)*.067+noise(p*17.)*.034;
}
uniform float time;
uniform float dusk;
uniform float storm;
uniform float night;
uniform vec4 craft;
varying vec3 wp;
varying vec2 tex;
const vec3 sunDir=vec3(-.493,.303,-.816);
vec3 horizon(){return mix(vec3(.97,.86,.69),vec3(1.,.55,.29),dusk);}
`;
const vertexShader=`
varying vec3 wp;
varying vec2 tex;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz; tex=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const skyShader=cloudsGLSL+`
void main(){
 vec3 dir=normalize(wp-cameraPosition);
 float h=max(.001,dir.y),sun=max(0.,dot(dir,sunDir));
 vec3 zenith=mix(vec3(.025,.263,.59),vec3(.205,.139,.416),dusk);
 vec3 sky=mix(horizon(),mix(vec3(.34,.71,.94),vec3(.94,.48,.46),dusk),smoothstep(.0,.21,h));
 sky=mix(sky,zenith,smoothstep(.12,.59,h));
 sky=mix(sky,vec3(.19,.4,.59),storm*.49);
 vec2 p=dir.xz/(h+.025)*1.82+vec2(.004*time,2.);
 float n=fb(p);
 float cloud=smoothstep(.48-storm*.11,.62,n)*smoothstep(.02,.19,h);
 vec3 col=mix(vec3(.62,.71,.83),vec3(1.,.985,.908),clamp(1.24-4.*(n-.52),0.,1.));
 col*=mix(vec3(1.),vec3(1.,.7,.51),dusk);
 sky=mix(sky,col,cloud*.99);
 sky+=vec3(1.,.74,.38)*(.25*pow(sun,15.)+.37*pow(sun,115.)+.86*smoothstep(.998,.999,sun));
 float stars=step(.996,hash(floor(dir.zy*542.)))*smoothstep(.04,.27,dir.y);
 vec3 twilight=mix(vec3(.88,.45,.33),vec3(.091,.157,.315),smoothstep(-.04,.17,h));
 twilight=mix(twilight,vec3(.018,.054,.133),smoothstep(.08,.56,h));
 float moon=distance(dir,normalize(vec3(-1.,.205,-.365)));
 twilight+=vec3(.85,.95,1.)*(.84*(1.-smoothstep(.04,.043,moon))+.13*exp(-10.*moon)+stars*.72);
 twilight=mix(twilight,vec3(.19,.23,.41),cloud*.68);
 gl_FragColor=vec4(mix(sky,twilight,night),1.);
}`;
const waterShader=cloudsGLSL+`
uniform sampler2D bathymetry;
uniform sampler2D reflection;
uniform mat4 viewMirror;
void main(){
  vec2 p=wp.xz;
  float depth=texture2D(bathymetry,tex).r;
  vec3 ray=normalize(wp-cameraPosition);
  float range=length(wp-cameraPosition);
  vec2 uv=p*vec2(.12,.48);
  float n=noise(uv+time*.53)*.57+noise(uv*2.-time)*.31+.12*noise(uv*4.+time*.7);
  float swell=noise(p*.031+time*.15);
  vec3 N=normalize(vec3(n-.5,3.8,swell*.31+n-.62));
  vec3 mirror=reflect(ray,N);
  float sun=max(dot(sunDir,mirror),0.);
  float fresnel=pow(1.-max(-ray.y,0.),3.);
  vec3 water=mix(vec3(.09,.86,.75),vec3(.005,.315,.439),smoothstep(.0,.71,depth));
  water+=vec3(.026,.081,.105)*(swell+n-.9);
  vec3 glow=mix(vec3(.35,.69,.79),vec3(.95,.47,.28),dusk);
  water=mix(water,glow,clamp(fresnel*.6+.14*n,0.,1.));
  vec4 r=viewMirror*vec4(wp,1.);
  vec2 ru=r.xy/r.w*.5+.5;
  float inView=smoothstep(.0,.08,min(min(ru.x,ru.y),min(1.-ru.x,1.-ru.y)));
  vec2 ripples=vec2(.013*(swell-.5),.045*(n-.5)+.009*sin(uv.y+time));
  vec3 bounce=texture2D(reflection,ru+ripples).rgb;
  water=mix(water,bounce*vec3(.68,.94,1.04),(.21+.54*fresnel)*inView);
  water+=vec3(1.,.87,.63)*min(.82,pow(sun,320.)*1.14+.075*pow(sun,6.));
  water+=vec3(.95,1.,1.)*(smoothstep(.82,.91,n)*.53+.68*(1.-smoothstep(.01,.035+.067*n,depth)));
  water=mix(water,horizon(),smoothstep(1150.,6600.,range)*.76);
  float moonbeam=pow(max(0.,dot(mirror,normalize(vec3(-1.,.205,-.365)))),120.);
  vec3 dark=water*vec3(.24,.33,.45)+vec3(.41,.55,.8)*moonbeam;
  vec2 q=p-craft.xy;
  float ca=cos(craft.z),sa=sin(craft.z);
  vec2 local=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca);
  float d=abs(abs(local.x)-(2.5+local.y*.34)+n*1.8);
  float wake=(1.-smoothstep(.4,3.,d))*smoothstep(0.,7.,local.y)*(1.-smoothstep(20.,97.,local.y));
  float hull=length(local/vec2(3.6,9.3));
  float wing=length((local-vec2(0.,-1.65))/vec2(15.,2.84));
  float shadow=1.-smoothstep(.68,1.2,min(hull,wing));
  vec3 lake=mix(water,dark,night);
  lake*=1.-shadow*.54*(1.-smoothstep(1.,18.,craft.w));
  lake+=wake*vec3(.68,.81,.84)*(.45+.55*n)*(1.-smoothstep(1.,6.,craft.w));
  gl_FragColor=vec4(lake,1.);
}`;
export function atmosphere(scene){
  const data=new Uint8Array(512*512);
  for(let z=0;z<512;z++)for(let x=0;x<512;x++)data[x+z*512]=clamp(-terrain((x/512-.5)*3700,(.5-z/512)*6600)/67)*255;
  const depth=new T.DataTexture(data,512,512,T.RedFormat);
  depth.magFilter=depth.minFilter=T.LinearFilter;depth.needsUpdate=true;
  const uniforms={time:{value:0},dusk:{value:0},storm:{value:0},night:{value:0},bathymetry:{value:depth}};
  uniforms.craft={value:new T.Vector4()};
  const lakeView=new T.WebGLRenderTarget(608,352,{depthBuffer:true});
  const mirrorCamera=new T.PerspectiveCamera(),axes=new T.Vector3(),up=new T.Vector3();
  const waterline=new T.Plane(new T.Vector3(0,1,0),-.17);
  uniforms.reflection={value:lakeView.texture};
  uniforms.viewMirror={value:new T.Matrix4()};
  const sky=new T.Mesh(new T.SphereGeometry(12500,32,18),new T.ShaderMaterial({vertexShader,fragmentShader:skyShader,
    side:T.BackSide,uniforms,depthWrite:false}));
  const water=new T.Mesh(new T.PlaneGeometry(3700,6600).rotateX(-Math.PI/2),new T.ShaderMaterial({vertexShader,fragmentShader:waterShader,uniforms}));
  scene.add(sky,water);
  const sun=new T.DirectionalLight(0xfff0cd,2.28),fill=new T.HemisphereLight(0xfffaff,0xb5c5c5,1.65);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-118,right:118,top:118,bottom:-118,near:2,far:800});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.078;
  scene.add(sun,fill,sun.target);
  const flameLight=new T.PointLight(0xff670f,0,245,1.46);
  const rescueLight=new T.PointLight(0xffe8b4,0,60,1.46);
  scene.add(flameLight,rescueLight);
  scene.fog=new T.FogExp2(0xffe6d4,.00025);
  const rand=dice(945),puffs=[];
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;
  const g=cv.getContext('2d');
  for(let i=0;i<170;i++){
    const x=32+rand()*192,y=79-Math.sin((x-32)/192*Math.PI)*rand()*40;
    const r=6+rand()*23,t=g.createRadialGradient(x,y,0,x,y,r);
    t.addColorStop(0,'rgba(255,255,255,.75)');t.addColorStop(.72,'rgba(255,255,255,.35)');t.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=t;g.fillRect(x-r,y-r,r*2,r*2);
  }
  const map=new T.CanvasTexture(cv);
  for(let i=0;i<74;i++){
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xfff6e9,transparent:true,opacity:.64,depthWrite:false}));
    const x=rand()*9200-4600,z=rand()*9000-4500,w=350+rand()*1900;
    sprite.position.set(x,480+rand()*1190,z);sprite.scale.set(w,w*(.16+rand()*.22),1);
    scene.add(sprite);puffs.push([sprite,x]);
  }
  return function weather(s,camera,renderer){
    sky.position.copy(camera.position);
    const p=s.plane,dusk=s.job.sky===2,storm=s.job.sky===1,night=s.job.sky===3;
    uniforms.craft.value.set(p.x,p.z,p.heading,p.y);
    sun.target.position.set(p.x,Math.max(20,p.y-38),p.z);
    sun.position.copy(sun.target.position).add(new T.Vector3(-257,dusk?139:255,-296));
    sun.color.set(night?0x88adff:dusk?0xffaf71:0xffe2ac);
    sun.intensity=night?1.16:storm?2.2:2.72;
    fill.color.set(night?0x85aaff:dusk?0xe4daff:0xe0f3ff);
    fill.intensity=night?.83:1.65;
    uniforms.night.value=+night;
    const hot=s.cells.filter(f=>f.fire>0).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if(hot)flameLight.position.set(hot.x,hot.y+32,hot.z);
    flameLight.intensity=hot?(night?3980:1940)*hot.fire*(1+.095*Math.sin(18*s.time)):0;
    rescueLight.position.set(p.x+8,p.y+13,p.z+11);rescueLight.intensity=night?186:0;
    uniforms.time.value=s.time+(s.idle||0);uniforms.dusk.value=+dusk;uniforms.storm.value=+storm;
    scene.fog.color.set(night?0x443e71:dusk?0xffb071:storm?0xa6c7da:0xa9d3ee);
    scene.fog.density=(storm?.000285:.000241)+.00062*clamp((p.y-421)/380)*clamp((1280-p.y)/430);
    for(const [puff,x] of puffs){
      puff.position.x=x+s.job.wind[0]*s.time*.38;
      puff.material.color.set(night?0x425782:dusk?0xffb993:storm?0xbacbda:0xfff9e7);
    }
    // Reflect the live camera in the reservoir plane. Sample with ripples on the main pass.
    mirrorCamera.copy(camera);
    mirrorCamera.position.y=-camera.position.y;
    camera.getWorldDirection(axes);axes.y=-axes.y;
    up.set(0,1,0).applyQuaternion(camera.quaternion);up.y=-up.y;
    mirrorCamera.up.copy(up);mirrorCamera.lookAt(axes.add(mirrorCamera.position));
    mirrorCamera.updateMatrixWorld();
    uniforms.viewMirror.value.multiplyMatrices(mirrorCamera.projectionMatrix,mirrorCamera.matrixWorldInverse);
    water.visible=false;
    const old=renderer.getRenderTarget(),planes=renderer.clippingPlanes;
    renderer.setRenderTarget(lakeView);
    renderer.clippingPlanes=[waterline];
    renderer.shadowMap.autoUpdate=false;
    renderer.render(scene,mirrorCamera);
    renderer.clippingPlanes=planes;
    renderer.shadowMap.autoUpdate=true;
    renderer.setRenderTarget(old);water.visible=true;
  };
}
