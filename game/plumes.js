import * as T from './vendor/three.module.min.js';
import {clamp,dice,lerp,surface} from './valley.js';

// A single depth-sorted batch of camera-facing quads for smoke, spray and sparks.
function volume(scene){
  const size=2700,geo=new T.InstancedBufferGeometry();
  const quad=new T.PlaneGeometry(1,1);
  geo.index=quad.index;geo.attributes.position=quad.attributes.position;geo.attributes.uv=quad.attributes.uv;
  const xyz=new T.InstancedBufferAttribute(new Float32Array(size*3),3);
  const dim=new T.InstancedBufferAttribute(new Float32Array(size*4),4);
  const tint=new T.InstancedBufferAttribute(new Float32Array(size*4),4);
  geo.setAttribute('offset',xyz);geo.setAttribute('shape',dim);geo.setAttribute('tint',tint);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`
    attribute vec3 offset;
    attribute vec4 shape;
    attribute vec4 tint;
    varying vec4 ink;
    varying vec2 coord;
    varying float kind;
    void main(){
      ink=tint; coord=uv*2.-1.;kind=shape.w;
      vec4 mv=viewMatrix*vec4(offset,1.);
      float c=cos(shape.z),s=sin(shape.z);
      mv.xy+=mat2(c,s,-s,c)*(position.xy*shape.xy);
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader:`
    varying vec4 ink;
    varying vec2 coord;
    varying float kind;
    void main(){
      vec2 p=coord;
      float r=length(p);
      float falloff=1.-smoothstep(.14,1.,r);
      vec3 c=ink.rgb;
      if(kind<.5){
        float a=atan(p.y,p.x);
        float d=r+.052*sin(a*7.+1.7)+.035*cos(a*11.)+.05*sin(5.*a);
        falloff=1.-smoothstep(.56,1.,d);
        c*=.91+.22*p.y-.13*p.x;
      }else if(kind<1.5){
        p.x=p.x*(1.1+p.y*.76)+.15*sin(7.*p.y)+.056*cos(11.*p.y+3.*p.x);
        float d=length(p);
        falloff=1.-smoothstep(.69,.93,d);
        c=mix(c,vec3(1.,.99,.62),1.-smoothstep(.26,.76,d+.46*p.y));
      }else if(kind<2.5){falloff=pow(max(0.,1.-r),1.7);}
      gl_FragColor=vec4(c,ink.a*falloff);
    }`});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
  const pool=Array.from({length:size},()=>({})),order=[];let count=0;
  function puff(x,y,z,w,h,color,alpha,rotation=0,style=0){
    if(count>=size||alpha<=.003)return;
    const v=pool[count++];
    v.x=x;v.y=y;v.z=z;v.w=w;v.h=h;v.color=color;v.alpha=alpha;v.rot=rotation;v.style=style;
    order.push(v);
  }
  function flush(cam){
    const m=cam.matrixWorldInverse.elements;
    for(const v of order)v.depth=m[2]*v.x+m[6]*v.y+m[10]*v.z;
    order.sort((a,b)=>a.depth-b.depth);
    for(let i=0;i<count;i++){
      const v=order[i],c=v.color;
      xyz.setXYZ(i,v.x,v.y,v.z);dim.setXYZW(i,v.w,v.h,v.rot,v.style);
      tint.setXYZW(i,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,v.alpha);
    }
    xyz.needsUpdate=dim.needsUpdate=tint.needsUpdate=true;
    geo.instanceCount=count;order.length=0;count=0;
  }
  return {puff,flush};
}
export function plumes(scene){
  const {puff,flush}=volume(scene);
  const random=dice(779),r=Array.from({length:1500},()=>random());
  return function animate(s,camera){
    const t=s.time,air=s.air,p=s.plane,fireTime=t+(s.idle||0);
    for(let i=0;i<s.cells.length;i++){
      const c=s.cells[i],f=c.fire;
      if(f<=0){
        for(let j=0;j<10;j++){
          const k=i*30+j,u=(r[k]+t*.2)%1;
          puff(c.x+(r[k+1]-.5)*36+air.x*u,c.y+u*23,c.z+(r[k+9]-.5)*35,23,16,0xd9fbff,.55*(1-u),u);
        }
        continue;
      }
      for(let j=0;j<26;j++){
        const k=i*37+j,u=(fireTime*.087+r[k])%1;
        const w=(22+u*75)*(.67+r[k+30]*.52),h=u*203;
        const hColor=u<.105?0x863729:u<.39?0x493741:u<.64?0x6f5a5e:0xbc9991;
        const ax=c.x+(r[k+1]-.48)*(34+u*66)+air.x*u*10+u*103;
        const az=c.z+(r[k+20]-.5)*53+u*air.z*5;
        const fade=clamp((Math.hypot(ax-p.x,c.y+h-p.y,az-p.z)-55)/144);
        puff(ax,c.y+h+11,az,w,w*1.16,hColor,.69*f*(1-u*u)*fade,k+u*2.9);
      }
      for(let j=0;j<24;j++){
        const k=i*29+j,u=(fireTime*.71+r[k+120])%1;
        const x=c.x+(r[k+76]-.5)*58,z=c.z+(r[k+59]-.5)*63;
        const ht=f*(16+31*r[k+85])*(1.18-u*.74);
        const base=s.train?51:surface(x,z);
        puff(x+u*air.x,base+ht*.46+u*7,z,ht*.64,ht*1.45,j%3?0xff5306:0xff950b,.99*(1-u**4),-air.x*.036+.16*Math.sin(k+5*t),1);
        if(j<10)puff(x,base+ht*.5,z,ht*2.8,ht*2.7,0xff6c03,.5,0,2);
        const v=(u*3)%1;
        puff(x+air.x*v*4,base+8+v*59,z,1.1,2.4,0xffdb49,.96-v*.7,-.5,1);
      }
    }
    const cs=Math.cos(p.heading),sn=Math.sin(p.heading);
    if(s.packets) for(let i=0;i<s.packets.length;i+=3){
      const drop=s.packets[i],u=clamp((t-drop.born)/drop.t),k=Math.round(drop.born*90)%700;
      const a=drop.start,b=1-Math.exp(-drop.t/2.2),v=(1-Math.exp(-drop.t*u/2.2))/b;
      const x=lerp(a[0],drop.x,v),y=lerp(a[1],drop.y,u*u)-5*drop.t*u*(1-u);
      const z=lerp(a[2],drop.z,v),size=(1.4+u*15)*clamp(drop.amount/6,.63,1.18);
      puff(x+(r[k]-.5)*size,y,z,size,size*1.52,drop.boost?0xff9a85:i%6?0xd5f8ff:0x89d7f5,.94,u*3+k);
      puff(x+(r[k+34]-.5)*size*2,y+size*r[k+51]*.62,z+size*.35,size*.71,size,0xfaffff,.58,r[k]);
      for(let j=0;j<3;j++){
        const d=(r[k+j+32]-.5)*size*3;
        puff(x+cs*d,y-size*r[k+j+17],z+sn*d,.18+u*.9,.63+u,0xeeffff,.72,.5);
      }
    }
    for(const d of s.impacts||[]){
      const u=(t-d.born)/5;
      puff(d.x,d.y+u*15,d.z,11+u*49,11+u*29,0xadf5ff,.63*(1-u),u*3);
    }
    if(p.water||p.agl<7&&p.speed>30&&surface(p.x,p.z)<.2){
      for(let i=0;i<160;i++){
        const u=(r[i]+t*.67)%1,d=i%2?1:-1;
        const span=d*(2+u*(10+r[i+16]*14)),back=u*66;
        puff(p.x+span*cs-sn*back,u*(1-u)*16*r[i+31],p.z+span*sn+back*cs,
          2+u*7,2+u*8,0xd3ffff,.76*(1-u),d*u);
        const fleck=d*(1.2+u*18+r[i+12]*1.8);
        puff(p.x+fleck*cs-sn*back,u*(1-u)*29*r[i+29],p.z+fleck*sn+back*cs,.22,.41,0xf3ffff,.82,d*u);
      }
    }
    if(p.damage>23||s.phase==='lost'||p.stall||p.speed>85||Math.abs(p.bank)>.43){
      for(let i=0;i<74;i++){
        const u=(r[i]+t*1.45)%1,side=i%2?1:-1,crash=s.phase==='lost';
        const dx=crash?(r[i+2]-.5)*22:p.damage>23?(p.model?0:4):side*p.spec.span*.49*Math.cos(p.bank),back=u*45;
        const size=crash?14+u*17:p.damage>23?2+u*4:.32+u*1.4;
        puff(p.x+dx*cs-back*sn,p.y+2+u*(crash?41:1)-dx*Math.sin(p.bank),p.z+sn*dx+cs*back,
          size,size,crash?(i%2?0xff7122:0x463933):p.damage>23?0x514855:0xfdffff,(1-u)*(crash?1:.32),u*6);
      }
    }
    flush(camera);
  };
}
