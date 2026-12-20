import * as T from './vendor/three.module.min.js';
import {dice,clamp} from './valley.js';

export function sanTelmoFalls(scene){
  const rand=dice(431),stream=[],uv=[],indices=[],time={value:0};
  const colors={value:new T.Color(1,1,1)};
  for(const [z,w,speed] of [[-892,25,.68],[-852,40,.88],[-808,31,.87],[-782,10,.73]]){
    const rows=48,cols=12;
    for(let i=0;i<=rows;i++){
      const t=i/rows,bend=Math.max(0,(t-.075)/.925);
      for(let j=0;j<=cols;j++){
        const a=j/cols,side=(a-.5)*w*(1+bend*.65);
        const x=-1212+Math.min(.075,t)*434+104*speed*bend+Math.sin(a*9)*4+rand()*2;
        stream.push(x,307-318*bend*bend-1.7*Math.sin(t*8+a*3),z+side+Math.sin(t*3.7)*3);
        uv.push(a,t);
        const k=stream.length/3-1;
        if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
      }
    }
  }
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(stream,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const water=new T.ShaderMaterial({
    uniforms:{t:time,tone:colors},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;varying float dist;
      void main(){p=uv;vec4 mv=modelViewMatrix*vec4(position,1.);
        dist=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec2 p;varying float dist;
      uniform float t;uniform vec3 tone;
      void main(){
        float vertical=p.y-t*.15;
        float threads=sin(33.*p.x+sin(vertical*17.))*.23+sin(81.*p.x+vertical*4.)*.18;
        float drops=.16*cos(vertical*87.+p.x*42.)+.125*sin(vertical*124.+sin(p.x*19.)*2.);
        float white=clamp(.54+threads+drops+.46*p.y,0.,1.);
        float a=smoothstep(.0,.094,min(p.x,1.-p.x))*(.75+threads);
        vec3 col=mix(vec3(.16,.6,.74),vec3(.96,.998,1.),white)*tone;
        gl_FragColor=vec4(col,a*(1.-smoothstep(2650.,6200.,dist)));
      }`});
  const falls=new T.Mesh(g,water);scene.add(falls);
  const mist=[];
  const cv=document.createElement('canvas');cv.width=cv.height=96;
  const ctx=cv.getContext('2d'),fog=ctx.createRadialGradient(48,48,0,48,48,48);
  fog.addColorStop(0,'#ffffffdf');fog.addColorStop(.45,'#e9ffff99');fog.addColorStop(1,'#bceaff00');
  ctx.fillStyle=fog;ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(cv);
  for(let i=0;i<44;i++){
    const puff=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}));
    const size=36+rand()*96;
    puff.scale.set(size,size*.63,1);scene.add(puff);
    mist.push({puff,t:rand(),x:-1117+rand()*70,z:-964+rand()*224});
  }
  const circle=new T.Mesh(new T.RingGeometry(52,55,64),new T.MeshBasicMaterial({
    color:0xa8ffff,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false}));
  circle.rotation.x=-Math.PI/2;circle.position.set(-1097,.2,-842);scene.add(circle);
  return s=>{
    const t=s.time+(s.idle||0);time.value=t;
    colors.value.setRGB(...(s.job.sky===3?[.28,.46,.73]:s.job.sky===2?[1,.82,.71]:[1,1,1]));
    for(const m of mist){
      const f=(m.t+t*.21)%1;
      m.puff.position.set(m.x+f*24,5+f*f*57,m.z+Math.sin(f*6+m.x)*8);
      m.puff.material.opacity=.59*(1-f);m.puff.material.color.copy(colors.value);
    }
    const r=t*.51%1;
    circle.scale.set(.54+r*.97,1.62+r,1);circle.material.opacity=(1-r)*.48;
  };
}
