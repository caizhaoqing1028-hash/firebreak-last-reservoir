import {jobs,newFlight,dispatch} from './dispatch.js';
import {fly} from './aerodynamics.js';
import {release} from './water-drop.js';
import {airAt} from './weather.js';
import {bindings,trimForSkim} from './controls.js';
import {chase} from './chase-camera.js';
import {flightCabin} from './cockpit.js';
import {instruments} from './instruments.js';
import {Radio} from './radio.js';
import {buildTanker,buildKite} from './aircraft.js';
import {workshop} from './hangar.js';
import {buildValley,valleyExpress} from './landscape.js';
import {loadGrove} from './woodland.js';
import {rescueVessel} from './rescue-vessel.js';
import {sanTelmoFalls} from './cataract.js';
import {atmosphere} from './atmosphere.js';
import {plumes} from './plumes.js';
import {clamp} from './valley.js';
import * as T from './vendor/three.module.min.js';

const canvas=document.querySelector('#valley'),glass=document.querySelector('#glass');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.4,16000);
const radio=new Radio(),follow=chase(camera),hud=instruments(glass,camera);
const weather=atmosphere(scene),aircraft=[buildTanker(scene),buildKite(scene)],effects=plumes(scene);
const cabin=flightCabin();
let bay=null,model=0,classic=false;
const forest=buildValley(scene,await loadGrove());
const train=valleyExpress(scene),rescue=rescueVessel(scene),falls=sanTelmoFalls(scene);
let s=newFlight(0),view=0,menu='',prior=0,remaining=0,book={};
let inputs=[],result=null;
try{book=JSON.parse(localStorage.getItem('firebreak.07')||'{}')||{}}catch{}
function resize(){
  const scale=Math.min(devicePixelRatio,1.65,2100/innerWidth);
  renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  hud.resize();prior=0;
}
window.addEventListener('resize',resize);resize();
const controls=bindings(glass,action,()=>radio.start());
function launch(index,live=false){
  inputs=[];result=null;
  s=newFlight(index,s.assist,model);
  if(live)s.phase='live';
  menu='';view=0;remaining=0;controls.reset();prior=0;
}
function stopReplay(){
  s=result;result=null;
  prior=0;remaining=0;controls.reset();menu='';
}
function action(cmd,x,y){
  if(cmd==='click'||cmd==='hover'){
    const button=hud.hit(x,y);
    if(cmd==='hover'){glass.style.cursor=button?'pointer':'default';return}
    if(button){action(button);return true}
    return false;
  }
  if(cmd==='hangar'){
    if(s.phase!=='ready'){if(!menu)menu='pause';return}
    menu=menu==='hangar'?'':'hangar';controls.reset();return;
  }
  if(menu==='hangar'){
    if(cmd==='drag')bay?.drag(x,y);
    if(cmd==='up'||cmd==='down')bay?.wheel(cmd==='up');
    if(cmd==='switch'||cmd==='select0'||cmd==='select1'){
      model=cmd==='switch'?1-model:Number(cmd.slice(-1));s=newFlight(s.index,s.assist,model);
    }
    if(cmd==='go'||cmd==='pause'){menu='';controls.reset();prior=0}
    return;
  }
  if(cmd==='blur'){if(s.phase==='live'&&!menu)menu='pause';return}
  if(cmd==='mute'){radio.muted=!radio.muted;return}
  if(cmd==='quieter'||cmd==='louder'){
    radio.volume=clamp(radio.volume+(cmd==='louder'?.1:-.1));radio.muted=false;return;
  }
  if(cmd==='replay'){
    if(result){stopReplay();return}
    if(s.phase==='won'||s.phase==='lost'){
      result=s;menu='';remaining=0;prior=0;
      s=newFlight(result.index,result.assist,model);s.idle=result.idle;s.phase='live';s.replay={frame:0,rate:1,duration:result.time};
      view=1;
    }
    return;
  }
  if(s.replay&&cmd==='rate'){
    s.replay.rate=s.replay.rate===1?4:s.replay.rate===4?.5:1;return;
  }
  if(s.replay&&['assist','up','down','tank','gear','flow'].includes(cmd))return;
  if(cmd==='assist'){s.assist=!s.assist;return}
  if(cmd==='retry'){launch(s.index,true);return}
  if(/^[1-9]$/.test(cmd)){launch(+cmd-1);return}
  if(cmd==='pause'){menu=menu?'':'pause';controls.reset();return}
  if(['help','jobs','log'].includes(cmd)){menu=menu===cmd?'':cmd;controls.reset();return}
  if(cmd==='go'){
    if(menu){menu='';return}
    if(s.phase==='won')launch((s.index+1)%jobs.length);
    else if(s.phase==='lost')launch(s.index,true);
    else if(s.phase==='ready')s.phase='live';
    return;
  }
  if(menu)return;
  if(cmd==='view')view=(view+1)%(s.rig?5:6);
  if(cmd==='cabin'&&!s.rig)view=view===5?0:5;
  if(cmd==='hud')classic=!classic;
  if(s.phase==='lost'||s.phase==='won')return;
  if(cmd==='tank')s.bankMode=s.bankMode===0?-1:s.bankMode<0?1:0;
  if(cmd==='flow')s.metered=!s.metered;
  if(cmd==='gear'&&!s.plane.ground){s.plane.down=!s.plane.down;s.event='gear'}
  if(cmd==='up'||cmd==='down')s.plane.throttle=clamp(s.plane.throttle+(cmd==='up'?.075:-.075));
  if(cmd==='start'&&s.phase==='ready')s.phase='live';
}
function step(){
  const dt=1/90;
  let input;
  if(s.replay){
    const frame=inputs[s.replay.frame++];
    if(!frame){stopReplay();return}
    input={...frame.controls};
    s.bankMode=frame.bankMode;s.assist=frame.assist;s.metered=frame.metered;
    s.plane.down=frame.gear;s.plane.throttle=frame.throttle;
  }else{
    input=controls.read();
    inputs.push({controls:{...input},bankMode:s.bankMode,assist:s.assist,gear:s.plane.down,throttle:s.plane.throttle,metered:s.metered});
  }
  s.time+=dt;s.air=airAt(s);trimForSkim(s,input);
  fly(s,input,dt);release(s,input,dt);dispatch(s,dt);
  if(s.phase==='won'||s.phase==='lost'){
    if(s.replay){stopReplay();return}
    const entry=book[s.index]||{best:0,tries:0};
    entry.tries++;entry.last=s.reason;
    entry.trace=s.track.map(v=>[Math.round(v.x),Math.round(v.z),+v.d]);
    if(s.score>entry.best){entry.best=s.score;entry.stars=s.stars;entry.time=s.time}
    book[s.index]=entry;
    try{localStorage.setItem('firebreak.07',JSON.stringify(book))}catch{}
  }
}
function frame(ms){
  const elapsed=prior?Math.min(.15,(ms-prior)/1000):0;prior=ms;
  if(!menu&&s.phase==='live'){
    remaining+=elapsed*(s.replay?.rate||1);
    // Don't lose a whole physics tick to fractional milliseconds at an input boundary.
    while(remaining+1e-9>=1/90 && s.phase==='live'){
      step();remaining=Math.max(0,remaining-1/90);
    }
  }
  if(!menu&&['lost','won'].includes(s.phase))s.phaseTime+=elapsed;
  const active=aircraft[model];
  aircraft[1-model].body.visible=false;active.body.visible=true;
  if(menu==='hangar'){
    bay??=workshop();
    bay.render(renderer,camera,active,model,elapsed);
    scene.add(active.body);
  }else{
    if(s.phase==='ready'&&!menu)s.idle=(s.idle||0)+elapsed;
    const inside=view===5&&!s.rig&&s.phase!=='won';
    const close=inside&&!menu&&s.phase!=='lost'&&controls.glance();
    const gain=1-Math.exp(-elapsed*11);
    s.glance=inside?((s.glance||0)*(1-gain)+Number(close)*gain):0;
    s.lean=inside?((s.lean||0)*(1-gain)+controls.look()*gain):0;
    follow(s,elapsed,view);active.update(s);effects(s,camera);train(s);rescue(s);falls(s);forest(s,camera);weather(s,camera,renderer);
    active.body.visible=!inside;
    renderer.render(scene,camera);
    if(inside)cabin(renderer,s,camera.aspect);
    active.body.visible=true;
  }
  hud.draw(s,menu,book,radio,view,classic);
  radio.update({...s,phase:menu?'pause':s.phase});s.event='';
  document.querySelector('#load')?.remove();
  requestAnimationFrame(frame);
}
// Upload gauge meshes and compile glass shaders before controls go live.
requestAnimationFrame(ms=>{
  cabin(renderer,{...s,glance:0,lean:0},camera.aspect);
  frame(ms);
});
