import * as T from './vendor/three.module.min.js';
import {clamp,dice,rad} from './valley.js';
import {part} from './airframe-kit.js';
import {fitGauges} from './gauge-hardware.js';

const amber='#ffbf52',mint='#81ffcb',ice='#82e4ff',red='#ff553c',white='#fff8e7';
const pi=Math.PI,centres=[356,690,1024,1358,1692],axis=193;
const bearing=a=>String((Math.round(a/rad)%360+360)%360).padStart(3,'0');

export function instrumentPanel(scene){
  const panel=new T.Group();scene.add(panel);panel.rotation.x=-.145;
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=460;
  const g=canvas.getContext('2d',{alpha:false}),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  part(panel,new T.PlaneGeometry(2048,460),new T.MeshBasicMaterial({map}));
  const drive=fitGauges(panel,map,centres,axis),angles=[];
  function box(x,y,w,h,fill,r=0){
    g.fillStyle=fill;
    if(!r){g.fillRect(x,y,w,h);return}
    g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  }
  function gradient(y,h,...colors){
    const v=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v;
  }
  function disk(x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=color;g.fill();
  }
  function arc(radius,start,stop,color,width){
    g.beginPath();g.arc(0,0,radius,start-pi/2,stop-pi/2);
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  function shape(fill,...points){
    g.beginPath();g.moveTo(...points[0]);
    for(const pt of points.slice(1))g.lineTo(...pt);
    g.closePath();g.fillStyle=fill;g.fill();
  }
  function text(value,x,y,size,color=white,mono=false){
    g.font=(mono?'bold ':'800 ')+size+'px '+(mono?'Consolas, monospace':'Arial, sans-serif');
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(value,x,y);
  }
  function fastener(x,y,angle){
    disk(x,y,11,'#080d11');disk(x,y,9,gradient(y-9,18,'#c2c7c3','#444f58','#798189'));
    g.save();g.translate(x,y);g.rotate(angle);box(-7,-2,14,4,'#151c24',2);box(-6,2,12,1,'#97a6ad');g.restore();
  }
  function recess(x,y,w,h){
    box(x-3,y-3,w+6,h+6,gradient(y,h,'#04060a','#36434c','#829097'),10);
    box(x,y,w,h,'#020408',8);
    box(x+4,y+4,w-8,h-8,gradient(y,h,'#101a21','#061014','#0a1e20'),5);
  }
  const face=document.createElement('canvas');face.width=2048;face.height=460;
  const rng=dice(372);
  box(0,0,2048,460,gradient(0,460,'#0e151b','#414d56','#2c3741','#1b242f'));
  for(const x of centres){
    box(x-166,27,332,331,'#0c1218',35);
    box(x-163,30,326,326,gradient(30,326,'#67737e','#2a333d','#12171d'),32);
    box(x-161,33,322,318,gradient(33,318,'#303b46','#18222b','#303b45'),29);
    for(const d of [-1,1])for(const e of [-1,1])fastener(x+134*d,axis+134*e,rng()*pi);
    disk(x+4,axis+14,164,'#030508a8');
    disk(x,axis+3,161,'#070d11');
    const enamel=g.createRadialGradient(x,axis-36,9,x,axis,147);
    enamel.addColorStop(0,'#23333e');enamel.addColorStop(.72,'#101b22');enamel.addColorStop(.91,'#09131b');enamel.addColorStop(1,'#020508');
    disk(x,axis,145,enamel);
    recess(x-151,370,302,76);
  }
  for(const x of [94,1954]){
    box(x-90,27,180,420,'#080c11',15);
    box(x-86,31,172,412,gradient(30,415,'#4a555f','#222c37','#101821'),12);
    for(const y of [50,424])for(const d of [-1,1])fastener(x+d*66,y,rng()*pi);
  }
  const pixels=g.getImageData(0,0,2048,460);
  for(let i=0;i<pixels.data.length;i+=4){
    const noise=(rng()-.5)*10;
    for(let j=i;j<i+3;j++)pixels.data[j]+=noise;
  }
  face.getContext('2d').putImageData(pixels,0,0);

  function dial(index,title,value,min,max,count,marks,bands,display,col,lit){
    const angle=v=>rad*(-122+244*clamp((v-min)/(max-min)));
    arc(128,-122*rad,122*rad,'#384650',7);
    for(const [a,b,color] of bands)arc(128,angle(a),angle(b),color,7);
    for(let i=0;i<=count;i++){
      const v=min+i*(max-min)/count,a=angle(v),major=i%marks===0;
      g.save();g.rotate(a);
      box(major?-2.4:-1.4,-122,major?4.8:2.8,major?19:10,lit);
      if(major){
        g.translate(0,i===count||i===0?-91:-85);g.rotate(-a);text(Math.round(v),0,0,21,lit);
      }
      g.restore();
    }
    angles[index]=pi-angle(value);
    text(title,0,38,18,lit);
    recess(-65,53,130,55);
    text(display,0,83,display.length>4?36:43,col,true);
  }
  function attitude(p,lit){
    g.save();g.beginPath();g.arc(0,0,139,0,2*pi);g.clip();g.rotate(-p.bank);
    g.save();g.translate(0,p.pitch/rad*3.6);
    box(-300,-300,600,300,gradient(-152,152,'#06285c','#107dc4','#67c8f3'));
    box(-300,0,600,300,gradient(0,160,'#d68842','#834321','#331d1d'));
    box(-230,-2,460,4,white);
    for(let i=-12;i<=12;i++)if(i){
      const length=i%2?28:58;box(-length/2,i*18-1.4,length,2.8,white);
      if(i%2===0)for(const side of [-1,1])text(Math.abs(i*5),side*47,i*18,17);
    }
    g.restore();arc(124,0,2*pi,'#0b1626e8',33);
    for(const angle of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
      g.save();g.rotate(angle*rad);
      if(!angle)shape(white,[-10,-132],[0,-111],[10,-132]);
      else box(-2.1,-133,4.2,angle%30?11:21,lit);
      g.restore();
    }
    g.restore();
    shape(amber,[-10,-91],[0,-110],[10,-91]);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      box(23,-7,80,15,'#0d151f',4);box(23,-4,15,27,'#0d151f',3);
      box(27,-3,73,7,amber);box(27,-3,7,21,amber);g.restore();
    }
    disk(0,0,9,'#14212c');disk(0,0,5,amber);
    recess(-51,65,102,42);text(Math.round(p.bank/rad)+'°',0,88,31,white,true);
    box(-42,116,84,10,'#637682',5);
    for(const d of [-1,1])box(12*d-1,112,2,18,white);
    disk(clamp(-p.slip*265,-35,35),121,8,white);
  }
  function lightBank(x,title,flags,footer){
    text(title,x,84,21,white);
    flags.forEach(([str,on,color],i)=>{
      const y=112+i*65;
      recess(x-73,y,146,52);
      if(on){
        box(x-68,y+5,136,42,gradient(y,47,color,color+'55',color+'22'),4);
        box(x-64,y+8,128,4,color,2);
      }
      text(str,x,y+29,22,on?color:'#778992');
    });
    text(footer,x,391,22,amber,true);
  }
  function update(s,aspect){
    const p=s.plane,night=s.job.sky===3,sunset=s.job.sky===2;
    const lit=night?'#9affdd':sunset?'#ffedc1':white;
    const scale=Math.min(1,aspect/1.51);
    panel.scale.setScalar(.001*scale);
    panel.position.set(0,-1.155*Math.tan(31.5*rad)+.251*scale,-1.155);
    g.drawImage(face,0,0);
    if(night)box(0,0,2048,460,'#01061491');
    if(sunset)box(0,0,2048,460,gradient(0,460,'#ffa1502e','#dd503000'));
    const low=p.y<280,vs=Math.round(p.vs*10)/10;
    for(const [i,x] of centres.entries()){
      g.save();g.translate(x,axis);
      if(i===0)dial(i,'IAS  M/S',p.speed,0,120,60,10,[[0,p.stallSpeed,red],[p.stallSpeed,82,mint],[82,110,amber],[110,120,red]],String(Math.round(p.speed)),p.stall?red:mint,lit);
      if(i===1)dial(i,'ALT  M',p.y,0,low?300:1500,60,10,low?[[0,20,red],[20,50,amber],[50,110,ice]]:[],String(Math.round(p.y)),white,lit);
      if(i===2)attitude(p,lit);
      if(i===3)dial(i,'VS  M/S',p.vs,-20,20,40,5,[[-20,-6,red],[-6,-3,amber],[-3,6,mint]],(vs>=0?'+':'')+vs.toFixed(1),p.vs< -5?red:mint,lit);
      if(i===4)dial(i,'RPM ×100',p.rpm*24,0,24,48,8,[[3,20,mint],[20,23,amber],[23,24,red]],String(Math.round(p.rpm*2400)),amber,lit);
      arc(136,0,2*pi,night?'#56ffda77':'#02061486',6);
      g.restore();
    }
    const fuel=p.fuel<12?red:mint;
    const readings=[['FUEL',Math.ceil(p.fuel)+' L',fuel,p.fuel/s.job.fuel],
      ['THR',Math.round(p.throttle*100)+'%',white,p.throttle],
      ['HDG',bearing(p.heading)+'°',amber,null],
      ['AGL',Math.round(p.agl)+' M',p.agl<15&&!p.ground?amber:white,null],
      ['WATER',Math.round(p.tanks[0]+p.tanks[1])+' L',ice,(p.tanks[0]+p.tanks[1])/p.spec.capacity]];
    readings.forEach(([name,value,color,level],i)=>{
      const x=centres[i];text(name,x-87,404,23,'#a7c5cd');text(value,x+54,405,37,color,true);
      if(level!==null)for(let k=0;k<25;k++)box(x-135+k*11,431,8,5,level*25>k?color:'#213742');
    });
    lightBank(94,'SYSTEM',[['ENGINE',p.rpm>.1,mint],['ASSIST',s.assist,ice],['GEAR',p.gear>.95,mint],['BRAKE',p.brake,amber]],p.spec.code);
    lightBank(1954,'FLIGHT',[['STALL',p.stall,red],['HEAT',s.air.buffet>.23,red],['SCOOP',p.scooping,ice],['DROP',p.dropping,mint]],s.metered?'TRAIL':'FULL');
    drive(s,angles);map.needsUpdate=true;
  }
  return update;
}
