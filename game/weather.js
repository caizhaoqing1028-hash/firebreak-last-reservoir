import {clamp} from './valley.js';

export function airAt(s) {
  const t=s.time, p=s.plane, wind=s.job.wind;
  const gust=Math.sin(t*1.4+p.z*.014)+Math.cos(p.x*.022+t*.87);
  let up=0;
  for(const cell of s.cells){
    if(cell.fire<=0) continue;
    const range=(p.x-cell.x)**2+(p.z-cell.z)**2;
    up+=cell.fire*2*clamp(1-range/13600)*clamp((300-p.y)/145);
  }
  return {
    x:wind[0]+gust*.19*Math.abs(wind[0]), z:wind[1]+Math.cos(t/9)*1.2,
    y:Math.min(7,up)+gust*(s.job.squall?1.6:.42)*clamp(p.y/35),
    lift:Math.min(7,up),buffet:clamp(up/9+Math.abs(gust)*.035)
  };
}
