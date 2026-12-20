import {surface,clamp} from './valley.js';

// A parcel inherits forward speed. Its horizontal momentum decays in the air.
export function sight(s,side=0){
  const p=s.plane,a=s.air,cs=Math.cos(p.heading),sn=Math.sin(p.heading);
  const vx=p.speed*Math.cos(p.gamma)*sn, vz=-p.speed*Math.cos(p.gamma)*cs;
  let h=p.agl,t,x,z;
  for(let i=0;i<3;i++){
    t=clamp((p.vs-5+Math.sqrt((p.vs-5)**2+19.62*Math.max(0,h)))/9.81,0,10);
    const drift=side*(p.model?7:12)+Math.sin(p.bank)*18;
    x=p.x+vx*2.2*(1-Math.exp(-t/2.2))+a.x*t+cs*drift;
    z=p.z+vz*2.2*(1-Math.exp(-t/2.2))+a.z*t+sn*drift;
    h=p.y-(s.train?52:surface(x,z));
  }
  return {x,z,y:s.train&&Math.abs(z+2218)<40?52:surface(x,z),t};
}
// Forecast along the current course. Wind, remaining tanks and dispensing rate matter.
export function dropPlan(s){
  const p=s.plane,cs=Math.cos(p.heading),sn=Math.sin(p.heading);
  const a=sight(s,s.bankMode);
  const groundSpeed=Math.max(1,p.speed*Math.cos(p.gamma)+sn*s.air.x-cs*s.air.z);
  const reserve=p.tanks.map((v,i)=>s.bankMode&&s.bankMode!==i*2-1?0:v);
  const rate=p.spec.flow*(s.metered?.54:1);
  const seconds=Math.max(...reserve)/rate;
  const span=seconds*groundSpeed;
  const density=reserve.filter(v=>v>0).length*rate/groundSpeed;
  const strength=clamp(1-((s.train?p.y-52:p.agl)-92)/210,.24,1);
  const radius=p.model?52:60;
  const likely=[];
  for(const f of s.cells){
    const dx=f.x-a.x,dz=f.z-a.z,lateral=dx*cs+dz*sn;
    const distance=dx*sn-dz*cs;
    let water=0;
    for(let i=0;i<2;i++){
      const offset=s.bankMode?0:(2*i-1)*(p.model?7:12);
      const q=1-((lateral-offset)/radius)**2;
      if(q<=0||!reserve[i])continue;
      const width=radius*Math.sqrt(q);
      const from=clamp(-distance,-width,width);
      const to=clamp(groundSpeed*reserve[i]/rate-distance,-width,width);
      const weighted=(to-from)*q-(to**3-from**3)/(3*radius*radius);
      water+=weighted*rate/groundSpeed*strength;
    }
    if(f.fire>0&&water+f.wet>=375)likely.push(f);
  }
  return {seconds,span,density,likely};
}
export function release(s,input,dt){
  const p=s.plane;
  p.dropping=false;p.foaming=false;
  s.packets??=[];
  s.impacts??=[];
  if(!p.ground && (input.drop||input.foam) && !s.landing){
    for(let i=0;i<2;i++){
      const side=i*2-1;
      if(s.bankMode && s.bankMode!==side)continue;
      const boost=input.foam&&s.foam>.001;
      if(input.foam&&!input.drop&&!boost)continue;
      const amount=Math.min(p.spec.flow*(s.metered&&!boost?.54:1)*dt,p.tanks[i],boost?s.foam:Infinity);
      if(!amount)continue;
      if(boost){p.foaming=true;s.foam-=amount}
      p.tanks[i]-=amount;s.used+=amount;p.dropping=true;
      const aim=sight(s,side);
      s.packets.push({...aim,born:s.time,amount,start:[p.x,p.y-1,p.z],
        side,boost,spread:clamp(1-((s.train?p.y-52:p.agl)-92)/210,.24,1)});
    }
  }
  let live=0;
  for(const parcel of s.packets){
    if(s.time-parcel.born<parcel.t){s.packets[live++]=parcel;continue}
    let hit=false;
    for(const c of s.cells){
      const dist=Math.hypot(c.x-parcel.x,c.z-parcel.z);
      const radius=parcel.boost?94:p.model?52:60;
      if(dist>radius)continue;
      const value=parcel.amount*clamp(1-(dist/radius)**2)*parcel.spread*(parcel.boost?2.15:1);
      c.wet+=value;c.age=0;
      if(c.fire>0 && value>0){
        hit=true;
        c.fire=clamp(1-c.wet/375);
        if(!c.fire){s.event='wet';s.flash='BREAK SEALED';s.flashTime=.85}
      }
    }
    if(!hit)s.spilled+=parcel.amount;
    if(!s.impacts.length||s.time-s.impacts.at(-1).born>.065)s.impacts.push({...parcel,born:s.time});
  }
  s.packets.length=live;
  while(s.impacts.length&&s.time-s.impacts[0].born>5)s.impacts.shift();
  const air=s.air;
  if(air.buffet>.36 && p.agl<54 && !p.ground){
    p.damage+=air.buffet*9*dt;
    if(p.damage>25)s.event='heat';
  }
}
