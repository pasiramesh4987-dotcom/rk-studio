// #24 Hook and #72 Title/Description/Hashtags. Rule-based, offline, free. Not AI: templates + keyword counting.
const STOP=new Set('the a an and or of to in on is are was were it this that with for as at by from be but not he she they we you i his her their our your me my और का की के को है हैं था थी थे में से पर यह वह एक भी तो ही कि जो नहीं कर करना किया गया गई गए हो होता होती रहा रही अपने उस इस उन इन तक लिए साथ बाद फिर जब तब कोई सब'.split(' '));
export function keywords(text,n=6){
  const w=(text||'').toLowerCase().match(/[\u0900-\u097F]+|[a-z]{3,}/g)||[];const c={};
  for(const x of w){if(x.length<2||STOP.has(x))continue;c[x]=(c[x]||0)+1}
  return Object.entries(c).sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,n).map(e=>e[0]);
}
const firstSentence=t=>((t||'').replace(/\s+/g,' ').trim().match(/[^।.!?]+/)||[''])[0].trim();
const clip=(s,n)=>{const w=s.split(' ');return w.length>n?w.slice(0,n).join(' ')+'…':s};
export function makeHooks(text,topic='',lang='hi'){
  const k=keywords(text,3),t=(topic||k[0]||'').trim(),f=clip(firstSentence(text),12);if(!t&&!f)return [];
  const H=lang==='hi'?[
    t&&`क्या आप जानते हैं ${t} का यह रहस्य?`,
    t&&`${t} की यह कहानी सुनकर आप हैरान रह जाएँगे`,
    f&&`रुकिए! पहले यह सुनिए: ${f}`,
    t&&`99% लोग ${t} के बारे में यह नहीं जानते`,
    f&&f,
    t&&`आज ${t} को ज़रूर देखिए, अंत तक`]:[
    t&&`Do you know the secret of ${t}?`,
    t&&`This ${t} story will surprise you`,
    f&&`Wait! Listen to this first: ${f}`,
    t&&`99% of people do not know this about ${t}`,
    f&&f,
    t&&`Watch ${t} till the end`];
  return H.filter(Boolean);
}
export function makePublish(text,topic='',lang='hi'){
  const k=keywords(text,8),t=(topic||k[0]||'').trim(),f=firstSentence(text);
  const title=clip(lang==='hi'?`${t||f} | पूरी कहानी`:`${t||f} | Full story`,10).slice(0,95);
  const desc=(lang==='hi'?`${clip(f,25)}\n\nइस वीडियो में: ${k.slice(0,4).join(', ')}।\nपसंद आए तो लाइक, शेयर और सब्सक्राइब करें।`:`${clip(f,25)}\n\nIn this video: ${k.slice(0,4).join(', ')}.\nLike, share and subscribe if you enjoyed it.`);
  const tags=[...new Set([...k.slice(0,6),t].filter(Boolean))].map(x=>'#'+x.replace(/\s+/g,'')).slice(0,8);
  return {title,desc,tags};
}
