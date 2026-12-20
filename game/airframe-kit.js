import * as T from './vendor/three.module.min.js';
import {dice,lerp} from './valley.js';

export const gold=0xffb722,red=0xf2411f,navy=0x102837,cream=0xfff5d6,iron=0x465868,teal=0x0c8892;
export function part(parent,shape,paint,x=0,y=0,z=0){
  const surface=paint.isMaterial?paint:new T.MeshStandardMaterial({color:paint,roughness:.39,metalness:paint===iron?.67:.2,side:T.DoubleSide});
  const mesh=new T.Mesh(shape,surface);
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
}
export function rod(parent,c,a,b,r,end=r){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));
  const m=part(parent,new T.CylinderGeometry(end,r,v.length(),16),c,...a);
  m.position.addScaledVector(v,.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  return m;
}
export function block(parent,c,x,y,z,w,h,d){
  return part(parent,new T.BoxGeometry(w,h,d),c,x,y,z);
}
function surface(parent,paint,points,indices,uv){
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);geom.computeVertexNormals();
  return part(parent,geom,paint);
}
function enamel(width,height,draw){
  const art=document.createElement('canvas');art.width=width;art.height=height;
  const g=art.getContext('2d');draw(g,width,height);
  const pixels=g.getImageData(0,0,width,height),buf=pixels.data,random=dice(537);
  for(let k=0;k<buf.length;k+=4){
    const n=(random()-.5)*8;
    buf[k]+=n;buf[k+1]+=n;buf[k+2]+=n;
  }
  g.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(art);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,metalness:.18,roughness:.36,side:T.DoubleSide});
}
function seam(g,x,y,x2,y2){
  const dx=x2-x,dy=y2-y,n=Math.ceil(Math.hypot(dx,dy)/10);
  g.lineWidth=1.35;g.strokeStyle='#181b2366';
  g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
  g.lineWidth=1;g.strokeStyle='#fffee951';
  g.beginPath();g.moveTo(x+1,y+1);g.lineTo(x2+1,y2+1);g.stroke();
  for(let i=0;i<n;i++){
    g.fillStyle='#28191985';g.fillRect(x+dx*i/n+3,y+dy*i/n+3,1.8,1.8);
  }
}
function serviceHatch(g,x,y,w,h){
  g.save();g.translate(x,y);g.lineWidth=2;
  g.strokeStyle='#112839ab';g.beginPath();g.roundRect(-w/2,-h/2,w,h,7);g.stroke();
  g.fillStyle='#112839aa';
  for(const a of [-1,1])for(const b of [-1,1])g.fillRect((w/2-6)*a,(h/2-6)*b,3,3);
  g.fillRect(w/2-12,-8,5,16);g.restore();
}
function insignia(g,x,y,r){
  g.save();g.translate(x,y);
  for(const [size,col] of [[1,'#132f42'],[.85,'#fff2ce'],[.75,'#e73b19']]){
    g.fillStyle=col;g.beginPath();g.arc(0,0,size*r,0,Math.PI*2);g.fill();
  }
  g.fillStyle='#fff2ce';
  g.beginPath();g.moveTo(0,-.64*r);g.bezierCurveTo(-r*.14,-r*.21,-r*.62,r*.19,-r*.19,.43*r);
  g.bezierCurveTo(.58*r,.66*r,.37*r,-.1*r,0,-.64*r);g.fill();g.restore();
}
function wingFinish(sign,light){
  return enamel(1536,512,(g,w,h)=>{
    g.fillStyle=light?'#fff0c6':'#ffb11d';g.fillRect(0,0,w,h);
    g.fillStyle=light?'#007a87':'#ec381b';g.fillRect(1150,0,386,h);
    g.fillStyle='#102b3d';g.fillRect(0,0,w,31);g.fillRect(1498,0,38,h);
    g.fillStyle='#faf1d5';g.fillRect(1290,0,45,h);g.fillRect(1360,0,20,h);
    g.fillStyle=light?'#ef5127':'#183548';g.fillRect(1103,0,24,h);
    g.fillStyle='#233b40';g.fillRect(0,37,340,298);
    g.fillStyle='#e5e1ca';
    for(let j=0;j<13;j++)g.fillRect(184,j*20+60,105,6);
    for(let i=0;i<18;i++)seam(g,56+i*85,0,56+i*85,512);
    for(const y of [38,86,352,398,421])seam(g,0,y,w,y);
    for(const x of [602,815,1028,1205]){
      serviceHatch(g,x,117,65,41);serviceHatch(g,x,308,49,33);
    }
    for(const x of [290,655,985,1180]){
      g.fillStyle='#243b48';g.font='bold 14px Arial';g.fillText('NO STEP',x,388);
    }
    g.save();g.translate(849,219);g.scale(sign,1);
    if(sign>0){
      g.font='900 145px Arial Black,Arial';g.textAlign='center';g.fillStyle='#122c40';
      g.fillText(light?'K–12':'FB–07',0,52,414);
    }else{
      for(const d of [-1,1])for(let i=0;i<3;i++){
        g.fillStyle='#182f40';g.fillRect(d*85,-48+i*35,d*(123-i*29),23);
      }
      insignia(g,0,0,83);
    }
    g.restore();
  });
}
// Closed, cambered sections with a thick spar, washout and rounded tip.
export function airfoil(root,sign,light){
  const positions=[],tri=[],uv=[];
  const span=light?10.7:14.36,chord=light?3.58:4.89,rows=44,cols=38;
  for(let i=0;i<=rows;i++){
    const u=i/rows,x=span*u,sweep=(light?1.63:1.92)*u;
    const tip=u<.93?1:Math.sqrt(Math.max(.005,1-((u-.93)/.07)**2));
    const length=chord*(1-.339*u)*tip;
    const center=(light?-1.38:-1.54)+sweep*.42;
    for(let side=0;side<2;side++)for(let j=0;j<=cols;j++){
      const t=.5-.5*Math.cos(j/cols*Math.PI);
      const thickness=5*.152*length*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4);
      const y=(light?1.44:2.045)+.46*u+length*(.021*Math.sin(Math.PI*t)+(t-.5)*.026*u);
      positions.push(sign*x,y+(side?-1:1)*thickness,center+length*(t-.5));
      uv.push(u,1-t);
      const k=positions.length/3-1,d=2*(cols+1);
      if(i&&j){
        if((sign===1)!==Boolean(side))tri.push(k-d-1,k-d,k,k-d-1,k,k-1);
        else tri.push(k-d-1,k,k-d,k-d-1,k-1,k);
      }
    }
  }
  return surface(root,wingFinish(sign,light),positions,tri,uv);
}
function fuselageArt(light){
  return enamel(2048,1024,(g,w,h)=>{
    g.fillStyle=light?'#f7eed2':'#ffae12';g.fillRect(0,0,w,h);
    g.fillStyle=light?'#087a81':'#e63613';g.fillRect(0,0,288,h);
    g.fillRect(1280,0,124,h);
    g.fillStyle='#fff8d4';g.fillRect(288,0,26,h);g.fillRect(1250,0,22,h);g.fillRect(1412,0,22,h);
    g.fillStyle='#102c3c';g.fillRect(0,0,w,130);g.fillRect(0,h-130,w,130);
    for(let x=46;x<w;x+=103)seam(g,x,0,x,h);
    for(let y=12;y<h;y+=86)seam(g,0,y,w,y);
    for(const d of [-1,1]){
      g.save();g.translate(0,512);g.scale(1,d);
      g.fillStyle='#fff7df';g.fillRect(184,260,1642,50);
      g.fillStyle=light?'#087d84':'#192f41';g.fillRect(184,271,1642,26);
      g.fillRect(0,355,w,157);g.fillStyle='#ed4119';g.fillRect(0,337,w,8);
      serviceHatch(g,1040,213,89,194);serviceHatch(g,542,193,112,172);
      serviceHatch(g,1140,52,144,63);
      g.fillStyle='#202f38';g.fillRect(1060,235,19,9);
      g.translate(1544,198);g.scale(-d,1);
      g.font='900 88px Arial Black, Arial';g.fillStyle='#1a3443';g.textAlign='center';g.fillText(light?'12':'07',0,20);
      g.restore();
    }
  });
}
export function pressureHull(root,stations,light){
  const points=[],uv=[],faces=[],n=48;
  const curves=[1,2,4].map(k=>new T.SplineCurve(stations.map(v=>new T.Vector2(v[0],v[k]))));
  const rows=96;
  for(let i=0;i<=rows;i++){
    const u=i/rows,[width,height,y0]=curves.map(c=>c.getPoint(u)),z=width.x;
    for(let j=0;j<=n;j++){
      const a=(j/n-.5)*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      const x=width.y*Math.sign(s)*Math.abs(s)**.86;
      const y=y0.y+height.y*(c<0?c:Math.pow(c,.76));
      points.push(x,y,z);uv.push((z-stations[0][0])/(stations.at(-1)[0]-stations[0][0]),1-j/n);
      const k=points.length/3-1,b=n+1;
      if(i&&j)faces.push(k-b-1,k-1,k,k-b-1,k,k-b);
    }
  }
  return surface(root,fuselageArt(light),points,faces,uv);
}
export function propeller(root,x,y,z,r,blades){
  const pivot=new T.Group();root.add(pivot);pivot.position.set(x,y,z);
  for(let i=0;i<blades;i++){
    const blade=new T.Group();blade.rotation.z=i*Math.PI*2/blades;pivot.add(blade);
    const outline=new T.Shape();
    outline.moveTo(-.064,.08);outline.bezierCurveTo(-.105,.32,-.039,.62,.063,.985);
    outline.quadraticCurveTo(.134,1.025,.162,.963);outline.bezierCurveTo(.146,.74,.105,.38,.064,.08);
    const geo=new T.ExtrudeGeometry(outline,{depth:.021,steps:1,bevelEnabled:false});
    geo.scale(r,r,r);
    const bladeMesh=part(blade,geo,navy);bladeMesh.rotation.y=.27;
    const tip=block(blade,cream,.11*r,.946*r,0,.105*r,.061*r,.037*r);
    tip.rotation.z=-.19;
    const stripe=block(blade,red,.103*r,.885*r,0,.109*r,.035*r,.039*r);
    stripe.rotation.z=-.19;
    for(const mesh of blade.children){mesh.material.transparent=true;mesh.castShadow=false}
  }
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const g=cv.getContext('2d');g.translate(128,128);
  for(let i=0;i<blades;i++){
    for(let j=0;j<50;j++){
      g.fillStyle='rgba(21,37,45,'+(.018+.004*j)+')';
      g.beginPath();g.moveTo(0,0);g.arc(0,0,126,0,.017);g.fill();
      g.rotate(.017);
    }
    g.rotate(2*Math.PI/blades-.85);
  }
  g.lineWidth=4;g.strokeStyle='#ffcc7e60';g.beginPath();g.arc(0,0,123,0,2*Math.PI);g.stroke();
  const blur=part(pivot,new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),side:T.DoubleSide,transparent:true,depthWrite:false}));
  blur.castShadow=false;
  return (angle,rpm)=>{
    pivot.rotation.z=angle;blur.material.opacity=rpm;
    for(let i=0;i<blades;i++)for(const m of pivot.children[i].children)m.material.opacity=lerp(1,.21,rpm);
  };
}
export function undercarriage(root,x,y,z,sign,r){
  const truck=new T.Group();root.add(truck);truck.position.set(x,y,z);
  const hub=[sign*.7,-2.65-y+r,0];
  rod(truck,iron,[0,0,0],hub,.145,.112);
  rod(truck,cream,[0,0,-.83],hub,.075);
  rod(truck,iron,[0,0,.71],hub,.078);
  const tire=part(truck,new T.TorusGeometry(r*.734,r*.266,12,32),0x151d24,...hub);
  tire.rotation.y=Math.PI/2;
  rod(truck,iron,[hub[0]-.17,hub[1],0],[hub[0]+.17,hub[1],0],r*.51);
  for(const k of [-1,1]){
    rod(truck,cream,[hub[0]+.17*k,hub[1],0],[hub[0]+.2*k,hub[1],0],r*.38);
    rod(truck,navy,[hub[0]+.2*k,hub[1],0],[hub[0]+.215*k,hub[1],0],r*.19);
  }
  return truck;
}
