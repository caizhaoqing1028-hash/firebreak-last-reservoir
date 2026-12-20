import * as T from './vendor/three.module.min.js';
import {part,block,rod,cream,navy,red,iron,teal} from './airframe-kit.js';

const alloy=0xc4cbd1, rubber=0x122330, black=0x081723;
function rim(root,x,y,z,r,t,c,side=false){
  const ring=part(root,new T.TorusGeometry(r,t,6,28),c,x,y,z);
  if(side)ring.rotation.y=Math.PI/2;
  return ring;
}
function patch(root,color,dots){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(dots.flat(),3));
  g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
  return part(root,g,color);
}
function pane(root,dots){
  // Distinct reflection at each angle across the faceted windshield.
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying vec3 world;
      varying vec3 n;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        n=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      varying vec3 n;
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 v=reflect(ray,normalize(n));
        float fresnel=pow(1.-abs(dot(n,ray)),2.);
        float t=smoothstep(-.3,.84,v.y);
        vec3 c=mix(vec3(.016,.083,.131),vec3(.11,.366,.51),t);
        float spec=pow(max(dot(v,normalize(vec3(-.5,.55,-.4))),0.),46.);
        float cloud=smoothstep(.31,.49,sin(v.x*7.+v.y*9.))*.15;
        c+=vec3(.47,.71,.88)*(cloud*t+fresnel*.84)+spec;
        gl_FragColor=vec4(c,1.);
      }`
  });
  patch(root,mat,dots);
}
export function canopy(frame,glass,light){
  const paint=light?teal:cream;
  const stations=light?
    [[-4.92,.88,1.11,-4.05,.79,2.06],[-4.26,1.09,.88,-3.75,.94,2.1],
     [-3.18,1.24,.82,-3.14,1.03,2.13],[-2.1,1.24,.8,-2.32,1.02,2.02],[-1.64,1.19,.72,-1.74,.83,1.77]]:
    [[-8.63,.87,.88,-7.54,.92,2.07],[-8.12,1.29,.84,-7.21,1.146,2.18],
     [-7.04,1.51,.82,-6.74,1.31,2.21],[-5.93,1.626,.81,-5.89,1.413,2.16],[-5.24,1.63,.76,-5.07,1.31,2.09]];
  let front;
  for(const d of [-1,1]){
    let last;
    for(const [z,w,h,back,r,y] of stations){
      const low=[w*d,h,z],high=[d*r,y,back],centre=[0,y+.066,back];
      if(!last){
        front=[low,high];
        const keel=[0,h-.07,z-.19],peak=[0,y+.065,back-.06];
        pane(glass,[keel,low,high,peak]);
        rod(frame,navy,keel,low,.074);rod(frame,paint,peak,high,.098);
        rod(frame,alloy,keel,peak,.045);
        const start=[.44*d,h+.07,z-.174],tip=[.216*d,y-.41,back-.485];
        rod(frame,black,start,tip,.021);
        rod(frame,black,[.11*d,y-.63,back-.704],[.62*d,y-.39,back-.454],.029);
      }else{
        pane(glass,[last.low,low,high,last.high]);
        rod(frame,paint,last.high,high,.099);rod(frame,navy,last.low,low,.073);
        patch(frame,paint,[last.high,high,centre,last.centre]);
      }
      rod(frame,navy,low,high,.078);
      rod(frame,paint,[low[0]*1.021,low[1],low[2]-.037],[high[0]*1.021,y,back-.023],.048);
      last={low,high,centre};
    }
    patch(frame,paint,[last.low,[0,1.2,last.low[2]+.38],last.centre,last.high]);
    const top=stations[2],z=top[3];
    block(frame,navy,d*.42,top[5]+.096,z,.56,.038,.41);
    for(let n=0;n<4;n++)block(frame,alloy,d*.42,top[5]+.124,z-.14+n*.09,.435,.023,.036);
    const noseZ=light?-5.18:-8.82;
    rod(frame,iron,[.55*d,1.02,noseZ],[.54*d,1.123,noseZ-.65],.031,.014);
  }
  patch(frame,light?teal:red,[front[0],[-front[0][0],front[0][1],front[0][2]],
    [-.51,front[0][1]-.14,front[0][2]-.47],[.51,front[0][1]-.14,front[0][2]-.47]]);
}

export function radial(root,x,y,z,r,sign){
  const at=(a,d,depth)=>[x+Math.sin(a)*r*d,y+Math.cos(a)*r*d,z+depth*r];
  rod(root,black,at(0,0,-.014),at(0,0,.04),r*.918);
  rim(root,x,y,z-.025,r*.904,r*.052,alloy);
  rim(root,x,y,z-.04,r*.819,r*.029,iron);
  for(let n=0;n<12;n++){
    const a=n*Math.PI/6;
    rod(root,iron,at(a,.38,-.012),at(a,.77,-.012),r*.097,r*.14);
    for(let j=0;j<3;j++){
      const f=.57+j*.065;
      rod(root,j===1?rubber:alloy,at(a,f,-.012),at(a,f+.031,-.012),r*.139);
    }
    rod(root,alloy,at(a,.32,-.143),at(a+.135,.752,-.111),r*.017);
    rod(root,cream,at(a,.931,-.069),at(a,.931,-.096),r*.026);
  }
  rod(root,0x7e8994,at(0,0,-.186),at(0,0,.006),r*.386,r*.43);
  if(!sign)return;
  for(let i=0;i<3;i++)rim(root,x,y,z+1.51+i*.115,r*.994,.034,i===1?alloy:iron);
  const exhaust=[x+sign*1.12,y-.14,z+5.75];
  for(const distance of [-.27,-.05,.17])
    rim(root,exhaust[0],exhaust[1],exhaust[2]+distance,.201,.023,alloy);
  rod(root,iron,[x+sign*.78,y-.16,z+3.21],exhaust,.24,.213);
  rod(root,black,exhaust,[exhaust[0],exhaust[1],exhaust[2]+.18],.173);
}

export function rigging(skin,d,light){
  const x=d*(light?2.41:11.83),y=light?-1.5:-.42;
  if(!light){
    rod(skin,navy,[d*11.51,2.43,-1.87],[x,-.17,-.28],.042);
    rod(skin,navy,[d*11.51,2.43,.25],[x,-.21,-1.4],.042);
    for(const z of [-1.72,.15])block(skin,red,x,y+.43,z,.43,.138,.29);
    for(const z of [-2.18,-1.94])rod(skin,red,[x,-.49,z],[x,-.49,z+.12],.442,.47);
    for(const k of [0,1,2,3]){
      const f=(k+.5)*.24;
      const station=1.53+f*4.8;
      const p=[station*d,2.14+station*.012,.946];
      rod(skin,iron,[p[0],p[1]-.24,.208],p,.099,.074);
      rod(skin,navy,p,[p[0],p[1],1.544],.092,.02);
    }
  }else{
    rod(skin,alloy,[x,-1.26,-2.1],[x*1.16,-1.26,-2.1],.054);
    rod(skin,alloy,[x,-1.26,.18],[x*1.16,-1.26,.18],.054);
    block(skin,iron,x*1.164,-1.26,-.92,.26,.058,2.62);
  }
  const wing=light?8.96:10.57;
  const front=light?-1.99:-2.72;
  const h=light?1.829:2.402;
  rod(skin,navy,[wing*d,h,front],[wing*d,h,front+.31],.142);
  rim(skin,wing*d,h,front,.142,.024,alloy);
  rod(skin,cream,[wing*d,h,front-.05],[wing*d,h,front],.117);
  const w=light?1.21:1.706,base=light?-.82:-1.08;
  for(let n=0;n<4;n++){
    const z=base+.38*n;
    block(skin,iron,d*w,.07,z,.09,.06,.19);
  }
  const hinge=light?1.05:1.46;
  for(const z of [base-.19,base+1.71]){
    rod(skin,iron,[d*hinge,-.68,z],[d*(w+.18),-.92,z],.041);
  }
  rod(skin,navy,[d*(w+.18),-.92,base-.24],[d*(w+.18),-.92,base+1.77],.066);
}
export function releaseDoors(body,light){
  const h=light?-1.19:-1.761;
  const doors=[-1,1].map(d=>{
    const hinge=new T.Group();body.add(hinge);
    hinge.position.set(d*(light?.62:.89),h,light?-.56:-1.3);
    const width=light?.58:.861;
    block(hinge,iron,-d*width*.5,-.041,0,width,.09,2.362);
    block(hinge,red,-d*width*.52,-.102,0,width*.79,.051,2.221);
    for(const z of [-.84,.84])block(hinge,cream,-d*.5*width,-.14,z,width*.8,.03,.126);
    return hinge;
  });
  return s=>{
    const p=s.plane;
    doors.forEach((door,i)=>{
      const d=2*i-1;
      const active=p.dropping&&(!s.bankMode||s.bankMode===d)&&p.tanks[i]>0;
      door.rotation.z=d*(active?(s.metered?.45:.92):0);
    });
  };
}
