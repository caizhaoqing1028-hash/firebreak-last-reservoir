import {surface,rad,clamp,strip} from './valley.js';
import {airframe,impact} from './aerodynamics.js';
import {airAt} from './weather.js';
import {dispatchSling,slingGoal} from './skyhook.js';

export const jobs=[
  {name:'Bell Tower',sector:'SANTA LUCIA',goal:'Shield the village',note:'Hold SPACE on green. Join six wet patches to protect the bell tower. Stay above the hot canopy.',
   x:18,z:525,y:87,h:0,speed:64,litres:6000,fuel:145,wind:[2,-2],need:6,limit:152,
   line:[42,-64,0,-43,10],sky:0,type:'chain'},
  {name:'Blue Run',sector:'GLASSWATER',goal:'Scoop & cool the ferry dock',note:'Hold E to skim, fill and climb. Then wet both ends of the pier. E assists only over water.',
   x:-287,z:1460,y:18,h:11.65,speed:46,litres:0,fuel:117,wind:[-1,2],need:2,limit:154,
   line:[34,-190,7,-42,6],sky:1,type:'scoop'},
  {name:'Split Decision',sector:'NORTH VIADUCT',start:'strip',goal:'Save both railway crews',note:'Full power and pull up above 40 m/s. G retracts gear. Short bursts over each crew, 300 m apart.',
   x:270,z:-624,h:0,y:21,speed:0,litres:3600,fuel:100,wind:[-3,5],need:2,limit:138,
   line:[199,-1840,-2,-47,9],sky:2,type:'pair'},
  {name:'Broken Pump',sector:'PISTA 36',goal:'Recover on runway 36',note:'Press G and hold B on approach. Assist guides the descent. Release B to fly by hand. Stop on the runway.',
   x:246,z:550,h:0,y:89,speed:59,litres:2300,fuel:8,wind:[1,4],need:1,limit:108,
   line:[15,-330,-4,-41,12],sky:0,type:'land'},
  {name:'Cinder Wind',sector:'CAPE VESPER',goal:'Hold the windward ridge',note:'Aim upwind in gusts. Drag a curved line through seven fires. Watch your inside wing.',
   x:251,z:-1110,h:185,y:117,speed:66,litres:6000,fuel:88,wind:[10,-5],need:7,limit:118,
   line:[154,-385,-12,37,10],sky:2,type:'chain',squall:true},
  {name:'The Last Reservoir',sector:'SANTA LUCIA',goal:'Protect town, then land',note:'Hold five adjacent breaks, then bring her home to Pista 36. Recover the aircraft before dark.',
   x:82,z:923,y:111,h:356,speed:62,litres:5400,fuel:46,wind:[3,2],need:5,limit:155,
   line:[48,-50,-2,-43,9],sky:1,type:'return'},
  {name:'The Long Shift',sector:'RESERVOIR PATROL',start:'strip',goal:'Fly a full rescue sortie',note:'Fly south, scoop in the bay, then bank right to return north. Join four breaks and land. One fuel load.',
   x:270,z:-1654,h:180,y:21,speed:0,litres:0,fuel:115,wind:[1.2,-2],need:4,limit:320,
   line:[48,-52,0,-43,10],sky:0,type:'patrol'},
  {name:'Last Train West',sector:'VALLE EXPRESS',goal:'Protect the evacuation train',note:'Four bridge fires. Pulse SPACE on green. Y releases a wide foam burst. Clear each span before the train arrives.',
   x:385,z:-2237,h:270,y:139,speed:65,litres:4300,fuel:38,wind:[4,1.4],need:4,limit:88,
   line:[-42,-2218,-343,0,4],sky:3,type:'rail'},
  {name:'Lifeline',sector:'SAN TELMO',goal:'Airlift a pump to the ship',note:'Tap E to lower the hook. Fly level at 70 m and under 64 m/s. Track the moving ship, then press SPACE on green.',
   x:-516,z:1550,h:0,y:70,speed:48,litres:0,fuel:76,wind:[3,-1.8],need:3,limit:142,
   line:[211,-840,-9,-42,6],sky:0,type:'sling'}
];
export function newFlight(index,assist=true,model=0){
  const job=jobs[index],plane=airframe(job,model);
  const [x,z,dx,dz,count]=job.line;
  const cells=Array.from({length:count},(_,i)=>{
    const cx=x+i*dx+(job.squall?20*Math.sin(i*.62):0),cz=z+i*dz;
    return {x:cx,y:job.type==='rail'?52:surface(cx,cz),z:cz,fire:1,wet:0,critical:i===0||i===count-1,age:0};
  });
  const s={index,job,plane,cells,phase:'ready',time:0,progress:0,streak:0,score:0,
    scooped:0,used:0,spilled:0,assist,landing:job.type==='land',saved:false,bankMode:0,
    phaseTime:0,reason:'',tip:'',track:[],flash:'',flashTime:0,event:'',after:0,airborne:!plane.ground,
    near:false,leg:0,foam:900,train:job.type==='rail'?{x:232,speed:21,clear:0}:null};
  if(job.type==='sling'){
    s.rig=dispatchSling();plane.throttle=.265;plane.rpm=.31;
  }
  s.air=airAt(s);
  return s;
}
export function target(s){
  if(s.rig)return slingGoal(s);
  if(s.landing)return {x:strip.x,y:strip.y,z:Math.cos(s.plane.heading)>=0?(s.job.type==='land'?-780:-1370):-1620};
  if(s.job.type==='patrol'&&s.leg<2)return {x:258,y:1,z:s.plane.z>860?1890:960};
  if(s.job.type==='scoop' && s.scooped<1500)return {x:-160,y:1,z:720};
  const p=s.plane;
  const valid=s.cells.filter(c=>c.fire>0 && (c.critical||!['pair','scoop'].includes(s.job.type)));
  const along=c=>(c.x-p.x)*Math.sin(p.heading)+(p.z-c.z)*Math.cos(p.heading);
  const nearest=(a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z);
  valid.sort(nearest);
  if(s.train)return valid.find(c=>along(c)>50&&!c.inbound)||valid.find(c=>along(c)>0)||valid[0]||s.cells.at(-1);
  if(s.job.type==='pair'||s.job.type==='scoop')return valid.find(c=>along(c)>0)||valid[0]||s.cells.at(-1);
  return valid.find(c=>along(c)>Math.max(143,p.speed*2.2))||valid.find(c=>along(c)>0)||valid[0]||s.cells.at(-1);
}
export function objectives(s){
  const p=s.plane,first=!s.cells[0].fire,last=!s.cells.at(-1).fire,j=s.job;
  const line=['Link '+j.need+' wet sections',s.saved,Math.min(s.progress,j.need)+' / '+j.need];
  const recover=['Land & stop on strip',s.landing&&p.ground&&p.speed<.12,'RWY 36'];
  const exit=['Clear the smoke',s.after>=2.25,'CLIMB'];
  switch(j.type){
    case 'sling':return [['Lower the hook',s.rig.out||s.rig.phase!=='seek','E'],['Catch the pump',s.rig.phase!=='seek','31 m'],['Drop by the ship',s.rig.phase==='landed','SPACE']];
    case 'rail':return [['Extinguish all spans',s.progress===4,s.progress+' / 4'],['Protect the train',s.saved,'96 PAX'],['Clear bridge',s.after>2.2,'WEST']];
    case 'patrol':return s.leg<2?[['Take off south',s.airborne,'180°'],['Skim the bay',s.scooped>0,'E'],['Load 2,100 L',s.leg===2,Math.round(s.scooped)+' L']]:
      [['Bay pickup complete',true,''],line,recover];
    case 'land':return [['Lower gear',p.gear>.95,'G'],['Touch down',p.ground&&!p.water,'< 60 m/s'],['Brake to a stop',p.ground&&!p.water&&p.speed<.12,'B']];
    case 'pair':return [['Take off',s.airborne,'40 m/s'],['Cover rail crew A',first,'NORTH'],['Cover rail crew B',last,'BRIDGE']];
    case 'scoop':return [['Scoop 1,500 L',s.scooped>=1500,Math.floor(s.scooped)+' L'],['Shield south pier',first,'A'],['Shield north pier',last,'B']];
    case 'return':return [line,['Extend landing gear',s.saved&&p.gear>.95,'G'],recover];
    default:return [[j.squall?'Enter the crosswind':'Reach the fire line',s.near,j.squall?'GUSTS':'450 m'],line,exit];
  }
}
export function dispatch(s,dt){
  if(s.phase!=='live')return;
  const p=s.plane, j=s.job;
  if(!p.ground)s.airborne=true;
  if(s.cells.some(f=>Math.hypot(f.x-p.x,f.z-p.z)<450))s.near=true;
  if(s.train){
    const engine=s.train;
    engine.x-=engine.speed*dt;
    for(const f of s.cells){
      f.inbound=s.packets?.filter(q=>Math.hypot(q.x-f.x,q.z-f.z)<42)
        .reduce((total,q)=>total+q.amount*(q.boost?2:1),f.wet)>530;
      if(f.fire>0&&engine.x<=f.x+21){
        impact(s,'Track blocked','Use short bursts. Save Y foam for the last span or tight angles.');
        return;
      }
    }
    if(Math.abs(p.z+2218)<13&&p.y<65&&p.x>=engine.x-14&&p.x<=engine.x+137){
      impact(s,'Train strike','Keep above 70 m over the viaduct.');return;
    }
  }
  if(j.type==='patrol'){
    if(s.airborne&&!s.leg)s.leg=1;
    if(s.scooped>=2100&&s.leg===1){s.leg=2;s.flash='TURN NORTH   /   SANTA LUCIA';s.flashTime=4}
  }
  if(!s.saved)for(const f of s.cells){
    // Partly cooled fuel dries out, so a shallow pass can demand an earlier return.
    if(f.fire>0 && f.wet>0){
      f.age+=dt;
      if(f.age>5){f.wet=Math.max(0,f.wet-dt*(j.squall?19:7));f.fire=1-f.wet/375}
    }
  }
  if(!s.track.length || s.time-s.track.at(-1).t>.42)
    s.track.push({x:p.x,z:p.z,t:s.time,y:p.y,d:p.dropping});
  let run=0,best=0,pair=0;
  for(const c of s.cells){
    if(c.fire<=0){run++;if(c.critical)pair++}else run=0;
    best=Math.max(best,run);
  }
  const complete=p.ground&&!p.water&&p.speed<.12;
  s.progress=j.type==='rail'?s.cells.filter(f=>!f.fire).length:j.type==='land'?+complete:['pair','scoop'].includes(j.type)?pair:best;
  if(s.rig)s.progress=s.rig.phase==='landed'?3:s.rig.phase!=='seek'?2:+s.rig.out;
  if(!s.saved && s.progress>=j.need && (j.type!=='scoop'||s.scooped>=1500)){
    s.saved=true;s.event='save';s.flash='FIREBREAK HELD';s.flashTime=3;
    if(j.type==='return'||j.type==='patrol')s.landing=true;
  }
  if(s.saved && (!s.landing||complete)){
    const clear=j.type!=='chain'||p.agl>52&&s.air.buffet<.23;
    if(clear)s.after+=dt;
    if(!clear){s.after=0;s.flash='CLIMB CLEAR';s.flashTime=.3}
    if(s.after>(s.landing?.35:2.4)){
      if(s.landing)p.speed=0;
      s.phase='won';s.event='won';s.reason=s.train?'Railway clear':s.landing?'Safe on deck':'Firebreak held';
      s.score=Math.round(1500+Math.max(0,j.limit-s.time)*5+p.fuel*2+
        (p.tanks[0]+p.tanks[1])*.13+best*90-p.damage*7-s.spilled*.08-(900-s.foam)*.36);
      s.stars=1+Number(p.damage<12)+Number(s.time<j.limit*.56 && (s.spilled<1650||s.landing));
      if(s.rig){
        s.reason='Pump delivered';
        s.score+=Math.round(900*(1-s.rig.accuracy/s.rig.radius));
        s.stars=1+Number(s.rig.accuracy<40)+Number(s.rig.accuracy<20&&p.damage<10);
      }
    }
  }
  if(s.phase==='live'&&s.time>j.limit) impact(s,'Out of time','Use a shorter approach and keep your turns coordinated.');
  else if(p.water&&p.fuel<=0&&p.speed<1) impact(s,'Stranded','Budget fuel for the climb after scooping.');
  s.flashTime-=dt;
}
