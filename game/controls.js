import {clamp,wrap,strip} from './valley.js';

export function bindings(canvas,action,wake){
  const keys=new Set(),mouse={x:0,y:0,held:false,drop:false,look:0};
  const commands={Enter:'go',KeyO:'cabin',KeyU:'hud',KeyI:'flow',KeyN:'hangar',Tab:'switch',KeyP:'pause',Escape:'pause',KeyR:'retry',KeyM:'mute',KeyV:'view',KeyG:'gear',
    KeyH:'help',KeyF:'assist',KeyC:'tank',KeyL:'log',KeyT:'jobs',KeyJ:'replay',KeyK:'rate',BracketLeft:'quieter',BracketRight:'louder'};
  const edges=new Set();
  const reset=()=>{keys.clear();edges.clear();mouse.held=mouse.drop=false;mouse.look=0};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    e.preventDefault();if(e.repeat)return;
    wake();keys.add(e.code);
    if(e.code==='KeyE'||e.code==='Space')edges.add(e.code);
    if(commands[e.code])action(commands[e.code]);
    else if(e.code.startsWith('Digit'))action(e.code.slice(-1));
    else action('start');
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')mouse.look=0});
  window.addEventListener('blur',()=>{reset();action('blur')});
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    wake();
    if(action('click',e.clientX,e.clientY))return;
    action('start');canvas.setPointerCapture(e.pointerId);
    if(e.button===2){mouse.drop=true;edges.add('Space')}
    else {mouse.held=true;mouse.ox=e.clientX;mouse.oy=e.clientY;mouse.x=mouse.y=0}
  };
  canvas.onpointermove=e=>{
    if(keys.has('Tab'))mouse.look=clamp(e.clientX*2/innerWidth-1,-1,1);
    if(mouse.held)action('drag',e.movementX,e.movementY);
    mouse.x=clamp((e.clientX-mouse.ox)/112,-1,1);
    mouse.y=clamp((e.clientY-mouse.oy)/108,-1,1);
    action('hover',e.clientX,e.clientY);
  };
  canvas.onpointerup=canvas.onpointercancel=e=>{if(e.button===2)mouse.drop=false;else mouse.held=false};
  canvas.onwheel=e=>{e.preventDefault();action(e.deltaY<0?'up':'down')};
  function read(){
    const k=(...codes)=>+codes.some(c=>keys.has(c)||edges.has(c));
    const pad=navigator.getGamepads?.()[0];
    const axis=i=>pad&&Math.abs(pad.axes[i])>.15?pad.axes[i]:0;
    const button=i=>pad?.buttons[i]?.value||0;
    const input={
      pitch:k('KeyS','ArrowDown')-k('KeyW','ArrowUp')||(mouse.held?mouse.y:axis(1)),
      bank:k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')||(mouse.held?mouse.x:axis(0)),
      rudder:k('KeyX')-k('KeyZ')||axis(2),
      power:k('ShiftLeft','ShiftRight','Equal')-k('ControlLeft','Minus','KeyQ')||button(7)-button(6),
      brake:k('KeyB')||button(2),scoop:k('KeyE')||button(1),drop:k('Space')||mouse.drop||button(0),foam:k('KeyY')||button(3)
    };
    edges.clear();
    return input;
  }
  return {read,reset,glance:()=>keys.has('Tab'),look:()=>mouse.look};
}
export function trimForSkim(s,input){
  const p=s.plane;
  p.glide=false;
  if(!s.assist||s.rig)return;
  if(s.landing&&input.brake&&p.down&&!p.ground&&Math.abs(p.x-strip.x)<330&&Math.abs(wrap(p.heading))<.68&&p.z>-1570){
    const remaining=Math.max(40,p.z+(s.job.type==='land'?780:1370)),height=p.y-strip.y-2.65;
    const airspeed=Math.max(32,p.speed);
    const sink=clamp(-height*airspeed/remaining,-Math.min(12,1.8+Math.max(height,0)*.29),-1.55);
    const windCorrection=Math.asin(clamp(-s.air.x/airspeed,-.2,.2));
    const heading=clamp(Math.atan2(strip.x-p.x,Math.min(420,remaining)),-.4,.4)+windCorrection;
    p.glide=true;
    if(!input.rudder&&!input.bank)input.rudder=clamp(1.87*wrap(heading-p.heading),-1,1);
    if(!input.pitch)input.pitch=clamp(sink/(airspeed*.42)+.029*(sink-p.vs),-.59,.28);
    if(!input.power)input.power=clamp(((p.speed<45?.44:.02)-p.throttle)*7,-1,1);
    input.brake=p.speed>51;
    return;
  }
  if(!input.scoop||input.pitch||p.agl>70||p.agl<p.y-.3)return;
  const filled=p.tanks[0]+p.tanks[1]>p.spec.capacity*.9;
  const sink=-clamp((p.y-1)*.45,1.45,5.6);
  if(!filled&&p.speed>58){input.brake=true;if(p.y<16)input.pitch=.055}
  if(filled&&p.y>46)return;
  if(input.pitch)return;
  input.pitch=filled?.64:clamp(sink/(Math.max(30,p.speed)*.42)+.02*(sink-p.vs),-.4,.18);
  if(!input.power)input.power=clamp(((p.speed>53?.17:p.water?.98:.56)-p.throttle)*4,-1,1);
  if(!input.bank)input.bank=clamp(-p.bank,-.4,.4);
}
