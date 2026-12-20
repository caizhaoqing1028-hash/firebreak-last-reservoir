import {clamp} from './valley.js';

export class Radio{
  volume=.55;
  muted=false;
  start(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    const ctx=this.ctx=new AudioContext();
    this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination);
    const channel=()=>{
      const node=ctx.createGain();node.gain.value=0;node.connect(this.master);return node;
    };
    this.motor=channel();this.wind=channel();this.foam=channel();
    this.props=[1,1.019,2.01,3.98].map((ratio,i)=>{
      const tone=ctx.createOscillator(),level=ctx.createGain();
      tone.type=i<2?'triangle':'sine';level.gain.value=[.38,.3,.12,.064][i];
      tone.connect(level).connect(this.motor);tone.start();return tone;
    });
    const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
    const hiss=ctx.createBufferSource();hiss.buffer=noise;hiss.loop=true;
    this.filter=ctx.createBiquadFilter();this.filter.frequency.value=640;
    hiss.connect(this.filter).connect(this.wind);
    const spray=ctx.createBiquadFilter();spray.type='bandpass';spray.frequency.value=2400;
    hiss.connect(spray).connect(this.foam);hiss.start();
  }
  tone(from,to,duration,delay=0,vol=.21,type='sine'){
    const ctx=this.ctx;if(!ctx)return;
    const t=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(this.master);osc.start(t);osc.stop(t+duration+.01);
  }
  update(s){
    if(!this.ctx)return;
    const p=s.plane,t=this.ctx.currentTime,go=s.phase==='live';
    const fade=(g,v)=>g.gain.setTargetAtTime(v,t,.085);
    fade(this.master,this.muted?0:this.volume);
    fade(this.motor,go?p.rpm*.53+.04:0);
    fade(this.wind,go?clamp(p.speed/86)*.44+s.air.buffet*.14:0);
    fade(this.foam,go?(p.scooping?.43:p.dropping?.26:0):0);
    this.filter.frequency.setTargetAtTime(270+12*p.speed,t,.1);
    const ratios=p.model?[1.21,2.42,3.63,4.84]:[1,1.022,2.01,3.98];
    this.props.forEach((o,i)=>o.frequency.setTargetAtTime((38+p.rpm*64+Math.abs(p.load-1)*2)*ratios[i],t,.1));
    if(go&&p.foaming&&!this.boost)this.tone(860,178,.36,0,.15,'triangle');
    this.boost=p.foaming;
    if(go&&s.train&&Math.abs(s.train.x-p.x)<65&&t>(this.horn||0)){
      this.tone(290,263,.91,0,.145,'sawtooth');this.tone(367,321,.86,0,.11,'triangle');
      this.horn=t+7;
    }
    if(go&&(p.stall||s.event==='heat'||p.fuel<3)&&(!this.last||t-this.last>.73)){
      this.tone(380,355,.25,0,.15,'square');this.last=t;
    }
    if(s.event==='touch'||s.event==='gear')this.tone(155,28,.39,0,.63,'triangle');
    if(s.event==='wet'||s.event==='lift')this.tone(582,790,.21);
    if(s.event==='won'||s.event==='save')[392,494,587,784].forEach((v,i)=>this.tone(v,v,.65,.14*i));
    if(s.event==='crash'){this.tone(156,20,1.24,0,.72,'sawtooth');this.tone(65,18,1.74,0,.91)}
    s.event='';
  }
}
