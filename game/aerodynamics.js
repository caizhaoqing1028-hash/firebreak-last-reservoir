import {clamp,lerp,rad,strip,surface,terrain,runway,obstruction} from './valley.js';
import {fleet} from './hangar.js';
import {stepSling} from './skyhook.js';

export function airframe(job,model=0){
  const deck=job.start==='strip';
  const spec=fleet[model],water=Math.min(job.litres,spec.capacity);
  return {model,spec,x:job.x,z:job.z,y:deck?strip.y+2.65:job.y,
    heading:job.h*rad,bank:0,pitch:0,roll:0,gamma:0,vs:0,
    speed:deck?0:job.speed,rpm:deck?.15:.56,throttle:deck?0:.57,
    tanks:[water/2,water/2],fuel:job.fuel,gear:deck?1:0,down:deck,
    ground:deck,water:false,damage:0,stall:false,stallSpeed:31,agl:deck?2.65:job.y-surface(job.x,job.z),
    load:1,slip:0,elevator:0,aileron:0,drag:0,scooping:false,brake:false};
}
export function impact(s,why,tip){
  s.phase='lost';s.reason=why;s.tip=tip;s.event='crash';
}
function touch(s,bed,dt){
  const p=s.plane;
  const ground=Math.max(0,bed),lake=bed<=0,deck=runway(p.x,p.z);
  const clearance=lake?1.25:2.65;
  const scale=p.spec.span/28.72;
  const wingTip=p.y+1.35-13.9*scale*Math.abs(Math.sin(p.bank));
  if(!p.ground&&p.y-ground<95){
    const wx=13.7*scale*Math.cos(p.heading)*Math.cos(p.bank),wz=13.7*scale*Math.sin(p.heading)*Math.cos(p.bank);
    const dy=13.7*scale*Math.sin(p.bank);
    for(const d of [-1,0,1]){
      const x=p.x+wx*d,z=p.z+wz*d,y=p.y+(d?1.25-dy*d:-1.1);
      if(d&&y<surface(x,z))return impact(s,'Wing strike','Level your wings or leave more room to turn.');
      const hit=obstruction(x,y,z);
      if(hit)return impact(s,hit,'Climb above rooftops and treetops before crossing land.');
    }
  }
  if(!p.ground && wingTip<ground) return impact(s,'Wing strike','Level the wings before skimming.');
  if(p.y>ground+clearance && !p.ground) return;
  if(!lake&&!deck) return impact(s,'Terrain impact','Climb earlier or carry less water.');
  if(lake && p.gear>.12) return impact(s,'Gear caught the water','Retract gear with G over the lake.');
  if(deck && p.gear<.94) return impact(s,'Gear up on asphalt','Press G well before touchdown.');
  if(!p.ground){
    if(p.vs < -6.7 || p.pitch < -.18 || Math.abs(p.bank)>.24 || p.speed>(lake?69:66))
      return impact(s,'Hard landing','Wings level, sink below 4 m/s, speed below 60.');
    if(deck && Math.abs(Math.sin(p.heading))>.23) return impact(s,'Crossed the strip','Line up with heading 000 or 180.');
    p.damage+=Math.max(0,-p.vs-2.65)*14+Math.max(0,p.speed-(lake?60:52))*1.4;
    s.event='touch'; s.touchSpeed=p.vs;
  }
  p.water=lake;p.ground=true;p.y=ground+clearance;p.gamma=0;p.vs=0;
  p.bank*=Math.exp(-10*dt);
  if(p.pitch>.065 && p.speed>p.stallSpeed*1.09){
    p.ground=false;p.water=false;p.gamma=.052;p.y+=.14;s.event='lift';
  }
}
export function fly(s,input,dt){
  const p=s.plane,air=s.air, assist=s.assist;
  const towing=s.rig?.phase==='tow';
  const mass=p.spec.mass+p.fuel*2+p.tanks[0]+p.tanks[1]+(towing?1420:0);
  const balance=(p.tanks[1]-p.tanks[0])/3000;
  const respond=rate=>1-Math.exp(-dt*rate);
  p.throttle=clamp(p.throttle+input.power*.52*dt);
  p.rpm=lerp(p.rpm,p.fuel>0?.1+.9*p.throttle:0,respond(1.75));
  s.propAngle=((s.propAngle||0)+dt*(2+41*p.rpm))%(2*Math.PI);
  p.fuel=Math.max(0,p.fuel-(.075+1.07*p.rpm*p.rpm)*dt*(p.model?.68:1));
  if(!p.ground)p.gear=clamp(p.gear+(p.down?.64:-.64)*dt);
  const authority=clamp(p.speed/45,.28,1)*clamp(112/p.speed,.65,1);
  p.aileron=lerp(p.aileron,input.bank,respond(6));
  p.elevator=lerp(p.elevator,input.pitch,respond(6));
  const trim=assist?.19:.47;
  const safeTurn=clamp(Math.acos(clamp(2*mass*9.81*1.11/(1.18*p.spec.area*1.9*Math.max(1,p.speed**2)))),.38,p.model?1.24:1.09);
  const desired=p.ground?0:p.aileron*(assist?safeTurn:1.32)+trim*balance;
  p.roll=lerp(p.roll,(desired-p.bank)*(p.model?3.16:2.35)*authority+air.buffet*.13*Math.sin(4*s.time),respond(p.model?5.5:4));
  p.bank=clamp(p.bank+p.roll*dt,-1.42,1.42);
  p.slip=lerp(p.slip,input.rudder*.13,respond(2.75));
  p.heading+=dt*(9.81*Math.tan(p.bank)/Math.max(p.speed,28)+p.slip+(p.ground?input.bank*.29:0));
  if(p.ground&&!p.water&&!input.bank&&!input.rudder){
    p.heading=lerp(p.heading,Math.round(p.heading/Math.PI)*Math.PI,respond(1.8));
  }
  const g=9.81, q=.5*1.18*p.speed*p.speed*p.spec.area, maxLift=1.9;
  const load=1/Math.max(.35,Math.cos(p.bank));
  p.stallSpeed=Math.sqrt(2*mass*g*load/(1.18*p.spec.area*maxLift));
  p.stall=!p.ground && p.speed<p.stallSpeed*(p.stall?1.045:.965);
  const targetPitch=p.ground?Math.max(0,p.elevator)*.19:
    clamp(p.elevator*.42-(p.stall?.31:0)+(p.fuel<=0?-.1:0),-.56,.45);
  p.pitch=lerp(p.pitch,targetPitch,respond(2.65*authority));
  const clTrim=mass*g*load/Math.max(q,1);
  const cl=clamp(clTrim+(p.pitch-p.gamma)*5.9,-.85,maxLift)*(p.stall?.68:1);
  p.load=q*cl/(mass*g);
  if(!p.ground){
    const accel=g*(p.load*Math.cos(p.bank)-Math.cos(p.gamma));
    p.gamma=clamp(p.gamma+dt*accel/Math.max(16,p.speed),-.87,.68);
  }
  const tank=p.spec.capacity/2;
  p.scooping=!s.rig&&p.water && input.scoop && p.speed>29 && p.speed<63 && p.tanks.some(t=>t<tank-1);
  if(p.scooping){
    for(let i=0;i<2;i++){
      const add=Math.min(tank-p.tanks[i],(420+3*p.speed)*dt);
      p.tanks[i]+=add;s.scooped+=add;
    }
  }
  p.brake=input.brake;
  const thrust=p.spec.power*p.rpm*(1-.004*p.damage)*clamp(1.55-p.speed/110,.4,1);
  p.drag=q*(.048+.039*cl*cl+.032*p.gear+.002*p.damage+(input.brake?.16:0));
  if(towing)p.drag+=p.speed**2*(s.rig.length>24?1.58:1.18);
  const friction=p.ground?(p.water?.65+(p.scooping?1.45:0):.46)+(input.brake?4.5:0):0;
  p.speed=clamp(p.speed+dt*((thrust-p.drag)/mass-g*Math.sin(p.gamma)-friction),0,134);
  const v=p.speed*Math.cos(p.gamma), wind=p.ground?0:clamp(p.speed/25);
  p.vs=p.ground?0:p.speed*Math.sin(p.gamma)+air.y;
  p.x+=dt*(v*Math.sin(p.heading)+air.x*wind);
  p.z+=dt*(-v*Math.cos(p.heading)+air.z*wind);
  p.y+=p.vs*dt;
  const ground=terrain(p.x,p.z);
  p.agl=p.y-Math.max(0,ground);
  touch(s,ground,dt);
  if(s.rig&&s.phase==='live'){
    const loss=stepSling(s,input,dt);
    if(loss)impact(s,...loss);
  }
  if(p.damage>=100) impact(s,'Airframe lost','Avoid sustained flight in the smoke.');
  if(Math.abs(p.x)>5100||Math.abs(p.z)>5600)impact(s,'Left the valley','Use the compass and turn back before the boundary.');
}
