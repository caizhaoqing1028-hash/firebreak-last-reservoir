import * as T from './vendor/three.module.min.js';
import {clamp,dice,terrain,noise,runway,surface,landmark} from './valley.js';
import {meadowMaterial,meadowEdges} from './meadow.js';
import {woodland} from './woodland.js';

const C=c=>new T.Color(c);
const rng=dice(218);
const range=(lo,hi)=>lo+rng()*(hi-lo);
const pal=colors=>colors[Math.floor(rng()*colors.length)];
function groundMesh(scene){
  const half=223;
  const coord=i=>Math.sign(i)*(Math.abs(i)*14+Math.pow(Math.max(0,Math.abs(i)-154),2)*.94);
  const positions=[],indices=[],colors=[],uv=[],side=half*2+1;
  for(let j=-half;j<=half;j++){
    for(let i=-half;i<=half;i++){
      const x=coord(i),z=coord(j),y=terrain(x,z);
      const slope=Math.hypot(terrain(x+12,z)-y,terrain(x,z+12)-y)/12;
      const crag=noise(x/119,z/131)*.29+noise(x/31,z/33)*.13;
      const stone=clamp((slope-.45+crag)*2.25+clamp((y-215)/330));
      const shade=clamp(.47+noise(x/332,z/235)*.61+noise(x/64,z/64)*.22);
      const base=C(0x265740).lerp(C(0xd6c65b),shade);
      const rock=C(0x1c3249).lerp(C(0xaa7355),clamp(.44+crag+.19*Math.sin(y*.072+x*.024)));
      base.lerp(rock,stone).lerp(C(0xfff4d8),clamp((y-548)/114+crag*2.4+.46-slope*.74));
      base.multiplyScalar(1-.26*clamp(noise(x/356,z/472)*2.5));
      if(y<9)base.lerp(C(0xffdfa3),clamp(1-y/10));
      if(y>24&&slope>.62){
        const bands=.49+.32*Math.sin((y+noise(x/168,z/230)*14)*.15)+.17*noise(x/75,z/57);
        const face=C(0x293645).lerp(C(0xa38367),clamp(bands));
        base.lerp(face,clamp(slope-.62)*clamp(1-(y-462)/173)*.67);
      }
      base.multiplyScalar(.9+.11*noise(x/160,z/90)+range(-.045,.055));
      const k=positions.length/3;
      positions.push(x,y,z);colors.push(...base);uv.push(x/210,z/210);
      if(i>-half&&j>-half)indices.push(k-side-1,k-1,k-side,k-side,k-1,k);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);geom.computeVertexNormals();
  const grain=new Uint8Array(256*256*4);
  for(let i=0;i<grain.length;i+=4){
    const x=i/4%256,y=i>>10;
    const v=clamp(213+range(-27,28)+noise(x/7,y/6)*21+noise(x/32,y/24)*21,134,255);
    grain.set([v,v,v,255],i);
  }
  const map=new T.DataTexture(grain,256,256);map.generateMipmaps=true;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const mesh=new T.Mesh(geom,meadowMaterial(map));
  mesh.receiveShadow=true;scene.add(mesh);
}
function batch(scene,shape,lit=true,shadows=false){
  const entries=[];
  return {
    put(x,y,z,w,h,d,c,yaw=0,pitch=0,roll=0){
      entries.push([x,y,z,w,h,d,c,yaw,pitch,roll]);
    },
    finish(){
      const mat=lit?new T.MeshLambertMaterial({vertexColors:!!shape.attributes.color}):new T.MeshBasicMaterial();
      const model=new T.InstancedMesh(shape,mat,entries.length);
      const t=new T.Object3D(),color=new T.Color();
      entries.forEach(([x,y,z,w,h,d,c,yaw,pitch,roll],i)=>{
        t.position.set(x,y,z);t.rotation.set(pitch,yaw,roll,'YXZ');t.scale.set(w,h,d);
        t.updateMatrix();model.setMatrixAt(i,t.matrix);model.setColorAt(i,color.set(c));
      });
      model.receiveShadow=shadows;model.castShadow=shadows;scene.add(model);
    }
  };
}
function ridgeRoof(){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -.5,0,.5, .5,0,.5, 0,1,.5, -.5,0,-.5, .5,0,-.5, 0,1,-.5
  ],3));
  geometry.setIndex([0,1,2,3,5,4,0,2,5,0,5,3,2,1,4,2,4,5,0,3,4,0,4,1]);
  const faces=geometry.toNonIndexed();faces.computeVertexNormals();
  return faces;
}
export function buildValley(scene,models){
  groundMesh(scene);
  const blocks=batch(scene,new T.BoxGeometry(),true,true);
  const roofs=batch(scene,ridgeRoof(),true,true);
  const spires=batch(scene,new T.ConeGeometry(1,1,8),true,true);
  const trees=woodland(scene,models);
  const trunks=batch(scene,new T.CylinderGeometry(.6,1,1,6));
  const stone=batch(scene,new T.DodecahedronGeometry(1));
  const lights=batch(scene,new T.BoxGeometry(),false);
  const box=blocks.put;
  const detail=batch(scene,new T.BoxGeometry());
  const poles=batch(scene,new T.CylinderGeometry(1,1,1,14),true,true);
  const decor=dice(5981);
  const plank=detail.put;
  // The two ferry terminals share a service road with Santa Lucia.
  for(const [coast,z] of [[-152,-190],[-195,-400]]){
    box(coast-29,2,z,86,2.3,12,0xab7643);
    box(coast-72,2,z,13,2.4,52,0xb98b54);
    box(coast-96,2,z,21,5,56,0xf9f5de);
    box(coast-96,7,z,16,7,37,0x224b5b);
    box(coast-96,11,z,19,2,41,0xff6432);
    box(coast-96,16,z-6,6,8,6,0xffe8bf);
    for(let k=0;k<8;k++)box(coast-86,5,z+k*5-17,2,1.6,2,0xf66529);
    for(let i=0;i<8;i++)for(const d of [-1,1]){
      box(coast-i*9,1,z+d*5,1.3,9,1.3,0x473629);
      lights.put(coast-i*9,6,z+d*5,1,1,1,0xffe1a4);
    }
    for(const d of [-1,1]){
      for(let i=0;i<5;i++){
        const x=coast-12-i*12,z1=z+d*20;
        plank(x,.77,z1,4.4,1.8,14.5,0xffe9c7);
        plank(x,1.73,z1-1,3.62,1.24,7,0x275675);
        poles.put(x,10,z1,.13,18,.13,0xfaf2cc);
        plank(x+.77,18.7,z1,1.58,.91,.21,i%2?0xff6d29:0x1b83ae);
      }
    }
    for(let i=0;i<19;i++){
      const x=coast+8+i*11;
      box(x,surface(x,z),z,12,1.1,7,0xac977b,0,0,Math.atan((surface(x+6,z)-surface(x-6,z))/12));
    }
    landmark(coast-96,z,20,52,16,'Ferry strike');
  }
  for(const [x,z] of [[236,-1840],[218,-2216]]){
    const y=surface(x,z);
    box(x,y+3,z,8,6,17,0xcb3517);
    box(x,y+5.8,z+6,8,4,5,0xffefc8);
    box(x,y+6.5,z+8.5,7,2,.5,0x244963);
    lights.put(x,y+8,z+6,5,1,1,0x42c7ff);
    for(const d of [-1,1])for(const k of [-5,5])box(x+4*d,y+1,z+k,2,3,3,0x151b21);
    for(let i=0;i<5;i++)box(x-10,y+1.4,z+i*3,1.1,2.8,1.1,0xffbd39);
  }
  // Local airfield, threshold bars, turnouts, lights and hangars.
  box(270,17.92,-1145,58,.34,1210,0x34404c);
  for(const side of [-1,1]){
    for(let i=0;i<56;i++){
      const z=-559-21*i,x=270+side*7.9;
      plank(x,18.102,z,1.1,.018,20.95,0x303944);
      plank(x+side*.86,18.104,z,.25,.018,20.94,0x222c3a);
      plank(270+side*21.9,18.104,z,.37,.017,20.98,0x657078);
    }
    for(let i=0;i<4;i++)for(const end of [-661,-1629])plank(270+side*(9+i*2.9),18.126,end,1.74,.015,22,0xffeed1);
    for(let k=0;k<10;k++){
      const x=270+side*33,z=-588-k*119;
      box(x,18.92,z,1.24,2.6,2.31,0x172630);lights.put(x,19.33,z+1.17,1,.89,.2,0xffbc44);
    }
    for(let i=0;i<6;i++)plank(270+side*15,18.13,-829-i*121,4.4,.029,9.3,0xfff7d8);
  }
  for(let n=0;n<37;n++){
    box(270,18.14,-564-n*32,.96,.04,15,0xfff9df);
    for(const d of [-1,1]){
      lights.put(270+d*26,18.56,-551-n*33,1,.94,1,0xffdf67);
      box(270+d*26,18.11,-564-n*32,1,.04,32,0xfffbde);
    }
  }
  for(let n=0;n<12;n++){
    for(const end of [-569,-1721])box(246+n*4.37,18.14,end,2,.04,37,0xffffff);
  }
  for(let n=0;n<5;n++){
    const z=-920-n*74,y=surface(351,z);
    box(353,y+5,z,55,17,49,0xffe9c4);box(353,y+14,z,58,2,53,0xcc4628);
    box(324,y+5,z,3,15,42,0x374651);
    for(const side of [-1,1]){
      plank(322,y+6,z+side*22,.78,16,1.2,0xd05323);
      for(let i=0;i<5;i++){
        plank(322.3,y+10,z+side*(2+i*4),1.12,2.53,3.3,0x9abee1);
        plank(351+i*5,y+10,z+side*24.75,4,3,.8,0x466175);
      }
    }
    for(let j=0;j<7;j++)plank(353,y+15.2,z-22+j*7,57,.47,.36,0x784335);
    const gx=316,gz=z+22,gy=surface(gx,gz);
    plank(gx,gy+1.6,gz,5,3.1,10,0xff9d18);
    plank(gx,gy+3.76,gz+3,4.8,2.16,3.3,0xe84a2e);
    plank(gx,gy+4.14,gz+4.62,4.6,1.02,.23,0x102338);
    for(const d of [-1,1])for(const j of [-3,3])plank(gx+d*2.49,gy+1,gz+j,1,2,2,0x1d2432);
  }
  const airport=surface(340,-788);
  landmark(340,-788,15,15,airport+47,'Tower strike');
  box(340,airport+16,-788,9,36,9,0xebe2c2);box(340,airport+35,-788,17,7,17,0x274256);
  box(340,airport+39,-788,19,1.5,19,0xff6138);
  box(340,airport+46,-788,.85,14,.85,0xece9e4);
  for(let i=0;i<7;i++){
    plank(331,airport+35,-795+i*2.25,.52,7,.32,0xffebc2);
    plank(333+i*2.32,airport+35,-779,.32,7,.52,0xffebc2);
  }
  box(340,airport+31,-788,21,1.4,21,0xe8d3b2);
  lights.put(340,airport+53,-788,1.4,1.4,1.4,0xff421d);
  // Stone causeway over the narrows with an elevated rail line.
  landmark(-620,-2218,1810,14,53,'Viaduct strike');
  for(let i=0;i<45;i++){
    const x=-1510+i*40,z=-2218;
    box(x,48,z,40.1,6,12,0xad8b71);box(x,51.4,z,40,.9,6,0x383635);
    box(x,13,z,7,67,10,0xbda17e);
    for(const side of [-1,1])box(x+side*9.7,38,z,22,6,9,0xe0c199,0,0,side*.78);
    for(const d of [-1,1]){
      box(x,52,z+d*1.54,40,.4,.24,0x252e30);
      lights.put(x,52.38,z+d*5.55,.96,1.4,.96,0xffbc53);
    }
  }
  // Terracotta villages on the east bank and on two rocky islands.
  for(const [cx,cz,n,size] of [[158,-214,98,1],[92,-1435,85,1.1],[498,880,59,1.2],
      [-718,-1450,19,.85],[-1320,362,89,1.1],[378,-1935,45,1]]){
    for(let i=0;i<n;i++){
      const x=cx+range(-76,76),z=cz+range(-176,176);
      const y=terrain(x,z);
      if(y<7||y>94||runway(x,z)||Math.hypot(x-cx,z-cz)<18)continue;
      const w=range(8,17)*size,h=range(6,17)*size,d=range(10,23)*size,r=range(-.28,.28);
      box(x,y+h*.34,z,w,h*1.32,d,pal([0xffe3aa,0xffedcc,0xf1c889,0xf1ba85,0xeac49b]),r);
      const color=pal([0xac321a,0xc2532b,0x863227,0xd64017]);
      roofs.put(x,y+h-.13,z,w*1.16,3.9,d*1.13,color,r);
      landmark(x,z,w,d,y+h+3.9,'Roof strike');
      plank(x,y+h+3.8,z,.55,.64,d*1.16,0x9b3e2a,r);
      for(const s of [-1,1]){
        const dx=d*.51*s*Math.sin(r),dz=d*.51*s*Math.cos(r);
        plank(x+dx,y+h*.43,z+dz,w*.74,.42,2.26,0xc6a379,r);
        for(let k=-1;k<=1;k++){
          const a=x+dx+.29*w*k*Math.cos(r),b=z+dz-.29*w*k*Math.sin(r);
          plank(a,y+h*.69,b,1.59,2.55,.72,0x294058,r);
          plank(a,y+h*.57,b,2.24,.24,.86,0xffe3ab,r);
        }
      }
      box(x+w*.24,y+h+2,z-d*.24,1.5,5,1.5,0xffecca);
      box(x,y+h*.24,z+d*.49,2.7,h*.5,.84,0x733b25,r);
      for(const k of [-1,1])box(x-w*.5*Math.cos(r),y+h*.66,z+k*d*.28,1.83,2.69,1.91,0x23404a,r);
      for(let k=-1;k<2;k++)box(x+k*w*.3*Math.cos(r)+(d*.52)*Math.sin(r),y+h*.66,z+d*.52*Math.cos(r)-k*w*.3*Math.sin(r),1.66,2.4,1.22,0x2c4242,r);
    }
    const y=surface(cx,cz);
    box(cx,y+18,cz,13,42,13,0xffeaba);
    box(cx,y+39,cz,15,2,15,0xb97945);
    box(cx,y+44,cz,11,8,11,0x2c3c3b);
    spires.put(cx,y+57,cz,11,20,11,0x225853);
    landmark(cx,cz,13,13,y+69,'Bell tower strike');
    for(const level of [11,22,32,48])plank(cx,y+level,cz,14.8,1.01,14.8,0xdaaa72);
    poles.put(cx,y+35,cz+6.75,2.4,.53,2.4,0x193646,0,Math.PI*.5);
    poles.put(cx,y+35,cz+7,1.99,.32,1.99,0xfff8cb,0,Math.PI*.5);
    plank(cx,y+35.65,cz+7.19,.23,1.43,.14,0x152936);
    plank(cx+.56,y+34.72,cz+7.21,1.2,.21,.14,0x152936,0,0,-.39);
    for(const d of [-1,1])for(const n of [-1,1])plank(cx+d*5.81,y+23,cz+n*5.81,1.72,47,1.72,0xf8e6c6);
    for(const off of [-4.4,4.4])box(cx+off,y+44,cz,1.8,9,12,0xffdfb2);
    box(cx,y+68,cz,.7,8,.7,0xffeeba);box(cx,y+69,cz,4,.65,.65,0xffeeba);
  }
  for(let i=0;i<137;i++){
    const z=220-i*17,x=153+Math.sin(z/214)*45;
    box(x,surface(x,z)+.07,z,7,.18,19,0xb4a482,-.21*Math.cos(z/214),Math.atan((surface(x,z-9)-surface(x,z+9))/18));
  }
  // Navigation lights and rescue launches.
  const tower=surface(-800,1230);
  for(let k=0;k<18;k++){
    const a=k*Math.PI/9;
    poles.put(-800+8.5*Math.cos(a),tower+58,1230+8.5*Math.sin(a),.21,5,.21,0x2a343b);
  }
  poles.put(-800,tower+56,1230,9.3,.91,9.3,0x253745);
  poles.put(-800,tower+62,1230,7.4,1.2,7.4,0x253745);
  for(let n=0;n<7;n++)trunks.put(-800,tower+4+8*n,1230,10-n*.6,8,10-n*.6,n%2?0xde3622:0xfff5d4);
  lights.put(-800,tower+59,1230,10,6,10,0xffe588);
  spires.put(-800,tower+67,1230,10,10,10,0xa42318);
  landmark(-800,1230,16,16,tower+71,'Beacon strike');
  for(let i=0;i<34;i++){
    const x=range(-1220,200),z=range(-2030,2440),r=range(.6,1.45);
    if(terrain(x,z)>-12||Math.abs(x+220)<130)continue;
    box(x,.9,z,4*r,2*r,14*r,0xfff6dd);box(x,2.5*r,z,3*r,1.8*r,6*r,0xb03825);
    box(x,8*r,z,.28,15*r,.3,0xfaf8db);
    for(const side of [-1,1])lights.put(x+side*1.7*r,.08,z+10*r,.5,.1,10*r,0xbeeae4,side*.19);
  }
  for(let i=0;i<48000;i++){
    const x=range(-2600,2260),z=range(-3330,3320),y=terrain(x,z);
    if(y<3||y>850||Math.abs(x-270)<71&&z<-475&&z>-2190)continue;
    const n=noise(x/180,z/175)+noise(x/68,z/75)*.47;
    if(n<-.25||x>84&&x<247&&Math.abs(z+220)<188)continue;
    const h=range(6,21)*(1-clamp(y/1400));
    const yaw=range(0,Math.PI*2);
    if(y>250&&x< -1070&&x> -1380&&Math.abs(z+840)<130)continue;
    trees.plant(x,y,z,h,yaw);
    if(y<230)landmark(x,z,h*.32,h*.32,y+h*.92,'Tree strike');
    if(y<110){
      trees.plant(x+8,surface(x+8,z+5),z+5,h*.88,yaw+1.81);
      if(decor()>.71&&y>8){
        const spread=decor()<.43?.87:.57+.31*decor();
        trees.plant(x+4,surface(x+4,z+1),z+1,h*spread,z,true);
      }
      if(decor()>.75)trees.plant(x-3,surface(x-3,z-2),z-2,7.33,x);
    }
  }
  for(let i=0;i<2100;i++){
    const x=range(-2300,1950),z=range(-2900,3200),y=terrain(x,z);
    if(y< -12||y>10&&y<132)continue;
    const r=y>90?range(7,31):range(1,7);
    stone.put(x,y-r*.24,z,r*1.66,r*.76,r,pal([0x6d6863,0xac8d7a,0x8b8576,0x59585a]),x,z);
  }
  for(let k=0;k<120;k++){
    const z=-840+decor()*552-276;
    const x=-1178-49*decor(),y=surface(x,z),height=86+decor()*136;
    if(Math.abs(z+840)>83)stone.put(x,y-height*.69,z,33+43*decor(),height*.9,43,decor()>.45?0x485263:0x715e54,k,.17);
  }
  for(const b of [blocks,roofs,spires,trunks,stone,lights,detail,poles])b.finish();
  const forest=trees.finish(),grass=models?meadowEdges(scene):null;
  return (s,camera)=>{forest(s);grass?.(s,camera)};
}

export function valleyExpress(scene){
  const cars=new T.Group();scene.add(cars);
  const shell=new T.BoxGeometry();
  const paints=new Map();
  function element(x,y,z,w,h,d,color,on=false){
    if(!paints.has(color))paints.set(color,on?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
    const mesh=new T.Mesh(shell,paints.get(color));cars.add(mesh);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  }
  for(let i=0;i<6;i++){
    const x=i*22;
    element(x,3.44,0,21,5.34,6,i?0xd03925:0xf2a724);
    element(x,6.43,0,20,.97,5.85,0xe0e1cd);
    element(x,.8,0,20,1.28,4.72,0x161f2a);
    for(const d of [-1,1]){
      element(x,2.45,d*3.05,21,.39,.15,0xffdd81);
      for(let n=0;n<5;n++)element(x-7.85+n*4,4.28,d*3.05,2.86,1.65,.12,0xffecad,true);
      if(!i)element(-10.6,2.46,d*1.82,.5,1,1,0xfffddd,true);
    }
  }
  element(-10.54,4.78,0,.22,1.81,4.8,0x193f55);
  return s=>{
    cars.position.set(s.train?s.train.x:240-((s.time*19+600)%1570),52,-2218);
  };
}
