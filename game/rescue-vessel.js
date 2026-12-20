import * as T from './vendor/three.module.min.js';
import {part,rod,block,navy,red,cream,teal,iron,gold} from './airframe-kit.js';
import {rigPoint} from './skyhook.js';
import {clamp} from './valley.js';

function patrolBoat(){
  const hull=new T.Group();
  const points=[[-42,-11],[-42,11],[24,11],[34,8],[45,0],[34,-8],[24,-11]];
  const deck=new T.Shape(points.map(t=>new T.Vector2(...t)));
  for(const [y,height,color,s] of [[-1,3,navy,.98],[2,3.1,red,1],[5.1,.5,cream,1.01],[5.6,.13,0x455b65,.93]]){
    const plate=part(hull,new T.ExtrudeGeometry(deck,{depth:height,bevelEnabled:false}),color,0,y,0);
    plate.rotation.x=-Math.PI*.5;plate.scale.set(s,s,1);
  }
  block(hull,cream,13,9,0,20,7,17);
  block(hull,navy,13,13,0,22,3.6,19);
  block(hull,cream,13,15,0,23,1.1,20);
  block(hull,red,6,16,0,5,7,6);
  block(hull,iron,6,19.7,0,5.3,.6,6.3);
  for(const d of [-1,1]){
    for(let i=0;i<8;i++)block(hull,cream,3.5+i*2.7,13,d*9.54,.22,3.6,.2);
    rod(hull,cream,[-41,7.12,d*10.3],[24,7.12,d*10.3],.12);
    for(let i=0;i<17;i++)rod(hull,cream,[-41+i*4,5.39,d*10.3],[-41+i*4,7.1,d*10.3],.087);
    for(let i=0;i<3;i++)block(hull,gold,-9+i*4,6.6,d*7.1,3.72,1.8,2.14);
    rod(hull,cream,[15,15,0],[15,24,d*3],.19);
  }
  rod(hull,cream,[15,15,0],[15,29,0],.34,.2);
  rod(hull,cream,[15,22,-5],[15,22,5],.24);
  block(hull,new T.MeshBasicMaterial({color:0x66f8ff}),15,29.4,0,.97,.8,.97);
  const pad=part(hull,new T.RingGeometry(6.97,7.45,48),cream,-25,5.86,0);pad.rotation.x=-Math.PI/2;
  block(hull,cream,-25,5.92,0,8,.1,2);block(hull,cream,-25,5.92,0,2,.1,8);
  const zone=part(hull,new T.RingGeometry(54.5,56,96),new T.MeshBasicMaterial({color:0x7bffff,transparent:true,opacity:.72,side:T.DoubleSide}),0,.32,0);
  zone.rotation.x=-Math.PI/2;
  return hull;
}
function cable(parent,radius,color){
  const tube=part(parent,new T.CylinderGeometry(radius,radius,1,8),color);
  const v=new T.Vector3(),vertical=new T.Vector3(0,1,0);
  return (a,b)=>{
    tube.position.copy(a);v.set(b.x-a.x,b.y-a.y,b.z-a.z);
    tube.position.addScaledVector(v,.5);tube.scale.y=v.length();
    tube.quaternion.setFromUnitVectors(vertical,v.normalize());
  };
}
function pump(){
  const root=new T.Group();
  block(root,navy,0,-1.63,0,4.6,.39,4);
  block(root,gold,0,-.07,0,4.1,3.05,3.64);
  for(const d of [-1,1]){
    block(root,red,1.46*d,0,0,.34,3.22,3.82);
    block(root,navy,0,.01,1.85*d,2.12,2.27,.05);
    block(root,cream,0,0,1.9*d,1.56,.52,.06);block(root,cream,0,0,1.9*d,.52,1.56,.06);
    for(const k of [-1,1])rod(root,iron,[2*d,1.6,1.69*k],[0,3,0],.093);
  }
  return root;
}
function canopy(){
  const chute=new T.Group();
  for(let i=0;i<14;i++){
    const phi=Math.PI*2/14;
    const cloth=part(chute,new T.SphereGeometry(9.6,6,8,i*phi,phi,0,Math.PI*.47),i%2?cream:red);
    cloth.scale.y=.57;
    rod(chute,cream,[-9.55*Math.cos(i*phi),.55,9.55*Math.sin(i*phi)],[0,-9,0],.047);
  }
  return chute;
}
export function rescueVessel(scene){
  const rig=new T.Group(),float=new T.Group(),crate=pump(),parachute=canopy(),vessel=patrolBoat();
  scene.add(rig);rig.add(float,crate,parachute,vessel);rig.visible=false;
  const ball=new T.Group();float.add(ball);
  for(let j=0;j<10;j++){
    const panel=part(ball,new T.SphereGeometry(4.8,6,12,j*Math.PI*.2,Math.PI*.2),j%2?cream:red);
    panel.scale.y=1.25;
  }
  ball.position.y=8;
  rod(float,navy,[0,-29,0],[0,3,0],.098);
  rod(float,red,[0,-30,0],[0,-27,0],4.6,4.1);
  const link=cable(rig,.083,0xffd66c);
  const hook=part(rig,new T.TorusGeometry(.51,.17,7,20),gold);
  const harness=new T.Group();rig.add(harness);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const buoy=part(harness,new T.SphereGeometry(.88,9,7),i%2?red:cream,Math.cos(a)*55,.46,Math.sin(a)*55);
    buoy.scale.y=1.35;
  }
  return s=>{
    const r=s.rig;rig.visible=Boolean(r);if(!r)return;
    const p=s.plane,point=r.hook||rigPoint(p,r);
    vessel.position.set(r.ship.x,0,r.ship.z);vessel.rotation.z=.012*Math.sin(s.time*1.4);
    vessel.rotation.y=r.ship.vx>0?0:Math.PI;harness.position.copy(vessel.position);
    float.position.copy(r.station);float.visible=r.phase==='seek';
    link({x:p.x-1.2*Math.sin(p.heading),y:p.y-1.38,z:p.z+1.2*Math.cos(p.heading)},point);
    hook.position.copy(point);hook.rotation.y=-p.heading;
    const cargo=r.cargo||point;
    if(float.visible)crate.position.set(r.station.x,r.station.y-3,r.station.z);
    else crate.position.set(cargo.x,cargo.y-(r.phase==='landed'?-2:3),cargo.z);
    crate.rotation.z=r.phase==='tow'?r.angle*.6:0;
    crate.rotation.y=-p.heading;
    parachute.visible=r.phase==='descent';
    if(parachute.visible){
      parachute.position.set(cargo.x,cargo.y+9,cargo.z);
      parachute.scale.setScalar(clamp(r.cargo.age*2.5,.03,1));
      parachute.rotation.z=.074*Math.sin(r.cargo.age*2.46);
    }
  };
}
