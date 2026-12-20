import * as T from './vendor/three.module.min.js';
import {block,rod,part} from './airframe-kit.js';
import {clamp,dice} from './valley.js';

export const fleet=[
  {name:'OSPREY',code:'FB–07',power:58500,area:106,mass:11500,capacity:6000,flow:650,span:28.72,
    role:'HEAVY AMPHIBIAN',tip:'Twin engine • Wide drops • Long fire lines'},
  {name:'KITE',code:'K–12',power:39300,area:76,mass:6250,capacity:3600,flow:390,span:21.4,
    role:'LIGHT FLOATPLANE',tip:'Single engine • Quick turns • Narrow drops'}
];
function apron(){
  const cv=document.createElement('canvas');cv.width=cv.height=2048;
  const g=cv.getContext('2d'),rand=dice(3321);
  g.fillStyle='#344856';g.fillRect(0,0,2048,2048);
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    g.fillStyle='rgba(4,15,31,'+rand()*.17+')';g.fillRect(i*128,j*128,128,128);
    g.strokeStyle='#1c2d39';g.strokeRect(i*128,j*128,128,128);
    for(let k=0;k<4;k++){
      g.fillStyle='#16222d';g.fillRect(i*128+(k%2?5:121),j*128+(k<2?5:121),2,2);
    }
  }
  g.translate(1024,1024);
  for(let i=0;i<144;i++){
    g.save();g.rotate(i*Math.PI/72);
    g.fillStyle=i%6?'#637682':'#efd262';g.fillRect(-2,559,4,i%6?9:24);
    g.restore();
  }
  for(const r of [536,546,584]){
    g.strokeStyle=r===536?'#c59f38':'#91a1aa';g.lineWidth=r===536?5:2;
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  }
  g.font='900 32px Arial';g.textAlign='center';g.fillStyle='#99a8ae';
  for(let i=0;i<4;i++){
    g.fillText('A I R   R E S C U E     /     B A Y   0 3',0,-637);g.rotate(Math.PI/2);
  }
  g.setLineDash([40,16]);g.strokeStyle='#f1af29';g.lineWidth=4;
  g.beginPath();g.moveTo(0,-502);g.lineTo(0,502);g.stroke();
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=12;
  return map;
}
export function workshop(){
  const bay=new T.Scene();
  bay.background=new T.Color(0x09131f);
  const key=new T.DirectionalLight(0xffebc7,2.45);
  key.position.set(-15,24,-12);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:70});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.018;key.shadow.bias=-.00028;
  const rim=new T.DirectionalLight(0xb8e6ff,1.5);
  rim.position.set(14,8,11);
  bay.add(key,rim,new T.HemisphereLight(0xfff6ec,0x89cfff,1.2));
  const apronFloor=part(bay,new T.PlaneGeometry(64,64).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:apron(),roughness:.86}),0,-2.66,0);
  apronFloor.castShadow=false;
  const walls=[];
  for(let j=0;j<4;j++){
    const wall=new T.Group();bay.add(wall);wall.rotation.y=j*Math.PI*.5;walls.push(wall);
    block(wall,0x172738,0,7,-29,58,21,1);
    block(wall,0xb77524,0,1.1,-28.4,58,.36,.06);
    for(let i=-4;i<=4;i++){
      const x=i*6;
      block(wall,0x354551,x,6,-28,.47,19,.44);
      rod(wall,0x4c606b,[x,11,-28],[x+6,5,-28],.11);
      block(wall,new T.MeshBasicMaterial({color:0xaccde1}),x+2.8,3,-28.1,4.8,.19,.2);
      for(let k=0;k<3;k++)block(wall,0x426379,x+1.1+k*1.67,7.6,-28.3,1.51,4.43,.11);
    }
  }
  let angle=-2.45,pitch=.4,zoom=1,moved=false;
  return {
    drag(dx,dy){angle-=dx*.009;pitch=clamp(pitch+dy*.005,.038,1.3);moved=true},
    wheel(up){zoom=clamp(zoom*(up?.91:1.1),.54,1.32)},
    render(renderer,camera,aircraft,model,dt){
      const body=aircraft.body;
      if(!moved)angle+=.082*dt;
      bay.add(body);
      aircraft.update({time:0,plane:{x:0,y:0,z:0,gear:1,heading:0,pitch:0,bank:0,aileron:0,slip:0,elevator:0,rpm:0}});
    const range=zoom*(model?24.7:32.8)*Math.max(1,1.64/camera.aspect);
      camera.position.set(range*Math.sin(angle)*Math.cos(pitch),range*Math.sin(pitch),range*Math.cos(angle)*Math.cos(pitch));
      walls.forEach(wall=>{
        wall.visible=wall.worldToLocal(camera.position.clone()).z>-24;
      });
      camera.fov=39;camera.updateProjectionMatrix();camera.lookAt(0,-.75,0);
      renderer.render(bay,camera);bay.remove(body);
    }
  };
}
