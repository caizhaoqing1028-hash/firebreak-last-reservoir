import * as T from './vendor/three.module.min.js';
import {part,block} from './airframe-kit.js';

function turned(profile,segments=96){
  const shape=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments);
  shape.rotateX(Math.PI/2);
  const colors=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3);
  for(let i=0;i<colors.count;i++){
    const col=new T.Color(profile[i%profile.length][2]);
    colors.setXYZ(i,col.r,col.g,col.b);
  }
  return shape.setAttribute('color',colors);
}

// A shallow convex lens reflects the sky and the dark canopy above the pilot.
function lensMaterial(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sun:{value:new T.Vector3()},tint:{value:new T.Color()}},
    vertexShader:`
      varying vec2 uvLens;
      varying vec3 eye;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        eye=-view.xyz;
        uvLens=position.xy/141.;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 uvLens;
      varying vec3 eye;
      uniform vec3 sun;
      uniform vec3 tint;
      void main(){
        float r=length(uvLens);
        vec3 n=normalize(vec3(uvLens*.44,1.-.1*r*r));
        vec3 sky=reflect(-normalize(eye),n);
        float line=sky.y-.19*sky.x+sun.z;
        float window=smoothstep(-.015,.015,line)*(1.-smoothstep(.28,.34,line));
        float arch=smoothstep(.44,.53,abs(sky.x+.12));
        float flash=exp(-44.*dot(sky.xy-sun.xy,sky.xy-sun.xy));
        float edge=pow(r,9.);
        float light=.093*window*(1.-arch)+.145*flash+.09*edge+.13*edge*flash;
        gl_FragColor=vec4(tint,light);
        #include <colorspace_fragment>
      }`
  });
}
function hand(root,chrome){
  const spindle=new T.Group();root.add(spindle);spindle.position.z=8;
  const body=new T.Shape([[-5,12],[-4,-84],[0,-122],[4,-84],[5,12]].map(v=>new T.Vector2(...v)));
  const shadow=part(spindle,new T.ShapeGeometry(body),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.64}),2,-4,-7);
  const enamel=new T.MeshBasicMaterial({color:0xfff6db});
  part(spindle,new T.ExtrudeGeometry(body,{depth:2,bevelSegments:1,bevelThickness:1,bevelSize:.5}),enamel);
  const tip=new T.Shape([[-4,-84],[0,-122],[4,-84]].map(v=>new T.Vector2(...v)));
  part(spindle,new T.ShapeGeometry(tip),new T.MeshBasicMaterial({color:0xff6734}),0,0,3.2);
  const hub=turned([[19,0,0x090b0e],[18,7,0x22282c],[16,10,0xabb9bb],[14,11,0x18242b],
    [9,11,0x07090c],[8,13,0xb8c5c6],[0,13,0x566168]],48);
  part(spindle,hub,chrome);
  return a=>{
    spindle.rotation.z=a;
    shadow.position.set(4*Math.cos(a)-5*Math.sin(a),-5*Math.cos(a)-4*Math.sin(a),-7);
  };
}
function knurledDial(){
  const grip=turned([[24,0,0x030609],[25,6,0x30353b],[23,8,0x838c8d],[19,10,0x15191e],
    [18,23,0x0b1219],[18,25,0x616870],[21,27,0x111820],[21,47,0x212e36],
    [19,49,0x8799a8],[17,51,0x111926],[12,51,0x263544],[11,52,0x8d9ca3],[0,52,0x34404a]],72);
  const pos=grip.attributes.position;
  for(let i=0;i<pos.count;i++){
    if(pos.getZ(i)<26||pos.getZ(i)>48||!(Math.floor(i/13)%2))continue;
    pos.setX(i,pos.getX(i)*.88);pos.setY(i,pos.getY(i)*.88);
  }
  grip.computeVertexNormals();return grip;
}
export function fitGauges(panel,map,centres,axis){
  const rim=turned([[140,0,0x070d11],[140,12,0x172531],[142,15,0x3e4c52],[142,18,0x10161d],
    [144,21,0xd1cec1],[147,21,0x88949a],[149,19,0x18202a],[151,19,0x101920],
    [153,20,0x62717f],[156,19,0x303941],[159,14,0x121922],[159,8,0x080e16],
    [160,6,0x687078],[160,-8,0x161d26],[162,-12,0x000408]]);
  const chrome=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:42,specular:0x777266});
  const lens=new T.SphereGeometry(141,64,18,0,2*Math.PI,0,Math.PI/2);
  lens.scale(1,.14,1);lens.rotateX(Math.PI/2);
  const glass=lensMaterial(),knob=knurledDial();
  const card=new T.MeshBasicMaterial({map});
  const pointers=[];
  for(const [i,x] of centres.entries()){
    const bezel=new T.Group();panel.add(bezel);
    bezel.position.set((x-1024)*.986,230-axis+6,13);
    const dial=new T.CircleGeometry(141,96),uv=dial.attributes.uv;
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,(x+(uv.getX(j)-.5)*282)/2048,1-(axis-(uv.getY(j)-.5)*282)/460);
    }
    part(bezel,dial,card);part(bezel,rim,chrome);part(bezel,lens,glass,0,0,16);
    if(i!==2)pointers[i]=hand(bezel,chrome);
    const side=i>2?1:-1;
    const stem=new T.Group();panel.add(stem);
    stem.position.set(x-1024+side*130,230-axis-130,1);
    stem.rotation.y=-(x-1024)*.00055;stem.rotation.x=-.12;
    part(stem,knob,chrome);block(stem,0xeac687,0,12,54,3,10,2);
  }
  return (s,angles)=>{
    const p=s.plane;
    pointers.forEach((rotate,i)=>rotate(angles[i]));
    const u=glass.uniforms;
    u.sun.value.set(.53*Math.sin(p.heading-.71),.21-.38*Math.cos(p.heading)+.23*Math.sin(p.bank),.45+p.pitch*.4);
    u.tint.value.setHex(s.job.sky===3?0x4485ae:s.job.sky===2?0xffcf8e:0xcdefff);
  };
}
