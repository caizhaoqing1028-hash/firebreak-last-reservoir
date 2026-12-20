import * as T from './vendor/three.module.min.js';
import {block,rod,part} from './airframe-kit.js';
import {instrumentPanel} from './flight-panel.js';

function coaming(scene){
  const graphite=0x1b252d,leather=0x16191c,black=0x070c10,alloy=0x61727c;
  const profile=new T.Shape();
  profile.moveTo(-.226,1.06);profile.lineTo(-.228,1.42);profile.lineTo(-.202,1.46);
  profile.lineTo(-.163,1.24);profile.lineTo(-.166,1.064);
  profile.bezierCurveTo(-.167,1.016,-.213,1.018,-.226,1.06);
  const hood=part(scene,new T.ExtrudeGeometry(profile,{depth:3.8,bevelEnabled:false}),leather,1.9);
  hood.rotation.set(-Math.PI/2,0,Math.PI/2,'ZXY');
  rod(scene,graphite,[-1.55,-.179,-1.033],[1.55,-.179,-1.033],.009);
  rod(scene,alloy,[-1.55,-.19,-1.036],[1.55,-.19,-1.036],.003);
  rod(scene,black,[-1.55,-.215,-1.035],[1.55,-.215,-1.035],.013);
  for(const side of [-1,1]){
    const paint=new T.MeshPhongMaterial({color:0x283744,shininess:21});
    for(const row of [-1,1]){
      const grip=block(scene,paint,side*1.132,-.47+row*.104,-1.165,.178,.183,.049);
      grip.rotation.x=-.14;
      for(let i=0;i<8;i++){
        const y=-.535+row*.104+i*.018;
        block(scene,black,side*1.13,y,-1.13,.135,.012,.012).rotation.x=.36;
      }
    }
    block(scene,graphite,side*.605,-.77,-1.13,1.21,.17,.104);
    rod(scene,alloy,[side*.09,-.736,-1.07],[side*1.14,-.736,-1.07],.008);
    for(let i=0;i<5;i++){
      const x=side*(.24+i*.156);
      rod(scene,black,[x,-.79,-1.1],[x,-.79,-1.045],.034);
      rod(scene,alloy,[x,-.79,-1.04],[x,-.805,-.99],.012);
      rod(scene,i===0?0xc24221:0x222328,[x,-.805,-.99],[x,-.818,-.966],.021);
    }
    const x=side*.503;
    const vent=block(scene,graphite,x,-.163,-1.137,.399,.022,.15);
    vent.rotation.x=-.04;
    for(let i=0;i<6;i++){
      const slat=block(scene,black,x,-.152,-1.195+.021*i,.37,.009,.014);
      slat.rotation.x=.19;
    }
    for(const sign of [-1,1]){
      rod(scene,alloy,[x+sign*.186,-.163,-1.093],[x+sign*.186,-.146,-1.093],.006);
    }
    block(scene,black,.76*side,-.185,-1.029,.043,.058,.044);
    rod(scene,alloy,[.76*side,-.182,-1.011],[.76*side,-.182,-1.003],.011);
    const corner=block(scene,graphite,.58*side,.568,-1.127,.37,.096,.115);
    corner.rotation.z=-side*.32;
    for(let i=0;i<4;i++){
      const a=.46+i*.072;
      rod(scene,alloy,[a*side,.57-(a-.58)*.33,-1.074],[a*side,.57-(a-.58)*.33,-1.062],.009);
    }
  }
  rod(scene,graphite,[-1.33,.574,-1.17],[1.33,.574,-1.17],.033);
  rod(scene,alloy,[-1.33,.551,-1.161],[1.33,.551,-1.161],.005);
}
export function flightCabin(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.02,15);
  scene.add(new T.HemisphereLight(0xf1ffff,0x587489,1.7));
  const light=new T.DirectionalLight(0xfff1ca,2.2);light.position.set(-1,4,2);scene.add(light);
  const brace=0x293b47,rubber=0x0b151b,rim=0x677a81;
  const update=instrumentPanel(scene);
  block(scene,brace,0,-.62,-1.236,4.8,.86,.09);
  coaming(scene);
  for(const d of [-1,1]){
    rod(scene,rubber,[d*.972,-.203,-1.2],[d*.548,.72,-1.15],.061);
    rod(scene,brace,[d*.962,-.201,-1.18],[d*.543,.72,-1.13],.055);
    rod(scene,rim,[d*.938,-.199,-1.127],[d*.525,.72,-1.078],.009);
    for(let k=0;k<8;k++){
      const x=(.878-k*.052)*d,y=-.169+k*.116;
      rod(scene,rubber,[x,y,-1.08],[x,y,-1.061],.013);
      rod(scene,rim,[x,y,-1.061],[x,y,-1.057],.008);
    }
    rod(scene,rubber,[d*.85,-.266,-1.4],[d*.746,.17,-1.39],.008);
    rod(scene,rubber,[d*.669,.016,-1.37],[d*.83,.306,-1.37],.011);
  }
  block(scene,brace,0,.694,-1.12,3.3,.16,.42);
  block(scene,rubber,0,.61,-1.084,3.3,.05,.276);
  let last=-1,previous,ratio,switches;
  return (renderer,s,aspect)=>{
    camera.aspect=aspect;camera.fov=63-14*s.glance;camera.updateProjectionMatrix();
    camera.position.set(.009*Math.sin(s.plane.bank)+.554*s.glance*s.lean,
      .003*Math.sin(s.plane.pitch*2),-.31*s.glance);
    camera.rotation.x=-.412*s.glance;
    const state=Number(s.assist)+2*Number(!!s.metered);
    if(previous!==s||ratio!==aspect||state!==switches||Math.abs(s.time-last)>.022||s.phase!=='live'&&last!==s.time){
      update(s,aspect);last=s.time;previous=s;ratio=aspect;switches=state;
      light.position.set(-1+Math.sin(s.plane.heading+s.plane.bank)*1.8,4,2.4);
      light.color.setHex(s.job.sky===3?0x789dba:s.job.sky===2?0xffc285:0xfff1ca);
    }
    const clear=renderer.autoClear;
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=clear;
  };
}
