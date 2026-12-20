import {clamp,surface} from './valley.js';

export function dispatchSling(){
  return {
    station:{x:-481,y:31,z:954},ship:{x:-864,y:6,z:-705,vx:6.4},
    radius:56,length:5,out:false,phase:'seek',stress:0,angle:0,sway:0,
    back:.284,swing:0,armed:true,cargo:null,hook:null,estimate:null,best:Infinity
  };
}
export function rigPoint(p,r){
  const cs=Math.cos(p.heading),sn=Math.sin(p.heading);
  const back=r.length*Math.sin(r.back)+1.2,side=r.length*Math.sin(r.angle);
  return {x:p.x+side*cs-back*sn,y:p.y-1.65-r.length*Math.cos(r.angle)*Math.cos(r.back),z:p.z+side*sn+back*cs};
}
function drift(parcel,dt){
  const t=parcel.age+dt,k=.85;
  const coast=(1-Math.exp(-k*t))/k;
  return {
    x:parcel.x0+(parcel.vx-parcel.wx)*coast+parcel.wx*t,
    z:parcel.z0+(parcel.vz-parcel.wz)*coast+parcel.wz*t,
    y:parcel.y0-7*t+(parcel.vy+7)*(1-Math.exp(-1.7*t))/1.7
  };
}
function predict(r,air){
  const h=r.hook;
  const cargo={x0:h.x,y0:h.y,z0:h.z,age:0,vx:h.vx,vy:h.vy,vz:h.vz,wx:air.x,wz:air.z};
  let t=(h.y-r.ship.y)/7;
  for(let i=0;i<4;i++)t=clamp(t+(drift(cargo,t).y-r.ship.y)/7,0,60);
  const foot=drift(cargo,t);
  const dx=foot.x-r.ship.x-r.ship.vx*t,dz=foot.z-r.ship.z;
  return {...cargo,foot,dx,dz,t,miss:Math.hypot(dx,dz)};
}
export function slingGoal(s){
  const r=s.rig;
  if(r.phase==='seek')return r.station;
  const p=s.plane;
  if(r.phase!=='tow')return r.ship;
  const ahead=clamp((p.z-r.ship.z)/Math.max(35,p.speed),0,44);
  const t=r.estimate?.t||0;
  return {x:r.ship.x+(ahead+t)*r.ship.vx-s.air.x*t,y:19,z:r.ship.z};
}
export function stepSling(s,input,dt){
  const {plane:p,rig:r,air}=s;
  if(!r)return;
  if(!input.scoop)r.armed=true;
  if(input.scoop&&r.armed&&r.phase!=='descent'){
    r.out=!r.out;r.armed=false;s.event='gear';
  }
  r.length=clamp(r.length+dt*(r.out?9:-9),5,41);
  const towing=r.phase==='tow',cs=Math.cos(p.heading),sn=Math.sin(p.heading);
  const accel=9.81*Math.tan(p.bank);
  const target=Math.atan2(-accel+air.x*cs*.085+air.z*sn*.085,9.81);
  const freq=9.81/r.length;
  r.sway+=dt*(freq*Math.sin(target-r.angle)-r.sway*.46);
  r.angle=clamp(r.angle+r.sway*dt,-1.19,1.19);
  const slip=Math.atan(.000135*p.speed*p.speed*(towing?.69:1));
  r.swing+=dt*(freq*Math.sin(slip-r.back)-r.swing*.56);
  r.back=clamp(r.back+r.swing*dt,-.43,1.25);
  const hook=rigPoint(p,r);
  const prev=r.hook||hook;
  r.hook={...hook,vx:(hook.x-prev.x)/dt,vy:(hook.y-prev.y)/dt,vz:(hook.z-prev.z)/dt};
  r.ship.x+=dt*r.ship.vx;
  if(r.ship.x>70){r.ship.vx=-6.4}
  else if(r.ship.x< -970)r.ship.vx=6.4;
  const range=Math.hypot(hook.x-r.station.x,hook.z-r.station.z);
  r.best=Math.min(r.best,range);
  if(r.phase==='seek'&&range<24&&Math.abs(hook.y-r.station.y)<11&&r.out){
    if(p.speed>64)return ['Hook overload','Use Q to reduce power. Catch the sling below 64 m/s.'];
    r.phase='tow';s.event='lift';r.caught=s.time;
  }
  if(r.phase==='seek'||r.phase==='tow'){
    if(hook.y<surface(hook.x,hook.z)+1.1)return ['Cable snag','Retract with E, then climb before crossing land.'];
    if(towing){
      const pull=1/Math.max(.29,Math.cos(p.bank))+.51*Math.abs(r.sway)+.00029*Math.max(0,p.speed-59)**2;
      r.stress=clamp(r.stress+dt*(pull-1.54)*1.05);
      if(r.stress>=1)return ['Sling parted','Bank gently. Release the controls while the load settles.'];
    }
    r.estimate=predict(r,air);
    if(towing&&input.drop&&!r.held){
      r.phase='descent';r.cargo={...r.estimate,...hook};r.out=false;s.event='gear';
      s.used=0;
    }
  }
  r.held=input.drop;
  if(Math.abs(p.x-r.ship.x)<44&&Math.abs(p.z-r.ship.z)<12&&p.y<27)return ['Ship strike','Stay above the mast. Only the pump needs to descend.'];
  if(r.phase==='descent'){
    const parcel=r.cargo;
    Object.assign(parcel,drift(parcel,dt));parcel.age+=dt;
    if(parcel.y<=Math.max(6,surface(parcel.x,parcel.z))){
      const miss=Math.hypot(parcel.x-r.ship.x,parcel.z-r.ship.z);
      if(miss>r.radius)return ['Missed the ship','Release on green. The parachute drifts with the wind.'];
      const onDeck=Math.abs(parcel.z-r.ship.z)<10&&Math.abs(parcel.x-r.ship.x)<35;
      r.phase='landed';r.accuracy=miss;parcel.y=onDeck?6:0;s.event='save';
    }
  }
  if(r.phase==='landed')r.cargo.x+=dt*r.ship.vx;
}
export function slingInstructions(s){
  const r=s.rig,p=s.plane;
  if(r.phase==='seek'){
    if(!r.out)return 'E   /   LOWER THE HOOK';
    if(p.speed>64)return 'Q   /   SLOW BELOW 64 M/S';
    if(r.length<40)return 'WINCH OUT   /   KEEP LEVEL';
    if(r.hook.y<20)return 'S   /   RAISE HOOK TO 31 M';
    if(r.hook.y>42)return 'W   /   LOWER HOOK TO 31 M';
    return 'PASS OVER THE LIFT BALLOON';
  }
  if(r.phase==='tow'){
    if(r.stress>.48)return 'LEVEL WINGS   /   LINE STRAIN';
    if(!r.estimate)return 'HOOK SECURE';
    if(r.estimate.miss<r.radius)return 'SPACE    /    RELEASE NOW';
    if(r.estimate.dz< -50)return 'GO AROUND    /    WATCH THE CABLE';
    const error=r.estimate.dx+Math.max(0,r.estimate.dz)*(Math.sin(p.heading)+(s.air.x-r.ship.vx)/Math.max(p.speed,1));
    if(error< -32)return 'STEER RIGHT    /    FOLLOW SHIP';
    if(error>32)return 'STEER LEFT    /    FOLLOW SHIP';
    return 'KEEP LEVEL   /   RELEASE ON GREEN';
  }
  return r.phase==='descent'?'CHUTE OPEN   /   CLIMB CLEAR':'DELIVERY CONFIRMED';
}
