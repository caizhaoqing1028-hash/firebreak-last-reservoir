import * as T from './vendor/three.module.min.js';
import {surface,clamp,lerp,wrap} from './valley.js';

export function chase(camera){
  let yaw=0,down=0,prev,zoom=1,focus=0;
  return (s,dt,view)=>{
    const p=s.plane;
    const snap=s!==prev, gain=snap?1:1-Math.exp(-dt*5.2);
    prev=s;
    const ready=s.phase==='ready'&&view===0;
    const skimming=clamp(1-p.agl/35);
    const shift=ready?-.42+.045*Math.sin((s.idle||0)*.31):view===1?.43:view===2?-.438:view===3?-.69:view===4?1.215:0;
    yaw+=wrap(p.heading+shift-yaw)*gain;
    down=lerp(down,.092-.36*p.gamma-.046*skimming+(view===2?.058:view===3?.096:view===4?.022:0),gain);
    zoom=lerp(zoom,ready?.987:view===3?.99:view===4?.94:1,gain);
    focus=lerp(focus,view===3?-.14:view===4?.054:ready?-.071:0,gain);
    const gap=((p.model?27:36)+clamp(Math.abs(p.bank)*1.2)*3)*zoom;
    const offset=ready?.126:.108-.056*clamp(Math.abs(p.bank)*1.35);
    const x=p.x-gap*Math.sin(yaw),z=p.z+gap*Math.cos(yaw);
    const y=Math.max(surface(x,z)+4,p.y+gap*Math.tan(down+offset));
    camera.position.set(x,y,z);
    const angle=Math.atan((y-p.y)/gap)-offset;
    camera.rotation.set(-angle,-yaw+focus,-p.bank*.094,'YXZ');
    if(s.rig&&s.phase!=='won'){
      const r=s.rig,pull=clamp((r.length-5)/36);
      const side=[-.29,.63,-.6,-1.03,1.32][view];
      const a=p.heading+side;
      const range=(p.model?43:47)+pull*38;
      const dy=range*(.17+pull*.026);
      camera.position.set(p.x-Math.sin(a)*range,p.y+dy,p.z+Math.cos(a)*range);
      camera.lookAt(p.x+4*Math.cos(a),p.y-2-pull*19,p.z+4*Math.sin(a));
      if(r.cargo){
        const q=r.cargo;
        const k=clamp(q.age*1.26);
        const chase=new T.Vector3(q.x-78,q.y+36,q.z+85);
        camera.position.lerp(chase,k);
        camera.lookAt(new T.Vector3(p.x,p.y-10,p.z).lerp(new T.Vector3(q.x*.64+r.ship.x*.36,q.y,q.z*.64+r.ship.z*.36),k));
      }
    }
    if(s.phase==='won'){
      // A slow apron orbit after stopping, with the track and debrief at screen left.
      const t=clamp((s.phaseTime-.22)/2.65),ease=t*t*(3-2*t);
      const angle=p.heading+(s.landing?2.36:-.79)+.075*Math.sin(s.phaseTime*.61);
      const distance=p.model?31:39;
      const point=new T.Vector3(p.x-distance*Math.sin(angle),0,p.z+distance*Math.cos(angle));
      point.y=Math.max(surface(point.x,point.z)+3,p.y+distance*(s.landing?.26:.34));
      camera.position.lerp(point,ease);
      const centre=new T.Vector3(p.x-8*Math.cos(angle),p.y+1,p.z-8*Math.sin(angle));
      const look=new T.Matrix4().lookAt(camera.position,centre,new T.Vector3(0,1,0));
      camera.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(look),ease);
    }
    if(view===5&&s.phase!=='won'&&!s.rig){
      const forward=p.model?3.67:7.27;
      const z=forward*Math.cos(p.pitch)-1.69*Math.sin(p.pitch);
      camera.position.set(p.x+Math.sin(p.heading)*z,p.y+1.69+forward*Math.sin(p.pitch),p.z-Math.cos(p.heading)*z);
      camera.rotation.set(p.pitch-.073-.38*s.glance,-p.heading,-p.bank,'YXZ');
      camera.fov=72-20*s.glance;
    }else camera.fov=51+clamp((p.speed-63)/50)*6+Math.max(0,1.42-camera.aspect)*24;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
}
const projected=new T.Vector3();
export function project(camera,x,y,z,w,h){
  projected.set(x,y,z).project(camera);
  return {x:w*(projected.x*.5+.5),y:h*(.5-.5*projected.y),visible:Math.abs(projected.z)<1};
}
