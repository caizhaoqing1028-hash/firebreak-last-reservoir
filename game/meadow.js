import * as T from './vendor/three.module.min.js';
import {dice,clamp,noise,terrain,strip} from './valley.js';

// Periodic value noise. Every octave wraps on both axes, including at the mip seam.
function pasture(){
  const n=1024,rng=dice(1702),field=new Float32Array(n*n);
  const pixels=new Uint8Array(n*n*4);
  for(const [cols,rows,weight] of [[7,6,.52],[15,19,.32],[47,39,.25],[103,135,.21],[340,214,.18]]){
    const lattice=Float32Array.from({length:cols*rows},()=>2*rng()-1);
    const fade=x=>x*x*(3-2*x);
    for(let v=0;v<n;v++){
      const y=v*rows/n,j=Math.floor(y),fy=fade(y-j);
      const a=j*cols,b=(j+1)%rows*cols;
      for(let u=0;u<n;u++){
        const x=u*cols/n,i=Math.floor(x),k=(i+1)%cols,fx=fade(x-i);
        const t=lattice[a+i]*(1-fx)+lattice[a+k]*fx;
        const s=lattice[b+i]*(1-fx)+lattice[b+k]*fx;
        field[v*n+u]+=weight*(t+(s-t)*fy);
      }
    }
  }
  for(let i=0;i<field.length;i++){
    const straw=clamp(.46+field[i]*1.22),light=(rng()-.5)*62+field[i]*51;
    pixels[4*i]=clamp(132+straw*100+light,0,255);
    pixels[4*i+1]=clamp(174+straw*46+light,0,255);
    pixels[4*i+2]=clamp(135+straw*38+light*.71,0,255);
    pixels[4*i+3]=255;
  }
  const map=new T.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

export function meadowMaterial(map){
  const grass=pasture();
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness:.98});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grass={value:grass};
    shader.vertexShader='varying float meadow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      meadow=smoothstep(5.,14.,position.y)*(1.-smoothstep(142.,365.,position.y))*smoothstep(.72,.96,normal.y);`);
    shader.fragmentShader='uniform sampler2D grass; varying float meadow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 patchColor=texture2D(grass,vMapUv*1.58).rgb;
      vec3 fine=texture2D(grass,mat2(3.2,4.6,-4.6,3.2)*vMapUv).rgb;
      vec3 soil=vec3(.76,1.035,.91)+(patchColor-vec3(.70,.76,.60))*1.34+(fine-vec3(.70,.76,.60))*.68;
      vec2 offset=abs(vMapUv*210.-vec2(270.,-1145.));
      float apron=(1.-smoothstep(48.,65.,offset.x))*(1.-smoothstep(618.,636.,offset.y));
      float stripe=.5+.5*sin(offset.x*.72);
      vec3 mown=mix(vec3(.54,.92,.76),vec3(.81,1.1,.91),stripe);
      mown=mix(vec3(1.05,.84,.53),mown,smoothstep(29.,31.,offset.x));
      soil=mix(soil,soil*.49+mown*.51,apron);
      diffuseColor.rgb*=mix(vec3(1.),max(soil,vec3(.22)),meadow);`);
  };
  return mat;
}

// Reuse a small fan of tapered leaves. Separate districts allow frustum culling along the strip.
export function meadowEdges(scene){
  const random=dice(8147),vertices=[],colors=[],indices=[];
  for(let i=0;i<15;i++){
    const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),r=random()*.61,x=r*dx,z=r*dz;
    const h=.52+.5*random(),w=.063+.066*random(),k=vertices.length/3;
    vertices.push(x-dz*w,-.06,z+dx*w, x+dz*w,-.06,z-dx*w, x+.37*dx,h,z+.37*dz);
    colors.push(.19,.26,.14, .32,.38,.19, 1.28,1.26,.77);
    indices.push(k,k+1,k+2);
    if(i%5===1){
      vertices.push(x+.3*dx-.064,h-.08,z+.3*dz, x+.3*dx+.064,h-.08,z+.3*dz,
        x+.46*dx,h+.22,z+.46*dz);
      colors.push(1.12,.93,.62, 1.2,1.12,.86, 2.23,1.61,1.25);
      indices.push(k+3,k+4,k+5);
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shape.setIndex(indices);shape.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const time={value:0},gust={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=time;shader.uniforms.gust=gust;
    shader.vertexShader='uniform float breeze, gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float visibility=1.-smoothstep(120.,240.,distance(cameraPosition,root));
      float sway=sin(root.x*.52+root.z*.33+breeze*2.2);
      transformed.y*=visibility;
      transformed.xz+=position.y*position.y*(gust+.09*sway)*vec2(1.,-.35);
      transformed.xz*=visibility;`);
  };
  const areas=new Map(),matrix=new T.Matrix4(),color=new T.Color();
  function patch(x,z,cut){
    if(Math.abs(x-strip.x)<30.6&&z>strip.north-4&&z<strip.south+4)return;
    if(x>310&&x<385&&z< -743&&z> -1262)return;
    if(Math.abs(x-153-45*Math.sin(z/214))<5.8)return;
    const y=terrain(x,z);
    if(y<6||y>48||Math.abs(terrain(x+2,z)-y)>.52)return;
    const cluster=noise(x/17,z/19)+.44*noise(x/4.8,z/5.1);
    if(cluster<-.22)return;
    const key=Math.floor(x/116)+':'+Math.floor(z/116);
    if(!areas.has(key))areas.set(key,[]);
    const items=areas.get(key);
    const amber=random()<.22;
    const tint=amber?0xdfb34e:random()>.59?0x9cba4a:0x73903a;
    const size=(.72+.82*random())*(cut?.45:1);
    const count=(cut?3:7)+Math.floor(5*cluster);
    for(let i=0;i<count;i++){
      const px=x+(random()-.5)*(cut?1.6:6),pz=z+(random()-.5)*4;
      if(Math.abs(px-strip.x)<30.25&&pz>strip.north-3&&pz<strip.south+3)continue;
      const height=size*(.49+.49*random()),radius=size*(.67+.49*random());
      items.push([px,terrain(px,pz)-.055,pz,radius,height,random()*6.28,tint]);
    }
  }
  for(let i=0;i<4100;i++){
    const edge=random()*65;
    patch(strip.x+(29+edge)*(i%2?1:-1),-1790+random()*1300,edge<15);
  }
  for(let i=0;i<4900;i++)patch(-125+random()*575,-735+random()*965,false);
  const tiles=[];
  for(const items of areas.values()){
    const clumps=new T.InstancedMesh(shape,material,items.length);
    items.forEach(([x,y,z,r,h,a,c],i)=>{
      matrix.makeRotationY(a).scale(new T.Vector3(r,h,r)).setPosition(x,y,z);
      clumps.setMatrixAt(i,matrix);clumps.setColorAt(i,color.set(c));
    });
    clumps.receiveShadow=true;clumps.computeBoundingSphere();tiles.push(clumps);scene.add(clumps);
  }
  return (s,camera)=>{
    time.value=s.time+(s.idle||0);gust.value=clamp(s.air.x*.021,-.22,.22);
    for(const tile of tiles){
      const sphere=tile.boundingSphere;
      tile.visible=sphere.center.distanceTo(camera.position)<sphere.radius+242;
    }
  };
}

export function shadeCrown(shape){
  const geometry=shape.index?shape.toNonIndexed():shape;
  geometry.computeVertexNormals();
  const pos=geometry.attributes.position,normal=geometry.attributes.normal;
  const colors=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const t=clamp(pos.getY(i)+.5),sun=clamp(normal.getY(i)),k=.5+.83*t+.31*sun;
    colors.set([k*(.72+.61*t),k*1.12,k*(1.1-.43*t)],3*i);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return geometry;
}
