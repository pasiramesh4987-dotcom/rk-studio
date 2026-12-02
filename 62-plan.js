// #90 Daily post plan (from the channel's own numbers) and #91 one-click upload pack. Free, offline, rule-based.
import {makeHooks,makePublish} from './publish.js';
export const DEFAULT_HOURS={short:7,long:19};
// stats: [{type:'short'|'long',day:0-6,hour:0-23,views:number}]
export function bestHour(stats,type,minN=3){
  const s=(stats||[]).filter(x=>x.type===type&&Number.isFinite(+x.hour)&&Number.isFinite(+x.views));
  if(s.length<minN)return {hour:DEFAULT_HOURS[type],source:'default',n:s.length};
  const b={};for(const x of s){(b[x.hour]=b[x.hour]||[]).push(+x.views)}
  let best=null;for(const h in b){const a=b[h].reduce((p,c)=>p+c,0)/b[h].length;if(!best||a>best.avg)best={hour:+h,avg:a,n:b[h].length}}
  return {hour:best.hour,avg:Math.round(best.avg),source:'stats',n:s.length};
}
const pad=n=>String(n).padStart(2,'0');
export function dailyPlan(stats,projects=[],date=new Date()){
  const todo=projects.filter(p=>!p.trashed&&!p.published);
  const pick=type=>todo.find(p=>p.type===type)||null;
  const out=[];
  for(const type of ['short','long']){
    const b=bestHour(stats,type),p=pick(type);
    out.push({type,time:pad(b.hour)+':00',source:b.source,n:b.n,avg:b.avg||null,project:p?{id:p.id,name:p.name}:null});
  }
  return out;
}
export function thumbText(text,topic=''){const f=(makeHooks(text,topic,'hi')[0]||topic||'').replace(/…$/,'');const w=f.split(/\s+/);return w.slice(0,7).join(' ')}
export function uploadPack(project,stats){
  const text=(project.notes||(project.scenes||[]).map(s=>s.text).join('\n')||'').trim();
  if(!text)throw new Error('NO_SCRIPT');
  const pub=makePublish(text,project.name,'hi');const hooks=makeHooks(text,project.name,'hi');
  const type=project.type==='long'?'long':'short';const b=bestHour(stats,type);
  return {title:pub.title,description:pub.desc,hashtags:pub.tags,caption:(hooks[1]||hooks[0]||'')+'\n'+pub.tags.slice(0,4).join(' '),thumbText:thumbText(text,project.name),time:pad(b.hour)+':00',timeSource:b.source};
}
export function packToText(k){return `TITLE:\n${k.title}\n\nDESCRIPTION:\n${k.description}\n\nHASHTAGS:\n${k.hashtags.join(' ')}\n\nCAPTION:\n${k.caption}\n\nTHUMBNAIL TEXT:\n${k.thumbText}\n\nBEST TIME TO POST: ${k.time} (${k.timeSource==='stats'?'from your own numbers':'default, add your channel numbers'})\n`}
export async function makeThumb(canvas,text,bgUrl){
  const W=canvas.width=1280,H=canvas.height=720,c=canvas.getContext('2d');
  c.fillStyle='#1a0f08';c.fillRect(0,0,W,H);
  try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=bgUrl});const r=Math.max(W/img.width,H/img.height),w=img.width*r,h=img.height*r;c.drawImage(img,(W-w)/2,0,w,h)}catch(e){}
  const g=c.createLinearGradient(0,H*.35,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.8)');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.font='bold 84px "Noto Serif Devanagari",serif';c.textAlign='center';c.fillStyle='#ffd77a';c.strokeStyle='rgba(0,0,0,.85)';c.lineWidth=10;c.lineJoin='round';
  const words=text.split(/\s+/),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(c.measureText(t).width>W-160&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);
  const L=lines.slice(0,3),y0=H-60-(L.length-1)*100;L.forEach((l,i)=>{c.strokeText(l,W/2,y0+i*100);c.fillText(l,W/2,y0+i*100)});
  return new Promise(r=>canvas.toBlob(r,'image/png'));
}
