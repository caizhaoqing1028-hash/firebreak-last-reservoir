import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {execFile} from 'node:child_process';

const base=fileURLToPath(new URL('./game/',import.meta.url));
const host='127.0.0.1', port=49371, url='http://'+host+':'+port+'/';
const show=()=>{
  console.log('FIREBREAK   '+url);
  if(process.argv.includes('--play')&&process.platform==='win32')execFile('explorer.exe',[url]);
};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,url).pathname;
    const file=resolve(base,path==='/'?'index.html':'.'+path);
    if(!file.startsWith(base)||file.endsWith(sep))throw Error();
    const bytes=await readFile(file);
    const content=file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'text/plain';
    res.writeHead(200,{'Content-Type':file.endsWith('.glb')?'model/gltf-binary':content+'; charset=utf-8','Cache-Control':'no-store'});
    res.end(bytes);
  }catch{res.writeHead(404).end()}
});
server.once('error',async error=>{
  if(error.code==='EADDRINUSE'){
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(1500)});
    if((await response.text()).includes('<title>FIREBREAK'))return show();
  }
  throw error;
});
server.listen(port,host,show);
