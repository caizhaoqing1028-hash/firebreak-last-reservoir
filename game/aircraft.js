import * as T from './vendor/three.module.min.js';
import {part,block,rod,airfoil,pressureHull,undercarriage,propeller,gold,red,navy,cream,iron,teal} from './airframe-kit.js';
import {canopy,radial,rigging,releaseDoors} from './aircraft-fittings.js';

// Loft elliptical stations along the fuselage, span, or vertical fin.
function loft(parent,axis,frames,color,steps=24){
  const vertices=[],faces=[];
  frames.forEach(([length,half,height,u,v],i)=>{
    for(let j=0;j<steps;j++){
      const a=j*Math.PI*2/steps,x=u+Math.cos(a)*half,y=v+Math.sin(a)*height;
      vertices.push(...(axis==='z'?[x,y,length]:axis==='x'?[length,y,x]:[y,length,x]));
      const k=i*steps+j,b=i*steps+(j+1)%steps;
      if(i)faces.push(k-steps,b-steps,k,k,b-steps,b);
    }
  });
  const end=(frames.length-1)*steps;
  for(let k=1;k<steps-1;k++)faces.push(0,k+1,k,end,end+k,end+k+1);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  return part(parent,geometry,color);
}
function marking(root,label,w,h,x,y,z,ry=0,vertical=false,paint='#142734'){
  const cv=document.createElement('canvas');cv.width=512;cv.height=160;
  const g=cv.getContext('2d');g.textAlign='center';g.fillStyle=paint;g.font='1000 144px Arial Black, Arial';
  g.fillText(label,256,132,502);
  const map=new T.CanvasTexture(cv);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const decal=part(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
  decal.rotation.set(vertical?0:-Math.PI/2,ry,0,'YXZ');decal.castShadow=false;
}
function laminate(root){
  const positions=[],normals=[],colors=[];
  root.updateMatrixWorld(true);
  for(const mesh of [...root.children]){
    if(!mesh.isMesh||mesh.material.map)continue;
    const geometry=(mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()).applyMatrix4(mesh.matrix);
    positions.push(...geometry.attributes.position.array);
    normals.push(...geometry.attributes.normal.array);
    for(let i=0;i<geometry.attributes.position.count;i++)colors.push(...mesh.material.color);
    root.remove(mesh);geometry.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  const skin=new T.BufferGeometry();
  for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors}))
    skin.setAttribute(key,new T.Float32BufferAttribute(data,3));
  part(root,skin,new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.39,side:T.DoubleSide}));
}
export function buildTanker(scene){
  const body=new T.Group(),skin=new T.Group(),rotors=[],gear=[],ailerons=[],rudders=[],flaps=[];
  scene.add(body);body.add(skin);
  const hull=[[-10,.16,.2,0,.18],[-9.6,.85,.7,0,.07],[-8.4,1.35,1.23,0,.01],
    [-6.6,1.58,1.56,0,.04],[-4.6,1.71,1.84,0,.07],[-2,1.74,1.88,0,.06],
    [1,1.69,1.8,0,.1],[3,1.49,1.47,0,.32],[5,1.21,1.13,0,.65],[8,.73,.71,0,1.25],
    [10,.43,.48,0,1.52],[11.35,.07,.08,0,1.71]];
  pressureHull(skin,hull,false);
  loft(skin,'z',[[-9.6,.12,.07,0,-.4],[-7.6,1.4,.59,0,-.98],[-4,1.73,.72,0,-1.15],
    [1,1.69,.74,0,-1.12],[1.15,1.35,.41,0,-.91],[6,.6,.2,0,-.08],[8,.2,.09,0,.55]],navy);
  canopy(skin,body,false);
  const doors=releaseDoors(body,false);
  rod(skin,navy,[0,.18,-10.02],[0,.18,-9.97],.171);
  for(let i=0;i<2;i++){
    const d=i*2-1;
    rigging(skin,d,false);
    for(const [a,b] of [[3,5],[5,8],[8,10]]){
      const pick=z=>hull.find(t=>t[0]===z);
      const [,,ha,,ya]=pick(a),[,,hb,,yb]=pick(b);
      for(const [c,dy,r] of [[cream,0,.16],[red,-.17,.095]]){
        rod(skin,c,[d*(pick(a)[1]-.09),ya+ha*.2+dy,a],[d*(pick(b)[1]-.09),yb+hb*.2+dy,b],r);
      }
    }
    for(let k=0;k<6;k++){
      const z=-4.2+k*1.37;
      const window=block(skin,navy,d*(1.659-.021*Math.abs(z+1)),.61,z,.13,.58,.81);
      window.rotation.z=d*.29;
    }
    airfoil(skin,d,false);
    for(const x of [2.4,5.1,7.1,10.2,11.7]){
      block(skin,iron,x*d,2+x*.037,.765,.15,.18,1.13);
    }
    const control=loft(body,'x',[[d*6.57,.42,.093,.02,0],[d*11.8,.37,.09,0,.16],[d*13,.25,.062,-.09,.201]],red);
    control.position.set(0,2.28,1.01);
    ailerons.push(control);
    const flap=block(body,cream,d*4.05,2.14,1,4.67,.16,.64);
    flaps.push(flap);
    const x=d*4.49;
    loft(skin,'z',[[-4.86,.81,.8,x,2],[-4.52,.99,.98,x,2],[-2.32,1.02,1.01,x,2],
       [-.5,.84,.8,x,2],[1,.45,.48,x,2],[1.8,.1,.12,x,2]],red);
    for(const [za,zb,r,c] of [[-4.95,-4.7,.91,navy],[-4.7,-4.45,1.01,cream],[-3,-2.83,1.04,iron],[-2.75,-1.96,1.03,gold]])
      rod(skin,c,[x,2,za],[x,2,zb],r);
    for(let k=0;k<5;k++)block(skin,navy,x,2.98,-2.99+k*.19,.79,.085,.068);
    for(let k=0;k<7;k++){
      const y=2+Math.cos(k*.43-1.26)*.91,ex=x+Math.sin(k*.43-1.26)*.91;
      const slit=block(skin,iron,ex,y,-1.42,.235,.12,.6);
      slit.rotation.z=1.26-k*.43;
    }
    rod(skin,cream,[x,2,.11],[x,2,.25],.76);
    rod(skin,navy,[x,2,1.12],[x,2,1.36],.39);
    rod(skin,iron,[d*1.29,-.51,.2],[d*6.91,2.05,-.71],.083);
    radial(skin,x,2,-4.973,.994,d);
    rotors.push(propeller(body,x,2,-5.08,2.27,4));
    loft(skin,'z',[[-5.97,.04,.04,x,2],[-5.69,.26,.26,x,2],[-5.01,.41,.41,x,2]],cream);
    const fx=d*11.83;
    for(const k of [-1,1])rod(skin,iron,[fx-d*.32,2.55,-.8+k*.94],[fx,-.43,-.79+k*.57],.095);
    loft(skin,'z',[[-3.18,.07,.08,fx,-.2],[-2.27,.47,.4,fx,-.46],[.29,.49,.41,fx,-.53],[1.69,.12,.12,fx,-.39]],gold);
    rod(skin,navy,[fx,-.65,-2.23],[fx,-.71,.53],.33);
    const tail=(s,w,y)=>[d*s,w,.145,8.4+s*.17,y];
    loft(skin,'x',[tail(0,1.46,1.88),tail(3.54,1.04,2.12),tail(5.45,.74,2.26)],gold);
    loft(skin,'x',[tail(5.45,.74,2.26),tail(6.05,.48,2.31)],red);
    const finX=d*3.94;
    const fin=(y,w,z)=>[y,w,.146,z,finX];
    loft(skin,'y',[fin(1.12,.8,9.22),fin(2,1.28,8.88),fin(4.22,.93,9.42)],red);
    loft(skin,'y',[fin(4.22,.93,9.42),fin(4.72,.87,9.52)],cream);
    loft(skin,'y',[fin(4.72,.87,9.52),fin(5.52,.66,9.73)],red);
    loft(skin,'y',[fin(5.52,.66,9.73),fin(5.78,.54,9.78)],navy);
    for(const side of [-1,1])marking(skin,'07',1.57,1.28,finX+side*.152,3.38,9.21,side*Math.PI/2,true,'#fff0bb');
    for(const z of [8.22,9.88]){
      rod(skin,navy,[0,2.015,z],[3.74*d,2.24,z+.25],.027);
    }
    for(const z of [2.21,2.76,3.31,3.86]){
      const fin=block(skin,navy,d*.52,1.98-.146*(z-1.1),z,.26,.05,.18);
      fin.rotation.x=.17;
    }
    const rudder=block(body,red,finX,3.52,10.29,.17,3.85,.56);
    rudder.rotation.x=.074;rudders.push(rudder);
    gear.push(undercarriage(body,d*1.48,-.49,.49,d,.58));
    const light=part(body,new T.SphereGeometry(.145,10,6),new T.MeshBasicMaterial({color:i?0x39ffbc:0xff2727}),14.26*d,2.57,-.68);
    light.castShadow=false;
  }
  const nose=undercarriage(body,0,-1.21,-6.84,0,.391);
  const elevator=block(body,cream,0,2.07,10.24,7.65,.13,.67);
  rod(skin,navy,[0,1.79,2.64],[0,3.11,3.1],.05);
  block(skin,red,0,1.94,6.94,.75,.15,.7);
  loft(skin,'z',[[4.6,1.29,1.22,0,.59],[4.82,1.27,1.2,0,.62]],cream);
  loft(skin,'z',[[4.83,1.27,1.19,0,.62],[5.35,1.185,1.115,0,.726]],red);
  loft(skin,'z',[[5.36,1.18,1.11,0,.73],[5.59,1.15,1.08,0,.775]],cream);
  const beacon=part(body,new T.SphereGeometry(.165,10,7),new T.MeshBasicMaterial({color:0xff3623}),0,2.18,6.96);
  laminate(skin);
  return {body,update(s){
    const p=s.plane;
    body.position.set(p.x,p.y,p.z);
    body.rotation.set(p.pitch,-p.heading,-p.bank,'YXZ');
    doors(s);elevator.rotation.x=p.elevator*.44;
    for(let i=0;i<2;i++){
      const d=i*2-1;
      rotors[i](d*((s.propAngle||0)+(s.idle||0)*17),p.rpm);
      ailerons[i].rotation.x=d*p.aileron*.48;
      flaps[i].rotation.x=(p.gear+(p.brake?.75:0))*.39;
      rudders[i].rotation.y=p.slip*3;
      gear[i].rotation.z=-d*(1-p.gear)*1.87;
      gear[i].visible=p.gear>.05;
    }
    beacon.visible=(s.time+(s.idle||0))%1.3<.25;
    nose.rotation.x=(1-p.gear)*1.82;
    nose.visible=p.gear>.05;
  }};
}

// A shorter, float-equipped single with a broad rudder and a raised tailplane.
export function buildKite(scene){
  const body=new T.Group(),shell=new T.Group(),gear=[],controls=[],flaps=[];
  scene.add(body);body.add(shell);
  pressureHull(shell,[[-6.85,.68,.68,0,.06],[-6.4,.97,.96,0,.08],[-5.5,1.08,1.12,0,.06],
    [-3,1.28,1.23,0,.11],[-.2,1.24,1.38,0,.06],[1.4,1.09,1.2,0,.091],[3.8,.71,.84,0,.46],
    [6.5,.4,.48,0,.94],[8.2,.12,.22,0,1.29]],true);
  rod(shell,teal,[0,0,-6.92],[0,0,-6.19],1.03,1.09);
  rod(shell,iron,[0,0,-6.97],[0,0,-6.91],.91);
  rod(shell,navy,[0,0,-7.03],[0,0,-6.97],.84);
  radial(shell,0,0,-7.039,.971,0);
  loft(shell,'z',[[-7.96,.05,.05,0,0],[-7.74,.28,.28,0,0],[-7.2,.45,.45,0,0]],red);
  const spinner=propeller(body,0,0,-7.25,2.32,3);
  canopy(shell,body,true);
  const doors=releaseDoors(body,true);
  for(const d of [-1,1]){
    airfoil(shell,d,true);
    rigging(shell,d,true);
    for(let k=0;k<3;k++)block(shell,navy,d*(1.25-.022*k),.52,-1.67+k*.95,.12,.52,.74).rotation.z=d*.25;
    rod(shell,navy,[d*1.09,-.6,.03],[d*6.44,1.62,-1.85],.079);
    rod(shell,navy,[d*1.11,-.59,.28],[d*6.47,1.64,-.25],.077);
    const fin=loft(body,'x',[[d*4.56,.34,.084,0,0],[d*9.93,.21,.059,0,.27]],teal);
    fin.position.set(0,1.59,.66);controls.push(fin);
    const flap=block(body,red,2.92*d,1.49,.53,3.2,.12,.45);flaps.push(flap);
    const x=d*2.41;
    for(const z of [-3.22,.72]){
      rod(shell,iron,[d*.77,-.44,z],[x,-1.49,z],.094);
      rod(shell,teal,[x,-1.53,z],[6.16*d,1.52,-1.49],.067);
    }
    loft(shell,'z',[[-6.4,.041,.1,x,-1.19],[-5.71,.37,.42,x,-1.51],[-3.48,.59,.54,x,-1.76],
      [-.28,.64,.54,x,-1.76],[1.45,.52,.43,x,-1.72],[3.02,.17,.18,x,-1.59]],teal);
    rod(shell,cream,[x,-1.78,-4.17],[x,-1.78,-3.62],.616);
    rod(shell,red,[x,-1.78,-3.55],[x,-1.78,-3.25],.616);
    rod(shell,navy,[x,-2,-3.71],[x,-2,.65],.281);
    gear.push(undercarriage(body,x,-1.7,-.04,d,.42));
    loft(shell,'x',[[0,1.14,.13,6.46,1.36],[d*3.61,.85,.11,6.87,1.53],[4.64*d,.57,.08,7.17,1.59]],teal);
    loft(shell,'x',[[4.64*d,.57,.08,7.17,1.59],[4.95*d,.39,.069,7.24,1.61]],red);
    const light=part(body,new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial({color:d===1?0x51ffc8:0xff3721}),d*10.66,1.92,-.67);
    light.castShadow=false;
  }
  const nose=undercarriage(body,0,-1,-4.47,0,.369);
  loft(shell,'y',[[.88,1.74,.18,6.21,0],[1.8,1.46,.19,6.58,0],[4.26,.87,.13,7.3,0]],teal);
  loft(shell,'y',[[4.26,.87,.13,7.3,0],[4.64,.73,.116,7.4,0]],cream);
  loft(shell,'y',[[4.64,.73,.116,7.4,0],[5,.61,.106,7.47,0]],red);
  const rudder=loft(body,'y',[[1.22,.53,.1,0,0],[4.96,.18,.091,.1,0]],red);
  rudder.position.z=8.25;
  for(const d of [-1,1])marking(shell,'12',1.97,1.65,d*.182,3.11,7.01,d*Math.PI/2,true,'#ffefd2');
  const elevator=block(body,cream,0,1.47,7.88,7.7,.125,.62);
  rod(shell,iron,[0,1.21,1.16],[0,2.58,1.52],.042);
  laminate(shell);
  return {body,update(s){
    const p=s.plane;
    body.position.set(p.x,p.y,p.z);body.rotation.set(p.pitch,-p.heading,-p.bank,'YXZ');
    doors(s);spinner((s.propAngle||0)+(s.idle||0)*17,p.rpm);
    for(let i=0;i<2;i++){
      controls[i].rotation.x=(2*i-1)*p.aileron*.51;
      flaps[i].rotation.x=(p.gear+(p.brake?.68:0))*.46;
      gear[i].rotation.z=(1-2*i)*(1-p.gear)*1.59;
      gear[i].visible=p.gear>.13;
    }
    rudder.rotation.y=p.slip*3.4;elevator.rotation.x=p.elevator*.53;
    nose.rotation.x=(1-p.gear)*1.54;nose.visible=p.gear>.12;
  }};
}
