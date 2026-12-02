// Script tools: file text extraction (#5) and scene splitting (#6). No libraries.
const dec=new TextDecoder('utf-8');
async function inflateRaw(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
export async function unzip(buf){
  const u8=new Uint8Array(buf),dv=new DataView(buf);let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('not a zip');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
  for(let k=0;k<n;k++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
    const name=dec.decode(u8.subarray(p+46,p+46+nl));
    const lnl=dv.getUint16(lo+26,true),lel=dv.getUint16(lo+28,true),start=lo+30+lnl+lel;
    const data=u8.subarray(start,start+csize);
    files[name]=async()=>method===0?data:inflateRaw(data);
    p+=46+nl+el+cl;
  }
  return files;
}
const unxml=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&').replace(/&#x([0-9a-fA-F]+);/g,(m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d));
export async function docxText(buf){
  const z=await unzip(buf);if(!z['word/document.xml'])throw new Error('no document.xml');
  const xml=dec.decode(await z['word/document.xml']());
  return unxml(xml.replace(/<w:tab\/>/g,'\t').replace(/<w:br[^>]*\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'')).replace(/\n{3,}/g,'\n\n').trim();
}
export async function xlsxText(buf){
  const z=await unzip(buf);const sheetName=Object.keys(z).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if(!sheetName)throw new Error('no sheet');
  let shared=[];
  if(z['xl/sharedStrings.xml']){const sx=dec.decode(await z['xl/sharedStrings.xml']());shared=[...sx.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t=>t[1]).join('')))}
  const x=dec.decode(await z[sheetName]());const rows=[];
  for(const r of x.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)){
    const cells=[];for(const c of r[1].matchAll(/<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const attrs=c[1],inner=c[2]||'';const t=(attrs.match(/t="(\w+)"/)||[])[1];const v=(inner.match(/<v>([\s\S]*?)<\/v>/)||[])[1];
      let val='';if(t==='s')val=shared[+v]||'';else if(t==='inlineStr')val=unxml((inner.match(/<t[^>]*>([\s\S]*?)<\/t>/)||[])[1]||'');else val=v??'';
      if(val!=='')cells.push(val)}
    if(cells.length)rows.push(cells.join(' '))}
  return rows.join('\n\n');
}
export async function extractText(name,buf){
  const n=name.toLowerCase();
  if(/\.(txt|md|csv|srt|text)$/.test(n))return dec.decode(new Uint8Array(buf)).replace(/^\uFEFF/,'').trim();
  if(n.endsWith('.docx'))return docxText(buf);
  if(n.endsWith('.xlsx'))return xlsxText(buf);
  if(n.endsWith('.pdf'))return pdfText(buf);
  throw new Error('UNSUPPORTED');
}
// Scene splitting: blank-line blocks are scenes. A single big block is split by sentences (Hindi danda or . ? !), ~2 sentences per scene.
export function splitScenes(text,{perScene=2,maxChars=260}={}){
  const t=(text||'').replace(/\r/g,'').trim();if(!t)return [];
  let blocks=t.split(/\n\s*\n+/).map(s=>s.trim()).filter(Boolean);
  let force=false;
  if(blocks.length===1){
    const lines=t.split('\n').map(s=>s.trim()).filter(Boolean);
    if(lines.length>=3&&lines.every(l=>l.length<=maxChars))blocks=lines; // one line per scene
    else force=true; // one block: split by sentences
  }
  const out=[];
  for(const b of blocks){
    if(!force&&b.length<=maxChars){out.push(b);continue}
    const sents=b.match(/[^।.!?\n]+[।.!?]*/g)?.map(s=>s.trim()).filter(Boolean)||[b];
    let cur=[];for(const s of sents){cur.push(s);if(cur.length>=perScene||cur.join(' ').length>=maxChars){out.push(cur.join(' '));cur=[]}}
    if(cur.length)out.push(cur.join(' '));
  }
  return out.map((s,i)=>({id:i+1,text:s,shoot:'',location:''}));
}

let wUrl;async function workerUrl(){if(wUrl)return wUrl;const names=['1-pw0.txt','5-pw1.txt','3-pw2.txt','7-pw3.txt'];const parts=[];for(const n of names){const r=await fetch(n);if(!r.ok)throw new Error('PDF_LIB');parts.push(await r.arrayBuffer())}wUrl=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));return wUrl}
let pdfLoad;
function loadPdfJs(){if(window.pdfjsLib)return Promise.resolve();return pdfLoad||(pdfLoad=new Promise((ok,no)=>{const s=document.createElement('script');s.src='88-pdf.min.js';s.onload=ok;s.onerror=()=>no(new Error('PDF_LIB'));document.head.appendChild(s)}))}
export async function pdfText(buf){
  await loadPdfJs();pdfjsLib.GlobalWorkerOptions.workerSrc=await workerUrl();
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;let out=[];
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();let line='',y=null,lines=[];
    for(const it of tc.items){const yy=Math.round(it.transform[5]);if(y!==null&&Math.abs(yy-y)>3){lines.push(line);line=''}y=yy;line+=it.str}
    lines.push(line);out.push(lines.join('\n'))}
  const t=out.join('\n\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim();
  if(t.replace(/\s/g,'').length>=3)return t;
  return await ocrPdf(doc)}
export async function hordeImage(prompt,ratio,say,src){
  const H={'apikey':'0000000000','Content-Type':'application/json','Client-Agent':'rkstudio:1:rkstudio'};
  const w=src?src.w:(ratio==='9:16'?320:576),h=src?src.h:(ratio==='9:16'?576:320);
  let r;try{r=await fetch('https://aihorde.net/api/v2/generate/async',{method:'POST',headers:H,body:JSON.stringify({prompt,...(src?{source_image:src.b,source_processing:'img2img'}:{}),params:{width:w,height:h,steps:20,n:1,sampler_name:'k_euler_a',cfg_scale:7,...(src?{denoising_strength:0.65}:{})},nsfw:false,censor_nsfw:true,r2:true,shared:true,slow_workers:true})})}catch(e){throw new Error('IMG_NET')}
  if(!r.ok)throw new Error('IMG_FAIL');const j=await r.json();if(!j.id)throw new Error('IMG_FAIL');
  const t0=Date.now();
  while(Date.now()-t0<1200000){await new Promise(o=>setTimeout(o,4000));let c;try{c=await (await fetch('https://aihorde.net/api/v2/generate/check/'+j.id)).json()}catch(e){continue}
    if(say)say(Math.round((Date.now()-t0)/1000)+' / '+(c.wait_time!=null?c.wait_time:'?'));
    if(c.faulted)throw new Error('IMG_FAIL');
    if(c.done){const s=await (await fetch('https://aihorde.net/api/v2/generate/status/'+j.id)).json();const g=(s.generations||[])[0];if(!g||!g.img||g.censored)throw new Error('IMG_FAIL');const ir=await fetch(g.img);const b=await ir.blob();if(!/^image\//.test(b.type))throw new Error('IMG_FAIL');return b}}
  try{fetch('https://aihorde.net/api/v2/generate/status/'+j.id,{method:'DELETE'})}catch(e){}
  throw new Error('IMG_LIMIT')}
export async function hfImage({prompt,ratio,token,seed}){
  const m=await import('https://cdn.jsdelivr.net/npm/@gradio/client/dist/index.min.js');
  const to=(ms,msg)=>new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg)),ms));
  const c=await Promise.race([m.Client.connect('black-forest-labs/FLUX.1-schnell',token?{hf_token:token}:{}),to(25000,'quota: free limit reached or server busy (connect timeout)')]);
  const w=ratio==='9:16'?576:1024,h=ratio==='9:16'?1024:576;
  const res=await Promise.race([c.predict('/infer',{prompt,seed:seed||0,randomize_seed:true,width:w,height:h,num_inference_steps:4}),to(120000,'quota: free limit reached or server busy (no answer in 120 s)')]);
  const im=res&&res.data&&res.data[0];if(!im||!im.url)throw new Error('IMG_FAIL');
  const r=await fetch(im.url);const b=await r.blob();if(!/^image\//.test(b.type))throw new Error('IMG_FAIL');return b}
export async function pollImage(prompt,ratio,seed,say){
  const w=ratio==='9:16'?432:768,h=ratio==='9:16'?768:432;
  const u='https://image.pollinations.ai/prompt/'+encodeURIComponent(prompt)+'?width='+w+'&height='+h+'&seed='+seed+'&model=flux';
  for(let a=0;a<4;a++){
    let r;try{r=await fetch(u)}catch(e){throw new Error('IMG_NET')}
    if(r.status===200){const b=await r.blob();if(!/^image\//.test(b.type))throw new Error('IMG_FAIL');return b}
    if(r.status>=500&&a<3){for(let s=8;s>0;s--){if(say)say(s);await new Promise(o=>setTimeout(o,1000))}continue}
    if(r.status===402||r.status===429){const ra=parseInt(r.headers.get('retry-after')||'45')||45;const wt=Math.min(Math.max(ra,3),60)+1;for(let s=wt;s>0;s--){if(say)say(s);await new Promise(o=>setTimeout(o,1000))}continue}
    throw new Error('IMG_FAIL')}
  throw new Error('IMG_LIMIT')}
let tessLoad;
function loadTess(){if(window.Tesseract)return Promise.resolve();return tessLoad||(tessLoad=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>{tessLoad=null;no(new Error('OCR_LIB'))};document.head.appendChild(s)}))}
async function ocrPdf(doc){
  const say=m=>{try{window.rkProg&&window.rkProg(m)}catch(e){}};
  say('स्कैन PDF: अक्षर पहचाने जा रहे हैं… पहली बार थोड़ा समय लगता है');
  await loadTess();
  let w;try{w=await Tesseract.createWorker('hin+eng')}catch(e){throw new Error('OCR_LIB')}
  const n=Math.min(doc.numPages,15);let out=[];
  try{for(let i=1;i<=n;i++){say('स्कैन पढ़ रहे हैं: पेज '+i+'/'+n);const pg=await doc.getPage(i);const vp=pg.getViewport({scale:2.5});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:cx,viewport:vp}).promise;const r=await w.recognize(c);out.push(r.data.text)}}catch(e){throw new Error('OCR_FAIL')}finally{try{await w.terminate()}catch(e){}}
  const t=out.join('\n\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim();
  if(t.replace(/\s/g,'').length<3)throw new Error('PDF_EMPTY');return t}
