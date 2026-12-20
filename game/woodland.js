import * as T from './vendor/three.module.min.js';
import {dice,noise} from './valley.js';
import {shadeCrown} from './meadow.js';

const species=['Spruce','StonePine','Maple','Snag'];

// The tree atlas has identity nodes, unindexed triangles, float positions and padded RGB8.
export function readGrove(buffer){
  const view=new DataView(buffer),word=offset=>view.getUint32(offset,true);
  if(word(0)!==0x46546c67||word(4)!==2||word(8)!==buffer.byteLength||word(16)!==0x4e4f534a)throw Error('Invalid tree atlas');
  const jsonLength=word(12),bin=28+jsonLength;
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
  if(word(bin-4)!==0x004e4942||bin+word(bin-8)!==buffer.byteLength)throw Error('Truncated tree atlas');
  function attribute(id,type,stride){
    const a=gltf.accessors[id],b=gltf.bufferViews[a.bufferView],start=bin+b.byteOffset;
    if(a.type!=='VEC3'||a.componentType!==type||a.count<3||a.count%3||b.byteStride!==stride||
      a.count*stride!==b.byteLength||start+b.byteLength>buffer.byteLength)throw Error('Invalid tree attribute');
    if(type===5126)return new T.BufferAttribute(new Float32Array(buffer,start,3*a.count),3);
    const rgb=new Uint8Array(a.count*3);
    for(let j=0;j<a.count;j++)for(let c=0;c<3;c++)rgb[3*j+c]=view.getUint8(start+4*j+c);
    return new T.BufferAttribute(rgb,3,true);
  }
  return species.map(name=>{
    const mesh=gltf.meshes.find(m=>m.name===name),primitive=mesh?.primitives[0];
    if(primitive?.mode!==4)throw Error('Missing tree model '+name);
    const geom=new T.BufferGeometry(),{POSITION,COLOR_0}=primitive.attributes;
    const pos=attribute(POSITION,5126,12),colors=attribute(COLOR_0,5121,4);
    if(pos.count!==colors.count)throw Error('Missing tree colours');
    geom.setAttribute('position',pos);geom.setAttribute('color',colors);geom.computeVertexNormals();
    geom.computeBoundingSphere();return geom;
  });
}

export async function loadGrove(){
  try{
    const res=await fetch('./assets/trees.glb');
    if(!res.ok)throw Error('Tree atlas unavailable');
    return readGrove(await res.arrayBuffer());
  }catch(error){
    console.warn('Using distant tree shapes.',error.message);
    return [distant(0),distant(1),distant(2),new T.CylinderGeometry(.12,.45,10,5).translate(0,4,0)];
  }
}

function distant(kind){
  const rings=kind===1?[[.035,-.57],[.02,-.09],[.36,-.09],[.23,.14],[.28,.14],[0,.52]]:
    [[.029,-.55],[.018,-.32],[.226,-.32],[.11,.04],[.16,.04],[0,.51]];
  const tree=kind===2?new T.IcosahedronGeometry(.46,0):
    new T.LatheGeometry(rings.map(([r,h])=>new T.Vector2(r,h)),5);
  const geom=shadeCrown(tree);
  const base=[[.12,.35,.15],[.17,.39,.145],[.83,.41,.068]][kind];
  const colors=geom.attributes.color;
  for(let j=0;j<colors.count;j++)colors.setXYZ(j,...base.map((v,i)=>v*colors.array[3*j+i]*.72));
  if(kind===2)return geom.scale(8.4,8.2,8.4).translate(0,6.5,0);
  return geom.scale(10,10,10).translate(0,5,0);
}

// Near and distant stands share placements. Repack only when the camera changes district.
export function woodland(scene,models){
  const places=[],rng=dice(6649);
  function plant(x,y,z,h,yaw,deciduous=false){
    if(!models)return;
    const group=noise(x/144,z/126);
    const kind=deciduous?2:(y<250&&rng()<.21+group*.22?1:0);
    const light=.66+rng()*.45,scale=h*.1;
    const hue=kind===2?[[1,.64,.57],[1.18,1.25,.68],[.65,1.38,.87]][Math.floor(rng()*3)]:
      [[.68,.85,.87],[.86,.94,.57],[.46,.72,.75],[.65,.95,.66]][Math.floor(rng()*4)];
    const sin=Math.sin(yaw)*scale,cos=Math.cos(yaw)*scale;
    const radius=375+12*h+rng()*94;
    places.push({x,y,z,kind,lod:radius*radius,tint:hue.map(v=>v*light),matrix:[cos,0,-sin,0,0,scale,0,0,sin,0,cos,0,x,y,z,1]});
  }
  function finish(){
    if(!models)return ()=>{};
    const mat=new T.MeshLambertMaterial({vertexColors:true});
    const bins=models.concat([distant(0),distant(1),distant(2)]).map((shape,i)=>{
      const cap=i===3?places.length:places.reduce((n,t)=>n+Number(t.kind===i%4),0);
      const batch=new T.InstancedMesh(shape,mat,cap);
      batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);
      batch.instanceColor.setUsage(T.DynamicDrawUsage);batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.frustumCulled=false;batch.receiveShadow=i<4;batch.castShadow=i<4;
      batch.count=0;scene.add(batch);return batch;
    });
    let job=null,lastX=0,lastY=0,lastZ=0;
    return s=>{
      const {x,y,z}=s.plane;
      if(job!==s.job){
        job=s.job;
        for(const t of places){
          t.burned=!s.train&&s.cells.some(c=>Math.abs(t.x-c.x)<38&&(t.x-c.x)**2+(t.z-c.z)**2<1050);
        }
      }else if((x-lastX)**2+(y-lastY)**2+(z-lastZ)**2<26*26)return;
      lastX=x;lastY=y;lastZ=z;
      for(const bin of bins)bin.count=0;
      for(const t of places){
        const dist=(t.x-x)**2+(t.y-y)**2+(t.z-z)**2;
        const bin=bins[t.burned?3:t.kind+(dist<t.lod?0:4)];
        bin.instanceMatrix.array.set(t.matrix,bin.count*16);
        bin.instanceColor.array.set(t.tint,bin.count*3);
        bin.count++;
      }
      for(const bin of bins){
        bin.instanceColor.needsUpdate=true;bin.instanceMatrix.needsUpdate=true;
      }
    };
  }
  return {plant,finish};
}
