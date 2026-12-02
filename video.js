export async function hfClip({prompt,image,seconds,token,onStatus}){
  const m=await import('https://cdn.jsdelivr.net/npm/@gradio/client/dist/index.min.js');
  onStatus&&onStatus('connect');
  const c=await m.Client.connect('Lightricks/ltx-video-distilled',token?{hf_token:token}:{});
  const common={negative_prompt:'worst quality, inconsistent motion, blurry, jittery, distorted',input_video_filepath:null,height_ui:512,width_ui:704,duration_ui:seconds,ui_frames_to_use:9,seed_ui:42,randomize_seed:true,ui_guidance_scale:1,improve_texture_flag:true};
  const ep=image?'/image_to_video':'/text_to_video';const args=image?{...common,prompt,mode:'image-to-video',input_image_filepath:m.handle_file(image)}:{...common,prompt,mode:'text-to-video',input_image_filepath:null};const job=c.submit(ep,args);
  let out;
  for await(const ev of job){
    if(ev.type==='status'){if(ev.stage==='error')throw new Error(ev.message||'error');onStatus&&onStatus(ev.position!=null?'queue '+ev.position:(ev.stage||''))}
    if(ev.type==='data')out=ev.data;
  }
  let v=out&&out[0]&&out[0].video;if(!v){const res=await c.predict(ep,args);v=res&&res.data&&res.data[0]&&res.data[0].video}if(!v)throw new Error('NO_VIDEO');
  const r=await fetch(v.url);const blob=await r.blob();return {blob,url:URL.createObjectURL(blob)};
}

// #1 Text to Video (Route A): script scenes -> animated text/image video, made in the browser. No account, no server.
const PAL=[['#3b1a08','#d9531a'],['#1d1b3a','#7a3fc8'],['#0e2a2f','#1f8a70'],['#3a0d1d','#c2410c'],['#1a1a1a','#b8860b']];
export function sceneSeconds(t){const w=(t||'').trim().split(/\s+/).filter(Boolean).length;return Math.min(12,Math.max(3,Math.round(w*0.45*10)/10))}
function wrap(ctx,text,maxW){const out=[];for(const para of String(text||'').split(/\n+/)){let line='';for(const w of para.split(/\s+/).filter(Boolean)){const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t}if(line)out.push(line)}return out}
async function loadImg(file){if(!file)return null;const u=URL.createObjectURL(file);const im=new Image();im.src=u;await im.decode();return im}
export async function makeVideo(scenes,{ratio='9:16',fps=30,images={},caption='bottom',onProgress=()=>{}}={}){
  const W=ratio==='16:9'?1280:720,H=ratio==='16:9'?720:1280;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const imgs={};for(const k of Object.keys(images))imgs[k]=await loadImg(images[k]);
  const secs=scenes.map(s=>s.sec||sceneSeconds(s.text));const total=secs.reduce((a,b)=>a+b,0);
  const stream=cv.captureStream(fps);
  const mime=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mime)throw new Error('NO_RECORDER');
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});const chunks=[];
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(r=>rec.onstop=r);
  function draw(i,t){ // t = seconds into scene i
    const d=secs[i],p=t/d,pal=PAL[i%PAL.length],im=imgs[i];
    const z=1+0.08*p;
    if(im){const s=Math.max(W/im.width,H/im.height)*z;const w=im.width*s,h=im.height*s;ctx.drawImage(im,(W-w)/2,(H-h)/2,w,h);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,0,W,H)}
    else{const g=ctx.createLinearGradient(0,0,W*(.5+p*.5),H);g.addColorStop(0,pal[0]);g.addColorStop(1,pal[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
    const txt=(scenes[i].text||'').trim();
    if(caption!=='off'&&txt){
    const fs=Math.round(W*(ratio==='16:9'?0.042:0.06));ctx.font=`700 ${fs}px "Noto Sans Devanagari","Noto Sans",system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const lines=wrap(ctx,txt,W*0.86),lh=fs*1.35,bh=lines.length*lh+fs;
    const yc=caption==='center'?H/2:H-bh/2-H*0.06,y0=yc-(lines.length-1)*lh/2;
    const a=Math.min(1,t/0.5,(d-t)/0.5+0.001);ctx.globalAlpha=Math.max(0,Math.min(1,a));
    if(caption==='bottom'){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,yc-bh/2,W,bh)}
    ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=10;ctx.fillStyle='#fff';
    lines.forEach((l,k)=>ctx.fillText(l,W/2,y0+k*lh));}
    ctx.globalAlpha=1;ctx.shadowBlur=0;
  }
  rec.start(250);
  const t0=performance.now();
  await new Promise(res=>{
    function frame(){const el=(performance.now()-t0)/1000;if(el>=total){res();return}
      let acc=0,i=0;while(i<secs.length-1&&el>=acc+secs[i]){acc+=secs[i];i++}
      draw(i,el-acc);onProgress(el/total);requestAnimationFrame(frame)}
    frame();
  });
  rec.stop();await done;
  const base=mime.split(';')[0];return {blob:new Blob(chunks,{type:base}),seconds:total,width:W,height:H,mime,ext:base==='video/mp4'?'mp4':'webm'};
}
