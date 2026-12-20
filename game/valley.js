export const clamp = (n, a=0, b=1) => Math.min(b,Math.max(a,n));
export const lerp = (a,b,t) => a+(b-a)*t;
export const rad = Math.PI/180;
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
export function dice(seed){
  return () => ((seed = Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}
function smooth(t){return t*t*(3-2*t)}
const random=dice(1753),grid=Float32Array.from({length:65536},()=>random()*2-1);
function at(i,j){return grid[(i&255)+((j&255)<<8)]}
export function noise(x,z){
  const i=Math.floor(x), j=Math.floor(z), ax=smooth(x-i), az=smooth(z-j);
  return lerp(lerp(at(i,j),at(i+1,j),ax),lerp(at(i,j+1),at(i+1,j+1),ax),az);
}
export const strip={x:270,north:-1750,south:-540,y:18};
export function runway(x,z){
  return Math.abs(x-strip.x)<28 && z>=strip.north && z<=strip.south;
}
export function terrain(x,z){
  const west=-1210+192*Math.sin(z/340)+125*noise(z/177,3);
  const east=-104+535*smooth(clamp((z+160)/970))+91*Math.sin(z/245)+42*noise(4,z/103);
  const margin=Math.max(x-east,west-x,-z-2720+210*Math.sin(x/250),z-3010+188*Math.sin(x/170));
  const land=Math.max(margin,155-Math.hypot(x+716,z+1440),102-Math.hypot(x+800,z-1230));
  const shelves=19+noise(x/230,z/260)*8+noise(x/68,z/68)*3;
  const shore=land<0?Math.max(-80,land*.26):Math.min(land*.34,shelves);
  const edge=Math.max(x-540,-x-1410,-z-2350,z-2830);
  const ridge=Math.max(0,edge+noise(x/500,z/533)*330);
  const peak=(.63+.39*noise(x/1100,z/1000)+.25*(1-Math.abs(noise(x/346,z/420))))*Math.min(1960,Math.pow(ridge,.98));
  const rock=(noise(x/115,z/117)*52+noise(x/45,z/47)*20+noise(x/21,z/22)*8)*clamp(ridge/300);
  const apron=smooth(clamp(Math.max(Math.abs(x-270)-54,Math.abs(z+1145)-649)/95));
  const strata=clamp((ridge-340)/760);
  const crags=1-Math.abs(noise(x/274,z/318));
  const crest=(crags*crags-.49)*210+noise(x/123,z/95)*56;
  let h=lerp(strip.y,shore+peak*.61+rock*.84+crest*strata,apron);
  if(x< -1030&&x> -2170&&z< -245&&z> -1435){
    const scale=smooth(clamp((560-Math.abs(z+840))/395));
    const slab=clamp((-x-1106+noise(x/105,z/93)*32)/116);
    const edge=smooth(clamp((x+2170)/650));
    const crown=313+31*noise(x/125,z/170)+14*noise(x/57,z/62);
    const spill=clamp((Math.abs(z+840)-78)/100);
    const fall=smooth(clamp((-x-1144)/53));
    const height=scale*edge*lerp(316*fall,crown*smooth(slab),spill);
    h=Math.max(h,height-10);
  }
  return h;
}
export const surface = (x,z)=>Math.max(0,terrain(x,z));

// Static hazards in 64 m buckets. The hull and both wing tips query their own bucket.
const hazards=new Map();
function key(x,z){return (x+256)*1024+z}
export function landmark(x,z,w,d,top,message){
  const box={x,z,w:w/2,d:d/2,top,message};
  for(let a=Math.floor((x-w/2)/64);a<=Math.floor((x+w/2)/64);a++){
    for(let b=Math.floor((z-d/2)/64);b<=Math.floor((z+d/2)/64);b++){
      const k=key(a,b);
      if(!hazards.has(k))hazards.set(k,[]);
      hazards.get(k).push(box);
    }
  }
}
export function obstruction(x,y,z){
  const group=hazards.get(key(Math.floor(x/64),Math.floor(z/64)));
  if(group)for(const box of group)
    if(y<=box.top&&Math.abs(x-box.x)<box.w&&Math.abs(z-box.z)<box.d)return box.message;
}
