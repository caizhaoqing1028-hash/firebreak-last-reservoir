import {project} from './chase-camera.js';
import {fleet} from './hangar.js';
import {slingInstructions,rigPoint} from './skyhook.js';
import {sight,dropPlan} from './water-drop.js';
import {jobs,target,objectives,newFlight} from './dispatch.js';
import {clamp,rad,terrain,wrap,strip} from './valley.js';

const ink='#081e2c',paper='#fff9e7',amber='#ffbf39',ice='#66f3ff',lime='#7effb5',red='#ff5d35';
const panel='rgba(5,24,36,.88)',dim='#b8ccd3',line='rgba(228,249,255,.49)';
const pad=n=>String(Math.round(n)).padStart(2,'0');
const compass=a=>String((Math.round(a/rad)%360+360)%360).padStart(3,'0');
const clock=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60));
const pi=Math.PI;
const letters='Arial, sans-serif',digits='"Consolas",monospace';
function makeMap(){
  const cv=document.createElement('canvas');cv.width=cv.height=384;
  const g=cv.getContext('2d');
  for(let i=0;i<384;i++)for(let j=0;j<384;j++){
    const h=terrain((i-192)*20,(j-192)*20);
    g.fillStyle=h<0?'#145066':h<55?'#507154':h<190?'#385846':h<410?'#35443d':h<670?'#464942':'#686858';
    g.fillRect(i,j,1,1);
  }
  return cv;
}
export function instruments(canvas,camera){
  const g=canvas.getContext('2d'),map=makeMap();
  let w,h,c,scale,buttons=[],hover='';
  function resize(){
    const d=Math.min(2,devicePixelRatio);
    scale=Math.min(innerWidth/1180,innerHeight/710,1.7);
    w=innerWidth/scale;h=innerHeight/scale;c=w/2;
    canvas.width=innerWidth*d;canvas.height=innerHeight*d;
    g.setTransform(d*scale,0,0,d*scale,0,0);
  }
  function rect(x,y,b,a,col){g.fillStyle=col;g.fillRect(x,y,b,a)}
  function path(points,col,width=1,fill=false){
    g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    if(fill){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=width;g.stroke()}
  }
  function poly(coords,col){path(coords,col,0,true)}
  function arc(x,y,r,col,l=2,start=0,end=pi*2,fill=false){
    g.beginPath();g.arc(x,y,r,start,end);
    if(fill){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=l;g.stroke()}
  }
  function disk(x,y,r,col){arc(x,y,r,col,0,0,2*pi,true)}
  function label(t,x,y,size,col=paper,align='left',weight=700,font=letters){
    g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(String(t),x,y);
  }
  function num(t,x,y,size,col=paper,align='center'){label(t,x,y,size,col,align,700,digits)}
  function bevel(x,y,b,a,col=panel,k=9){
    poly([[x,y],[x+b-k,y],[x+b,y+k],[x+b,y+a],[x+k,y+a],[x,y+a-k]],col);
  }
  function btn(cmd,name,x,y,b,a=38,hot=false){
    buttons.push({cmd,x,y,b,a});
    const light=hover===cmd||hot;
    bevel(x,y,b,a,light?hover===cmd?paper:amber:'#143344',6);
    label(name,x+b/2,y+a/2+1,a>43?18:14,light?ink:paper,'center',900);
  }
  function hit(x,y){
    hover=buttons.find(b=>x/scale>=b.x&&y/scale>=b.y&&x/scale<=b.x+b.b&&y/scale<=b.y+b.a)?.cmd||'';
    return hover;
  }
  function badge(x,y,r){
    g.save();g.translate(x,y);g.scale(r/30,r/30);
    for(let i=0;i<3;i++)for(const d of [-1,1]){
      poly([[d*(33-i*5),-12+i*8],[d*9,-12+i*8],[d*9,-7+i*8],[d*(29-i*5),-7+i*8]],amber);
    }
    g.beginPath();g.moveTo(0,-27);g.bezierCurveTo(-4,-12,-17,-5,-13,8);
    g.bezierCurveTo(-6,28,18,18,13,1);g.lineTo(9,-9);g.lineTo(6,-3);g.closePath();
    g.fillStyle=red;g.fill();
    poly([[0,-9],[7,8],[0,15],[-6,8]],paper);g.restore();
  }
  function tape(x,y,value,right,p){
    const step=right?10:5,unit=right?'ALT   M':'IAS   M/S',limit=right?20:p.stallSpeed;
    g.save();g.translate(x,y);
    const d=right?-1:1;
    g.scale(d,1);
    const fade=g.createLinearGradient(0,-116,0,116);
    fade.addColorStop(0,'#061c2a00');fade.addColorStop(.26,'#061c2aae');
    fade.addColorStop(.74,'#061c2aae');fade.addColorStop(1,'#061c2a00');
    rect(0,-116,78,232,fade);
    for(let a=0;a<2;a++){
      const q=a?82:80;
      rect(q,-101,1,202,line);
    }
    for(let k=Math.floor(value/step)-3;k<=Math.floor(value/step)+3;k++){
      const offset=(value/step-k)*32;
      if(k<0||Math.abs(offset)>103)continue;
      const col=k*step<limit?red:paper;
      rect(61,offset,17,2,col);rect(70,offset-16,8,1.2,col);
      g.save();g.scale(d,1);num(k*step,36*d,offset,16,col);g.restore();
    }
    poly([[-4,-28],[85,-28],[103,0],[85,28],[-4,28]],ink);
    path([[-4,-28],[85,-28],[103,0],[85,28],[-4,28]],amber,2.4);
    g.scale(d,1);num(Math.round(value),43*d,2,value>=1000?29:40,paper);
    bevel(right?-88:-4,-140,92,29,panel,5);
    label(unit,42*d,-124,15,amber,'center',900);
    const text=right?(p.vs>0?'+':'')+p.vs.toFixed(1)+' VS':'MIN '+Math.ceil(p.stallSpeed);
    bevel(right?-88:-4,114,92,27,panel,5);num(text,42*d,128,15,p.vs<-6&&right?red:paper);
    g.restore();
  }
  function heading(p,dest){
    const bearing=Math.atan2(dest.x-p.x,p.z-dest.z);
    const drift=wrap(bearing-p.heading)/rad;
    const grad=g.createLinearGradient(c-236,0,c+236,0);
    grad.addColorStop(0,'#03172800');grad.addColorStop(.22,panel);grad.addColorStop(.78,panel);grad.addColorStop(1,'#03172800');
    rect(c-236,0,472,70,grad);
    for(let i=-9;i<=9;i++){
      const deg=(Math.round(p.heading/rad/5)+i)*5,angle=(deg%360+360)%360;
      const x=c+(deg-p.heading/rad)*4.66;
      if(Math.abs(x-c)<47)continue;
      rect(x,41,1.6,angle%15?7:14,paper);
      if(!(angle%15))num(({0:'N',90:'E',180:'S',270:'W'})[angle]||String(angle).padStart(3,'0'),x,24,16);
    }
    const dx=c+clamp(drift*4.66,-208,208);
    poly([[dx-8,64],[dx,54],[dx+8,64]],ice);
    bevel(c-47,7,94,44,ink,8);num(compass(p.heading)+'°',c,31,31,amber);
    bevel(c-24,67,48,20,ink,4);label('HDG',c,78,13,dim,'center',900);
    return drift;
  }
  function nav(s,x,y,r,overview=false,previous=null){
    const p=s.plane,focus=overview?{x:0,z:0}:p;
    const zoom=r/(overview?2950:1320);
    g.save();g.translate(x,y);disk(0,0,r+6,ink);arc(0,0,r+2,line,1.5);
    g.beginPath();g.arc(0,0,r,0,pi*2);g.clip();
    g.save();g.rotate(overview?0:-p.heading);
    g.translate(-focus.x*zoom,-focus.z*zoom);
    g.drawImage(map,-3840*zoom,-3840*zoom,7680*zoom,7680*zoom);
    for(let i=-3300;i<3300;i+=500){
      rect(i*zoom,-3500*zoom,.75,7000*zoom,'#ffffff25');
      rect(-3500*zoom,i*zoom,7000*zoom,.75,'#ffffff25');
    }
    rect(strip.x*zoom-2,strip.north*zoom,4,1210*zoom,paper);
    for(const f of s.cells)disk(f.x*zoom,f.z*zoom,overview?3.5:3,f.fire?red:ice);
    if(s.train)rect(s.train.x*zoom,-2218*zoom-3.5,16,7,amber);
    if(s.rig){
      disk(s.rig.station.x*zoom,s.rig.station.z*zoom,4,amber);
      rect(s.rig.ship.x*zoom-5,s.rig.ship.z*zoom-3,10,6,ice);
    }
    const t=target(s);
    arc(t.x*zoom,t.z*zoom,8,amber,2);
    if(previous?.length>1){
      g.setLineDash([4,3]);path(previous.map(v=>[v[0]*zoom,v[1]*zoom]),'#ffce67',2);g.setLineDash([]);
    }
    if(s.track.length>1){
      path(s.track.map(v=>[v.x*zoom,v.z*zoom]),paper,2);
      for(const v of s.track)if(v.d)disk(v.x*zoom,v.z*zoom,2.7,ice);
    }
    g.translate(p.x*zoom,p.z*zoom);g.rotate(p.heading);
    poly([[0,-10],[7,8],[0,5],[-7,8]],amber);
    g.restore();arc(0,0,r*.59,'#ffffff49',1);
    if(!overview){
      g.rotate(-p.heading);
      for(let j=0;j<36;j++){rect(-.75,-r,1.5,j%3?4:8,line);g.rotate(pi/18)}
      g.translate(0,-r+13);g.rotate(p.heading);label('N',0,0,13,paper,'center',900);
    }
    g.restore();
  }
  function mission(s){
    const j=s.job, list=objectives(s), active=list.findIndex(task=>!task[1]);
    bevel(17,14,321,46,'#081e2cf5',10);
    rect(17,14,5,38,red);
    badge(51,38,21);
    label('FIREBREAK',82,38,23,paper,'left',900);
    num(pad(s.index+1)+' / '+pad(jobs.length),321,39,15,amber,'right');
    bevel(17,62,321,128,'#071d2be0',9);
    label(j.name.toUpperCase(),33,80,16,paper,'left',900);
    num('TASKS '+list.filter(task=>task[1]).length+'/3',320,81,14,dim,'right');
    list.forEach(([title,done,detail],i)=>{
      const y=105+i*23,on=active===i;
      const col=done?lime:on?amber:dim;
      if(on){rect(17,y-11,321,22,'#ffa40024');rect(17,y-11,3,22,amber)}
      if(done)path([[32,y-1],[37,y+4],[44,y-5]],lime,2.4);
      else if(on)poly([[33,y-6],[42,y],[33,y+6]],amber);
      else arc(37,y,4.4,'#93adbc',1.6);
      label(title,53,y+1,15.4,done?lime:on?paper:dim);
      num(done?'OK':detail,319,y+1,14.5,col,'right');
    });
    if(s.rig){
      list.forEach((f,i)=>rect(33+i*95,173,91,5,f[1]?ice:'#456178'));
    }else if(!s.landing){
      const each=290/s.cells.length;
      s.cells.forEach((f,i)=>{
        const x=32+i*each;
        const pending=s.packets?.some(q=>Math.hypot(f.x-q.x,f.z-q.z)<48);
        rect(x,172,each-3,7,!f.fire?ice:pending?'#447b99':f.critical||!['pair','scoop'].includes(j.type)?'#f87743':'#52403b');
        if(f.fire>0)rect(x,172,(each-3)*clamp(f.wet/375),7,ice);
        if(pending&&f.fire>0)rect(x,172,each-3,2,paper);
      });
    }else{
      const dx=s.plane.x-strip.x;
      rect(34,174,286,2,'#7794a1');
      rect(153,172,48,6,'#5d916e');
      rect(175,169,3,12,paper);
      rect(175+clamp(dx*.86,-141,141),169,5,12,amber);
    }
    buttons.push({cmd:'jobs',x:17,y:14,b:321,a:176});
  }
  function cue(s,t,drift,inside=false){
    const p=s.plane, dist=Math.hypot(t.x-p.x,t.z-p.z);
    if(s.rig){
      const r=s.rig,seek=r.phase==='seek',gap=r.estimate?.miss??Infinity,can=!seek&&gap<r.radius;
      const actual=seek?r.station:r.ship;
      const point=project(camera,actual.x,actual.y+(seek?7:14),actual.z,w,h);
      if(!r.cargo){
        const x=point.visible?clamp(point.x,222,w-222):drift>0?w-224:224;
        const y=point.visible?clamp(point.y,220,h*.72):h*.44;
        const color=can?lime:seek?amber:ice;
        if(point.visible&&Math.abs(point.x-x)<65){
          arc(x,y,39,ink,6);arc(x,y,39,color,3);
          for(let j=0;j<4;j++)arc(x,y,45,paper,3,j*pi/2-.18,j*pi/2+.18);
        }else{
          label(drift>0?'▶':'◀',x,y,28,color,'center');
        }
        rounded(x-85,y-81,170,28,7,ink);
        num((seek?'LIFT':'SHIP')+'   '+Math.round(Math.hypot(actual.x-p.x,actual.z-p.z))+' m',x,y-66,16,color);
        if(!seek&&r.estimate){
          const mark=project(camera,r.estimate.foot.x,6,r.estimate.foot.z,w,h);
          if(mark.visible&&mark.y<h*.78&&mark.x>155&&mark.x<w-155){
            arc(mark.x,mark.y,16,can?lime:amber,3);disk(mark.x,mark.y,3,paper);
          }
        }
      }
      return {can,dist,drift,bearing:compass(Math.atan2(t.x-p.x,p.z-t.z))};
    }
    const scoop=s.job.type==='scoop'&&s.scooped<1500||s.job.type==='patrol'&&s.leg<2;
    const point=project(camera,t.x,t.y+(s.landing||scoop?6:22),t.z,w,h);
    const aim=sight(s,s.bankMode);
    const foot=project(camera,aim.x,aim.y+2,aim.z,w,h);
    const near=s.cells.some(f=>f.fire>0&&(f.critical||!['pair','scoop'].includes(s.job.type))&&Math.hypot(f.x-aim.x,f.z-aim.z)<49);
    const can=near&&p.tanks[0]+p.tanks[1]>0;
    const col=s.landing?lime:scoop?ice:can?lime:amber;
    if(s.train&&s.phase==='live'){
      const engine=project(camera,s.train.x,68,-2218,w,h);
      if(engine.visible&&engine.x>160&&engine.x<w-160&&engine.y>165&&engine.y<h-215&&Math.abs(engine.x-c)>186){
        bevel(engine.x-51,engine.y-29,102,24,ink,6);
        label('EXPRESS',engine.x,engine.y-16,14,amber,'center',900);
        poly([[engine.x-5,engine.y-5],[engine.x+5,engine.y-5],[engine.x,engine.y+4]],amber);
      }
    }
    if((!s.saved||s.landing&&!p.ground)&&!['won','lost'].includes(s.phase)){
      let x=point.x,y=point.y;
      const off=!point.visible||x<162||x>w-162||y<127||y>h*.95;
      if(off){
        x=drift<0?210:w-210;y=h*.36;
        if(point.visible&&point.y>h*.8&&Math.abs(drift)<65)y=h*(inside?.54:.74);
        g.save();g.translate(x,y);g.rotate(drift<0?pi:0);
        poly([[-6,-14],[14,0],[-6,14]],col);g.restore();
      }else{
        const radius=clamp(18700/Math.max(dist,1),34,53);
        if(y>h*.417&&(inside||Math.abs(x-c)<318)){
          path([[x,h*.417],[x,Math.min(y,h*.493)]],col,1.5);y=h*.417;
        }
        arc(x,y,radius,ink,6);arc(x,y,radius,col,3.7);
        for(let j=0;j<4;j++)arc(x,y,radius+6,paper,3,j*pi/2-.235,j*pi/2+.235);
        disk(x,y,3,col);
        y-=radius+10;
      }
      const title=s.landing?'RWY 36':scoop?'SCOOP':s.train?'SPAN '+(s.cells.indexOf(t)+1):s.job.type==='pair'?(t===s.cells[0]?'CREW A':'CREW B'):'FIRE LINE';
      const text=title+'   '+Math.round(dist)+' m';
      bevel(x-86,y-34,172,29,ink,5);label(text,x,y-18,16,col,'center',900);
    }
    if(!s.landing&&!scoop&&!p.ground&&foot.visible&&foot.y<h*(inside?.58:.83)&&Math.abs(foot.x-c)<w*.35){
      const x=foot.x,y=foot.y;
      const belowGauge=(x>w-313||x<313)&&y>h-211;
      if(!belowGauge&&(y<h*.56||Math.abs(x-c)>w*.26)){
        g.save();g.translate(x,y);g.scale(1,.53);
        arc(0,0,27,ink,7);arc(0,0,27,can?lime:ice,4);rect(-37,-2,74,4,ice);g.restore();
      }
    }
    return {can,scoop,dist,foot,drift,bearing:compass(Math.atan2(t.x-p.x,p.z-t.z))};
  }
  function power(s){
    const p=s.plane,x=86,y=h-93;
    disk(x,y,64,panel);
    arc(x,y,55,'#415765',7,.73*pi,2.27*pi);
    arc(x,y,55,p.fuel>0?amber:red,7,.73*pi,(.73+1.54*p.throttle)*pi);
    g.save();g.translate(x,y);g.rotate(-.77*pi);
    for(let n=0;n<=20;n++){rect(-1,-49,2,n%5?4:9,paper);g.rotate(1.54*pi/20)}
    g.restore();
    label('THR',x,y-18,14,amber,'center',900);
    num(Math.round(p.throttle*100)+'%',x,y+8,27);
    num(Math.round(p.rpm*2400),x,y+35,14,dim);
    bevel(154,h-122,148,77,panel);
    label('FUEL',166,h-101,15,dim);num(Math.ceil(p.fuel)+' L',289,h-101,20,p.fuel<12?red:paper,'right');
    rect(166,h-86,123,6,'#485b66');rect(166,h-86,123*p.fuel/s.job.fuel,6,p.fuel<12?red:amber);
    label('HULL',166,h-62,15,dim);num(Math.ceil(100-p.damage)+'%',289,h-62,18,p.damage>20?red:lime,'right');
  }
  function tanks(s){
    if(s.rig){slingPanel(s,h-76);return}
    const p=s.plane,y=h-90,total=p.tanks[0]+p.tanks[1];
    bevel(c-228,y,456,68,panel,14);
    for(let i=0;i<2;i++){
      const f=2*p.tanks[i]/p.spec.capacity;
      const active=!s.bankMode||s.bankMode===2*i-1;
      for(let n=0;n<15;n++)rect(c+(i?1:-1)*(76+n*9)-(i?0:7),y+16,7,18,n<15*f?(active?ice:'#437889'):'#364f5b');
      num((i?'R ':'L ')+Math.round(p.tanks[i]),c+(i?143:-143),y+50,15,active?paper:dim);
    }
    num(Math.round(total)+' L',c,y+26,25,ice);
    label(p.scooping?'SCOOPING':p.dropping?'RELEASING':'WATER',c,y+50,14,paper,'center',900);
  }
  function state(s,radio){
    const p=s.plane,y=h-135;
    bevel(w-273,y,253,91,panel);
    const gear=p.gear===1?'DOWN':p.gear===0?'UP':'MOVING';
    const phase=s.phase==='lost'?'ABORTED':p.water?'ON WATER':p.ground?'ON STRIP':p.stall?'STALL':p.glide?'APPROACH':p.fuel<=0?'GLIDE':'AIRBORNE';
    label(phase,w-258,y+22,16,p.stall||s.phase==='lost'?red:lime);
    num('G  '+gear,w-34,y+22,15,paper,'right');
    rect(w-258,y+39,222,1,line);
    label('AGL',w-258,y+58,14,dim);num(Math.floor(p.agl)+' m',w-142,y+58,17,paper,'right');
    label('BANK',w-258,y+77,14,dim);num(Math.round(p.bank/rad)+'°',w-142,y+77,17,paper,'right');
    num(clock(Math.max(0,s.job.limit-s.time)),w-35,y+68,25,amber,'right');
    label('H  HELP     T  MISSIONS     P  PAUSE',22,h-18,13,paper);
    label((s.assist?'F  ASSIST ON':'F  ASSIST OFF')+'     M  '+(radio.muted?'MUTED':Math.round(radio.volume*100)+'%')+'     R  RETRY',w-21,h-18,13,paper,'right');
  }
  function advice(s,aim,compact){
    const p=s.plane,total=p.tanks[0]+p.tanks[1];
    let msg='STEER   A / D     •     PITCH   W / S',col=paper;
    if(p.ground&&!p.water&&!s.landing)msg=p.speed<40?'HOLD SHIFT    /    FULL POWER':'PULL UP    /    HOLD S';
    else if(s.landing)msg=p.ground?'B    BRAKE TO A STOP':!p.down?'G    LOWER GEAR':p.glide?'GLIDE ASSIST    /    HOLD B':s.assist?'LINE UP    /    HOLD B TO GUIDE':p.agl<12?'FLARE    /    S     •     BRAKE    /    B':'DESCEND    /    W     •     BRAKE    /    B';
    else if(aim.scoop||p.scooping)msg=p.scooping?'HOLD E    /    FILL & CLIMB':p.agl>70?'DESCEND TO 60 M    /    W':p.y>p.agl+1?'HEAD SOUTH    /    180°':'HOLD E    /    SKIM THE LAKE';
    else if(p.water)msg='SHIFT    /    POWER     •     S    LIFT';
    else if(s.saved)msg='LINE HELD    /    CLIMB CLEAR';
    else if(p.dropping){msg='WATER DROP   /   '+(s.bankMode<0?'LEFT':s.bankMode?'RIGHT':'BOTH')+'   •   '+dropPlan(s).seconds.toFixed(1)+' s';col=ice}
    else if(s.packets?.length){const a=s.packets.at(-1);msg='WATER IN FLIGHT    /    '+(a.t+a.born-s.time).toFixed(1)+' s';col=ice}
    else if(total<2)msg='EMPTY    /    SKIM LAKE WITH E';
    else if(s.bankMode&&p.tanks[s.bankMode>0?1:0]<1)msg='C    /    SWITCH TANK';
    else if(aim.can){msg=s.train?'PULSE SPACE    /    NOW':'HOLD SPACE    /    DROP NOW';col=lime}
    else if(aim.dist<710)msg='LINE UP    /    HOLD SPACE ON GREEN';
    if(Math.abs(aim.drift)>11&&!p.ground&&!p.dropping&&!s.saved&&!aim.scoop&&total>0){
      msg=(aim.drift>0?'BANK RIGHT':'BANK LEFT')+'    /    HDG '+aim.bearing+'°';
    }
    if(s.flashTime>0&&s.saved&&!s.landing)msg=s.flash;
    if(s.train&&!s.replay){
      const next=s.cells.find(f=>f.fire>0);
      const seconds=next?Math.ceil((s.train.x-next.x-21)/s.train.speed):0;
      bevel(c-152,102,304,44,panel,6);
      num(next?'TRAIN TO SPAN '+(s.cells.indexOf(next)+1)+'   '+seconds+' s':'96 ABOARD   /   ROUTE CLEAR',c,125,18,!next?lime:seconds<=6?red:amber);
      if(s.saved)msg='ALL CLEAR   /   96 SAFE';
      else if(!p.dropping&&aim.can){msg='PULSE SPACE    /    NOW';col=lime}
      else if(!p.dropping&&s.foam>0&&total>0)msg='SHORT BURSTS    /    Y FOR FOAM';
    }
    if(p.foaming){msg='FOAM   /   WIDE DISPERSAL';col='#ffbdb6'}
    if(s.rig){msg=slingInstructions(s);col=aim.can?lime:amber}
    if(s.job.type==='patrol'&&p.agl<46&&p.agl>16&&p.z>400&&s.leg===1&&p.speed>60)msg='B    /    SLOW BELOW 60 M/S';
    if(p.water&&p.speed<=29)msg='SHIFT    /    POWER UP TO SCOOP';
    if(p.water&&p.speed>62)msg='B    /    SLOW BELOW 62 M/S';
    if(s.time>s.job.limit-10)col=red;
    if(p.stall){msg='STALL    /    NOSE DOWN + POWER';col=red}
    if(p.gear>0&&p.agl>26&&!s.landing){msg='G    /    RETRACT GEAR';col=amber}
    if(!p.ground&&!s.landing&&p.agl<16&&!aim.scoop&&p.y>p.agl+1){msg='PULL UP    /    TERRAIN';col=red}
    if(compact)return {msg,col};
    if(s.phase==='live'&&s.air.lift>1.5&&p.agl<150){
      const danger=p.agl<54&&s.air.buffet>.36;
      const x=24;
      bevel(x,h-195,250,33,danger?red:panel,7);
      label(danger?'HEAT   /   HULL −'+Math.round(s.air.buffet*9)+'% PER SEC':'THERMAL    +'+s.air.lift.toFixed(1)+' m/s',x+125,h-177,16,danger?ink:amber,'center',900);
    }
    if(s.phase==='live'){
      bevel(c-209,h-135,418,39,col===paper?panel:col,8);
      label(msg,c,h-114,18,col===paper?paper:ink,'center',900);
    }
  }
  function approach(s){
    const p=s.plane;
    if(!s.landing||p.ground||s.phase==='lost'||s.replay)return;
    const x=c-134,y=101,sink=p.vs,fast=p.speed>60;
    bevel(x,y,268,46,panel,7);
    label('FINAL',x+13,y+16,14,amber,'left',900);
    label(fast?'FAST':p.speed<p.stallSpeed?'SLOW':'SPD OK',x+13,y+33,13,fast||p.stall?red:lime);
    num('SINK  '+Math.max(0,-sink).toFixed(1)+' m/s',x+252,y+18,16,sink<-4?amber:paper,'right');
    rect(x+92,y+34,155,3,'#4a6674');
    rect(x+92,y+34,77,3,lime);rect(x+193,y+34,54,3,red);
    rect(x+92+clamp(-sink*19,0,154),y+29,4,12,paper);
  }
  function hangar(s){
    const spec=s.plane.spec;
    const vignette=g.createLinearGradient(0,0,0,h);
    vignette.addColorStop(0,'#00121de6');vignette.addColorStop(.28,'#00121d00');
    vignette.addColorStop(.65,'#00121d00');vignette.addColorStop(1,'#03101efe');
    rect(0,0,w,h,vignette);
    badge(57,55,32);
    label('FIREBREAK    /    FLEET',108,42,19,paper,'left',900);
    label('BAY 03     •     SANTA LUCIA',108,68,14,dim);
    btn('go','ENTER   /   SELECT',w-255,30,220,46,true);
    label('DRAG TO ORBIT     /     WHEEL TO ZOOM',w-36,99,13,paper,'right');
    label(spec.code+'    /    '+spec.role,41,h-144,17,amber,'left',900);
    label(spec.name,38,h-92,60,paper,'left',1000);
    label(spec.tip,42,h-43,17,paper);
    btn('select0','01   OSPREY',w-424,h-160,182,42,!s.plane.model);
    btn('select1','02   KITE',w-222,h-160,182,42,!!s.plane.model);
    num('WATER    '+spec.capacity+' L     •     SPAN    '+spec.span+' m',w-40,h-88,17,paper,'right');
    num('DRY    '+spec.mass+' kg     •     FLOW    '+2*spec.flow+' L/s',w-40,h-59,17,paper,'right');
    label('TAB     /     COMPARE AIRCRAFT',w-40,h-28,13,dim,'right');
  }
  function rounded(x,y,b,a,r,col,border=null){
    g.beginPath();g.roundRect(x,y,b,a,r);g.fillStyle=col;g.fill();
    if(border){g.strokeStyle=border;g.lineWidth=1;g.stroke()}
  }
  function flightDeck(s,radio,inside=false){
    const p=s.plane,base=h-73;
    if(!inside){
      const shade=g.createLinearGradient(0,h-150,0,h);
      shade.addColorStop(0,'#04142200');shade.addColorStop(.5,'#03132083');shade.addColorStop(1,'#031320eb');rect(0,h-150,w,150,shade);
    }
    const top=g.createLinearGradient(0,0,0,147);
    top.addColorStop(0,'#051a2aa0');top.addColorStop(1,'#09203700');rect(0,0,w,147,top);
    const t=target(s),drift=wrap(Math.atan2(t.x-p.x,p.z-t.z)-p.heading)/rad;
    g.save();g.shadowColor='#001624';g.shadowBlur=4;
    for(let i=-9;i<=9;i++){
      const d=Math.round(p.heading/rad/5)*5+i*5,x=c+4.63*(d-p.heading/rad);
      if(Math.abs(x-c)<61)continue;
      const n=(d%360+360)%360;
      rect(x,39,1.6,n%15?5:12,paper);
      if(!(n%15))num(({0:'N',90:'E',180:'S',270:'W'})[n]||pad(n).padStart(3,'0'),x,25,16);
    }
    g.restore();
    rounded(c-55,13,110,48,9,'#071e2eef','#ffffff57');
    num(compass(p.heading)+'°',c,37,32,paper);
    const tick=c+clamp(drift*4.63,-216,216);
    poly([[tick-6,69],[tick,59],[tick+6,69]],amber);
    const list=objectives(s),active=list.findIndex(t=>!t[1]);
    rounded(22,21,294,134,13,'#051c2cce','#e5f5f737');
    badge(54,49,23);
    label('FIREBREAK',86,48,22,paper,'left',1000);
    num(pad(s.index+1)+' / '+pad(jobs.length),299,48,15,amber,'right');
    rect(39,70,257,1,'#bdd9e452');
    label(s.job.name.toUpperCase(),40,88,14,dim,'left',800);
    const on=list[active<0?2:active];
    label(active<0?'All objectives met':on[0],40,112,17,paper,'left',800);
    num(active<0?'✓':on[2],299,112,16,active<0?lime:amber,'right');
    const plan=dropPlan(s);
    const bars=s.landing||s.rig?list:s.cells;
    bars.forEach((f,i)=>{
      const width=260/bars.length,x=40+i*width;
      const soon=!s.rig&&!s.landing&&s.packets?.some(q=>Math.hypot(q.x-f.x,q.z-f.z)<48);
      const done=s.landing||s.rig?f[1]:!f.fire;
      rounded(x,134,width-3,6,2,done?ice:soon?'#a4c7d9':s.landing?'#385066':red);
      if(!s.landing&&f.fire&&f.wet>0)rect(x,134,(width-3)*clamp(f.wet/375),6,ice);
      if(!s.landing&&plan.likely.includes(f)&&!soon)rect(x,143,width-3,3,ice);
    });
    buttons.push({cmd:'jobs',x:22,y:21,b:294,a:134});
    nav(s,w-95,92,65);
    rounded(w-261,26,83,49,8,'#061b2cc7');
    label('WIND',w-248,39,12,dim);
    num(Math.round(Math.hypot(s.air.x,s.air.z))+' m/s',w-248,60,16,paper,'left');
    g.save();g.translate(w-193,40);g.rotate(Math.atan2(s.air.x,-s.air.z)-p.heading);
    poly([[0,-9],[5,7],[0,4],[-5,7]],ice);g.restore();
    if(inside&&s.glance>.18){
      const warning=p.stall?'STALL    /    LOWER THE NOSE':p.agl<16&&!p.ground?'LOW ALTITUDE':'TAB    /    RELEASE TO LOOK UP';
      rounded(c-182,101,364,37,8,panel);
      label(warning,c,120,16,warning.startsWith('TAB')?amber:red,'center',900);
      return;
    }
    const aim=cue(s,t,drift,inside);
    if(inside){
      approach(s);
      const a=advice(s,aim,true);
      if(s.phase==='live'){
        const width=Math.max(245,Math.min(462,a.msg.length*10.95+40));
        rounded(c-width/2,h*.625,width,35,10,'#061c2ce8',a.col+'99');
        label(a.msg,c,h*.625+18,16,a.col,'center',900);
        rounded(27,h*.625,160,35,9,panel);
        num('HULL '+Math.max(0,Math.round(100-p.damage))+'%',107,h*.625+18,17,p.damage>20?red:lime);
        rounded(w-187,h*.625,160,35,9,panel);
        num(clock(Math.max(0,s.job.limit-s.time)),w-107,h*.625+18,18,amber);
      }
      return;
    }
    for(const right of [false,true]){
      const x=right?w-74:74,y=h*.5;
      const value=right?p.y:p.speed;
      const dangerous=right?p.agl<14&&!p.ground&&p.y>p.agl+1&&!s.landing:p.stall;
      g.save();g.translate(x,y);
      const d=right?-1:1;
      for(let i=-6;i<=6;i++){
        const offset=22*(i+(value/(right?5:2.5))%1);
        g.globalAlpha=clamp(1-Math.abs(offset)/110);
        const len=i%2?7:14;
        rect(d*55,offset,len*d,2,paper);
      }
      g.globalAlpha=1;
      rounded(-48,-51,96,103,11,'#051b2bce','#efffff55');
      rect(d===1?46:-49,-28,3,57,dangerous?red:amber);
      label(right?'ALTITUDE':'AIRSPEED',0,-33,13,amber,'center',900);
      num(Math.max(0,Math.round(value)),0,0,value>=1000?29:39,dangerous?red:paper);
      label(right?'M':'M/S',0,32,14,paper,'center');
      g.restore();
    }
    approach(s);
    const adviceLine=advice(s,aim,true);
    if(s.phase==='ready')return;
    const status=s.phase==='lost'?'ABORTED':p.scooping?'SCOOPING':p.ground?p.water?'ON WATER':'ON STRIP':p.stall?'STALL':p.glide?'APPROACH':p.fuel<=0?'GLIDE':'AIRBORNE';
    const left=29,right=w-29;
    function meter(x,y,name,value,frac,col){
      label(name,x,y,13,dim);num(value,x+156,y,17,paper,'right');
      rounded(x,y+13,156,4,2,'#b2cfed4e');if(frac>0)rounded(x,y+13,156*clamp(frac),4,2,col);
    }
    g.save();g.shadowBlur=5;g.shadowColor='#001427';
    const throttle=p.throttle;
    arc(left+42,base+7,39,'#a5bbc360',5,.76*pi,2.24*pi);
    if(throttle)arc(left+42,base+7,39,amber,5,.76*pi,(.76+1.48*throttle)*pi);
    num(Math.round(100*throttle)+'%',left+42,base+4,20);
    label('THR',left+42,base+28,12,dim,'center');
    meter(left+109,base-15,'FUEL',Math.ceil(p.fuel)+' L',p.fuel/s.job.fuel,p.fuel<12?red:amber);
    meter(left+109,base+23,'HULL',Math.max(0,Math.ceil(100-p.damage))+'%',1-p.damage/100,p.damage>20?red:lime);
    if(s.rig)slingPanel(s,base);
    else{
    const total=p.tanks[0]+p.tanks[1],single=s.bankMode===0?'BOTH':s.bankMode>0?'RIGHT':'LEFT';
    num(Math.round(total)+' L',c,base+17,24,ice);
    label(single+'   /   '+(s.metered?'TRAIL':'FULL'),c,base+43,12,dim,'center',900);
    for(let i=0;i<2;i++)for(let j=0;j<17;j++){
      const active=!s.bankMode||s.bankMode===i*2-1;
      const depth=2*p.tanks[i]/p.spec.capacity;
      rect(c+(i?1:-1)*(71+j*6.75)-(i?0:4.9),base+10,4.9,16,j<17*depth?active?ice:'#5496ae':'#adc3ce66');
    }
    }
    const alarm=p.damage>=21||p.stall;
    label(status,right-267,base-15,15,alarm?red:lime);
    num(clock(Math.max(0,s.job.limit-s.time)),right,base-16,28,amber,'right');
    label('AGL  '+Math.floor(p.agl)+' m',right-267,base+14,15,paper);
    num((p.vs>0?'+':'')+p.vs.toFixed(1)+' m/s',right-95,base+14,15,paper,'right');
    label('G  '+(p.gear>.94?'DOWN':p.gear<.05?'UP':'MOVING'),right,base+14,13,dim,'right');
    label('BANK  '+Math.round(p.bank/rad)+'°',right-267,base+43,13,dim);
    num(s.rig?'E   WINCH':'Y   FOAM  '+Math.round(s.foam)+' L',right,base+43,14,'#ffc5af','right');
    if(!s.landing&&!p.ground&&plan.seconds>0&&s.phase==='live'&&!s.saved){
      const covered=Math.round(plan.span);
      const estimate=plan.likely.length;
      const forecast=estimate?'~'+estimate+' HIT'+(estimate===1?'':'S'):aim.dist>plan.span+200?'OUTSIDE':'NO HITS';
      rounded(right-251,base-80,251,30,8,'#051b2bcc');
      label('I   '+(s.metered?'TRAIL':'FULL')+'   '+covered+' m',right-238,base-64,14,paper);
      num(forecast,right-12,base-64,14,estimate?ice:amber,'right');
    }
    if(s.air.lift>1.5&&p.agl<150){
      const danger=p.agl<54&&s.air.buffet>.36;
      rounded(left,base-80,212,30,8,'#051b2bc9');
      label(danger?'HEAT   /   HULL AT RISK':'THERMAL   +'+s.air.lift.toFixed(1)+' m/s',left+106,base-64,15,danger?red:amber,'center');
    }
    g.restore();
    if(s.phase==='live'){
      const {msg,col}=adviceLine;
      const width=Math.max(245,Math.min(458,msg.length*10.9+42));
      rounded(c-width/2,base-49,width,37,18,'#061c2ce8',col+'99');
      label(msg,c,base-30,17,col,'center',900);
    }
  }
  function slingPanel(s,base){
    const r=s.rig,pass=r.phase==='seek',aim=r.estimate;
    const item=(left,title,data,col=paper)=>{
      label(title,left,base+8,12,dim,'center',900);
      num(data,left,base+32,19,col);
    };
    item(c-145,'CABLE',Math.round(r.length)+' m',ice);
    if(pass){
      const height=(r.hook||rigPoint(s.plane,r)).y;
      item(c,'HOOK ALT',Math.round(height)+' m',Math.abs(height-31)<11?lime:amber);
      item(c+145,'CATCH SPEED','< 64 m/s',s.plane.speed>64?red:paper);
    }else{
      item(c,r.cargo?'CARGO ALT':'STRAIN',r.cargo?Math.round(r.cargo.y)+' m':Math.round(r.stress*100)+'%',r.stress>.48?red:lime);
      item(c+145,r.accuracy==null?'DROP ERROR':'MISS DIST.',Math.round(r.accuracy??aim?.miss??0)+' m',aim?.miss<56?lime:amber);
    }
  }
  function draw(s,menu,book,radio,view,classic){
    g.clearRect(0,0,w,h);buttons=[];
    if(menu==='hangar'){hangar(s);return}
    if(s.phase==='won'&&s.phaseTime>.36&&!menu){debrief(s,book);return}
    if(!classic||view===5)flightDeck(s,radio,view===5);
    else{
    const p=s.plane,t=target(s);
    const fade=g.createLinearGradient(0,h-193,0,h);
    fade.addColorStop(0,'#00101b00');fade.addColorStop(1,'#00101bc9');rect(0,h-193,w,193,fade);
    const drift=heading(p,t);
    const aim=cue(s,t,drift);
    mission(s);approach(s);
    tape(23,h*.49,p.speed,false,p);tape(w-23,h*.49,p.y,true,p);
    nav(s,w-102,102,76);
    bevel(w-265,21,102,61,panel,8);
    label('WIND',w-253,38,13,dim);
    num(Math.round(Math.hypot(s.air.x,s.air.z))+' m/s',w-253,62,17,ice,'left');
    g.save();g.translate(w-195,41);g.rotate(Math.atan2(s.air.x,-s.air.z)-p.heading);
    poly([[0,-12],[6,8],[0,5],[-6,8]],ice);g.restore();
    power(s);state(s,radio);if(s.phase!=='ready')tanks(s);advice(s,aim);
    if(!s.rig&&!s.landing&&s.phase==='live'){
      bevel(w-270,h-177,249,35,panel,6);
      label('Y   FOAM',w-257,h-158,14,'#ffbdb6','left',900);
      rect(w-168,h-164,69,10,'#3b4e58');rect(w-168,h-164,69*s.foam/900,10,'#ff9989');
      num(Math.ceil(s.foam)+' L',w-31,h-158,15,paper,'right');
    }
    }
    if(s.phase==='ready'&&!menu&&view===5){
      if(s.glance<.18){
        btn('jobs','T   MISSIONS',28,h*.625,160,35);
        btn('go','ENTER    /    FLY',c-109,h*.625,218,35,true);
        btn('cabin','O   CHASE',w-188,h*.625,160,35);
        rounded(c-149,101,298,36,8,panel);
        label('HOLD TAB   /   INSPECT DIALS',c,119,15,amber,'center',900);
      }
    }else if(s.phase==='ready'&&!menu){
      rounded(c-300,h-181,600,157,14,'#061e2ded','#ffffff4b');
      label(s.job.name.toUpperCase(),c-273,h-150,24,paper,'left',900);
      btn('go','ENTER    /    FLY',c+91,h-169,188,39,true);
      wrapText(s.job.note,c-273,h-110,544,20,16);
      btn('jobs','T   MISSIONS',c-274,h-69,171,34);
      btn('help','H   CONTROLS',c-86,h-69,171,34);
      btn('hangar','N   HANGAR',c+102,h-69,171,34);
      if(!classic){
        label(s.rig?'P   PAUSE     /     U   HUD':'O   COCKPIT    /    U   HUD',29,h-43,14,dim);
        label(s.plane.spec.code+'   '+s.plane.spec.name,w-29,h-43,17,paper,'right',900);
      }
    }
    if(s.replay){
      bevel(c-236,96,472,42,ink,8);
      label('●  REPLAY',c-221,115,15,red);
      num(clock(s.time)+' / '+clock(s.replay.duration),c-52,116,16);
      label('K   '+s.replay.rate+'×      V   CAM      J   EXIT',c+211,116,14,amber,'right');
      rect(c-229,134,458*s.time/s.replay.duration,3,ice);
    }
    if(menu||s.phaseTime>.36){buttons=[];sheet(s,menu,book,radio)}
  }
  function wrapText(text,x,y,b,dy,size){
    let row='';
    g.font='600 '+size+'px Arial';
    for(const word of text.split(' ')){
      if(g.measureText(row+word).width>b){label(row,x,y,size,paper,'left',600);row='';y+=dy}
      row+=word+' ';
    }
    label(row,x,y,size,paper,'left',600);
  }
  function debrief(s,book){
    const p=s.plane,deck=s.landing;
    const tint=g.createLinearGradient(0,0,w,0);
    tint.addColorStop(0,'#041724f8');tint.addColorStop(.29,'#041724d4');tint.addColorStop(.54,'#04172400');
    rect(0,0,w,h,tint);
    const lower=g.createLinearGradient(0,h-141,0,h);
    lower.addColorStop(0,'#09172400');lower.addColorStop(1,'#091724df');rect(0,h-141,w,141,lower);
    badge(72,64,30);label('FIREBREAK',118,62,26,paper,'left',900);
    label('MISSION  '+pad(s.index+1)+'    /    '+s.job.sector,42,130,16,lime,'left',900);
    label(s.reason.toUpperCase(),40,179,s.train?43:41,paper,'left',900);
    label('★'.repeat(s.stars)+'☆'.repeat(3-s.stars),40,234,38,amber);
    num(s.score+' PTS',204,237,27,paper,'left');
    const peak=Math.ceil(Math.max(...s.track.map(v=>v.y)));
    const distance=s.track.slice(1).reduce((d,v,i)=>d+Math.hypot(v.x-s.track[i].x,v.z-s.track[i].z),0);
    const y=Math.max(414,h*.56);
    nav(s,167,y,119,true);
    const rows=[
      ['FLIGHT TIME',clock(s.time)],['TRACK',(distance/1000).toFixed(2)+' km'],
      [deck?'TOUCHDOWN':'MAX ALT',deck?Math.abs(s.touchSpeed||0).toFixed(1)+' m/s':peak+' m'],
      s.rig?['DROP ERROR',s.rig.accuracy.toFixed(1)+' m']:['WATER USED',Math.round(s.used)+' L'],['HULL',Math.round(100-p.damage)+'%']
    ];
    for(let i=0;i<rows.length;i++){
      label(rows[i][0],316,y-117+i*52,12,dim);num(rows[i][1],316,y-95+i*52,20,paper,'left');
    }
    const last=s.index===jobs.length-1;
    btn('go',last?'ENTER  /  START OVER':'ENTER  /  NEXT',42,h-97,239,53,true);
    btn('replay','J    REPLAY',296,h-97,141,53);
    label('R   RETRY     /     T   MISSIONS     /     L   LOGBOOK',42,h-24,13,dim);
    g.save();g.shadowColor=ink;g.shadowBlur=8;
    label(s.job.name.toUpperCase(),w-41,h-85,27,paper,'right',900);
    num(p.spec.code+'   /   BEST '+book[s.index].best+' PTS',w-41,h-48,17,amber,'right');g.restore();
  }
  function sheet(s,menu,book,radio){
    rect(0,0,w,h,menu?'#03111d99':'#03111d46');
    const y=h/2-262,x=c-400;
    if(!menu){
      const a=c-321,b=h*.075;
      rounded(a,b,642,236,14,'#081e2cf5','#ffffff40');
      label('INCIDENT REPORT    /    '+s.job.sector,a+24,b+31,15,red,'left',900);
      label(s.reason.toUpperCase(),a+24,b+70,33,paper,'left',1000);
      wrapText(s.tip,a+24,b+109,408,20,17);
      num(clock(s.time)+'   /   '+Math.round(s.plane.speed)+' m/s   /   VS '+s.plane.vs.toFixed(1)+'   /   '+Math.round(s.plane.bank/rad)+'° BANK',a+24,b+154,15,dim,'left');
      nav(s,a+540,b+92,73,true);
      btn('go','ENTER   RETRY',a+24,b+181,176,39,true);
      btn('help','H   HELP',a+210,b+181,110,39);
      btn('jobs','T   MISSIONS',a+330,b+181,130,39);
      btn('replay','J   REPLAY',a+470,b+181,138,39);
      return;
    }
    bevel(x,y,800,524,'#091f2ffa',18);rect(x,y,800,5,amber);
    badge(x+51,y+48,25);
    label(({help:'Flight manual',jobs:'Dispatch board',log:'Pilot logbook',pause:'Flight paused'})[menu].toUpperCase(),x+98,y+50,31,paper,'left',900);
    btn('pause','ESC   CLOSE',x+635,y+26,139);
    rect(x+27,y+83,746,1,line);
    if(menu==='jobs'){
      const selected=/^[1-9]$/.test(hover)?Number(hover)-1:s.index;
      const j=jobs[selected],flight=newFlight(selected,s.assist,s.plane.model),record=book[selected];
      jobs.forEach((job,i)=>{
        const b=y+92+i*39,active=i===selected;
        const a=x+25;
        rect(a,b,371,36,active?'#264e5f':i===8?'#185350':i>5?'#433829':'#102e40');
        if(active)rect(a,b,4,36,amber);
        buttons.push({cmd:String(i+1),x:a,y:b,b:371,a:36});
        num('0'+(i+1),a+28,b+22,18,amber);
        label(job.name,a+59,b+22,17,paper);
        const stars=book[i]?.stars;
        if(stars)label('★'.repeat(stars),a+350,b+21,17,amber,'right');
        else num(i===6?'FULL':(['CLEAR','HAZE','DUSK','NIGHT'])[job.sky],a+351,b+23,15,dim,'right');
      });
      nav(flight,x+596,y+211,110,true,record?.trace);
      label(j.goal.toUpperCase(),x+596,y+347,17,amber,'center',900);
      wrapText(j.note,x+428,y+377,338,19,14);
      num(j.fuel+' L FUEL   /   '+clock(j.limit)+'   /   '+Math.min(j.litres,s.plane.spec.capacity)+' L WATER',x+596,y+452,14,ice);
      label(record?.trace?'Gold trail  /  Last attempt':'North up  /  Target marked in gold',x+596,y+482,14,dim,'center');
      btn('log','L   LOGBOOK',x+24,y+457,143);
      label('Choose flight 1–9',x+198,y+477,16,paper);
    }else if(menu==='log'){
      jobs.forEach((j,i)=>{
        const b=y+92+i*39,active=i===s.index,v=book[i];
        rect(x+27,b,746,36,hover===String(i+1)?'#275267':active?'#224154':i>5?'#463725':'#102e40');
        buttons.push({cmd:String(i+1),x:x+27,y:b,b:746,a:36});
        num('0'+(i+1),x+56,b+23,21,amber);
        label(j.name,x+86,b+23,18,paper);
        label(v?v.tries+' runs  /  '+v.last:'Unflown',x+311,b+24,15,dim);
        num(v?.best?v.best+' pts   '+clock(v.time):'—',x+749,b+24,16,ice,'right');
      });
      label('Press 1–9 or click a flight to restart at its briefing.',x+35,y+473,16,dim);
      btn('jobs','T   MISSIONS',x+603,y+452,166);
    }else if(menu==='help'){
      const commands=[
        ['A / D','Bank left / right'],['W / S','Nose down / pull up'],['SHIFT / Q','More / less thrust'],['Z / X','Rudder trim'],['G  /  B','Toggle gear / hold brake'],['V / U / O','Camera / HUD / cockpit'],
        ['SPACE','Water • right mouse also'],['C','Both → left → right tank'],['E','Hold to scoop at 30–62 m/s'],['F','Toggle pilot assist'],['DRAG','Stick • wheel for throttle'],['Y','Wide foam • costs points']
      ];
      if(s.rig)commands.splice(5,7,['V / U','Camera / HUD'],['E','Lower or retract hook'],['SPACE','Release pump'],['Z / X','Adjust approach'],['F','Toggle pilot assist'],['DRAG','Stick • wheel for throttle'],['R','Retry immediately']);
      commands.forEach(([k,labelText],i)=>{
        const a=x+36+365*Math.floor(i/6),b=y+115+i%6*37;
        num(k,a,b,16,amber,'left');label(labelText,a+113,b,15,paper);
      });
      rect(x+29,y+331,742,1,line);
      wrapText('Roll into turns. Level out to recover speed. If you stall, push the nose down and add power. Touch down wings level with sink below 4 m/s.',x+35,y+355,714,21,16);
      wrapText(s.rig?'Pass over the lift balloon at 70 m. Bank gently to avoid snapping the cable. Release on green. The chute drifts in the wind as the ship moves.':'I switches full / trail flow. Cyan ticks forecast coverage. In cockpit view hold Tab and move the mouse to inspect the gauges. Release Tab to look up.',x+35,y+410,716,21,16);
      btn('assist','F   ASSIST '+(s.assist?'ON':'OFF'),x+32,y+462,180);
      btn('mute',radio.muted?'M   SOUND OFF':'M   SOUND ON',x+220,y+462,170);
      btn('quieter','[   −',x+400,y+462,64);num(Math.round(radio.volume*100)+'%',x+504,y+483,19);
      btn('louder',']   +',x+548,y+462,64);btn('pause','RETURN',x+625,y+462,145,38,true);
    }else{
      label(s.job.name,x+36,y+132,31,amber);
      wrapText(s.job.note,x+36,y+184,393,26,18);
      nav(s,x+600,y+241,127,true);
      btn('go','ENTER   RESUME',x+36,y+300,190,46,true);
      btn('retry','R   RESTART',x+238,y+300,168,46);
      btn('jobs','T   MISSIONS',x+36,y+364,190);btn('help','H   CONTROLS',x+238,y+364,168);
      label(s.rig?'E   Winch      SPACE   Release      U   Instruments':'I   Full / trail flow      U   Instruments      J   Replay after landing',x+36,y+468,17,dim);
    }
  }
  return {resize,draw,hit};
}
