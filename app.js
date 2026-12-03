import {T,NAV,pages,chips,tag,lim,setLang} from './design.js';
import * as db from './db.js';
import {extractText,splitScenes,pollImage,hfImage,hordeImage} from './script.js';
import {makeHooks,makePublish} from './publish.js';
import {makeVideo,sceneSeconds,hfClip} from './video.js';
import {dailyPlan,bestHour,uploadPack,packToText,makeThumb} from './plan.js';
const S={lang:'hi',th:'light',page:'home',tab:'projects',openId:null,guest:true,installEvt:null};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>new Date(t).toLocaleString(S.lang=='hi'?'hi-IN':'en-IN',{dateStyle:'medium',timeStyle:'short'});
const TYPES=[['short','Short (≤60s)','शॉर्ट (≤60 से.)'],['long','Long video','लंबी वीडियो'],['song','Song / Bhajan','गाना / भजन'],['image','Images','इमेज']];
const typeName=t=>{const x=TYPES.find(a=>a[0]==t)||TYPES[0];return T(x[1],x[2])};
let projects=[],history=[],chars=[],urls=[];
const WIDE=()=>matchMedia('(min-width:900px)').matches;
function toast(m){const e=document.getElementById('toast');e.innerHTML=`<div class="toast">${esc(m)}</div>`;clearTimeout(toast.t);toast.t=setTimeout(()=>e.innerHTML='',3200)}
async function load(){projects=(await db.all('projects')).sort((a,b)=>b.updated-a.updated);history=(await db.all('history')).sort((a,b)=>b.ts-a.ts);chars=await db.all('characters');S.stats=await db.getSetting('poststats',[])}
function projCard(p){return `<div class="pitem" data-act="open" data-id="${p.id}"><div class="thumb"></div><div class="grow"><b>${esc(p.name)}</b><span class="lim">${typeName(p.type)} · ${fmt(p.updated)}${p.trashed?' · '+T('in trash','ट्रैश में'):''}</span></div><span class="st">${T('Open','खोलें')}</span></div>`}
const preview=()=>`<div class="warn">🛠 ${T('This screen is the approved design. Its features are built in later steps (R3-R9) and buttons do not work yet.','यह मंज़ूर किया हुआ डिज़ाइन है। इसके फ़ीचर आगे के चरणों (R3-R9) में बनेंगे, अभी बटन काम नहीं करते।')}</div>`;
const R={
login:()=>`<div class="card" style="margin-top:40px;text-align:center"><div class="logo" style="font-size:28px;justify-content:center">RK Studio</div><p>${T('Create bhakti & story videos, free.','भक्ति और कहानी वीडियो बनाइए, मुफ़्त।')}</p><button class="btn" data-act="guest">${T('Continue (works on this device)','जारी रखें (इसी डिवाइस पर चलेगा)')}</button><button class="btn sec mt" disabled style="opacity:.6">🔐 ${T('Google login: waiting for owner approval','Google लॉगिन: मालिक की मंज़ूरी का इंतज़ार')} ${tag(85)}</button>${lim('Your projects are saved on this phone/laptop. Google login and Drive backup need a one-time setup you must approve first.','आपके प्रोजेक्ट इसी फ़ोन/लैपटॉप में सेव होते हैं। Google लॉगिन और Drive बैकअप के लिए एक बार का सेटअप चाहिए, पहले आपकी मंज़ूरी लगेगी।')}${S.installEvt?`<button class="btn sec mt" data-act="install">📲 ${T('Install app','ऐप इंस्टॉल करें')} ${tag(80)}</button>`:''}</div>`,
home:()=>{const rec=projects.filter(p=>!p.trashed).slice(0,4);return `<div class="top"><h1>${T('Namaste, Ramesh 🙏','नमस्ते, रमेश 🙏')}</h1></div><button class="btn big" data-go="video">🎬 Unlimited Video Studio ${tag(89)}</button><div class="card mt"><b>${T('Saved on this device','इस डिवाइस पर सेव')}</b><div class="lim">${projects.filter(p=>!p.trashed).length} ${T('projects','प्रोजेक्ट')} · ${chars.length} ${T('characters','कैरेक्टर')}</div></div><h2>${T('Recent projects','हाल के प्रोजेक्ट')}</h2><div class="card">${rec.length?rec.map(projCard).join(''):`<div class="lim">${T('No project yet.','अभी कोई प्रोजेक्ट नहीं।')}</div><button class="btn mt" data-go="projects">${T('Create first project','पहला प्रोजेक्ट बनाएँ')}</button>`}</div><h2>${T('All work, by category','सारा काम, कैटेगरी में')}</h2><div class="grid">${CATS.map(c=>`<div class="tile" data-go="${c[0]}"><i>${c[1]}</i>${T(c[2],c[3])}</div>`).join('')}</div>`},
image:()=>{const sc=S.scenes||[],opts=projects.filter(p=>!p.trashed);
  return pages.image()+`<div class="card" id="c7"><b>🖼 ${T('Image for every scene','हर सीन की अलग इमेज')} ${tag(7)}</b>
<p class="lim">${T('Default: Cloudflare AI (free daily allowance, no logo, about 2 seconds per image; the picture is square and is cropped to the shape you choose). Hugging Face option: it uses your free daily GPU minutes, shared with the AI clips, so the number of images per day is limited. Optional: Pollinations (free, no account, 1 image per 45 s, small "pollinations.ai" logo on every image). English prompts work best. Keep this page open while it works.','डिफ़ॉल्ट: Cloudflare AI (मुफ़्त रोज़ की सीमा, बिना लोगो, करीब 2 सेकंड में इमेज; इमेज चौकोर बनती है और चुने आकार में काटी जाती है)। Hugging Face विकल्प: यह आपके मुफ़्त रोज़ के GPU मिनट इस्तेमाल करता है, जो AI क्लिप के साथ साझा हैं, इसलिए रोज़ की इमेज गिनती सीमित है। विकल्प: Pollinations (मुफ़्त, बिना अकाउंट, 45 सेकंड में 1 इमेज, हर इमेज पर छोटा "pollinations.ai" लोगो)। अंग्रेज़ी प्रॉम्प्ट बेहतर चलते हैं। काम के दौरान यह पेज खुला रखें।')}</p>
<label class="lim mt" style="display:block">${T('Scenes from','सीन कहाँ से')}</label><select id="ip"><option value="">${T('Scenes made on Script screen','स्क्रिप्ट स्क्रीन पर बने सीन')} (${sc.length})</option>${opts.map(p=>`<option value="${p.id}" ${S.iPid==p.id?'selected':''}>${esc(p.name)} (${p.scenes.length})</option>`).join('')}</select>
<label class="lim mt" style="display:block">${T('Shape','आकार')}</label><select id="ir"><option value="16:9" ${S.iRatio!='9:16'?'selected':''}>16:9 ${T('YouTube','YouTube')}</option><option value="9:16" ${S.iRatio=='9:16'?'selected':''}>9:16 ${T('Shorts / Reels','शॉर्ट्स / रील्स')}</option></select>
<label class="lim mt" style="display:block">${T('Style words (added to every scene)','स्टाइल शब्द (हर सीन में जुड़ेंगे)')}</label><input id="isty" value="${esc(S.iSty||'devotional, cinematic, warm light, detailed')}">
<label class="lim mt" style="display:block">${T('Image maker','इमेज बनाने का तरीका')}</label><select id="iprov"><option value="cf" ${(!S.iProv||S.iProv=='cf')?'selected':''}>Cloudflare AI (${T('free, no logo, fast','फ्री, बिना लोगो, तेज़')})</option><option value="hf" ${S.iProv=='hf'?'selected':''}>Hugging Face (${T('no logo','बिना लोगो')})</option><option value="pol" ${S.iProv=='pol'?'selected':''}>Pollinations (${T('small logo','छोटा लोगो')})</option><option value="horde" ${S.iProv=='horde'?'selected':''}>AI Horde (${T('no account, no logo, slow, small','बिना अकाउंट, बिना लोगो, धीमा, छोटी इमेज')})</option></select>
<label class="lim mt" style="display:block">${T('Your free Hugging Face token (optional, more free limit)','आपका फ्री Hugging Face टोकन (चाहें तो, ज़्यादा फ्री सीमा)')}</label><input id="hit" type="password" placeholder="hf_..." autocomplete="off"><p class="lim">${T('The token stays only in this open page, never saved.','टोकन सिर्फ इस खुले पेज में रहता है, कहीं सेव नहीं होता।')}</p>
<label class="lim mt" style="display:block">🧑 ${T('Character (optional)','कैरेक्टर (चाहें तो)')} ${tag(13)}</label><select id="icc"><option value="">${T('None','कोई नहीं')}</option>${chars.map(c=>`<option value="${c.id}" ${S.iChar==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>${lim('The character look text is put in front of every scene prompt and the seed is fixed, so clothes and colours stay the same. The face may still change from scene to scene.','कैरेक्टर का लुक-टेक्स्ट हर सीन के प्रॉम्प्ट के आगे लगता है और सीड एक ही रहता है, इसलिए कपड़े और रंग वही रहते हैं। चेहरा हर सीन में थोड़ा बदल सकता है।')}<button class="btn sec mt" data-act="icopy">📋 ${T('Copy scene prompts for Flow','Flow के लिए सीन प्रॉम्प्ट कॉपी करो')}</button>
<button class="btn sec mt" data-act="igload">${T('Load scenes','सीन लोड करो')}</button>
${(S.ig||[]).length?`<label class="lim mt" style="display:block">${T('Image prompt for each scene (you can edit, English is better)','हर सीन का इमेज प्रॉम्प्ट (बदल सकते हैं, अंग्रेज़ी बेहतर)')}</label>${S.ig.map((g,i)=>`<label class="lim" style="display:block">${T('Scene ','सीन ')}${i+1}</label><textarea data-ig="${i}" rows="2">${esc(g.prompt)}</textarea>`).join('')}
<button class="btn mt" data-act="igmake">🖼 ${T('Make image for every scene','हर सीन की इमेज बनाओ')} ${tag(7)}</button><button class="btn sec mt" data-act="igstop">${T('Stop','रोकें')}</button><button class="btn sec mt" data-act="igvid">${T('Use these images in Video','इन इमेज को वीडियो में लगाओ')}</button>`:''}
<p class="lim" id="igst"></p><div id="igres">${igGrid()}</div></div>
<div class="card" id="c12"><b>🧑 ${T('Generate a character','कैरेक्टर बनाओ')} ${tag(12)}</b><input id="cgn" class="mt" placeholder="${T('Name (e.g. Hanuman ji)','नाम (जैसे Hanuman ji)')}"><textarea id="cgd" class="mt" rows="3" placeholder="${T('Look: face, clothes, colours (English works better)','लुक: चेहरा, कपड़े, रंग (अंग्रेज़ी बेहतर)')}"></textarea><button class="btn mt" data-act="cgmake">🧑 ${T('Make character image','कैरेक्टर की इमेज बनाओ')}</button><p class="lim" id="cgst"></p><div id="cgres"></div><button class="btn sec mt" data-act="cgsave">${T('Save this character','यह कैरेक्टर सेव करो')}</button>${lim('Made by the free image route chosen above. The same face in every scene is a later step (#13) and is not promised yet.','ऊपर चुने फ्री इमेज रूट से बनता है। हर सीन में वही चेहरा बाद का चरण (#13) है, अभी इसका वादा नहीं।')}${chars.filter(c=>c.image instanceof Blob).map(c=>{if(!c._u)c._u=URL.createObjectURL(c.image);return `<div class="mt"><span class="lim">${esc(c.name)}</span><img src="${c._u}" style="width:100%;max-width:260px;border-radius:12px;display:block"></div>`}).join('')}</div>`+preview()},
remix:()=>pages.remix()+`<div class="card" id="c14"><b>🎨 ${T('Video to cartoon','वीडियो को कार्टून में बदलो')} ${tag(14)}</b><input type="file" id="cvf" accept="video/*" class="mt"><label class="lim mt" style="display:block">${T('Cartoon strength','कार्टून कितना तेज़')}</label><select id="cvs"><option value="soft">${T('Soft','हल्का')}</option><option value="mid" selected>${T('Medium','मध्यम')}</option><option value="strong">${T('Strong','तेज़')}</option></select><label class="lim mt" style="display:block">${T('Mode','तरीका')}</label><select id="cvm"><option value="basic" selected>${T('Instant basic filter (not AI)','तुरंत सादा फ़िल्टर (AI नहीं)')}</option><option value="ai">${T('Slow real AI (free shared server, can take hours)','स्लो असली AI (मुफ़्त साझा सर्वर, घंटे लग सकते हैं)')}</option><option value="ondev">${T('On-device AI (no server; model licence NON-COMMERCIAL)','ऑन-डिवाइस AI (सर्वर नहीं; मॉडल लाइसेंस सिर्फ़ गैर-व्यावसायिक)')}</option></select><label class="lim mt" style="display:block">${T('AI style (slow AI mode only)','AI स्टाइल (सिर्फ़ स्लो AI मोड)')}</label><select id="cvy"><option value="AnimeGANv3_Hayao">Hayao (Ghibli)</option><option value="AnimeGANv3_Shinkai">Shinkai</option><option value="AnimeGANv3_Arcane">Arcane</option><option value="AnimeGANv3_Disney v1.0">Disney</option><option value="AnimeGANv3_Kpop v2.0">Kpop</option></select><label class="lim mt" style="display:block">${T('On-device AI style','ऑन-डिवाइस AI स्टाइल')}</label><select id="cvo"><option value="hayao">Hayao (Ghibli)</option><option value="shinkai">Shinkai</option><option value="ghibli">Ghibli portrait</option><option value="comic">Comic</option><option value="cute">Cute</option></select><button class="btn mt" data-act="cvmake">🎨 ${T('Make cartoon video','कार्टून वीडियो बनाओ')}</button><p class="lim" id="cvst"></p><div id="cvres"></div>${lim('This is a simple picture filter (flat colours and dark outlines), not AI. It works on this phone/computer, free, no logo. It plays the video once while converting (first 60 s), so keep this screen open. Sound may drop in this basic mode. Slow real AI mode (AnimeGANv3 on a free shared server): can take minutes to hours, may be busy or offline, keep this screen open or come back later; clips under 40 MB. On-device AI mode: runs on this phone/computer with no server, first 15 s, silent output, small 384-pixel frames. Its AnimeGANv3 model licence is NON-COMMERCIAL: do not use for monetized videos without checking. High-quality AI video cartoon needs a paid route.','यह सादा पिक्चर फ़िल्टर है (समतल रंग और गहरी रेखाएँ), AI नहीं। यह इसी फ़ोन/कंप्यूटर पर चलता है, मुफ़्त, बिना लोगो। बदलते समय वीडियो एक बार चलता है (पहले 60 सेकंड), इसलिए यह स्क्रीन खुली रखें। सादे मोड में आवाज़ गायब हो सकती है। स्लो असली AI मोड (मुफ़्त साझा सर्वर पर AnimeGANv3): मिनटों से घंटों तक लग सकते हैं, सर्वर व्यस्त या बंद हो सकता है, स्क्रीन खुली रखें या बाद में आएँ; क्लिप 40 MB से छोटी। ऑन-डिवाइस AI मोड: इसी फ़ोन/कंप्यूटर पर, बिना सर्वर, पहले 15 सेकंड, बिना आवाज़, छोटे 384-पिक्सल फ्रेम। इसके AnimeGANv3 मॉडल का लाइसेंस सिर्फ़ गैर-व्यावसायिक है: कमाई वाले वीडियो में बिना जाँच इस्तेमाल न करें। हाई-क्वालिटी AI वीडियो कार्टून के लिए पैसे वाला रास्ता चाहिए।')}</div>`+`<div class="card" id="c15"><b>🧊 ${T('Video to 3D style','वीडियो को 3D स्टाइल में बदलो')} ${tag(15)}</b><input type="file" id="t15f" accept="video/*" class="mt"><label class="lim mt" style="display:block">${T('Method','तरीका')}</label><select id="t15m"><option value="depth" selected>${T('Fast on-device 3D feel (depth wobble, unlimited)','फ़ास्ट ऑन-डिवाइस 3D फ़ील (डेप्थ हिलना, अनलिमिटेड)')}</option><option value="ai">${T('Slow real AI 3D render (Cloudflare free, about 1 short clip a day)','स्लो असली AI 3D रेंडर (Cloudflare फ्री, दिन में करीब 1 छोटी क्लिप)')}</option></select><button class="btn mt" data-act="t15make">🧊 ${T('Make 3D style video','3D स्टाइल वीडियो बनाओ')}</button><p class="lim" id="t15st"></p><div id="t15res"></div>${lim('Fast mode makes a 3D-like depth wobble on this phone or computer itself: free, unlimited, no server; first 10 s of the clip, silent, smaller size. It is a depth effect, honestly not a real 3D render. Slow AI mode repaints every frame into a real 3D-movie look through our free Cloudflare worker: about 4 s per frame, first 6 s of the clip, square picture, silent; the free daily allowance covers about one short clip a day (shared with photo edit). If the daily limit ends mid-way, you get a video of the frames made so far. Keep this screen open.','फ़ास्ट मोड इसी फ़ोन या कंप्यूटर पर 3D जैसा डेप्थ हिलना बनाता है: मुफ़्त, अनलिमिटेड, बिना सर्वर; क्लिप के पहले 10 सेकंड, बिना आवाज़, छोटा साइज़। यह डेप्थ इफ़ेक्ट है, सच कहें तो असली 3D रेंडर नहीं। स्लो AI मोड हर फ़्रेम को असली 3D-मूवी लुक में बदलता है, हमारे मुफ़्त Cloudflare वर्कर से: हर फ़्रेम करीब 4 सेकंड, क्लिप के पहले 6 सेकंड, चौकोर तस्वीर, बिना आवाज़; मुफ़्त दिन-भर की सीमा में करीब एक छोटी क्लिप आती है (फ़ोटो एडिट के साथ साझा)। सीमा बीच में खत्म हो तो जितने फ़्रेम बने उतने का वीडियो मिलेगा। स्क्रीन खुली रखें।')}</div><div class="card" id="c16"><b>🖼️ ${T('Change video background','वीडियो का बैकग्राउंड बदलो')} ${tag(16)}</b><input type="file" id="t16f" accept="video/*" class="mt"><label class="lim mt" style="display:block">${T('New background','नया बैकग्राउंड')}</label><select id="t16m"><option value="blur" selected>${T('Blurred (person stays sharp)','धुंधला (इंसान साफ़ रहेगा)')}</option><option value="color">${T('One colour','एक रंग')}</option><option value="img">${T('My own photo','अपनी तस्वीर')}</option></select><input type="color" id="t16c" value="#1a2b4a" class="mt" style="width:100%;height:36px;border:none;background:none"><input type="file" id="t16i" accept="image/*" class="mt"><button class="btn mt" data-act="t16make">🖼️ ${T('Change the background','बैकग्राउंड बदलो')}</button><p class="lim" id="t16st"></p><div id="t16res"></div>${lim('For people videos: the app finds the person and swaps everything behind them. Pick blurred, one colour, or your own photo above (the colour box and photo box are used only in those modes). Runs on this phone or computer itself, free, unlimited; first 10 s of the clip, silent, smaller size. The person\'s edges can be a little rough, and it does not work on videos without people. Keep this screen open.','इंसान वाले वीडियो के लिए: ऐप इंसान को पहचानकर उसके पीछे का सारा बैकग्राउंड बदल देता है। ऊपर धुंधला, एक रंग या अपनी तस्वीर चुनें (रंग और तस्वीर वाले खाने सिर्फ़ उन्हीं मोड में काम आते हैं)। यह इसी फोन/कंप्यूटर पर चलता है, मुफ़्त, अनलिमिटेड; क्लिप के पहले 10 सेकंड, बिना आवाज़, छोटा साइज़। इंसान के किनारे हल्के खुरदुरे हो सकते हैं; बिना इंसान वाले वीडियो पर काम नहीं करता। स्क्रीन खुली रखें।')}</div><div class="card" id="c17"><b>🎭 ${T('Motion control - photo copies video movement','मोशन कंट्रोल - फ़ोटो वीडियो जैसी हरकत करे')} ${tag(17)}</b><label class="lim mt" style="display:block">${T('Face photo','चेहरे वाली तस्वीर')}</label><input type="file" id="t17p" accept="image/*"><label class="lim mt" style="display:block">${T('Reference video (movement to copy)','reference वीडियो (जैसी हरकत चाहिए)')}</label><input type="file" id="t17v" accept="video/*"><button class="btn mt" data-act="t17make">🎭 ${T('Apply the movement','हरकत लगाओ')}</button><p class="lim" id="t17st"></p><div id="t17res"></div>${lim('The photo copies the head and face movement from the reference video. This is an on-device puppet effect, honestly not real AI; it moves the face and head only, not the whole body. Runs on this phone or computer, free, unlimited; first 8 s of the video, silent. Use a clear front-facing photo and a video with one clear face. Keep this screen open.','तस्वीर reference वीडियो के सिर और चेहरे की हरकत नकल करेगी। यह ऑन-डिवाइस पपेट इफ़ेक्ट है, सच कहें तो असली AI नहीं; यह सिर्फ़ चेहरा और सिर हिलाता है, पूरा बदन नहीं। इसी फोन/कंप्यूटर पर चलता है, मुफ़्त, अनलिमिटेड; वीडियो के पहले 8 सेकंड, बिना आवाज़। साफ़ सामने वाली तस्वीर और एक साफ़ चेहरे वाला वीडियो डालें। स्क्रीन खुली रखें।')}</div><div class="card" id="c18"><b>👄 ${T('Lip sync - the photo talks','लिप-सिंक - फ़ोटो बोलेगी')} ${tag(18)}</b><label class="lim mt" style="display:block">${T('Face photo','चेहरे वाली तस्वीर')}</label><input type="file" id="t18p" accept="image/*"><label class="lim mt" style="display:block">${T('Voice (audio file)','आवाज़ (ऑडियो फ़ाइल)')}</label><input type="file" id="t18a" accept="audio/*"><label class="lim mt" style="display:block">${T('Method','तरीका')}</label><select id="t18m"><option value="puppet" selected>${T('On-device puppet (instant, unlimited, not AI)','ऑन-डिवाइस पपेट (तुरंत, अनलिमिटेड, AI नहीं)')}</option><option value="ai">${T('Real AI lip sync (needs your free HF token)','असली AI लिप-सिंक (अपना फ्री HF टोकन चाहिए)')}</option></select><label class="lim mt" style="display:block">${T('Your free Hugging Face token (AI mode only)','अपना फ्री Hugging Face टोकन (सिर्फ़ AI मोड)')}</label><input type="password" id="t18tok" class="mt" placeholder="hf_..." autocomplete="off"><button class="btn mt" data-act="t18make">👄 ${T('Make the photo talk','फ़ोटो बुलवाओ')}</button><p class="lim" id="t18st"></p><div id="t18res"></div>${lim('Puppet mode: the photo mouth opens and closes with your voice - a filter, honestly not real AI. Runs on this phone/computer, free, unlimited; first 15 s of the audio, your voice stays in the video. AI mode: LatentSync (Apache-2.0 licence) on a free Hugging Face space - your photo and audio go to that free server; with a free HF token you get limited seconds a day, there can be a queue, and the server can be down. Keep this screen open.','पपेट मोड: तस्वीर का मुंह आवाज़ के साथ खुलता-बंद होता है - यह फ़िल्टर है, सच कहें तो असली AI नहीं। इसी फ़ोन/कंप्यूटर पर, मुफ़्त, अनलिमिटेड; आवाज़ के पहले 15 सेकंड, आपकी आवाज़ वीडियो में रहती है। AI मोड: LatentSync (Apache-2.0 लाइसेंस) फ्री Hugging Face स्पेस पर - आपकी तस्वीर और आवाज़ उस मुफ़्त सर्वर पर जाती है; फ्री टोकन से दिन में सीमित सेकंड मिलते हैं, कतार लग सकती है, सर्वर बंद भी हो सकता है। स्क्रीन खुली रखें।')}</div><div class="card" id="c19"><b>✨ ${T('Video upscaler - sharper, bigger video','वीडियो अपस्केलर - वीडियो HD और साफ़')} ${tag(19)}</b><input type="file" id="t19f" accept="video/*" class="mt"><label class="lim mt" style="display:block">${T('Sharpening','कितनी साफ़ करनी है')}</label><select id="t19s"><option value="soft">${T('Soft','हल्की')}</option><option value="mid" selected>${T('Medium','मध्यम')}</option><option value="strong">${T('Strong','तेज़')}</option></select><button class="btn mt" data-act="t19make">✨ ${T('Clean up the video','वीडियो साफ़ करो')}</button><p class="lim" id="t19st"></p><div id="t19res"></div>${lim('Makes the video bigger (up to 2x, max 1280x720) and sharper with an on-device filter - honestly this is NOT real AI HD like the expensive tools; free AI video upscaling does not exist today without long queues. Runs on this phone/computer, free, unlimited; first 10 s of the clip, your original sound stays. Keep this screen open.','वीडियो को बड़ा (2 गुना तक, अधिकतम 1280x720) और साफ़ बनाता है, ऑन-डिवाइस फ़िल्टर से - सच कहें तो यह असली AI HD नहीं है जैसे महंगे टूल; फ्री AI वीडियो अपस्केल आज घंटों की कतार के बिना नहीं मिलता। इसी फ़ोन/कंप्यूटर पर चलता है, मुफ़्त, अनलिमिटेड; क्लिप के पहले 10 सेकंड, आपकी असली आवाज़ बनी रहती है। स्क्रीन खुली रखें।')}</div>`+`<div class="card" id="c20"><b>🎬 ${T('Change video style','वीडियो का स्टाइल बदलो')} ${tag(20)}</b><input type="file" id="t20f" accept="video/*" class="mt"><label class="lim mt" style="display:block">${T('Style','स्टाइल')}</label><select id="t20s"><option value="cinematic" selected>${T('Cinematic (film look + black bars)','सिनेमैटिक (फ़िल्म लुक + काली पट्टी)')}</option><option value="devotional">${T('Devotional (golden glow)','भक्तिमय (सुनहरी चमक)')}</option><option value="funny">${T('Funny (bright pop colours)','फ़नी (चटख रंग)')}</option><option value="news">${T('News (with news strip)','न्यूज़ (न्यूज़ पट्टी के साथ)')}</option><option value="sketch">${T('Pencil sketch','पेंसिल स्केच')}</option><option value="painting">${T('Painting (watercolour feel)','पेंटिंग (वॉटरकलर जैसी)')}</option><option value="retro">${T('Retro VHS (old camera)','रेट्रो VHS (पुराना कैमरा)')}</option><option value="bw">${T('Black-white (vintage)','ब्लैक-व्हाइट (पुराना)')}</option><option value="pixel">${T('Pixel art','पिक्सेल आर्ट')}</option><option value="neon">${T('Neon (cyber glow)','नियॉन (साइबर चमक)')}</option></select><button class="btn mt" data-act="t20make">🎬 ${T('Change the style','स्टाइल बदलो')}</button><p class="lim" id="t20st"></p><div id="t20res"></div>${lim('All 10 styles are on-device picture filters - honestly not AI. Free, unlimited, no logo; first 10 s of the clip, your original sound stays. Real AI restyle (video-to-video AI, #70) will join this same card when a usable free AI route exists. Keep this screen open.','सभी 10 स्टाइल ऑन-डिवाइस पिक्चर फ़िल्टर हैं - सच कहें तो AI नहीं। मुफ़्त, अनलिमिटेड, बिना लोगो; क्लिप के पहले 10 सेकंड, आपकी असली आवाज़ बनी रहती है। असली AI री-स्टाइल (वीडियो-टू-वीडियो AI, #70) कोई काम का फ्री AI रास्ता मिलते ही इसी कार्ड में जुड़ेगा। स्क्रीन खुली रखें।')}</div>`+`<div class="card" id="c21"><b>🧑‍💻 ${T('AI avatar - your digital face','AI अवतार - आपका डिजिटल चेहरा')} ${tag(21)}</b><input type="file" id="t21f" accept="image/*" class="mt"><input id="t21n" class="mt" placeholder="${T('Avatar name (for saving)','अवतार का नाम (सेव करने के लिए)')}"><button class="btn mt" data-act="t21make">🧑‍💻 ${T('Make my AI avatar','मेरा AI अवतार बनाओ')}</button><p class="lim" id="t21st"></p><div id="t21res"></div>${lim('Real on-device AI (Google MediaPipe Face Stylizer, free Apache-2.0 licence): it repaints your face into a stylised digital avatar right on this phone/computer - your photo never leaves this device. Free, unlimited, no logo; 512 px PNG output. Use a clear front-facing face photo. The avatar can be saved into Character storage (#13) as the same face for scenes. Photo-real studio avatars need a paid AI route; among free routes this on-device AI is the best working option today. Keep this screen open.','असली ऑन-डिवाइस AI (Google MediaPipe Face Stylizer, मुफ़्त Apache-2.0 लाइसेंस): यह आपके चेहरे को स्टाइल वाले डिजिटल अवतार में बदलता है, इसी फ़ोन/कंप्यूटर पर - आपकी तस्वीर इस डिवाइस से बाहर नहीं जाती। मुफ़्त, अनलिमिटेड, बिना लोगो; नतीजा 512 px PNG। साफ़ सामने वाली तस्वीर डालें। अवतार को कैरेक्टर स्टोरेज (#13) में सेव करके हर सीन में वही चेहरा इस्तेमाल कर सकते हैं। फोटो जैसा स्टूडियो अवतार पैसे वाले AI रास्ते से ही बनता है; फ्री रास्तों में आज यह ऑन-डिवाइस AI सबसे अच्छा चलने वाला विकल्प है। स्क्रीन खुली रखें।')}</div>`+`<div class="card" id="c62"><b>😀 ${T('Face swap','फ़ेस स्वैप')} ${tag(62)}</b><label class="lim mt" style="display:block">${T('Your face photo','आपके चेहरे की तस्वीर')}</label><input type="file" id="t62f" accept="image/*"><label class="lim mt" style="display:block">${T('Video or photo to put the face on','वीडियो/फ़ोटो जिस पर चेहरा लगाना है')}</label><input type="file" id="t62t" accept="video/*,image/*"><label class="mt" style="display:block"><input type="checkbox" id="t62ok" style="width:auto"> ${T('I have the right to use these photos/videos','मेरे पास इन तस्वीरों/वीडियो के अधिकार हैं')}</label><button class="btn mt" data-act="t62make">😀 ${T('Swap the face','फ़ेस स्वैप करो')}</button><p class="lim" id="t62st"></p><div id="t62res"></div>${lim('On-device face-fit effect (face landmarks + warp), honestly NOT deepfake AI: your face photo is warped onto the face in the target. Free, unlimited, no logo. Photo target: full size PNG. Video target: first 10 s, smaller size, original sound stays. Best with clear front-facing faces; results are rougher than paid deepfake tools - a real AI face swap needs a paid route. Use only your own or permitted faces and videos: using others\' faces without permission can be illegal.','ऑन-डिवाइस फ़ेस-फ़िट इफ़ेक्ट (फ़ेस लैंडमार्क + वार्प), सच कहें तो डीपफ़ेक AI नहीं: आपके चेहरे की तस्वीर टारगेट के चेहरे पर बिठाई जाती है। मुफ़्त, अनलिमिटेड, बिना लोगो। फ़ोटो टारगेट: फुल साइज़ PNG। वीडियो टारगेट: पहले 10 सेकंड, छोटा साइज़, असली आवाज़ बनी रहती है। साफ़ सामने वाले चेहरों पर सबसे अच्छा; नतीजा पैसे वाले डीपफ़ेक टूल जैसा स्मूद नहीं - असली AI फ़ेस स्वैप पैसे वाले रास्ते से ही आएगा। सिर्फ़ अपना या इजाज़त वाला चेहरा और वीडियो इस्तेमाल करें: दूसरों का चेहरा बिना इजाज़त लगाना गैर-कानूनी हो सकता है।')}</div>`+`<div class="card" id="c63"><b>🧍 ${T('Full character swap','फुल कैरेक्टर स्वैप')} ${tag(63)}</b><label class="lim mt" style="display:block">${T('Character photo (full body, standing)','कैरेक्टर की तस्वीर (पूरा बदन, खड़े)')}</label><input type="file" id="t63f" accept="image/*"><label class="lim mt" style="display:block">${T('Video or photo to put the character in','वीडियो/फ़ोटो जिसमें कैरेक्टर लगाना है')}</label><input type="file" id="t63t" accept="video/*,image/*"><label class="lim mt" style="display:block">${T('Method','तरीका')}</label><select id="t63m"><option value="puppet" selected>${T('On-device puppet (instant, unlimited, not AI)','ऑन-डिवाइस पपेट (तुरंत, अनलिमिटेड, AI नहीं)')}</option><option value="ai">${T('Real AI Wan-Animate (needs your free HF token)','असली AI Wan-Animate (अपना फ्री HF टोकन चाहिए)')}</option></select><label class="lim mt" style="display:block">${T('Your free Hugging Face token (AI mode only)','अपना फ्री Hugging Face टोकन (सिर्फ़ AI मोड)')}</label><input type="password" id="t63tok" class="mt" placeholder="hf_..." autocomplete="off"><label class="mt" style="display:block"><input type="checkbox" id="t63ok" style="width:auto"> ${T('I have the right to use these photos/videos','मेरे पास इन तस्वीरों/वीडियो के अधिकार हैं')}</label><button class="btn mt" data-act="t63make">🧍 ${T('Swap the character','कैरेक्टर स्वैप करो')}</button><p class="lim" id="t63st"></p><div id="t63res"></div>${lim('On-device puppet effect (body pose + person cut-out), honestly NOT AI like Viggle: your character photo is cut out and its arms/legs/body are bent to copy the pose of the person in the target. Free, unlimited, no logo. Photo target: full size PNG. Video target: first 8 s, smaller size, original sound stays. Best with one clear standing person facing the camera in both the photo and the target; loose clothes and fast movement can look rough. Two methods. On-device puppet: instant, unlimited, runs on this phone/computer; fast moves and loose clothes can look rough - honestly it is a filter, not AI. Real AI mode: Wan2.2-Animate (open model, Apache-2.0 licence, commercial use OK, no watermark) on a free Hugging Face server - the video\'s movement drives your character photo; first 5 s of the video, small size, free daily quota, queue can be long, needs your free HF token (huggingface.co/settings/tokens); your photo and video go to that server. Use only your own or permitted photos and videos.','ऑन-डिवाइस पपेट इफ़ेक्ट (बॉडी पोज़ + इंसान कट-आउट), सच कहें तो Viggle जैसा AI नहीं: आपके कैरेक्टर की तस्वीर काटकर उसके हाथ-पैर-बदन को टारगेट के इंसान के पोज़ जैसा मोड़ा जाता है। मुफ़्त, अनलिमिटेड, बिना लोगो। फ़ोटो टारगेट: फुल साइज़ PNG। वीडियो टारगेट: पहले 8 सेकंड, छोटा साइज़, असली आवाज़ बनी रहती है। दोनों जगह एक साफ़ खड़ा इंसान कैमरे की ओर हो तो सबसे अच्छा; ढीले कपड़े और तेज़ हरकत में किनारे खुरदुरे लग सकते हैं। दो तरीके। ऑन-डिवाइस पपेट: तुरंत, अनलिमिटेड, इसी फ़ोन/कंप्यूटर पर; तेज़ हरकत और ढीले कपड़ों में खुरदुरा - सच कहें तो यह फ़िल्टर है, AI नहीं। असली AI मोड: Wan2.2-Animate (ओपन मॉडल, Apache-2.0 लाइसेंस, कमाई वाले इस्तेमाल की इजाज़त, बिना वॉटरमार्क) फ्री Hugging Face सर्वर पर - वीडियो की हरकत आपके कैरेक्टर पर लगती है; वीडियो के पहले 5 सेकंड, छोटा साइज़, रोज़ की फ्री सीमा, लंबी कतार संभव, अपना फ्री HF टोकन चाहिए (huggingface.co/settings/tokens); आपकी तस्वीर और वीडियो उस सर्वर पर जाते हैं। सिर्फ़ अपनी या इजाज़त वाली तस्वीरें और वीडियो इस्तेमाल करें।')}</div>`+`<div class="card" id="c64"><b>👕 ${T('Outfit change','कपड़े बदलो')} ${tag(64)}</b><label class="lim mt" style="display:block">${T('Person photo (standing, clear)','इंसान की तस्वीर (खड़े, साफ़)')}</label><input type="file" id="t64p" accept="image/*"><label class="lim mt" style="display:block">${T('Garment photo','कपड़े की तस्वीर')}</label><input type="file" id="t64g" accept="image/*"><label class="lim mt" style="display:block">${T('Garment name (e.g. kurta, shirt, blouse)','कपड़े का नाम (जैसे kurta, shirt, blouse)')}</label><input type="text" id="t64d" value="kurta"><label class="lim mt"><input type="checkbox" id="t64ok"> ${T('I have the right to these photos','मेरे पास इन तस्वीरों के अधिकार हैं')}</label><button class="btn mt" data-act="t64make">👕 ${T('Change outfit','कपड़े बदलो')}</button><div class="lim mt" id="t64st"></div><div id="t64res"></div>${lim('Real AI virtual try-on (IDM-VTON, official free Hugging Face demo): your photos go to the HF server for processing. Free, no logo; the free queue can take 1-3 minutes. IMPORTANT: this model licence is CC BY-NC-SA (non-commercial) - OK for testing and personal use; check the licence before using results in earning content. Use only your own or permitted photos.','असली AI वर्चुअल ट्राय-ऑन (IDM-VTON, Hugging Face का official फ्री demo): आपकी तस्वीरें प्रोसेसिंग के लिए HF सर्वर पर जाती हैं। मुफ़्त, बिना लोगो; फ़्री कतार में 1-3 मिनट लग सकते हैं। ज़रूरी: इस मॉडल का लाइसेंस CC BY-NC-SA (गैर-व्यावसायिक) है - टेस्ट और पर्सनल use ठीक; कमाई वाले कंटेंट में नतीजा डालने से पहले लाइसेंस जाँच ज़रूरी। सिर्फ़ अपनी या इजाज़त वाली तस्वीरें डालें।')}</div>`+preview(),
script:()=>{const opts=projects.filter(p=>!p.trashed);const sc=S.scenes||[];
  return `<div class="top"><h1>✍️ ${T('Script & Scenes','स्क्रिप्ट व सीन')}</h1></div>
<div class="card" id="c5"><b>${T('Script','स्क्रिप्ट')} ${tag(5)}</b><label class="lim mt" style="display:block">${T('Project','प्रोजेक्ट')}</label><select id="sp"><option value="">${T('(choose project)','(प्रोजेक्ट चुनें)')}</option>${opts.map(p=>`<option value="${p.id}" ${S.sPid==p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
<textarea id="st" class="mt" style="min-height:160px" placeholder="${T('Paste or write your script here','यहाँ स्क्रिप्ट लिखें या पेस्ट करें')}">${esc(S.sText||'')}</textarea>
<label class="lim mt" style="display:block">📎 ${T('Upload Text / Word / Excel / PDF file','Text / Word / Excel / PDF फ़ाइल डालें')}</label><input id="sf" type="file" accept=".txt,.md,.csv,.docx,.xlsx,.pdf" data-change="sfile">
${lim('PDF: text PDFs and scanned (photo) PDFs both work. Scans are read by OCR (needs internet, takes a little time, first 15 pages).','PDF: टेक्स्ट वाली और स्कैन/फोटो वाली दोनों PDF चलती हैं। स्कैन को OCR से पढ़ा जाता है (इंटरनेट चाहिए, थोड़ा समय लगता है, पहले 15 पेज)।')}
<button class="btn mt" data-act="split">✂ ${T('Make scenes','सीन बनाओ')} ${tag(6)}</button></div>
<div class="card" id="c24"><b>${T('Hook, title & hashtags','हुक, टाइटल व हैशटैग')} ${tag(24)} ${tag(72)}</b><button class="btn mt" data-act="pub">✨ ${T('Make hook + title','हुक + टाइटल बनाओ')}</button>${S.pub?`<label class="lim mt" style="display:block">${T('Hook options (tap to copy)','हुक विकल्प (कॉपी के लिए टैप करें)')}</label>${S.pub.hooks.map(h=>`<div class="chip" data-act="cp" data-v="${esc(h)}" style="display:block;margin:4px 0;white-space:normal">${esc(h)}</div>`).join('')}<label class="lim mt" style="display:block">${T('Title','टाइटल')}</label><input id="pbt" value="${esc(S.pub.title)}"><label class="lim mt" style="display:block">${T('Description','डिस्क्रिप्शन')}</label><textarea id="pbd" style="min-height:90px">${esc(S.pub.desc)}</textarea><label class="lim mt" style="display:block">${T('Hashtags','हैशटैग')}</label><input id="pbh" value="${esc(S.pub.tags.join(' '))}"><button class="btn sec mt" data-act="cpall">📋 ${T('Copy all','सब कॉपी करें')}</button>`:''}${lim('Made by simple rules on your own script, not AI. Edit freely. AI-written versions come later with the AI features.','आपकी स्क्रिप्ट पर सादे नियमों से बना है, AI से नहीं। बदल सकते हैं। AI वाले वर्शन बाद में AI फीचर्स के साथ आएँगे।')}</div>
${sc.length?`<div class="card" id="c6"><b>${sc.length} ${T('scenes','सीन')} ${tag(8)} ${tag(9)}</b><datalist id="shots"><option value="wide shot"><option value="close-up"><option value="medium shot"><option value="aerial drone view"><option value="low angle"><option value="over-the-shoulder"></datalist>${sc.map((c,i)=>`<div class="mt"><div class="lim">${T('Scene','सीन')} ${i+1}</div><textarea data-sc="${i}" style="min-height:70px">${esc(c.text)}</textarea><input data-sl="${i}" class="mt" placeholder="${T('Location for this scene (e.g. temple ghat, village road)','इस सीन की लोकेशन (जैसे मंदिर का घाट, गाँव की सड़क)')}" value="${esc(c.location||'')}"><input data-ss="${i}" list="shots" class="mt" placeholder="${T('Shot for this scene (wide, close-up, drone...)','इस सीन का शॉट (वाइड, क्लोज़-अप, ड्रोन...)')}" value="${esc(c.shoot||'')}"><button class="btn sec mini mt" data-act="scdel" data-i="${i}">${T('Remove scene','सीन हटाएँ')}</button></div>`).join('')}<div class="row mt"><button class="btn sec" data-act="scadd">+ ${T('Add scene','सीन जोड़ें')}</button><button class="btn" data-act="scsave">${T('Save scenes to project','सीन प्रोजेक्ट में सेव करें')}</button></div></div>`:''}`},
 publish:()=>{const opts=projects.filter(p=>!p.trashed);const st=S.stats||[];const plan=dailyPlan(st,projects);const ty=t=>t=='short'?T('Short','शॉर्ट'):T('Long video','लंबा वीडियो');
  return `<div class="top"><h1>📤 ${T('Daily plan & Upload pack','आज की योजना व अपलोड पैक')}</h1></div>
<div class="card"><b>${T('Today\'s post plan','आज का पोस्ट प्लान')} ${tag(90)}</b>${plan.map(x=>`<div class="q"><span>${ty(x.type)} · ${x.time}${x.project?' · '+esc(x.project.name):''}</span><span class="st">${x.source=='stats'?T('your numbers','आपके आँकड़े'):T('default','डिफ़ॉल्ट')}</span></div>`).join('')}
${lim('Time is picked from your own channel numbers below (best average views). With fewer than 3 posts per type it shows a default time.','समय आपके चैनल के नीचे दिए आँकड़ों से चुना जाता है (सबसे ज़्यादा औसत व्यूज़)। हर टाइप के 3 से कम पोस्ट हों तो डिफ़ॉल्ट समय दिखता है।')}
<label class="lim mt" style="display:block">${T('Add a past post: type, hour (0-23), views','पुराना पोस्ट जोड़ें: टाइप, घंटा (0-23), व्यूज़')}</label>
<div class="row"><select id="stt"><option value="short">${T('Short','शॉर्ट')}</option><option value="long">${T('Long','लंबा')}</option></select><input id="sth" type="number" min="0" max="23" placeholder="${T('hour','घंटा')}"><input id="stv" type="number" min="0" placeholder="${T('views','व्यूज़')}"></div>
<button class="btn sec mt" data-act="stadd">+ ${T('Add','जोड़ें')}</button>
${st.length?`<div class="lim mt">${st.map((x,i)=>`<span class="chip" data-act="stdel" data-i="${i}">${ty(x.type)} ${x.hour}:00 · ${x.views} ✕</span>`).join('')}</div>`:''}</div>
<div class="card"><b>${T('One-click upload pack','एक क्लिक में अपलोड पैक')} ${tag(91)}</b><select id="kp" class="mt"><option value="">${T('(choose project)','(प्रोजेक्ट चुनें)')}</option>${opts.map(p=>`<option value="${p.id}" ${S.kpid==p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
<button class="btn mt" data-act="kmake">🎁 ${T('Make upload pack','अपलोड पैक बनाओ')}</button>
${S.pack?`<label class="lim mt" style="display:block">${T('Title','टाइटल')}</label><input id="k1" value="${esc(S.pack.title)}"><label class="lim mt" style="display:block">${T('Description','डिस्क्रिप्शन')}</label><textarea id="k2" style="min-height:100px">${esc(S.pack.description)}</textarea><label class="lim mt" style="display:block">${T('Hashtags','हैशटैग')}</label><input id="k3" value="${esc(S.pack.hashtags.join(' '))}"><label class="lim mt" style="display:block">${T('Caption','कैप्शन')}</label><textarea id="k4" style="min-height:60px">${esc(S.pack.caption)}</textarea><label class="lim mt" style="display:block">${T('Thumbnail text','थंबनेल टेक्स्ट')}</label><input id="k5" value="${esc(S.pack.thumbText)}"><div class="lim mt">⏰ ${T('Best time','सही समय')}: <b>${S.pack.time}</b> (${S.pack.timeSource=='stats'?T('from your numbers','आपके आँकड़ों से'):T('default','डिफ़ॉल्ट')})</div>
<canvas id="kc" style="width:100%;border-radius:10px;margin-top:8px"></canvas><div class="row mt"><button class="btn sec" data-act="kthumb">🖼 ${T('Make thumbnail','थंबनेल बनाओ')}</button><button class="btn sec" data-act="kthumbdl">⬇ ${T('Thumbnail PNG','थंबनेल PNG')}</button></div><div class="row mt"><button class="btn" data-act="kdl">⬇ ${T('Download pack (.txt)','पैक डाउनलोड (.txt)')}</button><button class="btn sec" data-act="kcp">📋 ${T('Copy all','सब कॉपी करें')}</button></div>`:''}
${lim('Made by simple rules on your script, not AI. Direct upload to YouTube/Instagram/Facebook is a later step (#76) and needs your login. This pack is ready to paste.','यह सादे नियमों से बना है, AI से नहीं। YouTube/Instagram/Facebook पर सीधा अपलोड बाद का चरण (#76) है और आपके लॉगिन से होगा। यह पैक कॉपी-पेस्ट के लिए तैयार है।')}</div>`},
 projects:()=>{
 if(S.openId){const p=projects.find(x=>x.id==S.openId);if(!p){S.openId=null}else return `<div class="top"><h1>📁 ${esc(p.name)}</h1><button class="btn sec mini" data-act="close">← ${T('Back','वापस')}</button></div><div class="card"><label class="lim">${T('Name','नाम')}</label><input id="pn" value="${esc(p.name)}"><label class="lim">${T('Type','प्रकार')}</label><div>${TYPES.map(t=>`<span class="chip ${p.type==t[0]?'on':''}" data-act="type" data-v="${t[0]}">${T(t[1],t[2])}</span>`).join('')}</div><label class="lim">${T('Notes / script','नोट्स / स्क्रिप्ट')}</label><textarea id="pt" style="min-height:140px">${esc(p.notes)}</textarea><div class="row mt"><button class="btn" data-act="save">${T('Save','सेव करें')}</button><button class="btn sec" data-act="exp1">⬇ ${T('Download to device','डिवाइस में डाउनलोड')}</button></div><div class="row mt">${p.trashed?`<button class="btn sec" data-act="restore">${T('Restore from trash','ट्रैश से वापस लाएँ')}</button>`:`<button class="btn sec danger" data-act="trash">${T('Move to trash (can restore)','ट्रैश में डालें (वापस आ सकता है)')}</button>`}</div>${lim('Nothing is ever deleted for good by the app.','ऐप कोई भी चीज़ हमेशा के लिए डिलीट नहीं करता।')}</div><h2>${T('History of this project','इस प्रोजेक्ट की हिस्ट्री')} ${tag(78)}</h2><div class="card">${history.filter(h=>h.projectId==p.id).slice(0,30).map(h=>`<div class="q"><span>${esc(h.action)} ${esc(h.note)}</span><span class="lim">${fmt(h.ts)}</span></div>`).join('')||'<div class="lim">-</div>'}</div>`}
 const tabs=`<div class="tabs">${[['projects',T('Projects','प्रोजेक्ट')],['trash',T('Trash','ट्रैश')],['history',T('History','हिस्ट्री')],['chars',T('Characters','कैरेक्टर')],['backup',T('Backup','बैकअप')]].map(t=>`<span class="chip ${S.tab==t[0]?'on':''}" data-act="tab" data-v="${t[0]}">${t[1]}</span>`).join('')}</div>`;
 let body='';
 if(S.tab=='projects')body=`<div class="card"><b>${T('New project','नया प्रोजेक्ट')} ${tag(77)}</b><input id="nn" placeholder="${T('Project name','प्रोजेक्ट का नाम')}" class="mt"><div class="mt">${TYPES.map((t,i)=>`<span class="chip ${S.nt==t[0]||(!S.nt&&i==0)?'on':''}" data-act="ntype" data-v="${t[0]}">${T(t[1],t[2])}</span>`).join('')}</div><button class="btn mt" data-act="create">${T('Create','बनाएँ')}</button></div><div class="card">${projects.filter(p=>!p.trashed).map(projCard).join('')||`<div class="lim">${T('No projects yet.','अभी कोई प्रोजेक्ट नहीं।')}</div>`}</div>`;
 if(S.tab=='trash')body=`<div class="card">${projects.filter(p=>p.trashed).map(projCard).join('')||`<div class="lim">${T('Trash is empty.','ट्रैश खाली है।')}</div>`}</div>`;
 if(S.tab=='history')body=`<div class="card">${history.slice(0,100).map(h=>`<div class="q"><span>${esc(h.action)} ${esc(h.note)}</span><span class="lim">${fmt(h.ts)}</span></div>`).join('')||'<div class="lim">-</div>'}</div>`;
 if(S.tab=='chars')body=`<div class="card"><b>${T('Character storage','कैरेक्टर स्टोरेज')} ${tag(13)}</b><input id="cn" placeholder="${T('Name (e.g. Elena, Hanuman ji)','नाम (जैसे Elena, Hanuman ji)')}" class="mt"><textarea id="cd" placeholder="${T('Look description (face, clothes, colours)','लुक का वर्णन (चेहरा, कपड़े, रंग)')}" class="mt"></textarea><input id="ci" type="file" accept="image/*" class="mt"><button class="btn mt" data-act="addchar">${T('Save character','कैरेक्टर सेव करें')}</button>${lim('Stored on this device. Used for same face in every scene (built in R4).','इसी डिवाइस पर सेव। हर सीन में वही चेहरा रखने के लिए (R4 में बनेगा)।')}</div><div class="grid">${chars.map(c=>`<div class="card"><img class="av" data-cid="${c.id}" alt=""><b>${esc(c.name)}</b><div class="lim">${esc(c.desc)}</div><button class="btn sec mini mt" data-act="delchar" data-id="${c.id}">${T('Remove','हटाएँ')}</button></div>`).join('')}</div>`;
 if(S.tab=='backup')body=`<div class="card"><b>${T('Backup','बैकअप')}</b><p class="lim">${T('Saves all projects, history and characters into one file you can keep on phone, laptop or Drive.','सभी प्रोजेक्ट, हिस्ट्री और कैरेक्टर एक फ़ाइल में सेव होते हैं, जिसे फ़ोन, लैपटॉप या Drive में रख सकते हैं।')}</p><button class="btn" data-act="expall">⬇ ${T('Download full backup','पूरा बैकअप डाउनलोड करें')}</button><label class="lim mt" style="display:block">${T('Restore from backup file','बैकअप फ़ाइल से वापस लाएँ')}</label><input id="rf" type="file" accept=".json,application/json"><button class="btn sec mt" data-act="impall">${T('Restore','रिस्टोर करें')}</button><div class="warn">${T('Google Drive auto-backup: waiting for owner approval of the Google setup.','Google Drive ऑटो-बैकअप: Google सेटअप की मालिक की मंज़ूरी का इंतज़ार।')}</div></div>`;
 return `<div class="top"><h1>📁 ${T('Projects & History','प्रोजेक्ट व हिस्ट्री')}</h1></div>${tabs}${body}`}
};

const CATS=[['cat1','🎬','Video creation','वीडियो बनाना'],['cat2','🖼️','Images','इमेज बनाना'],['cat3','🎨','Style change','स्टाइल बदलना'],['cat4','🎭','Motion & face','मोशन व चेहरा'],['cat5','🎙️','Voice','आवाज़'],['cat6','🎵','Music','म्यूज़िक'],['cat7','✂️','Editor','एडिटर'],['cat8','🔁','Remix','रीमिक्स'],['cat9','📝','Script & captions','स्क्रिप्ट व कैप्शन'],['cat10','📤','Publish & save','पब्लिश व सेव'],['cat11','⚙️','App & platform','ऐप व प्लेटफ़ॉर्म']];
const CATF={
cat1:[["📝","Text to Video","टेक्स्ट से वीडियो","#1","on","video","c1"],["🖼️","Photo to Video","फ़ोटो से वीडियो","#2","on","video","c2"],["📱","Shorts (10/30/60 s)","शॉर्ट्स (10/30/60 से.)","#3","on","video","c1"],["🎞️","Long video (2-10 min)","लंबी वीडियो (2-10 मिनट)","#4","on","video","c1"],["📄","Script upload","स्क्रिप्ट अपलोड","#5","on","script","c5"],["✂️","Auto scenes from script","स्क्रिप्ट से सीन अपने-आप","#6","on","script","c5"],["🖼️","Image for every scene","हर सीन की अलग इमेज","#7","on","image","c7"],["📍","Location per scene","हर सीन की लोकेशन","#8","on","script","c6"],["🎥","Shot per scene","हर सीन का शॉट","#9","on","script","c6"],["➕","Extend video","वीडियो आगे बढ़ाना","#26","soon"],["🌄","Outpainting (bigger frame)","फ्रेम बढ़ाना","#27","soon"],["🎥","Camera control (zoom/pan/drone)","कैमरा कंट्रोल","#28","soon"],["🔗","Clip chain","क्लिप चेन","#107 · भविष्य","soon"],["🙏","Bhakti camera presets","भक्ति कैमरा प्रीसेट","#108 · भविष्य","soon"]],
cat2:[["🖼️","Generate image","इमेज बनाओ","#10","on","image","c10"],["📚","All scene images at once","एक साथ सारी सीन इमेज","#11","on","image","c7"],["🧑","Generate character","कैरेक्टर बनाओ","#12","on","image","c12"],["🔒","Same character every scene","हर सीन में वही कैरेक्टर","#13 · अभी आंशिक (कपड़े/रंग same)","on","image","c12"],["🪪","Character card","कैरेक्टर कार्ड","#98 · भविष्य","soon"],["🙏","Deity look guide","देवता लुक गाइड","#106 · भविष्य","soon"]],
cat3:[["🎨","Cartoon / Anime style","कार्टून / एनीमे स्टाइल","#14","on","remix","c14"],["🧊","3D style","3D स्टाइल","#15","on","remix","c15"],["🎬","Video styles (10 looks)","वीडियो के 10 स्टाइल","#20","on","remix","c20"],["🖌️","Filters","फ़िल्टर","#48 · #20 में शामिल","soon"],["🎚️","Colour change","कलर बदलना","#67 · #20 में शामिल","soon"],["🤖","AI restyle (video to video)","AI री-स्टाइल","#70","soon"],["♻️","Old video, new look","पुरानी वीडियो, नया रूप","#110 · भविष्य","soon"]],
cat4:[["🖼️","Change background","बैकग्राउंड बदलना","#16 · #57 शामिल","on","remix","c16"],["🎭","Motion control (photo copies video)","मोशन कंट्रोल","#17","on","remix","c17"],["👄","Lip sync (photo talks)","लिप-सिंक","#18","on","remix","c18"],["🧑‍💻","AI avatar (digital face)","AI अवतार (डिजिटल चेहरा)","#21","on","remix","c21"],["😀","Face swap","फ़ेस स्वैप","#62","on","remix","c62"],["🧍","Full character swap","कैरेक्टर स्वैप","#63 🛠️ काम जारी","on","remix","c63"],["👕","Outfit change","कपड़े बदलना","#64 ✅","on","remix","c64"]],
cat5:[["🗣️","Voice from text (TTS)","टेक्स्ट से आवाज़","#29","soon"],["🎤","Voice clone","वॉइस क्लोन","#30","soon"],["👥","Multi-voice","कई आवाज़ें","#31","soon"],["❤️","Emotion in voice","आवाज़ में भाव","#32","soon"],["🔀","Voice change","आवाज़ बदलना","#33","soon"],["🎚️","Audio mix","ऑडियो मिक्स","#34","soon"],["🎙️","Voice over","वॉइस ओवर","#40","soon"],["🧹","Clean voice (denoise)","आवाज़ साफ़","#41","soon"],["🌐","Video in another language","वीडियो दूसरी भाषा में","#42","soon"],["🌐","Any video, one click language","एक क्लिक में भाषा","#99 · भविष्य","soon"],["🕉️","AI mantra chanting","मंत्र जाप","#102 · भविष्य","soon"],["🔊","Bhakti sound loops","भक्ति साउंड लूप","#104 · भविष्य","soon"],["🕉️","Mantra pronunciation check","मंत्र उच्चारण जाँच","#105 · भविष्य","soon"]],
cat6:[["🎵","AI song with lyrics","बोल के साथ AI गाना","#35","soon"],["🎶","AI music / bhajan","AI म्यूज़िक / भजन","#36","soon"],["🔔","AI sound effects","AI साउंड इफ़ेक्ट","#37","soon"],["🤖","Auto music per scene","सीन के हिसाब से म्यूज़िक","#38","soon"],["🎼","Background music","बैकग्राउंड म्यूज़िक","#39","soon"],["📚","Stock video / music library","स्टॉक लाइब्रेरी","#74","soon"],["🎵","Bhajan / song style picker","भजन स्टाइल पिकर","#103 · भविष्य","soon"],["📜","Aarti/bhajan lyrics on screen","स्क्रीन पर आरती के बोल","#95 · भविष्य","soon"]],
cat7:[["✨","Video HD & clean (upscaler)","वीडियो HD व साफ़","#19","on","remix","c19"],["✂️","Trim / cut","ट्रिम / कट","#43","soon"],["➕","Join videos","वीडियो जोड़ना","#44","soon"],["🔤","Text on video","वीडियो पर टेक्स्ट","#45","soon"],["😀","Stickers / emoji","स्टिकर","#46","soon"],["🔀","Transitions","ट्रांज़िशन","#47","soon"],["⏩","Speed (slow/fast)","स्पीड","#49 · #65 शामिल","soon"],["🔄","Rotate / flip / mirror","घुमाओ / फ़्लिप","#50 · #66 शामिल","soon"],["📐","Crop","क्रॉप","#51","soon"],["🏷️","Logo on video","लोगो","#52","soon"],["🪄","Edit by text","टेक्स्ट से एडिट","#53","soon"],["💬","Viral captions","वायरल कैप्शन","#54","soon"],["📜","Auto subtitles","ऑटो सबटाइटल","#55","soon"],["📷","Stabilize","स्टेबलाइज़","#56","soon"],["🪄","Remove / change object","ऑब्जेक्ट हटाओ","#58","soon"],["🚫","Remove watermark","वॉटरमार्क हटाओ","#59","soon"],["📏","Resize (9:16 / 16:9)","साइज़ बदलो","#60","soon"],["🕉️","Shlok text styles","श्लोक टेक्स्ट स्टाइल","#109 · भविष्य","soon"],["🕉️","Correct Devanagari captions","सही देवनागरी कैप्शन","#101 · भविष्य","soon"]],
cat8:[["🔁","Remix any video","कोई भी वीडियो रीमिक्स","#61 · #69 शामिल","soon"],["🖼️","Background remix","बैकग्राउंड रीमिक्स","#68 · #16+#61 में आएगा","soon"]],
cat9:[["🪝","Auto hook","ऑटो हुक","#24","on","script","c24"],["📝","Title / desc / hashtags","टाइटल / हैशटैग","#72","on","script","c24"],["🖼️","Thumbnail","थंबनेल","#71","on","publish",""],["✍️","AI script writer","AI स्क्रिप्ट","#23","soon"],["🎞️","Auto B-roll","ऑटो B-roll","#25","soon"],["📱","Long video to shorts","लंबी से शॉर्ट्स","#73","soon"],["✂️","Best shorts from long video","बेस्ट शॉर्ट्स","#97 · भविष्य","soon"],["🏆","Best title + thumbnail","बेस्ट टाइटल + थंबनेल","#100 · भविष्य","soon"]],
cat10:[["📅","Daily post plan","आज का पोस्ट प्लान","#90","on","publish",""],["🎁","One-click upload pack","अपलोड पैक","#91","on","publish",""],["💾","Project save","प्रोजेक्ट सेव","#77","on","projects",""],["🕘","History","हिस्ट्री","#78","on","projects",""],["⬇️","Download / backup","डाउनलोड / बैकअप","#79","on","projects",""],["📤","Direct publish","डायरेक्ट पब्लिश","#75","soon"],["⏰","Schedule","शेड्यूल","#76","soon"],["🗂️","Flow prompt vault","Flow प्रॉम्प्ट वॉल्ट","#92 · भविष्य","soon"],["✅","Pre-publish check","पब्लिश से पहले जाँच","#93 · भविष्य","soon"],["🎉","Bhakti occasion templates","भक्ति टेम्प्लेट","#96 · भविष्य","soon"],["🪔","Festival auto-plan","त्योहार ऑटो-प्लान","#111 · भविष्य","soon"]],
cat11:[["📱","Phone + laptop, installable","फ़ोन + लैपटॉप, इंस्टॉल","#80","ok"],["🌐","Hindi + English","हिन्दी + English","#84","ok"],["🆓","Free","मुफ़्त","#82","ok"],["🚫","No watermark","बिना वॉटरमार्क","#83","ok"],["♾️","Unlimited","अनलिमिटेड","#81","soon"],["🔐","Login","लॉगिन","#85","soon"],["💳","Free + paid plans","फ़्री + पेड प्लान","#86","soon"],["🛡️","Admin panel","एडमिन पैनल","#87","soon"],["📴","Offline small AI model","ऑफ़लाइन छोटा AI मॉडल","#88 · भविष्य","soon"],["♾️","Unlimited open-source video gen","अनलिमिटेड ओपन-सोर्स वीडियो","#89 · भविष्य","soon"],["📴","Offline-first","ऑफ़लाइन-फर्स्ट","#94 · भविष्य","soon"],["🪔","Divya Jyoti brand kit","दिव्या ज्योति ब्रांड किट","#112 · भविष्य","soon"]]};
const frow=r=>{const[ic,en,hi,tags,st,go2,scr]=r;
 const badge=st=='on'?`<span class="st">${T('Open','खोलें')}</span>`:st=='ok'?`<span class="st">✓ ${T('active','चालू')}</span>`:st=='wip'?`<span class="chip on">🔨 ${T('being built','बन रहा है')}</span>`:`<span class="chip">${T('coming soon','जल्द आ रहा')}</span>`;
 return `<div class="pitem" ${st=='on'?`data-go="${go2}"${scr?` data-scroll="${scr}"`:''}`:' style="opacity:.55"'}><div class="thumb" style="display:flex;align-items:center;justify-content:center;font-size:22px">${ic}</div><div class="grow"><b>${T(en,hi)}</b><span class="lim">${tags}</span></div>${badge}</div>`};
CATS.forEach(c=>{R[c[0]]=()=>`<div class="top"><h1>${c[1]} ${T(c[2],c[3])}</h1><button class="btn sec mini" data-go="home">← ${T('Back','वापस')}</button></div><div class="card" style="padding:6px 10px">${(CATF[c[0]]||[]).map(frow).join('')}</div>`});

const vidCard=()=>{const opts=projects.filter(p=>!p.trashed&&(p.scenes||[]).length);const sc=S.vsc||[];
 return `<div class="card" id="c1"><b>${T('Text to Video','टेक्स्ट से वीडियो')} ${tag(1)}</b>
${lim('Free, made inside the app: your scene text + optional photo, slow zoom, fade. No account, no watermark. This is not AI motion.','मुफ़्त, ऐप के अंदर बनता है: सीन का टेक्स्ट + चाहें तो फ़ोटो, धीमा ज़ूम, फ़ेड। कोई अकाउंट नहीं, वॉटरमार्क नहीं। यह AI मोशन नहीं है।')}
<label class="lim mt" style="display:block">${T('Scenes from','सीन कहाँ से')}</label><select id="vp"><option value="">${T('Scenes made on Script screen','स्क्रिप्ट स्क्रीन पर बने सीन')} (${(S.scenes||[]).length})</option>${opts.map(p=>`<option value="${p.id}" ${S.vPid==p.id?'selected':''}>${esc(p.name)} (${p.scenes.length})</option>`).join('')}</select>
<label class="lim mt" style="display:block">${T('Shape','आकार')}</label><select id="vr"><option value="9:16" ${S.vRatio!='16:9'?'selected':''}>9:16 ${T('Shorts / Reels','शॉर्ट्स / रील्स')}</option><option value="16:9" ${S.vRatio=='16:9'?'selected':''}>16:9 YouTube</option></select>
<label class="lim mt" style="display:block">${T('Text position','टेक्स्ट कहाँ')}</label><select id="vcap"><option value="bottom">${T('Bottom bar','नीचे पट्टी')}</option><option value="center">${T('Middle','बीच में')}</option><option value="off">${T('No text','टेक्स्ट नहीं')}</option></select>
<label class="lim mt" style="display:block">${T('Video length (10-60 s Shorts = 9:16; 2-10 min long video uses the size chosen above)','वीडियो की लंबाई (10-60 सेकंड शॉर्ट = 9:16; 2-10 मिनट लंबी वीडियो ऊपर चुने आकार में)')}</label><select id="vlen"><option value="0">${T('Auto: as long as the script','ऑटो: स्क्रिप्ट जितनी')}</option><option value="10">10 ${T('sec','सेकंड')}</option><option value="30">30 ${T('sec','सेकंड')}</option><option value="60">60 ${T('sec','सेकंड')}</option><option value="120">2 ${T('min (long)','मिनट (लंबी)')}</option><option value="300">5 ${T('min (long)','मिनट (लंबी)')}</option><option value="600">10 ${T('min (long)','मिनट (लंबी)')}</option></select>
<button class="btn mt" data-act="vload">${T('Load scenes','सीन लोड करो')}</button>
${sc.length?`<div class="mt"><b>${sc.length} ${T('scenes','सीन')} · ${sc.reduce((a,c)=>a+sceneSeconds(c.text),0).toFixed(0)} ${T('sec','सेकंड')}</b>${sc.map((c,i)=>`<div class="mt lim">${T('Scene','सीन')} ${i+1}: ${esc((c.text||'').slice(0,60))}<br><input type="file" accept="image/*" data-change="vimg" data-i="${i}"></div>`).join('')}
<button class="btn big mt" data-act="mkvid">🎬 ${T('Make video','वीडियो बनाओ')}</button><div id="vprog" class="lim mt"></div></div>`:''}
${S.vurl&&S.vwho!=='iv'?`<video controls playsinline src="${S.vurl}" style="width:100%;margin-top:10px;border-radius:12px;max-height:60vh"></video><a class="btn mt" style="display:block;text-align:center" href="${S.vurl}" download="RK-Studio-video.${S.vext||'webm'}">⬇ ${T('Download video','वीडियो डाउनलोड')}</a>`:''}</div>`};
const ivCard=()=>{const n=(S.ivf||[]).length;
 return `<div class="card" id="c2"><b>${T('Photo to Video','फ़ोटो से वीडियो')} ${tag(2)}</b>
${lim('Free, made inside the app: your photos with slow zoom and fade. No account, no watermark. This is not AI motion: people and objects in the photo do not move.','मुफ़्त, ऐप के अंदर बनता है: आपकी फ़ोटो पर धीमा ज़ूम और फ़ेड। कोई अकाउंट नहीं, वॉटरमार्क नहीं। यह AI मोशन नहीं है: फ़ोटो के लोग और चीज़ें हिलते नहीं।')}
<input type="file" accept="image/*" multiple data-change="ivfiles" class="mt">
${n?`<div class="lim mt">${n} ${T('photos chosen','फ़ोटो चुनी')}</div>`:''}
<label class="lim mt" style="display:block">${T('Seconds per photo','हर फ़ोटो कितने सेकंड')}</label><select id="ivs"><option>3</option><option selected>5</option><option>8</option></select>
<label class="lim mt" style="display:block">${T('Shape','आकार')}</label><select id="ivr"><option value="16:9">16:9 YouTube</option><option value="9:16">9:16 ${T('Shorts / Reels','शॉर्ट्स / रील्स')}</option></select>
<label class="lim mt" style="display:block">${T('Text on video (optional)','वीडियो पर टेक्स्ट (चाहें तो)')}</label><input id="ivt" placeholder="${T('Leave empty for no text','खाली छोड़ें तो टेक्स्ट नहीं')}">
<button class="btn big mt" data-act="ivmake" ${n?'':'disabled'}>🎬 ${T('Make video','वीडियो बनाओ')}</button><div id="ivprog" class="lim mt"></div>
${S.vurl&&S.vwho==='iv'?`<video controls playsinline src="${S.vurl}" style="width:100%;margin-top:10px;border-radius:12px;max-height:60vh"></video><a class="btn mt" style="display:block;text-align:center" href="${S.vurl}" download="RK-Studio-photo-video.${S.vext||'webm'}">⬇ ${T('Download video','वीडियो डाउनलोड')}</a>`:''}</div>`};
const fcCard=()=>{const f=S.fcf||[];return `<div class="card" id="c_fc"><b>${T('Flow clips to one video','Flow क्लिप जोड़कर एक वीडियो')}</b>
${lim('Google Flow makes the clips. Voice and music come from the Flow prompt itself. This app does not run Flow and spends no Flow credits: you make clips in Flow, download them, and keep them here in order. Joining clips and adding voice or music is the separate Editor feature (not built yet).','Google Flow क्लिप बनाता है। आवाज़ और म्यूज़िक Flow के प्रॉम्प्ट से ही आते हैं। यह ऐप Flow नहीं चलाता और Flow के क्रेडिट खर्च नहीं करता: आप Flow में क्लिप बनाकर डाउनलोड करें और यहाँ क्रम से रखें। क्लिप जोड़ना और आवाज़/म्यूज़िक डालना अलग Editor फ़ीचर है (अभी नहीं बना)।')}
<label class="lim mt" style="display:block">${T('Step 1: Flow prompts from your script scenes (edit freely)','स्टेप 1: आपके स्क्रिप्ट सीन से Flow प्रॉम्प्ट (चाहें तो बदलें)')}</label><textarea id="fcp" rows="5">${S.fcp||''}</textarea>
<button class="btn sec mt" data-act="fcprompts">${T('Fill from script scenes','स्क्रिप्ट के सीन से भरें')}</button> <button class="btn sec mt" data-act="fccopy">${T('Copy prompts','प्रॉम्प्ट कॉपी')}</button> <a class="btn sec mt" style="display:block;text-align:center;text-decoration:none" href="https://flow.google.com" target="_blank" rel="noopener">${T('Open Flow','Flow खोलें')}</a>
<label class="lim mt" style="display:block">${T('Step 2: add the clips you downloaded from Flow','स्टेप 2: Flow से डाउनलोड की क्लिप यहाँ रखिए')}</label><input type="file" accept="video/*" multiple data-change="fcfiles">
${f.map((x,i)=>`<div class="lim mt">${i+1}. ${x.name} · ${(x.size/1048576).toFixed(1)} MB <button class="btn sec" style="width:auto;display:inline-block;padding:6px 16px;margin-right:6px" data-act="fcup" data-i="${i}" ${i?'':'disabled'}>↑</button> <button class="btn sec" style="width:auto;display:inline-block;padding:6px 16px" data-act="fcdel" data-i="${i}">✕</button><video controls playsinline preload="metadata" src="${x._u||(x._u=URL.createObjectURL(x))}" style="width:100%;max-height:160px;margin-top:6px;border-radius:10px"></video></div>`).join('')}
</div>`};
const hfCard=()=>`<div class="card" id="c_hf"><b>${T('AI Video Clip (Hugging Face, open source)','AI वीडियो क्लिप (Hugging Face, ओपन सोर्स)')}</b>
${lim('Real AI motion from a free open-source model (LTX-Video) on a Hugging Face server. Short silent clips (about 3 s, 704x512). Free limit is small and shared per internet connection: after a few clips it says limit reached. Quality is below Google Flow and faces can change. You can pick a photo, or leave it empty for text only.','फ्री ओपन-सोर्स मॉडल (LTX-Video) से असली AI मोशन, Hugging Face के सर्वर पर। छोटी, बिना आवाज़ की क्लिप (करीब 3 सेकंड, 704x512)। फ्री सीमा छोटी है: कुछ क्लिप के बाद "सीमा खत्म" बताएगा। क्वालिटी Google Flow से कम है और चेहरे बदल सकते हैं। फ़ोटो चुन सकते हैं, या खाली छोड़कर सिर्फ टेक्स्ट से बनाइए।')}
<label class="lim mt" style="display:block">${T('Describe the motion','बताइए क्या हिले')}</label><textarea id="hfp" rows="3" placeholder="${T('e.g. gentle fire flicker, slow camera push in','जैसे: आग की हल्की लौ, कैमरा धीरे आगे')}"></textarea>
<input type="file" accept="image/*" data-change="hffile" class="mt"><div id="hffn" class="lim">${S.hff?S.hff.name:T('No photo: text only','फ़ोटो नहीं: सिर्फ टेक्स्ट')}</div>
<label class="lim mt" style="display:block">${T('Seconds','सेकंड')}</label><select id="hfs"><option>1</option><option selected>3</option><option>4</option></select>
<label class="lim mt" style="display:block">${T('Your own Hugging Face token (optional, gives more free limit)','आपका अपना Hugging Face टोकन (चाहें तो, ज़्यादा फ्री सीमा)')}</label><input id="hft" type="password" autocomplete="off" placeholder="hf_..." value="${S.hftok||''}">
${lim('The token stays only in this open page and is not saved anywhere. You make it yourself on huggingface.co.','टोकन सिर्फ इस खुले पेज में रहता है, कहीं सेव नहीं होता। इसे आप खुद huggingface.co पर बनाते हैं।')}
<button class="btn big mt" data-act="hfmake">🎬 ${T('Make AI clip','AI क्लिप बनाओ')}</button><div id="hfprog" class="lim mt"></div>
${S.hfurl?`<video controls playsinline src="${S.hfurl}" style="width:100%;margin-top:10px;border-radius:12px;max-height:60vh"></video><a class="btn mt" style="display:block;text-align:center" href="${S.hfurl}" download="RK-Studio-AI-clip.mp4">⬇ ${T('Download clip','क्लिप डाउनलोड')}</a>`:''}</div>`;
R.video=()=>{const b=pages.video();const i=b.indexOf('</div>')+6;return b.slice(0,i)+fcCard()+hfCard()+ivCard()+vidCard()+b.slice(i)};
function draw(){
 setLang(S.lang);document.documentElement.dataset.th=S.th;document.documentElement.lang=S.lang;
 const page=S.page,login=page=='login';document.body.dataset.pg=page;
 const real=R[page];
 const inner=real?real():(pages[page]||pages.home)()+preview();
 const side=login?'':`<nav class="side"><div class="logo">RK Studio</div>${NAV.map(n=>`<a class="${n[0]==page?'on':''}" data-go="${n[0]}">${n[1]} ${T(n[2],n[3])}</a>`).join('')}</nav>`;
 const top=login?'':`<div class="top"><div class="logo" style="margin:0">RK Studio</div><div class="tg">${S.installEvt?`<button data-act="install">📲</button>`:''}<button data-act="lang">${S.lang=='hi'?'EN':'हि'}</button><button data-act="theme">${S.th=='dark'?'☀':'☾'}</button></div></div>`;
 const bn=login?'':`<div class="bn">${[0,2,3,4,8].map(i=>NAV[i]).map(n=>`<a class="${n[0]==page?'on':''}" data-go="${n[0]}"><i>${n[1]}</i>${T(n[2],n[3])}</a>`).join('')}<a data-act="more"><i>⋯</i>${T('More','और')}</a></div>`;
 document.getElementById('app').innerHTML=`<div id="rk" class="rkapp" style="display:flex">${side}<main>${top}${inner}</main></div>${bn}`;
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
 document.querySelectorAll('img[data-cid]').forEach(im=>{const c=chars.find(x=>x.id==im.dataset.cid);if(c&&c.image){const u=URL.createObjectURL(c.image);urls.push(u);im.src=u}});
}
const $=id=>document.getElementById(id);
function refB64(f){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,512/Math.max(im.width,im.height));const w=Math.max(64,Math.round(im.width*k/64)*64),h=Math.max(64,Math.round(im.height*k/64)*64);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);res({b:c.toDataURL('image/webp',0.8).split(',')[1],w,h})};im.onerror=()=>rej(new Error('IMG_FAIL'));im.src=URL.createObjectURL(f)})}
async function cartoonVideo(file,level,say){
  const v=document.createElement('video');v.playsInline=true;v.src=URL.createObjectURL(file);
  await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('VID_FAIL'))});
  const k=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(2,Math.round(v.videoWidth*k/2)*2),H=Math.max(2,Math.round(v.videoHeight*k/2)*2);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});
  const dur=Math.min(isFinite(v.duration)?v.duration:60,60);const lv=level==='strong'?4:level==='soft'?8:6,step=256/lv,th=level==='strong'?45:level==='soft'?90:65;
  const stream=c.captureStream(24);
  try{const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();try{await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,400))])}catch(e){}if(ac.state!=='running')throw 0;const src=ac.createMediaElementSource(v);const dest=ac.createMediaStreamDestination();src.connect(dest);const t=dest.stream.getAudioTracks()[0];if(t)stream.addTrack(t)}catch(e){}
  const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mt)throw new Error('VID_FAIL');
  const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const stopped=new Promise(r=>rec.onstop=r);
  const g=new Float32Array(W*H);let fin=false;
  const draw1=()=>{x.drawImage(v,0,0,W,H);const im=x.getImageData(0,0,W,H),d=im.data;
    for(let i=0,p=0;p<W*H;i+=4,p++)g[p]=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
    const out=new Uint8ClampedArray(d.length);
    for(let y=0;y<H;y++)for(let q=0;q<W;q++){const p=y*W+q,i=p*4;let e=0;
      if(y>0&&q>0&&y<H-1&&q<W-1){const gx=-g[p-W-1]-2*g[p-1]-g[p+W-1]+g[p-W+1]+2*g[p+1]+g[p+W+1],gy=-g[p-W-1]-2*g[p-W]-g[p-W+1]+g[p+W-1]+2*g[p+W]+g[p+W+1];e=Math.abs(gx)+Math.abs(gy)}
      if(e>th*2){out[i]=24;out[i+1]=18;out[i+2]=18}else{out[i]=Math.min(255,Math.floor(d[i]/step)*step+step/2+10);out[i+1]=Math.min(255,Math.floor(d[i+1]/step)*step+step/2+10);out[i+2]=Math.min(255,Math.floor(d[i+2]/step)*step+step/2+10)}
      out[i+3]=255}
    x.putImageData(new ImageData(out,W,H),0,0)};
  rec.start(500);try{await v.play()}catch(e){v.muted=true;await v.play()}
  await new Promise(res=>{v.onended=()=>{if(!fin){fin=true;res()}};const tick=()=>{if(fin)return;draw1();if(say)say(Math.round(v.currentTime)+' / '+Math.round(dur));if(v.ended||v.currentTime>=dur-0.05){fin=true;res();return}
      (v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):requestAnimationFrame(tick))};tick()});
  try{v.pause()}catch(e){}
  rec.stop();await stopped;
  const ob=new Blob(chunks,{type:'video/webm'});if(!ob.size)throw new Error('VID_FAIL');return ob}
async function ondeviceVideo(file,style,say){
  const MB='https://ldenoue.github.io/animeganv3-browser/models/';
  const MF={hayao:'AnimeGANv3_Hayao_36.onnx',shinkai:'AnimeGANv3_Shinkai_37.onnx',ghibli:'AnimeGANv3_large_Ghibli_c1_e299.onnx',comic:'AnimeGANv3_JP_face_v1.0.onnx',cute:'AnimeGANv3_tiny_Cute.onnx'};
  const fnm=MF[style]||MF.hayao;const stride=style==='cute'?16:8;
  let ort,sess,dev='CPU';
  try{
    say(T('Loading the on-device AI engine…','ऑन-डिवाइस AI इंजन लोड हो रहा है…'));
    const CD='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
    ort=await import(CD+'ort.all.min.mjs');ort.env.wasm.wasmPaths=CD;ort.env.wasm.numThreads=1;
    say(T('Downloading the style model (about 4-7 MB)…','स्टाइल मॉडल डाउनलोड हो रहा है (लगभग 4-7 MB)…'));
    const mr=await fetch(MB+fnm);if(!mr.ok)throw new Error('ODV_MODEL');
    const mb=new Uint8Array(await mr.arrayBuffer());
    /* CPU (WebAssembly) only: the WebGPU path hung in testing */
    if(!sess)sess=await ort.InferenceSession.create(mb,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  }catch(e){throw new Error('ODV_LOAD')}
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(file);
  await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('ODV_VID'))});
  const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:15,15);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
  const k=384/Math.max(v.videoWidth,v.videoHeight);const W=Math.max(stride*2,Math.round(v.videoWidth*k/stride)*stride),H=Math.max(stride*2,Math.round(v.videoHeight*k/stride)*stride);
  const sc=document.createElement('canvas');sc.width=W;sc.height=H;const sx=sc.getContext('2d',{willReadFrequently:true});
  const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d');
  const frames=[];const t0=Date.now();
  for(let i=0;i<n;i++){
    v.currentTime=Math.min(i/FPS,Math.max(0,v.duration-0.05||0));
    await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
    sx.drawImage(v,0,0,W,H);const d=sx.getImageData(0,0,W,H).data;const rgb=new Float32Array(W*H*3);
    for(let p=0,q=0;p<d.length;p+=4){rgb[q++]=d[p]/127.5-1;rgb[q++]=d[p+1]/127.5-1;rgb[q++]=d[p+2]/127.5-1}
    const res=await sess.run({[sess.inputNames[0]]:new ort.Tensor('float32',rgb,[1,H,W,3])});
    const o=res[sess.outputNames[0]].data;const im=ox.createImageData(W,H);
    for(let p=0,q=0;q<o.length;p+=4,q+=3){im.data[p]=Math.max(0,Math.min(255,(o[q]+1)*127.5));im.data[p+1]=Math.max(0,Math.min(255,(o[q+1]+1)*127.5));im.data[p+2]=Math.max(0,Math.min(255,(o[q+2]+1)*127.5));im.data[p+3]=255}
    ox.putImageData(im,0,0);frames.push(await createImageBitmap(oc));
    const el=(Date.now()-t0)/1000;say(T('On-device AI, frame ','ऑन-डिवाइस AI, फ्रेम ')+(i+1)+' / '+n+' ('+dev+', '+((i+1)/el).toFixed(1)+' '+T('frames/s','फ्रेम/सेकंड')+')');
  }
  say(T('Packing the video…','वीडियो बन रहा है…'));
  const stream=oc.captureStream(FPS);const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  const stp=new Promise(r=>rec.onstop=r);rec.start(250);const s0=performance.now();
  for(let i=0;i<frames.length;i++){ox.drawImage(frames[i],0,0);const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
  rec.stop();await stp;try{sess.release&&sess.release()}catch(e){}
  const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('ODV_VID');return out}
async function depthVideo(file,say){
 let pipe=null;
 try{say(T('Loading the 3D engine…','3D इंजन लोड हो रहा है…'));const M=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2');M.env.allowLocalModels=false;
  say(T('Downloading the depth model (one time, about 17 MB)…','डेप्थ मॉडल डाउनलोड हो रहा है (एक बार, लगभग 17 MB)…'));
  try{pipe=await M.pipeline('depth-estimation','onnx-community/depth-anything-v2-small',{device:'wasm',dtype:'q4'})}catch(e1){pipe=await M.pipeline('depth-estimation','onnx-community/depth-anything-v2-small',{device:'wasm',dtype:'q8'})}
 }catch(e){throw new Error('T15_LOAD')}
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(file);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T15_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:10,10);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const k=Math.min(1,512/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(64,Math.round(v.videoWidth*k/2)*2),H=Math.max(64,Math.round(v.videoHeight*k/2)*2);
 const sc=document.createElement('canvas');sc.width=W;sc.height=H;const sx=sc.getContext('2d',{willReadFrequently:true});
 const fr=[],deps=[],t0=Date.now();
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  sx.drawImage(v,0,0,W,H);
  fr.push(await new Promise((ok,no)=>sc.toBlob(b=>b?ok(b):no(new Error('T15_VID')),'image/jpeg',0.85)));
  let dep;try{const o=await pipe(sc);dep=o.depth}catch(e){throw new Error('T15_RUN')}
  deps.push({w:dep.width,h:dep.height,ch:dep.channels||1,data:new Uint8Array(dep.data)});
  const el=(Date.now()-t0)/1000;say(T('3D depth, frame ','3D डेप्थ, फ़्रेम ')+(i+1)+' / '+n+' ('+((i+1)/el).toFixed(1)+' '+T('frames/s','फ़्रेम/सेकंड')+')')}
 say(T('Packing the video…','वीडियो बन रहा है…'));
 const gl=document.createElement('canvas');gl.width=W;gl.height=H;const g=gl.getContext('webgl');
 if(!g)throw new Error('T15_GL');
 const sh=(tp,sr)=>{const o=g.createShader(tp);g.shaderSource(o,sr);g.compileShader(o);return o};
 const pr=g.createProgram();
 g.attachShader(pr,sh(g.VERTEX_SHADER,'attribute vec2 p;varying vec2 vUV;void main(){vUV=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
 g.attachShader(pr,sh(g.FRAGMENT_SHADER,'precision mediump float;varying vec2 vUV;uniform sampler2D uImg;uniform sampler2D uDep;uniform vec2 uOff;void main(){vec2 uv=(vUV-.5)/1.12+.5;float d=texture2D(uDep,uv).r;vec2 q=clamp(uv+uOff*(d-.5),0.,1.);gl_FragColor=texture2D(uImg,q);}'));
 g.linkProgram(pr);g.useProgram(pr);
 const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
 const pl=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(pl);g.vertexAttribPointer(pl,2,g.FLOAT,false,0,0);
 g.uniform1i(g.getUniformLocation(pr,'uImg'),0);g.uniform1i(g.getUniformLocation(pr,'uDep'),1);
 const uOff=g.getUniformLocation(pr,'uOff');
 const mk=()=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return x};
 const tImg=mk(),tDep=mk();
 const dc=document.createElement('canvas');const dx=dc.getContext('2d');
 const stream=gl.captureStream(FPS);const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);const s0=performance.now();
 for(let i=0;i<n;i++){
  const bm=await createImageBitmap(fr[i]);
  const dp=deps[i];dc.width=dp.w;dc.height=dp.h;const id=dx.createImageData(dp.w,dp.h);
  for(let p=0,q=0;p<id.data.length;p+=4,q+=dp.ch){const val=dp.data[q];id.data[p]=val;id.data[p+1]=val;id.data[p+2]=val;id.data[p+3]=255}
  dx.putImageData(id,0,0);
  const a=i*2*Math.PI/24;
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tImg);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,bm);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,tDep);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,dc);
  g.uniform2f(uOff,Math.sin(a)*0.035,Math.cos(a)*0.016);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  bm.close&&bm.close();
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T15_VID');return out}
async function ai3dVideo(file,say){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(file);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T15_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:6,6);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const S0=Math.min(v.videoWidth,v.videoHeight,1024);
 const sc=document.createElement('canvas');sc.width=S0;sc.height=S0;const sx=sc.getContext('2d',{willReadFrequently:true});
 const PR='3D animated movie style render, smooth Pixar like 3D look, keep the exact same scene, people and composition';
 const out=[];const t0=Date.now();let cut=false;
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  const sd=Math.min(v.videoWidth,v.videoHeight);sx.drawImage(v,(v.videoWidth-sd)/2,(v.videoHeight-sd)/2,sd,sd,0,0,S0,S0);
  const b64=await new Promise((ok,no)=>sc.toBlob(b=>b?ok(b):no(new Error('T15_VID')),'image/jpeg',0.85)).then(b2=>new Promise(res=>{const frd=new FileReader();frd.onload=()=>res(frd.result.split(',')[1]);frd.readAsDataURL(b2)}));
  let blob;try{blob=await cfEdit(PR,b64)}catch(e){if(String(e&&e.message)==='IMG_LIMIT'&&out.length>=12){cut=true;break}throw e}
  out.push(blob);
  const el=(Date.now()-t0)/1000,eta=Math.round(el/(i+1)*(n-i-1));
  say(T('AI 3D frame ','AI 3D फ़्रेम ')+(i+1)+' / '+n+' ('+T('about','करीब')+' '+eta+' s '+T('left','बाकी')+')')}
 if(out.length<3)throw new Error('IMG_LIMIT');
 say(cut?T('Daily free limit reached - packing the frames made so far…','दिन की फ़्री सीमा पूरी - बने फ़्रेम पैक कर रहे हैं…'):T('Packing the video…','वीडियो बन रहा है…'));
 const oc=document.createElement('canvas');oc.width=S0;oc.height=S0;const ox=oc.getContext('2d');
 const stream=oc.captureStream(FPS);const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);const s0=performance.now();
 for(let i=0;i<out.length;i++){const bm=await createImageBitmap(out[i]);ox.drawImage(bm,0,0);bm.close&&bm.close();const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 rec.stop();await stp;
 const ob=new Blob(ch,{type:'video/webm'});if(!ob.size)throw new Error('T15_VID');return ob}
let _segP=null;
function getSeg(){if(!_segP)_segP=(async()=>{const M=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs');const vis=await M.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm');const opt=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',delegate:d},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});try{return await M.ImageSegmenter.createFromOptions(vis,opt('GPU'))}catch(e){return await M.ImageSegmenter.createFromOptions(vis,opt('CPU'))}})();return _segP}
async function bgVideo(file,mode,color,imgFile,say){
 let seg=null;
 try{say(T('Loading the person-finder...','इंसान पहचानने वाला इंजन लोड हो रहा है…'));seg=await getSeg()}catch(e){throw new Error('T16_LOAD')}
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(file);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T16_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:10,10);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const k=Math.min(1,512/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(64,Math.round(v.videoWidth*k/2)*2),H=Math.max(64,Math.round(v.videoHeight*k/2)*2);
 const sc=document.createElement('canvas');sc.width=W;sc.height=H;const sx=sc.getContext('2d',{willReadFrequently:true});
 const sg=document.createElement('canvas');sg.width=256;sg.height=256;const sgx=sg.getContext('2d');
 let bgBm=null;if(mode==='img'&&imgFile){try{bgBm=await createImageBitmap(imgFile)}catch(e){throw new Error('T16_IMG')}}
 const fr=[],mk=[],t0=Date.now();
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  sx.drawImage(v,0,0,W,H);
  fr.push(await new Promise((ok,no)=>sc.toBlob(b=>b?ok(b):no(new Error('T16_VID')),'image/jpeg',0.85)));
  sgx.drawImage(sc,0,0,256,256);
  let res;try{res=seg.segment(sg)}catch(e){throw new Error('T16_RUN')}
  const cms=res.confidenceMasks||[];const cm=cms.length>1?cms[1]:cms[0];
  if(!cm)throw new Error('T16_RUN');
  mk.push(new Float32Array(cm.getAsFloat32Array()));
  cms.forEach(m=>m.close&&m.close());if(res.categoryMask&&res.categoryMask.close)res.categoryMask.close();
  const el=(Date.now()-t0)/1000;say(T('Finding the person, frame ','इंसान ढूंढ रहे हैं, फ़्रेम ')+(i+1)+' / '+n+' ('+((i+1)/el).toFixed(1)+' '+T('frames/s','फ़्रेम/सेकंड')+')')}
 say(T('Packing the video...','वीडियो बन रहा है…'));
 const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d');
 const pc=document.createElement('canvas');pc.width=W;pc.height=H;const px=pc.getContext('2d');
 const mc=document.createElement('canvas');mc.width=256;mc.height=256;const mx=mc.getContext('2d');
 const bc=document.createElement('canvas');bc.width=Math.max(2,W>>4);bc.height=Math.max(2,H>>4);const bx=bc.getContext('2d');
 const canFilter=typeof ox.filter==='string';
 const stream=oc.captureStream(FPS);const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);const s0=performance.now();
 for(let i=0;i<n;i++){
  const bm=await createImageBitmap(fr[i]);
  if(mode==='color'){ox.fillStyle=color||'#1a2b4a';ox.fillRect(0,0,W,H)}
  else if(mode==='img'&&bgBm){const s=Math.max(W/bgBm.width,H/bgBm.height);ox.drawImage(bgBm,(W-bgBm.width*s)/2,(H-bgBm.height*s)/2,bgBm.width*s,bgBm.height*s)}
  else if(canFilter){ox.filter='blur(16px) brightness(0.85)';ox.drawImage(bm,-10,-10,W+20,H+20);ox.filter='none'}
  else{bx.drawImage(bm,0,0,bc.width,bc.height);ox.drawImage(bc,0,0,bc.width,bc.height,0,0,W,H);ox.fillStyle='rgba(0,0,0,0.2)';ox.fillRect(0,0,W,H)}
  const d=mk[i];const id=mx.createImageData(256,256);
  for(let p=0,q=0;q<d.length;p+=4,q++){const c2=d[q];const a=c2<0.35?0:c2>0.75?255:Math.round((c2-0.35)/0.4*255);id.data[p]=255;id.data[p+1]=255;id.data[p+2]=255;id.data[p+3]=a}
  mx.putImageData(id,0,0);
  px.clearRect(0,0,W,H);px.drawImage(bm,0,0,W,H);px.globalCompositeOperation='destination-in';px.drawImage(mc,0,0,W,H);px.globalCompositeOperation='source-over';
  ox.drawImage(pc,0,0);
  bm.close&&bm.close();
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T16_VID');return out}
let _poseP=null;
function getPose(){if(!_poseP)_poseP=(async()=>{const M=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs');const vis=await M.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm');const opt=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',delegate:d},runningMode:'IMAGE',numPoses:1});try{return await M.PoseLandmarker.createFromOptions(vis,opt('GPU'))}catch(e){return await M.PoseLandmarker.createFromOptions(vis,opt('CPU'))}})();return _poseP}
let _faceP=null;
let _styP={};
function getStyler(d){if(!_styP[d])_styP[d]=(async()=>{const M=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/vision_bundle.mjs');const vis=await M.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm');return await M.FaceStylizer.createFromOptions(vis,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_stylizer/blaze_face_stylizer/float32/latest/blaze_face_stylizer.task',delegate:d}})})();return _styP[d]}
async function makeAvatar(file,say){
 let bmp;try{bmp=await createImageBitmap(file)}catch(e){throw new Error('T21_IMG')}
 say(T('Loading the AI avatar engine (first time takes a minute)','AI अवतार इंजन लोड हो रहा है (पहली बार एक मिनट लग सकता है)'));
 let res=null,cpuErr=null;
 for(const d of ['GPU','CPU']){try{const sty=await getStyler(d);say(T('Making your digital face...','आपका डिजिटल चेहरा बन रहा है...'));res=sty.stylize(bmp);break}catch(e){_styP[d]=null;if(d=='CPU')cpuErr=e}}
 if(!res){if(cpuErr)throw new Error('T21_LOAD');throw new Error('T21_NOFACE')}
 let src=null;if(res.getAsImageBitmap){try{src=await res.getAsImageBitmap()}catch(e){}}
 if(!src){try{src=res.canvas||null}catch(e){}}
 if(!src)throw new Error('T21_OUT');
 const w=res.width||src.width||256,h=res.height||src.height||256;
 const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d',{willReadFrequently:true});
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(src,0,0,w*2,h*2);
 try{const id=x.getImageData(0,0,c.width,c.height),d=id.data,amt=0.35;const cp=new Uint8ClampedArray(d);
  for(let py=1;py<c.height-1;py++)for(let px=1;px<c.width-1;px++){const i=(py*c.width+px)*4;
   for(let k=0;k<3;k++){const nb=(cp[i-c.width*4+k]+cp[i+c.width*4+k]+cp[i-4+k]+cp[i+4+k])/4;d[i+k]=Math.max(0,Math.min(255,cp[i+k]+amt*(cp[i+k]-nb)))}}
  x.putImageData(id,0,0)}catch(e){}
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));
 try{res.close&&res.close()}catch(e){}try{bmp.close&&bmp.close()}catch(e){}
 if(!blob)throw new Error('T21_OUT');
 return blob}

function getFace(){if(!_faceP)_faceP=(async()=>{const M=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs');const vis=await M.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm');const opt=d=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',delegate:d},runningMode:'IMAGE',numFaces:1});try{return await M.FaceLandmarker.createFromOptions(vis,opt('GPU'))}catch(e){return await M.FaceLandmarker.createFromOptions(vis,opt('CPU'))}})();return _faceP}
const FACE_IDX=[...new Set([10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109,61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146,78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95,263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466,33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246,276,283,282,295,285,300,293,334,296,336,46,53,52,65,55,70,63,105,66,107,1,2,98,327,168,6,197,195,5,4,151,9,50,280,205,425,101,330,118,47])];
const FACE_ANCH=[33,263,1,152,61,291,13,14,10];
function delaunay(pts){
 const n=pts.length;let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
 for(const p of pts){minx=Math.min(minx,p.x);miny=Math.min(miny,p.y);maxx=Math.max(maxx,p.x);maxy=Math.max(maxy,p.y)}
 const dm=Math.max(maxx-minx,maxy-miny)||1,mx=(minx+maxx)/2,my=(miny+maxy)/2;
 const P=pts.concat([{x:mx-20*dm,y:my-dm},{x:mx,y:my+20*dm},{x:mx+20*dm,y:my-dm}]);
 let tris=[[n,n+1,n+2]];
 const circ=t=>{const a=P[t[0]],b=P[t[1]],c=P[t[2]];const d=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y));if(Math.abs(d)<1e-9)return{x:0,y:0,r:-1};const a2=a.x*a.x+a.y*a.y,b2=b.x*b.x+b.y*b.y,c2=c.x*c.x+c.y*c.y;const x=(a2*(b.y-c.y)+b2*(c.y-a.y)+c2*(a.y-b.y))/d;const y=(a2*(c.x-b.x)+b2*(a.x-c.x)+c2*(b.x-a.x))/d;return{x,y,r:(x-a.x)*(x-a.x)+(y-a.y)*(y-a.y)}};
 for(let i=0;i<n;i++){
  const p=pts[i];const bad=[];
  for(let ti=0;ti<tris.length;ti++){const c=circ(tris[ti]);if(c.r>=0){const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy<=c.r)bad.push(ti)}}
  const edges=[];
  for(const bi of bad){const t=tris[bi];for(let e=0;e<3;e++){const e1=t[e],e2=t[(e+1)%3];let shared=false;for(const o of bad){if(o===bi)continue;const ot=tris[o];if((ot[0]===e1||ot[1]===e1||ot[2]===e1)&&(ot[0]===e2||ot[1]===e2||ot[2]===e2)){shared=true;break}}if(!shared)edges.push([e1,e2])}}
  bad.sort((a,b)=>b-a);for(const bi of bad)tris.splice(bi,1);
  for(const e of edges)tris.push([e[0],e[1],i]);
 }
 return tris.filter(t=>t[0]<n&&t[1]<n&&t[2]<n);
}
function solve3(m,v){
 const det=m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
 if(Math.abs(det)<1e-9)return null;
 const rep=col=>{const M=m.map((r,i)=>r.map((x,j)=>j===col?v[i]:x));return M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0])};
 return[rep(0)/det,rep(1)/det,rep(2)/det];
}
function triMat(S,D){
 const M=[[S[0].x,S[0].y,1],[S[1].x,S[1].y,1],[S[2].x,S[2].y,1]];
 const ax=solve3(M,[D[0].x,D[1].x,D[2].x]),ay=solve3(M,[D[0].y,D[1].y,D[2].y]);
 if(!ax||!ay)return null;
 return[ax[0],ay[0],ax[1],ay[1],ax[2],ay[2]];
}
function simInv(M){const s2=M.a*M.a+M.b*M.b;const ia=M.a/s2,ib=-M.b/s2;return {a:ia,b:ib,tx:-(ia*M.tx-ib*M.ty),ty:-(ib*M.tx+ia*M.ty)}}
function simApp(M,p){return {x:M.a*p.x-M.b*p.y+M.tx,y:M.b*p.x+M.a*p.y+M.ty}}
function simDamp(M,k){const s=Math.hypot(M.a,M.b),th=Math.atan2(M.b,M.a);
 const s2=Math.min(1.06,Math.max(0.94,1+(s-1)*k));
 const th2=Math.min(0.14,Math.max(-0.14,th*k));
 const tx2=Math.min(14,Math.max(-14,M.tx*k)),ty2=Math.min(14,Math.max(-14,M.ty*k));
 return {a:s2*Math.cos(th2),b:s2*Math.sin(th2),tx:tx2,ty:ty2}}
function sim2d(src,dst){
 const n=src.length;let sxm=0,sym=0,dxm=0,dym=0;
 for(let i=0;i<n;i++){sxm+=src[i].x;sym+=src[i].y;dxm+=dst[i].x;dym+=dst[i].y}
 sxm/=n;sym/=n;dxm/=n;dym/=n;
 let sxx=0,sxy=0,syx=0,syy=0,sn=0;
 for(let i=0;i<n;i++){const ux=src[i].x-sxm,uy=src[i].y-sym,vx=dst[i].x-dxm,vy=dst[i].y-dym;sxx+=ux*vx;sxy+=ux*vy;syx+=uy*vx;syy+=uy*vy;sn+=ux*ux+uy*uy}
 const a=(sxx+syy)/(sn||1),b=(sxy-syx)/(sn||1);
 return{a,b,tx:dxm-(a*sxm-b*sym),ty:dym-(b*sxm+a*sym)};
}
async function motionPhoto(photoFile,videoFile,say){
 let fl=null;
 try{say(T('Loading the motion engine...','मोशन इंजन लोड हो रहा है…'));fl=await getFace()}catch(e){throw new Error('T17_LOAD')}
 let bmp=null;try{bmp=await createImageBitmap(photoFile)}catch(e){throw new Error('T17_IMG')}
 const pk=Math.min(1,640/Math.max(bmp.width,bmp.height));
 const PW=Math.max(64,Math.round(bmp.width*pk/2)*2),PH=Math.max(64,Math.round(bmp.height*pk/2)*2);
 const pcv=document.createElement('canvas');pcv.width=PW;pcv.height=PH;const pcx=pcv.getContext('2d');pcx.drawImage(bmp,0,0,PW,PH);
 say(T('Reading the face in the photo...','तस्वीर का चेहरा पढ़ रहे हैं…'));
 const rp=fl.detect(pcv);
 if(!rp.faceLandmarks||!rp.faceLandmarks.length)throw new Error('T17_NOFACE_PHOTO');
 const P0=rp.faceLandmarks[0].map(q=>({x:q.x*PW,y:q.y*PH}));
 const pts=FACE_IDX.map(i=>P0[i]);
 const tris=delaunay(pts);
 const anchors=FACE_ANCH.map(c=>FACE_IDX.indexOf(c)).filter(i=>i>=0);
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(videoFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T17_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:8,8);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const k=Math.min(1,512/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(64,Math.round(v.videoWidth*k/2)*2),H=Math.max(64,Math.round(v.videoHeight*k/2)*2);
 const sc=document.createElement('canvas');sc.width=W;sc.height=H;const sx=sc.getContext('2d');
 const seq=[];let last=null,det=0;const t0=Date.now();
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  sx.drawImage(v,0,0,W,H);
  let L=null;try{const res=fl.detect(sc);if(res.faceLandmarks&&res.faceLandmarks.length)L=res.faceLandmarks[0]}catch(e){}
  if(L){last=L.map(q=>({x:q.x*W,y:q.y*H}));det++}
  seq.push(last?last.map(p=>({x:p.x,y:p.y})):null);
  const el=(Date.now()-t0)/1000;say(T('Reading the movement, frame ','हरकत पढ़ रहे हैं, फ़्रेम ')+(i+1)+' / '+n+' ('+((i+1)/el).toFixed(1)+' '+T('frames/s','फ़्रेम/सेकंड')+')')}
 if(!det)throw new Error('T17_NOFACE_VID');
 say(T('Packing the video...','वीडियो बन रहा है…'));
 const oc=document.createElement('canvas');oc.width=PW;oc.height=PH;const ox=oc.getContext('2d');
 const stream=oc.captureStream(FPS);const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);const s0=performance.now();
 let prev=null,M0=null;
 for(let i=0;i<n;i++){
  ox.drawImage(pcv,0,0);
  const V=seq[i];
  if(V){
   if(!M0){const f=seq.find(s=>s);M0=sim2d(anchors.map(a=>f[FACE_IDX[a]]),anchors.map(a=>pts[a]))}
   let Vp=FACE_IDX.map(ii=>simApp(M0,V[ii]));
   const G=sim2d(anchors.map(a=>pts[a]),anchors.map(a=>Vp[a]));
   const Gi=simInv(G),Gd=simDamp(G,0.35);
   Vp=Vp.map(p=>simApp(Gd,simApp(Gi,p)));
   if(prev)Vp=Vp.map((p,j)=>({x:p.x*0.65+prev[j].x*0.35,y:p.y*0.65+prev[j].y*0.35}));
   prev=Vp;
   for(const t of tris){
    const S=[pts[t[0]],pts[t[1]],pts[t[2]]],D=[Vp[t[0]],Vp[t[1]],Vp[t[2]]];
    const sa=(S[1].x-S[0].x)*(S[2].y-S[0].y)-(S[2].x-S[0].x)*(S[1].y-S[0].y);
    const da=(D[1].x-D[0].x)*(D[2].y-D[0].y)-(D[2].x-D[0].x)*(D[1].y-D[0].y);
    if(sa*da<=0)continue;
    const m=triMat(S,D);if(!m)continue;
    const cx=(D[0].x+D[1].x+D[2].x)/3,cy=(D[0].y+D[1].y+D[2].y)/3;
    ox.save();ox.beginPath();
    ox.moveTo(cx+(D[0].x-cx)*1.01,cy+(D[0].y-cy)*1.01);ox.lineTo(cx+(D[1].x-cx)*1.01,cy+(D[1].y-cy)*1.01);ox.lineTo(cx+(D[2].x-cx)*1.01,cy+(D[2].y-cy)*1.01);ox.closePath();
    ox.clip();ox.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);ox.drawImage(pcv,0,0);ox.restore();
   }
  }
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T17_VID');return out}
function fitSim(A,B){const n=A.length;let mx1=0,my1=0,mx2=0,my2=0;for(let i=0;i<n;i++){mx1+=A[i].x;my1+=A[i].y;mx2+=B[i].x;my2+=B[i].y}mx1/=n;my1/=n;mx2/=n;my2/=n;let sxx=0,sxy=0,syx=0,syy=0,norm=0;for(let i=0;i<n;i++){const ax=A[i].x-mx1,ay=A[i].y-my1,bx=B[i].x-mx2,by=B[i].y-my2;sxx+=ax*bx;sxy+=ax*by;syx+=ay*bx;syy+=ay*by;norm+=ax*ax+ay*ay}const a=(sxx+syy)/(norm||1),b=(sxy-syx)/(norm||1);return{a,b,c:-b,d:a,e:mx2-(a*mx1-b*my1),f:my2-(b*mx1+a*my1)}}
function hullPts(pts){const s=[...pts].sort((a,b)=>a.x-b.x||a.y-b.y);const cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);const lo=[],up=[];for(const p of s){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=s.length-1;i>=0;i--){const p=s[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}lo.pop();up.pop();return lo.concat(up)}
async function swapFace(faceFile,targetFile,say){
 let fl=null;try{say(T('Loading the face engine...','चेहरा इंजन लोड हो रहा है…'));fl=await getFace()}catch(e){throw new Error('T62_LOAD')}
 let fbmp=null;try{fbmp=await createImageBitmap(faceFile)}catch(e){throw new Error('T62_IMG')}
 const fk=Math.min(1,640/Math.max(fbmp.width,fbmp.height));
 const FW=Math.max(64,Math.round(fbmp.width*fk/2)*2),FH=Math.max(64,Math.round(fbmp.height*fk/2)*2);
 const fc=document.createElement('canvas');fc.width=FW;fc.height=FH;const fx=fc.getContext('2d',{willReadFrequently:true});fx.drawImage(fbmp,0,0,FW,FH);
 say(T('Reading the face photo...','चेहरे वाली तस्वीर पढ़ रहे हैं…'));
 const rp=fl.detect(fc);
 if(!rp.faceLandmarks||!rp.faceLandmarks.length)throw new Error('T62_NOFACE_SRC');
 const SP=rp.faceLandmarks[0].map(q=>({x:q.x*FW,y:q.y*FH}));
 const spts=FACE_IDX.map(i=>SP[i]);
 const tris=delaunay(spts);
 let sx0=1e9,sy0=1e9,sx1=-1e9,sy1=-1e9;for(const p of spts){sx0=Math.min(sx0,p.x);sy0=Math.min(sy0,p.y);sx1=Math.max(sx1,p.x);sy1=Math.max(sy1,p.y)}
 const swx=Math.max(0,sx0|0),swy=Math.max(0,sy0|0),sww=Math.max(1,Math.min(FW-swx,Math.ceil(sx1-sx0))),swh=Math.max(1,Math.min(FH-swy,Math.ceil(sy1-sy0)));
 const sid=fx.getImageData(swx,swy,sww,swh).data;
 const inPoly=(x,y,pl)=>{let c=false;for(let i=0,j=pl.length-1;i<pl.length;j=i++){const xi=pl[i].x,yi=pl[i].y,xj=pl[j].x,yj=pl[j].y;if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c};
 const stat=(d,w,ox0,oy0,pl)=>{const m=[0,0,0],s=[0,0,0];let c=0;for(let i=0;i<d.length;i+=16){const px=ox0+(i/4)%w,py=oy0+((i/4)/w|0);if(pl&&!inPoly(px,py,pl))continue;for(let k=0;k<3;k++)m[k]+=d[i+k];c++}c=c||1;for(let k=0;k<3;k++)m[k]/=c;for(let i=0;i<d.length;i+=16){const px=ox0+(i/4)%w,py=oy0+((i/4)/w|0);if(pl&&!inPoly(px,py,pl))continue;for(let k=0;k<3;k++)s[k]+=(d[i+k]-m[k])*(d[i+k]-m[k])}for(let k=0;k<3;k++)s[k]=Math.sqrt(s[k]/c)||1;return{m,s}};
 const srcStat=stat(sid,sww,swx,swy,hullPts(spts));
 const paint=(ox,W,H,TL)=>{
  const tpts=FACE_IDX.map(i=>TL[i]);
  const ANC=[33,263,1,61,291,152,10];
  const sim=fitSim(ANC.map(i=>SP[i]),ANC.map(i=>TL[i]));
  const ap=p=>({x:sim.a*p.x+sim.c*p.y+sim.e,y:sim.b*p.x+sim.d*p.y+sim.f});
  const sp2=spts.map(ap);
  const ac=document.createElement('canvas');ac.width=W;ac.height=H;const ax=ac.getContext('2d');
  ax.setTransform(sim.a,sim.b,sim.c,sim.d,sim.e,sim.f);ax.drawImage(fc,0,0);
  const tris2=delaunay(sp2);
  const lc=document.createElement('canvas');lc.width=W;lc.height=H;const lx=lc.getContext('2d');
  for(const t of tris2){
   const S=[sp2[t[0]],sp2[t[1]],sp2[t[2]]],D=[tpts[t[0]],tpts[t[1]],tpts[t[2]]];
   const sa=(S[1].x-S[0].x)*(S[2].y-S[0].y)-(S[2].x-S[0].x)*(S[1].y-S[0].y);
   const da=(D[1].x-D[0].x)*(D[2].y-D[0].y)-(D[2].x-D[0].x)*(D[1].y-D[0].y);
   if(sa*da<=0)continue;
   const m=triMat(S,D);if(!m)continue;
   const cx=(D[0].x+D[1].x+D[2].x)/3,cy=(D[0].y+D[1].y+D[2].y)/3;
   lx.save();lx.beginPath();
   lx.moveTo(cx+(D[0].x-cx)*1.02,cy+(D[0].y-cy)*1.02);lx.lineTo(cx+(D[1].x-cx)*1.02,cy+(D[1].y-cy)*1.02);lx.lineTo(cx+(D[2].x-cx)*1.02,cy+(D[2].y-cy)*1.02);lx.closePath();
   lx.clip();lx.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);lx.drawImage(ac,0,0);lx.restore();
  }
  const hp0=hullPts(tpts);let hcx=0,hcy=0;for(const p of hp0){hcx+=p.x;hcy+=p.y}hcx/=hp0.length;hcy/=hp0.length;
  const hp=hp0.map(p=>({x:hcx+(p.x-hcx)*0.95,y:hcy+(p.y-hcy)*0.95}));
  let tx0=1e9,ty0=1e9,tx1=-1e9,ty1=-1e9;for(const p of tpts){tx0=Math.min(tx0,p.x);ty0=Math.min(ty0,p.y);tx1=Math.max(tx1,p.x);ty1=Math.max(ty1,p.y)}
  tx0=Math.max(0,tx0);ty0=Math.max(0,ty0);tx1=Math.min(W,tx1);ty1=Math.min(H,ty1);
  const bxx=Math.max(0,tx0|0),bxy=Math.max(0,ty0|0),bxw=Math.max(1,Math.min(W-bxx,Math.ceil(tx1-tx0))),bxh=Math.max(1,Math.min(H-bxy,Math.ceil(ty1-ty0)));
  try{const tid=ox.getImageData(bxx,bxy,bxw,bxh).data;const tStat=stat(tid,bxw,bxx,bxy,hp);
   const ld=lx.getImageData(bxx,bxy,bxw,bxh),dd=ld.data;
   for(let i=0;i<dd.length;i+=4){if(!dd[i+3])continue;for(let k=0;k<3;k++){const val=(dd[i+k]-srcStat.m[k])*(tStat.s[k]/srcStat.s[k])+tStat.m[k];dd[i+k]=val<0?0:val>255?255:val}}
   lx.putImageData(ld,bxx,bxy)}catch(e){}
  const mc=document.createElement('canvas');mc.width=W;mc.height=H;const mx2=mc.getContext('2d');
  mx2.fillStyle='#fff';mx2.beginPath();mx2.moveTo(hp[0].x,hp[0].y);for(let i=1;i<hp.length;i++)mx2.lineTo(hp[i].x,hp[i].y);mx2.closePath();mx2.fill();
  const m2=document.createElement('canvas');m2.width=W;m2.height=H;const m2x=m2.getContext('2d');
  m2x.filter='blur('+Math.min(12,Math.max(8,Math.round(W/100)))+'px)';m2x.drawImage(mc,0,0);m2x.filter='none';
  lx.globalCompositeOperation='destination-in';lx.drawImage(m2,0,0);lx.globalCompositeOperation='source-over';
  ox.drawImage(lc,0,0);
 };
 if(/^image\//.test(targetFile.type)){
  let tbmp;try{tbmp=await createImageBitmap(targetFile)}catch(e){throw new Error('T62_TGT')}
  const k=Math.min(1,1024/Math.max(tbmp.width,tbmp.height));
  const W=Math.max(64,Math.round(tbmp.width*k/2)*2),H=Math.max(64,Math.round(tbmp.height*k/2)*2);
  const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d',{willReadFrequently:true});
  ox.drawImage(tbmp,0,0,W,H);
  say(T('Reading the face in the target photo...','टारगेट तस्वीर का चेहरा पढ़ रहे हैं…'));
  const res=fl.detect(oc);
  if(!res.faceLandmarks||!res.faceLandmarks.length)throw new Error('T62_NOFACE_TGT');
  say(T('Swapping the face...','फ़ेस स्वैप हो रहा है…'));
  paint(ox,W,H,res.faceLandmarks[0].map(q=>({x:q.x*W,y:q.y*H})));
  const blob=await new Promise(r=>oc.toBlob(r,'image/png'));
  if(!blob)throw new Error('T62_TGT');
  return {blob,kind:'img'}
 }
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(targetFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T62_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:10,10);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const k=Math.min(1,512/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(64,Math.round(v.videoWidth*k/2)*2),H=Math.max(64,Math.round(v.videoHeight*k/2)*2);
 const sc=document.createElement('canvas');sc.width=W;sc.height=H;const sx=sc.getContext('2d');
 const seq=[];let last=null,det=0;const t0=Date.now();
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  sx.drawImage(v,0,0,W,H);
  let L=null;try{const res=fl.detect(sc);if(res.faceLandmarks&&res.faceLandmarks.length)L=res.faceLandmarks[0]}catch(e){}
  if(L){last=L.map(q=>({x:q.x*W,y:q.y*H}));det++}
  seq.push(last?last.map(p=>({x:p.x,y:p.y})):null);
  const el=(Date.now()-t0)/1000;say(T('Reading the face, frame ','चेहरा पढ़ रहे हैं, फ़्रेम ')+(i+1)+' / '+n+' ('+((i+1)/el).toFixed(1)+' '+T('frames/s','फ़्रेम/सेकंड')+')')}
 if(!det)throw new Error('T62_NOFACE_TGT');
 say(T('Packing the video...','वीडियो बन रहा है…'));
 const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d',{willReadFrequently:true});
 const stream=oc.captureStream(FPS);
 let tracks=[...stream.getVideoTracks()];
 try{const vs=v.captureStream();const at=vs.getAudioTracks();if(at.length)tracks=tracks.concat(at)}catch(e){}
 const combined=new MediaStream(tracks);
 const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(combined,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);
 try{await v.play()}catch(e){throw new Error('T62_VID')}
 const s0=performance.now();let prev=null;
 for(let i=0;i<n;i++){
  const tnow=Math.min(i/FPS,Math.max(0,dur-0.05));
  if(Math.abs(v.currentTime-tnow)>0.35){v.currentTime=tnow;await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)})}
  ox.drawImage(v,0,0,W,H);
  let V=seq[i];
  if(V){
   if(prev)V=V.map((p,j)=>({x:p.x*0.65+prev[j].x*0.35,y:p.y*0.65+prev[j].y*0.35}));
   prev=V;
   paint(ox,W,H,V);
  }
  say(T('Swapping the face… ','फ़ेस स्वैप हो रहा है… ')+(i+1)+' / '+n);
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 v.pause();rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T62_VID');return {blob:out,kind:'vid'}}
function mkJ(L,keep){const mid=(a,b)=>({x:(L[a].x+L[b].x)/2,y:(L[a].y+L[b].y)/2});const k=i=>!keep||keep[i];const all=L.slice();if(k(11)&&k(12)){all.push(mid(11,12));if(k(23)&&k(24)){all.push(mid(23,24));all.push({x:(all[33].x+all[34].x)/2,y:(all[33].y+all[34].y)/2});all.push(mid(11,23));all.push(mid(12,24))}if(k(0))all.push({x:L[0].x+(L[0].x-all[33].x)*0.9,y:L[0].y+(L[0].y-all[33].y)*0.9})}return keep?all.filter((p,i)=>i>=33||keep[i]):all}
async function wanAnim(charFile,targetFile,tok,say){
 const base='https://hugging-apps-wan2-2-animate.hf.space';
 const AH=tok?{Authorization:'Bearer '+tok}:{};
 const shrink=async f=>{const b=await createImageBitmap(f);const k=Math.min(1,640/Math.max(b.width,b.height));const W=Math.max(64,Math.round(b.width*k/2)*2),Hh=Math.max(64,Math.round(b.height*k/2)*2);const c=document.createElement('canvas');c.width=W;c.height=Hh;c.getContext('2d').drawImage(b,0,0,W,Hh);return new Promise(r=>c.toBlob(r,'image/jpeg',0.92))};
 if(!/^video\//.test(targetFile.type))throw new Error('T63_TGT');
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(targetFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T63_TGT'))});
 const secs=Math.max(1,Math.min(5,Math.round(v.duration||2)));
 const port=(v.videoHeight||0)>=(v.videoWidth||0);const HH=port?640:384,WW=port?384:640;
 const up=async(bl,nm,ty)=>{const fd=new FormData();fd.append('files',new File([bl],nm,{type:ty}));const r=await fetch(base+'/gradio_api/upload?upload_id='+Math.random().toString(36).slice(2),{method:'POST',headers:AH,body:fd});if(!r.ok)throw new Error('T63_NET');const j=await r.json();if(!j||!j[0])throw new Error('T63_NET');return j[0]};
 say(T('Sending files to the free AI server...','फ़्री AI सर्वर पर फ़ाइलें जा रही हैं…'));
 const pb=await shrink(charFile);
 const pp=await up(pb,'character.jpg','image/jpeg');
 const vp=await up(targetFile,'drive.mp4',targetFile.type||'video/mp4');
 const FD=(p,nm,mt)=>({path:p,url:base+'/gradio_api/file='+p,orig_name:nm,mime_type:mt,meta:{_type:'gradio.FileData'}});
 say(T('In the free AI queue - real AI takes a few minutes...','फ़्री AI कतार में - असली AI को कुछ मिनट लगते हैं…'));
 const cr=await fetch(base+'/gradio_api/call/animate',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},AH),body:JSON.stringify({data:[FD(pp,'character.jpg','image/jpeg'),FD(vp,'drive.mp4','video/mp4'),'a person',secs,HH,WW,6,42,'人物动作的参考视频']})});
 if(!cr.ok)throw new Error('T63_NET');
 const ev=(await cr.json()).event_id;if(!ev)throw new Error('T63_NET');
 const ctl=new AbortController();const t0=Date.now();const to=setTimeout(()=>ctl.abort(),480000);
 let tx='';try{const rr=await fetch(base+'/gradio_api/call/animate/'+ev,{headers:AH,signal:ctl.signal});const rd=rr.body.getReader();const dec=new TextDecoder();
  while(true){const g=await rd.read();if(g.done)break;tx+=dec.decode(g.value,{stream:true});if(/event: (complete|error|close)/.test(tx))break;say(T('In the free AI queue... ','फ़्री AI कतार में… ')+Math.round((Date.now()-t0)/1000)+'s')}
 }catch(e){}clearTimeout(to);
 let url=null;for(const line of tx.split('\n')){if(line.indexOf('data:')===0){try{const d=JSON.parse(line.slice(5));const v0=Array.isArray(d)?d[0]:null;const u=v0&&((v0.video&&v0.video.url)||v0.url);if(u)url=u}catch(e){}}}
 if(!url){if(/exceeded|quota|token|Unauthorized|401/i.test(tx))throw new Error('T63_TOKEN');throw new Error('T63_BUSY')}
 const ir=await fetch(url,{headers:AH});if(!ir.ok)throw new Error('T63_NET');
 return {blob:await ir.blob(),kind:'mp4'}
}
async function swapChar(charFile,targetFile,say){
 let pl=null;try{say(T('Loading the body engine...','बदन इंजन लोड हो रहा है…'));pl=await getPose()}catch(e){throw new Error('T63_LOAD')}
 let seg=null;try{seg=await getSeg()}catch(e){throw new Error('T63_LOAD')}
 let cbmp=null;try{cbmp=await createImageBitmap(charFile)}catch(e){throw new Error('T63_IMG')}
 const ck=Math.min(1,768/Math.max(cbmp.width,cbmp.height));
 const CW=Math.max(64,Math.round(cbmp.width*ck/2)*2),CH=Math.max(64,Math.round(cbmp.height*ck/2)*2);
 const cc=document.createElement('canvas');cc.width=CW;cc.height=CH;const cx=cc.getContext('2d',{willReadFrequently:true});cx.drawImage(cbmp,0,0,CW,CH);
 say(T('Reading the character photo...','कैरेक्टर की तस्वीर पढ़ रहे हैं…'));
 let rp;try{rp=pl.detect(cc)}catch(e){throw new Error('T63_RUN')}
 if(!rp.landmarks||!rp.landmarks.length)throw new Error('T63_NOPOSE_SRC');
 const sraw=rp.landmarks[0];
 const skeep=sraw.map(q=>(q.visibility==null?1:q.visibility)>0.4);
 const _ssp=sraw.map(q=>({x:q.x*CW,y:q.y*CH}));const SJF=mkJ(_ssp);const SJ=mkJ(_ssp,skeep);
 let sres;try{sres=seg.segment(cc)}catch(e){throw new Error('T63_RUN')}
 const scms=sres.confidenceMasks||[];const scm=scms.length>1?scms[1]:scms[0];
 if(!scm)throw new Error('T63_RUN');
 const smask=new Float32Array(scm.getAsFloat32Array());scms.forEach(m=>m.close&&m.close());
 const sid=cx.getImageData(0,0,CW,CH);const sd=sid.data;
 for(let i=0;i<smask.length;i++)sd[i*4+3]=smask[i]>0.45?255:0;
 cx.putImageData(sid,0,0);
 const inPoly=(x,y,pl2)=>{let c=false;for(let i=0,j=pl2.length-1;i<pl2.length;j=i++){const xi=pl2[i].x,yi=pl2[i].y,xj=pl2[j].x,yj=pl2[j].y;if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c};
 const stat=(d,w,ox0,oy0,pl2)=>{const m=[0,0,0],s=[0,0,0];let c=0;for(let i=0;i<d.length;i+=16){const px=ox0+(i/4)%w,py=oy0+((i/4)/w|0);if(pl2&&!inPoly(px,py,pl2))continue;if(!d[i+3])continue;for(let k=0;k<3;k++)m[k]+=d[i+k];c++}c=c||1;for(let k=0;k<3;k++)m[k]/=c;for(let i=0;i<d.length;i+=16){const px=ox0+(i/4)%w,py=oy0+((i/4)/w|0);if(pl2&&!inPoly(px,py,pl2))continue;if(!d[i+3])continue;for(let k=0;k<3;k++)s[k]+=(d[i+k]-m[k])*(d[i+k]-m[k])}for(let k=0;k<3;k++)s[k]=Math.sqrt(s[k]/c)||1;return{m,s}};
 const srcStat=stat(sid.data,CW,0,0,hullPts(SJ));
 const paint=(ox,W,H,TRAW,tkeep)=>{
  const ck2=skeep.map((k2,i)=>k2&&(tkeep?tkeep[i]:true));
  if(!(ck2[11]&&ck2[12]&&ck2[23]&&ck2[24])){if(window.__RKDBG)console.log('RK63 skip: shoulders/hips not clear');return false}
  const SJp=mkJ(_ssp,ck2),TJ=mkJ(TRAW,ck2);
  if(SJp.length<12){if(window.__RKDBG)console.log('RK63 skip: few joints '+SJp.length);return false}
  const sim=fitSim(SJp,TJ);
  const _sc=Math.hypot(sim.a,sim.b);if(window.__RKDBG)console.log('RK63 paint sc='+_sc.toFixed(2)+' j='+SJp.length);
  if(_sc>6||_sc<0.05)return false;
  const ap=p=>({x:sim.a*p.x+sim.c*p.y+sim.e,y:sim.b*p.x+sim.d*p.y+sim.f});
  const sp2=SJp.map(ap);
  const ac=document.createElement('canvas');ac.width=W;ac.height=H;const ax=ac.getContext('2d');
  ax.setTransform(sim.a,sim.b,sim.c,sim.d,sim.e,sim.f);ax.drawImage(cc,0,0);
  const _ids=[...Array(33).keys()].filter(i=>ck2[i]);for(let i=33;_ids.length<SJp.length;i++)_ids.push(i);const _TORS=new Set([11,12,23,24,33,34,35,36,37]);const tris2=delaunay(sp2);
  const lc=document.createElement('canvas');lc.width=W;lc.height=H;const lx=lc.getContext('2d');
  for(const t of tris2){
   const S=[sp2[t[0]],sp2[t[1]],sp2[t[2]]],D=[TJ[t[0]],TJ[t[1]],TJ[t[2]]];
   const sa=(S[1].x-S[0].x)*(S[2].y-S[0].y)-(S[2].x-S[0].x)*(S[1].y-S[0].y);
   const da=(D[1].x-D[0].x)*(D[2].y-D[0].y)-(D[2].x-D[0].x)*(D[1].y-D[0].y);
   if(sa*da<=0)continue;
   let m=triMat(S,D);if(!m)continue;
   const a00=m[0]*m[0]+m[1]*m[1],a01=m[0]*m[2]+m[1]*m[3],a11=m[2]*m[2]+m[3]*m[3];
   const tr2=a00+a11,dt2=a00*a11-a01*a01,dc2=Math.sqrt(Math.max(0,tr2*tr2/4-dt2));
   const sv1=Math.sqrt(Math.max(1e-9,tr2/2+dc2)),sv2=Math.sqrt(Math.max(1e-9,tr2/2-dc2));
   const _tor=[t[0],t[1],t[2]].every(v=>_TORS.has(_ids[v]));if((_tor?(sv1/sv2>4.5||sv1>5):(sv1/sv2>3.0||sv1>3.5))){const fs=fitSim(S,D);if(fs){const _ss=Math.hypot(fs.a,fs.b);if(_ss>0.3&&_ss<3)m=[fs.a,fs.b,fs.c,fs.d,fs.e,fs.f]}}
   const ccx=(D[0].x+D[1].x+D[2].x)/3,ccy=(D[0].y+D[1].y+D[2].y)/3;
   lx.save();lx.beginPath();
   lx.moveTo(ccx+(D[0].x-ccx)*1.02,ccy+(D[0].y-ccy)*1.02);lx.lineTo(ccx+(D[1].x-ccx)*1.02,ccy+(D[1].y-ccy)*1.02);lx.lineTo(ccx+(D[2].x-ccx)*1.02,ccy+(D[2].y-ccy)*1.02);lx.closePath();
   lx.clip();lx.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);lx.drawImage(ac,0,0);lx.restore();
  }
  const hp0=hullPts(TJ);let hcx=0,hcy=0;for(const p of hp0){hcx+=p.x;hcy+=p.y}hcx/=hp0.length;hcy/=hp0.length;
  const hp=hp0.map(p=>({x:hcx+(p.x-hcx)*0.95,y:hcy+(p.y-hcy)*0.95}));
  let tx0=1e9,ty0=1e9,tx1=-1e9,ty1=-1e9;for(const p of TJ){tx0=Math.min(tx0,p.x);ty0=Math.min(ty0,p.y);tx1=Math.max(tx1,p.x);ty1=Math.max(ty1,p.y)}
  tx0=Math.max(0,tx0);ty0=Math.max(0,ty0);tx1=Math.min(W,tx1);ty1=Math.min(H,ty1);
  const bxx=Math.max(0,tx0|0),bxy=Math.max(0,ty0|0),bxw=Math.max(1,Math.min(W-bxx,Math.ceil(tx1-tx0))),bxh=Math.max(1,Math.min(H-bxy,Math.ceil(ty1-ty0)));
  try{const tid=ox.getImageData(bxx,bxy,bxw,bxh).data;const tStat=stat(tid,bxw,bxx,bxy,hp);
   const ld=lx.getImageData(bxx,bxy,bxw,bxh),dd=ld.data;
   const gg=[],sh=[];for(let k=0;k<3;k++){gg[k]=Math.min(1.18,Math.max(0.85,tStat.s[k]/srcStat.s[k]));sh[k]=Math.min(35,Math.max(-35,(tStat.m[k]-srcStat.m[k]*gg[k])*0.45))}
   for(let i=0;i<dd.length;i+=4){if(!dd[i+3])continue;for(let k=0;k<3;k++){const val=dd[i+k]*gg[k]+srcStat.m[k]*(1-gg[k])+sh[k];dd[i+k]=val<0?0:val>255?255:val}}
   lx.putImageData(ld,bxx,bxy)}catch(e){}
  const mc=document.createElement('canvas');mc.width=W;mc.height=H;const mx2=mc.getContext('2d');
  mx2.fillStyle='#fff';mx2.beginPath();mx2.moveTo(hp[0].x,hp[0].y);for(let i=1;i<hp.length;i++)mx2.lineTo(hp[i].x,hp[i].y);mx2.closePath();mx2.fill();
  const m2=document.createElement('canvas');m2.width=W;m2.height=H;const m2x=m2.getContext('2d');
  m2x.filter='blur('+Math.min(12,Math.max(8,Math.round(W/100)))+'px)';m2x.drawImage(mc,0,0);m2x.filter='none';
  lx.globalCompositeOperation='destination-in';lx.drawImage(m2,0,0);lx.globalCompositeOperation='source-over';
  ox.drawImage(lc,0,0);
  return true
 };
 if(/^image\//.test(targetFile.type)){
  let tbmp;try{tbmp=await createImageBitmap(targetFile)}catch(e){throw new Error('T63_TGT')}
  const k=Math.min(1,1024/Math.max(tbmp.width,tbmp.height));
  const W=Math.max(64,Math.round(tbmp.width*k/2)*2),H=Math.max(64,Math.round(tbmp.height*k/2)*2);
  const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d',{willReadFrequently:true});
  ox.drawImage(tbmp,0,0,W,H);
  say(T('Reading the person in the target photo...','टारगेट तस्वीर के इंसान को पढ़ रहे हैं…'));
  const res=pl.detect(oc);
  if(!res.landmarks||!res.landmarks.length)throw new Error('T63_NOPOSE_TGT');
  say(T('Swapping the character...','कैरेक्टर स्वैप हो रहा है…'));
  const traw=res.landmarks[0];const tkeep=traw.map(q=>(q.visibility==null?1:q.visibility)>0.35);
  if(!paint(ox,W,H,traw.map(q=>({x:q.x*W,y:q.y*H})),tkeep))throw new Error('T63_POSE_WEAK');
  const blob=await new Promise(r=>oc.toBlob(r,'image/png'));
  if(!blob)throw new Error('T63_TGT');
  return {blob,kind:'img'}
 }
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(targetFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T63_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:8,8);const FPS=12;const n=Math.max(1,Math.floor(dur*FPS));
 const k=Math.min(1,512/Math.max(v.videoWidth,v.videoHeight));const W=Math.max(64,Math.round(v.videoWidth*k/2)*2),H=Math.max(64,Math.round(v.videoHeight*k/2)*2);
 const scv=document.createElement('canvas');scv.width=W;scv.height=H;const sx=scv.getContext('2d');
 const seq=[];let last=null,det=0;const t0=Date.now();
 for(let i=0;i<n;i++){
  v.currentTime=Math.min(i/FPS,Math.max(0,(v.duration||0)-0.05));
  await new Promise(r=>{v.onseeked=r;setTimeout(r,2500)});
  sx.drawImage(v,0,0,W,H);
  let L=null;try{const res=pl.detect(scv);if(res.landmarks&&res.landmarks.length)L=res.landmarks[0]}catch(e){}
  if(L){const kp=L.map(q=>(q.visibility==null?1:q.visibility)>0.35);last=L.map(q=>({x:q.x*W,y:q.y*H}));last._keep=kp;det++}
  seq.push(last?Object.assign(last.map(p=>({x:p.x,y:p.y})),{_keep:last._keep}):null);
  const el=(Date.now()-t0)/1000;say(T('Reading the person, frame ','इंसान पढ़ रहे हैं, फ़्रेम ')+(i+1)+' / '+n+' ('+((i+1)/el).toFixed(1)+' '+T('frames/s','फ़्रेम/सेकंड')+')')}
 if(!det)throw new Error('T63_NOPOSE_TGT');
 say(T('Packing the video...','वीडियो बन रहा है…'));
 const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d',{willReadFrequently:true});
 const stream=oc.captureStream(FPS);
 let tracks=[...stream.getVideoTracks()];
 try{const vs=v.captureStream();const at=vs.getAudioTracks();if(at.length)tracks=tracks.concat(at)}catch(e){}
 const combined=new MediaStream(tracks);
 const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(combined,{mimeType:mt,videoBitsPerSecond:2500000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);
 try{await v.play()}catch(e){throw new Error('T63_VID')}
 const s0=performance.now();let prev=null;
 for(let i=0;i<n;i++){
  const tnow=Math.min(i/FPS,Math.max(0,dur-0.05));
  if(Math.abs(v.currentTime-tnow)>0.35){v.currentTime=tnow;await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)})}
  ox.drawImage(v,0,0,W,H);
  let V=seq[i];
  if(V){
   if(prev){const mx=(V[11].x+V[12].x)/2,my=(V[11].y+V[12].y)/2,hx=(V[23].x+V[24].x)/2,hy=(V[23].y+V[24].y)/2;const tl=Math.hypot(mx-hx,my-hy)||W/4,maxD=tl*0.22;
    V=Object.assign(V.map((p,j)=>{const dx=p.x-prev[j].x,dy=p.y-prev[j].y;const d=Math.hypot(dx,dy);const an=0.35+0.45*Math.min(1,d/maxD);let nx=prev[j].x*(1-an)+p.x*an,ny=prev[j].y*(1-an)+p.y*an;const d2x=nx-prev[j].x,d2y=ny-prev[j].y,d2=Math.hypot(d2x,d2y);if(d2>maxD){nx=prev[j].x+d2x/d2*maxD;ny=prev[j].y+d2y/d2*maxD}return{x:nx,y:ny}}),{_keep:V._keep})}
   prev=V;
   paint(ox,W,H,V,V._keep);
  }
  say(T('Swapping the character… ','कैरेक्टर स्वैप हो रहा है… ')+(i+1)+' / '+n);
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait))}
 v.pause();rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T63_VID');return {blob:out,kind:'vid'}}
async function vton(personFile,garmentFile,desc,say){
 const base='https://yisol-idm-vton.hf.space';
 const shrink=async f=>{const b=await createImageBitmap(f);const k=Math.min(1,768/Math.max(b.width,b.height));const W=Math.max(64,Math.round(b.width*k/2)*2),H=Math.max(64,Math.round(b.height*k/2)*2);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(b,0,0,W,H);return new Promise(r=>c.toBlob(r,'image/jpeg',0.92))};
 const up=async(bl,nm)=>{const fd=new FormData();fd.append('files',new File([bl],nm,{type:'image/jpeg'}));const r=await fetch(base+'/upload?upload_id='+Math.random().toString(36).slice(2),{method:'POST',body:fd});if(!r.ok)throw new Error('T64_NET');const j=await r.json();if(!j||!j[0])throw new Error('T64_NET');return j[0]};
 say(T('Sending photos to the free AI try-on server...','फ़्री AI ट्राय-ऑन सर्वर पर तस्वीरें जा रही हैं…'));
 const pb=await shrink(personFile),gb=await shrink(garmentFile);
 const pp=await up(pb,'person.jpg'),gp=await up(gb,'garment.jpg');
 const FD=(p)=>({path:p,meta:{_type:'gradio.FileData'}});
 const sh=Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
 say(T('Waiting in the free AI queue (1-3 min)...','फ़्री AI कतार में इंतज़ार (1-3 मिनट)…'));
 const cr=await fetch(base+'/queue/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[{background:FD(pp),layers:[],composite:null},FD(gp),desc||'kurta',true,true,30,42],fn_index:2,session_hash:sh})});
 if(!cr.ok)throw new Error('T64_NET');
 const ev=(await cr.json()).event_id;if(!ev)throw new Error('T64_NET');
 const ctl=new AbortController();const t0=Date.now();const to=setTimeout(()=>ctl.abort(),300000);
 let tx='';try{const rr=await fetch(base+'/queue/data?session_hash='+sh,{signal:ctl.signal});const rd=rr.body.getReader();const dec=new TextDecoder();
  while(true){const g=await rd.read();if(g.done)break;tx+=dec.decode(g.value,{stream:true});if(/process_completed|process_error|close_stream/.test(tx))break;say(T('Waiting in the free AI queue... ','फ़्री AI कतार में इंतज़ार… ')+Math.round((Date.now()-t0)/1000)+'s')}
 }catch(e){}clearTimeout(to);
 let out=null,err='';for(const line of tx.split('\n')){if(line.indexOf('data:')!==0)continue;try{const d=JSON.parse(line.slice(5));if(d.msg=='process_completed'&&d.output){if(d.output.data&&d.output.data[0])out=d.output.data[0];else err=String(d.output.error||'')}}catch(e){}}
 if(!out){if(/exceeded|quota|token/i.test(err)||/exceeded|quota/i.test(tx))throw new Error('T64_TOKEN');throw new Error('T64_BUSY')}
 const u=out.url||(out.path?base+'/file='+out.path:null);if(!u)throw new Error('T64_BUSY');
 const ir=await fetch(u);if(!ir.ok)throw new Error('T64_NET');
 return {blob:await ir.blob(),kind:'img'}
}
const LIP_UP=[13,0,37,39,40,185,267,269,270,409,82,81,80,191,312,311,310,415];
const LIP_DN=[14,17,84,181,91,87,178,95,88,314,405,321,375,317,402,318,324];
const LIP_JAW=[152,136,172,361,397,400,377,176,148,149,379,378,365];
const LIP_CAV=[78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191];
async function lipPuppet(photoFile,audioFile,say){
 let fl=null;
 try{say(T('Loading the voice engine...','आवाज़ इंजन लोड हो रहा है…'));fl=await getFace()}catch(e){throw new Error('T18_LOAD')}
 let bmp=null;try{bmp=await createImageBitmap(photoFile)}catch(e){throw new Error('T18_IMG')}
 const pk=Math.min(1,512/Math.max(bmp.width,bmp.height));
 const PW=Math.max(64,Math.round(bmp.width*pk/2)*2),PH=Math.max(64,Math.round(bmp.height*pk/2)*2);
 const pcv=document.createElement('canvas');pcv.width=PW;pcv.height=PH;const pcx=pcv.getContext('2d');pcx.drawImage(bmp,0,0,PW,PH);
 say(T('Reading the face in the photo...','तस्वीर का चेहरा पढ़ रहे हैं…'));
 const rp=fl.detect(pcv);
 if(!rp.faceLandmarks||!rp.faceLandmarks.length)throw new Error('T18_NOFACE');
 const P0=rp.faceLandmarks[0].map(q=>({x:q.x*PW,y:q.y*PH}));
 const pts=FACE_IDX.map(i=>P0[i]);
 const tris=delaunay(pts);
 let AC=window.AudioContext||window.webkitAudioContext;
 const actx=new AC();
 let buf=null;try{buf=await actx.decodeAudioData(await audioFile.arrayBuffer())}catch(e){throw new Error('T18_AUDIO')}
 const dur=Math.min(buf.duration,15),FPS=12,n=Math.max(1,Math.round(dur*FPS));
 say(T('Listening to the voice...','आवाज़ सुन रहे हैं…'));
 const ch0=buf.getChannelData(0),sr=buf.sampleRate;
 const raw=[];
 for(let i=0;i<n;i++){const a=Math.max(0,Math.floor((i/FPS-0.045)*sr)),b=Math.min(ch0.length,Math.floor((i/FPS+0.045)*sr));let s=0,c=0;for(let j=a;j<b;j+=2){s+=ch0[j]*ch0[j];c++}raw.push(c?Math.sqrt(s/c):0)}
 const sorted=[...raw].sort((x,y)=>x-y);const p95=sorted[Math.min(sorted.length-1,Math.floor(sorted.length*0.95))]||1e-6;
 let open=[];let prev=0;
 for(let i=0;i<n;i++){let o=raw[i]<p95*0.18?0:Math.min(1,raw[i]/(p95*0.85));o=Math.pow(o,0.8);const k=o>prev?0.55:0.78;prev=o*(1-k)+prev*k;open.push(prev)}
 const fh=Math.max(30,Math.hypot(P0[10].x-P0[152].x,P0[10].y-P0[152].y));
 const oc=document.createElement('canvas');oc.width=PW;oc.height=PH;const ox=oc.getContext('2d');
 const vstream=oc.captureStream(FPS);
 const dest=actx.createMediaStreamDestination();
 const src=actx.createBufferSource();src.buffer=buf;src.connect(dest);
 const combined=new MediaStream([...vstream.getVideoTracks(),...dest.stream.getAudioTracks()]);
 const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(combined,{mimeType:mt,videoBitsPerSecond:2500000});const chs=[];rec.ondataavailable=e=>{if(e.data.size)chs.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);
 rec.start(250);src.start(0,0,dur+0.05);const s0=performance.now();
 for(let i=0;i<n;i++){
  ox.drawImage(pcv,0,0);
  const o=open[i];const dy=o*fh*0.085;
  if(o>0.18){
   const cav=LIP_CAV.map(ii=>({x:P0[ii].x,y:P0[ii].y+(LIP_DN.indexOf(ii)>=0?dy:(LIP_UP.indexOf(ii)>=0?-dy*0.35:0))}));
   ox.save();ox.beginPath();ox.moveTo(cav[0].x,cav[0].y);for(let j=1;j<cav.length;j++)ox.lineTo(cav[j].x,cav[j].y);ox.closePath();ox.fillStyle='rgba(32,8,8,0.92)';ox.fill();ox.restore();
  }
  const T_=pts.map((p,jj)=>{const mi=FACE_IDX[jj];let x=p.x,y=p.y;
   if(LIP_DN.indexOf(mi)>=0)y+=dy;else if(LIP_UP.indexOf(mi)>=0)y-=dy*0.35;else if(LIP_JAW.indexOf(mi)>=0)y+=dy*0.45;
   return {x,y}});
  for(const tr of tris){
   const S=[pts[tr[0]],pts[tr[1]],pts[tr[2]]],D=[T_[tr[0]],T_[tr[1]],T_[tr[2]]];
   const sa=(S[1].x-S[0].x)*(S[2].y-S[0].y)-(S[2].x-S[0].x)*(S[1].y-S[0].y);
   const da=(D[1].x-D[0].x)*(D[2].y-D[0].y)-(D[2].x-D[0].x)*(D[1].y-D[0].y);
   if(sa*da<=0)continue;
   const m=triMat(S,D);if(!m)continue;
   const cx=(D[0].x+D[1].x+D[2].x)/3,cy=(D[0].y+D[1].y+D[2].y)/3;
   ox.save();ox.beginPath();
   ox.moveTo(cx+(D[0].x-cx)*1.01,cy+(D[0].y-cy)*1.01);ox.lineTo(cx+(D[1].x-cx)*1.01,cy+(D[1].y-cy)*1.01);ox.lineTo(cx+(D[2].x-cx)*1.01,cy+(D[2].y-cy)*1.01);ox.closePath();
   ox.clip();ox.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);ox.drawImage(pcv,0,0);ox.restore();
  }
  say(T('The photo is speaking… ','फ़ोटो बोल रही है… ')+(i+1)+' / '+n);
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
 }
 try{src.stop()}catch(e){}
 rec.stop();await stp;actx.close().catch(()=>{});
 const out=new Blob(chs,{type:'video/webm'});if(!out.size)throw new Error('T18_VID');return out}
async function lipAI(photoFile,audioFile,token,say){
 const H='https://fffiloni-latentsync.hf.space';
 const hd={'Authorization':'Bearer '+token};
 const dur=Math.min(await new Promise((res,rej)=>{const a=document.createElement('audio');a.preload='metadata';a.onloadedmetadata=()=>res(isFinite(a.duration)&&a.duration>0?a.duration:10);a.onerror=()=>rej(new Error('T18_AUDIO'));a.src=URL.createObjectURL(audioFile)}),20);
 say(T('Preparing the photo clip...','फ़ोटो क्लिप तैयार हो रही है…'));
 const bmp=await createImageBitmap(photoFile).catch(()=>{throw new Error('T18_IMG')});
 const pk=Math.min(1,512/Math.max(bmp.width,bmp.height));
 const PW=Math.max(64,Math.round(bmp.width*pk/2)*2),PH=Math.max(64,Math.round(bmp.height*pk/2)*2);
 const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;const cx=cv.getContext('2d');cx.drawImage(bmp,0,0,PW,PH);
 const FPS=12;const stream=cv.captureStream(FPS);
 const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:1200000});const chs=[];rec.ondataavailable=e=>{if(e.data.size)chs.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);
 const frames=Math.max(1,Math.round(dur*FPS));const s0=performance.now();
 for(let i=0;i<frames;i++){cx.drawImage(bmp,0,0,PW,PH);const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));if(i%24===0)say(T('Preparing the photo clip… ','फ़ोटो क्लिप बन रही है… ')+Math.round(i/FPS)+' / '+Math.round(dur)+' s')}
 rec.stop();await stp;
 const vBlob=new Blob(chs,{type:'video/webm'});if(!vBlob.size)throw new Error('T18_VID');
 say(T('Uploading to the free AI server...','फ्री AI सर्वर पर अपलोड हो रहा है…'));
 const up=async(f,name)=>{const fd=new FormData();fd.append('files',new Blob([f],{type:f.type}),name);const r=await fetch(H+'/gradio_api/upload',{method:'POST',headers:hd,body:fd});if(!r.ok)throw new Error('T18_DOWN');const j=await r.json();return j[0]};
 const vp=await up(vBlob,'photo.webm');const ap=await up(audioFile,audioFile.name||'voice.audio');
 say(T('Lining up on the free AI server...','फ्री AI सर्वर की कतार में…'));
 const jr=await fetch(H+'/gradio_api/call/generate_lip_sync_video',{method:'POST',headers:{...hd,'Content-Type':'application/json'},body:JSON.stringify({data:[{path:vp,meta:{_type:'gradio.FileData'}},{path:ap,orig_name:audioFile.name||'voice',meta:{_type:'gradio.FileData'}}]})});
 if(!jr.ok)throw new Error('T18_DOWN');
 const ev=(await jr.json()).event_id;if(!ev)throw new Error('T18_DOWN');
 const res=await fetch(H+'/gradio_api/call/generate_lip_sync_video/'+ev,{headers:hd});if(!res.ok||!res.body)throw new Error('T18_DOWN');
 const rd=res.body.getReader();const dc=new TextDecoder();let bb='';const t0=Date.now();
 for(;;){const q=await rd.read();if(q.done)break;bb+=dc.decode(q.value,{stream:true});
  for(;;){const i=bb.indexOf('\n\n');if(i<0)break;const m=bb.slice(0,i);bb=bb.slice(i+2);
   if(m.indexOf('data:')!==0)continue;let o;try{o=JSON.parse(m.slice(5))}catch(e){continue}
   const el=Math.round((Date.now()-t0)/1000);
   if(o.msg==='estimation')say(T('In the free queue… ','फ्री कतार में… ')+el+' s');
   else if(o.msg==='process_starts'||o.msg==='process_generating')say(T('AI is syncing the lips… ','AI लिप-सिंक कर रहा है… ')+el+' s');
   else if(o.msg==='process_completed'){
    if(!o.success){const em=String(o.output&&o.output.error||'');throw new Error(/quota|ZeroGPU|token|auth/i.test(em)?'T18_QUOTA':'T18_FAIL')}
    const d=o.output&&o.output.data&&o.output.data[0];const vd=d&&(d.video||d);const u=vd&&(vd.url||(vd.path&&H+'/file='+vd.path));
    if(!u)throw new Error('T18_FAIL');
    const fr=await fetch(u,{headers:hd});if(!fr.ok)throw new Error('T18_FAIL');
    return await fr.blob()}}}
 throw new Error('T18_DOWN')}
async function upscaleVideo(videoFile,strength,say){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(videoFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T19_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:10,10);
 const FPS=24;const n=Math.max(1,Math.floor(dur*FPS));
 const SW=v.videoWidth,SH=v.videoHeight;if(!SW||!SH)throw new Error('T19_VID');
 const k=Math.min(2,1280/SW,720/SH);
 const W=Math.round(SW*k/2)*2,H=Math.round(SH*k/2)*2;
 const kSharp=strength==='soft'?0.25:strength==='strong'?0.55:0.4;
 const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d');
 const bc=document.createElement('canvas');bc.width=Math.max(2,W>>2);bc.height=Math.max(2,H>>2);const bx=bc.getContext('2d');
 const dc=document.createElement('canvas');dc.width=W;dc.height=H;const dx=dc.getContext('2d');
 const sc=document.createElement('canvas');sc.width=SW;sc.height=SH;const sx=sc.getContext('2d');
 const stream=oc.captureStream(FPS);
 let tracks=[...stream.getVideoTracks()];
 try{const vs=v.captureStream();const at=vs.getAudioTracks();if(at.length)tracks=tracks.concat(at)}catch(e){}
 const combined=new MediaStream(tracks);
 const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(combined,{mimeType:mt,videoBitsPerSecond:4000000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);
 try{await v.play()}catch(e){throw new Error('T19_VID')}
 const s0=performance.now();
 for(let i=0;i<n;i++){
  const tnow=Math.min(i/FPS,Math.max(0,dur-0.05));
  if(Math.abs(v.currentTime-tnow)>0.35){v.currentTime=tnow;await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)})}
  sx.drawImage(v,0,0,SW,SH);
  ox.filter='contrast(1.05) saturate(1.07)';ox.drawImage(sc,0,0,W,H);ox.filter='none';
  bx.drawImage(oc,0,0,bc.width,bc.height);
  dx.filter='blur(0px)';dx.drawImage(bc,0,0,W,H);dx.filter='none';
  dx.globalCompositeOperation='difference';dx.drawImage(oc,0,0);dx.globalCompositeOperation='source-over';
  ox.save();ox.globalAlpha=kSharp;ox.globalCompositeOperation='lighter';ox.drawImage(dc,0,0);ox.restore();
  say(T('Cleaning the video… ','वीडियो साफ़ हो रहा है… ')+(i+1)+' / '+n);
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
 }
 v.pause();rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T19_VID');return out}
async function styleVideo(videoFile,style,say){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(videoFile);
 await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('T20_VID'))});
 const dur=Math.min(isFinite(v.duration)&&v.duration>0?v.duration:10,10);
 const FPS=24;const n=Math.max(1,Math.floor(dur*FPS));
 const SW=v.videoWidth,SH=v.videoHeight;if(!SW||!SH)throw new Error('T20_VID');
 const k=Math.min(1,1280/SW,720/SH);
 const W=Math.round(SW*k/2)*2,H=Math.round(SH*k/2)*2;
 const LB=style==='cinematic'?Math.round(H*0.11):0;
 const oc=document.createElement('canvas');oc.width=W;oc.height=H;const ox=oc.getContext('2d');
 const hc=document.createElement('canvas');hc.width=W;hc.height=H;const hx=hc.getContext('2d');
 const pc=document.createElement('canvas');const px=pc.getContext('2d');
 let nz=null;if(style==='retro'){nz=document.createElement('canvas');nz.width=128;nz.height=128;const nx=nz.getContext('2d');const id=nx.createImageData(128,128);for(let i=0;i<id.data.length;i+=4){const g=Math.random()*255|0;id.data[i]=g;id.data[i+1]=g;id.data[i+2]=g;id.data[i+3]=24}nx.putImageData(id,0,0)}
 const FILT={cinematic:'contrast(1.12) saturate(1.18) brightness(0.98) sepia(0.28) hue-rotate(-8deg)',devotional:'sepia(0.42) saturate(1.45) brightness(1.08) contrast(0.96) hue-rotate(-14deg)',funny:'saturate(1.9) contrast(1.16) brightness(1.05) hue-rotate(10deg)',news:'saturate(0.88) contrast(1.1) brightness(1.03) hue-rotate(14deg)',bw:'grayscale(1) contrast(1.15)',retro:'saturate(0.72) contrast(0.94) brightness(1.06) sepia(0.18)',painting:'saturate(1.35) contrast(0.9) brightness(1.07)',neon:'saturate(1.6) contrast(1.22) hue-rotate(185deg) brightness(0.98)'};
 const stream=oc.captureStream(FPS);
 let tracks=[...stream.getVideoTracks()];
 try{const vs=v.captureStream();const at=vs.getAudioTracks();if(at.length)tracks=tracks.concat(at)}catch(e){}
 const combined=new MediaStream(tracks);
 const mt=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
 const rec=new MediaRecorder(combined,{mimeType:mt,videoBitsPerSecond:4000000});const ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
 const stp=new Promise(r=>rec.onstop=r);rec.start(250);
 try{await v.play()}catch(e){throw new Error('T20_VID')}
 const s0=performance.now();
 for(let i=0;i<n;i++){
  const tnow=Math.min(i/FPS,Math.max(0,dur-0.05));
  if(Math.abs(v.currentTime-tnow)>0.35){v.currentTime=tnow;await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)})}
  if(style==='pixel'){
   pc.width=Math.max(8,Math.round(W/14));pc.height=Math.max(8,Math.round(H/14));px.drawImage(v,0,0,pc.width,pc.height);
   ox.imageSmoothingEnabled=false;ox.drawImage(pc,0,0,W,H);ox.imageSmoothingEnabled=true;
   hx.drawImage(oc,0,0);ox.filter='contrast(1.1) saturate(1.25)';ox.drawImage(hc,0,0);ox.filter='none';
  }else if(style==='sketch'){
   ox.filter='grayscale(1) contrast(1.2)';ox.drawImage(v,0,0,W,H);ox.filter='none';
   hx.filter='blur(2px)';hx.drawImage(oc,0,0);hx.filter='none';
   hx.globalCompositeOperation='difference';hx.drawImage(oc,0,0);hx.globalCompositeOperation='source-over';
   ox.filter='invert(1) grayscale(1)';ox.drawImage(hc,0,0);ox.filter='none';
   ox.globalCompositeOperation='multiply';ox.drawImage(oc,0,0);ox.drawImage(oc,0,0);ox.globalCompositeOperation='source-over';
  }else{
   ox.filter=FILT[style]||'none';ox.drawImage(v,0,0,W,H);ox.filter='none';
   if(style==='painting'){pc.width=Math.max(8,W>>2);pc.height=Math.max(8,H>>2);px.drawImage(oc,0,0,pc.width,pc.height);ox.save();ox.globalAlpha=0.5;ox.drawImage(pc,0,0,W,H);ox.restore()}
   if(style==='devotional'||style==='neon'){hx.filter='blur(8px)';hx.drawImage(oc,0,0);hx.filter='none';ox.save();ox.globalAlpha=0.35;ox.globalCompositeOperation='lighter';ox.drawImage(hc,0,0);ox.restore()}
   if(style==='retro'&&nz){const offx=(Math.random()*128)|0,offy=(Math.random()*128)|0;for(let y=-offy;y<H;y+=128)for(let x=-offx;x<W;x+=128)ox.drawImage(nz,x,y);ox.fillStyle='rgba(0,0,0,0.18)';for(let y=0;y<H;y+=3)ox.fillRect(0,y,W,1);ox.fillStyle='rgba(255,180,60,0.9)';ox.font='bold '+Math.round(H*0.05)+'px monospace';ox.fillText('PLAY ▶',Math.round(W*0.04),Math.round(H*0.09))}
   if(style==='news'){const bh=Math.round(H*0.14);ox.fillStyle='rgba(178,20,28,0.92)';ox.fillRect(0,H-bh,W,bh);ox.fillStyle='rgba(255,255,255,0.96)';ox.font='bold '+Math.round(bh*0.42)+'px sans-serif';ox.fillText(T('BREAKING NEWS','ताज़ा ख़बर'),Math.round(W*0.04),H-Math.round(bh*0.34))}
   if(LB){ox.fillStyle='#000';ox.fillRect(0,0,W,LB);ox.fillRect(0,H-LB,W,LB)}
  }
  say(T('Applying style… ','स्टाइल लग रहा है… ')+(i+1)+' / '+n);
  const wait=s0+(i+1)*1000/FPS-performance.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
 }
 v.pause();rec.stop();await stp;
 const out=new Blob(ch,{type:'video/webm'});if(!out.size)throw new Error('T20_VID');return out}
async function cfImage(prompt,ratio){let r;try{r=await fetch('https://rk-studio-ai.pasiramesh4987-1cc.workers.dev',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'image',prompt:String(prompt).slice(0,1400)})})}catch(e){throw new Error('IMG_NET')}
let j=null;try{j=await r.json()}catch(e){}
if(!r.ok||!j||!j.image){const m=String(j&&j.error||'');if(r.status===429||/limit|quota|neuron|capacity/i.test(m))throw new Error('IMG_LIMIT');throw new Error(m||'IMG_NET')}
const bin=atob(j.image),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
const bmp=await createImageBitmap(new Blob([u],{type:'image/jpeg'}));const W=bmp.width,H=bmp.height;let cw=W,ch=H;
if(ratio==='9:16'){cw=Math.round(H*9/16)}else{ch=Math.round(W*9/16)}
const c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(bmp,(W-cw)/2,(H-ch)/2,cw,ch,0,0,cw,ch);
return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('IMG_NET')),'image/jpeg',0.92))}
function fileB64(f){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1024/Math.max(im.width,im.height));const w=Math.max(64,Math.round(im.width*k)),h=Math.max(64,Math.round(im.height*k));const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);res(c.toDataURL('image/jpeg',0.88).split(',')[1])};im.onerror=()=>rej(new Error('IMG_FAIL'));im.src=URL.createObjectURL(f)})}
async function cfEdit(prompt,b64img){let r;try{r=await fetch('https://rk-studio-ai.pasiramesh4987-1cc.workers.dev',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'edit',prompt:String(prompt).slice(0,1400),image:b64img})})}catch(e){throw new Error('IMG_NET')}
let j=null;try{j=await r.json()}catch(e){}
if(!r.ok||!j||!j.image){const m=String(j&&j.error||'');if(r.status===429||/limit|quota|neuron|capacity/i.test(m))throw new Error('IMG_LIMIT');throw new Error(m||'IMG_NET')}
const bin=atob(j.image),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
return new Blob([u],{type:'image/jpeg'})}
async function hfAnime(file,style,say){
  const H='https://spiderreddy-videotoanime.hf.space';
  if(file.size>40e6)throw new Error('BIG');
  say(T('Uploading…','अपलोड हो रहा है…'));
  const fd=new FormData();fd.append('files',file,file.name||'v.mp4');
  const ur=await fetch(H+'/upload',{method:'POST',body:fd});if(!ur.ok)throw new Error('HFA_DOWN');
  const up=await ur.json();
  const sh='s'+Math.random().toString(36).slice(2,12);
  const jr=await fetch(H+'/queue/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[{path:up[0],orig_name:file.name||'v.mp4',meta:{_type:'gradio.FileData'}},style,'No'],fn_index:0,session_hash:sh})});
  if(!jr.ok)throw new Error('HFA_DOWN');
  const res=await fetch(H+'/queue/data?session_hash='+sh);const rd=res.body.getReader();const dc=new TextDecoder();let buf='';const t0=Date.now();let last=T('Waiting in the free queue… ','फ्री कतार में इंतज़ार… ');
  for(;;){const q=await rd.read();if(q.done)break;buf+=dc.decode(q.value);
    for(;;){const i=buf.indexOf('\n\n');if(i<0)break;const m=buf.slice(0,i);buf=buf.slice(i+2);let o;try{o=JSON.parse(m.slice(6))}catch(e){continue}
      const el=Math.round((Date.now()-t0)/1000);
      if(o.msg==='process_starts')last=T('Started on the free server… ','फ्री सर्वर पर शुरू हुआ… ');
      else if(o.msg==='process_generating'||o.msg==='progress')last=T('Converting on the free server… ','फ्री सर्वर पर बदल रहा है… ');
      if(o.msg==='process_completed'){if(!o.success)throw new Error('HFA_FAIL');const d=o.output&&o.output.data&&o.output.data[0];const v=d&&(d.video||d);const u=v&&(v.url||(v.path&&H+'/file='+v.path));if(!u)throw new Error('HFA_FAIL');const fr=await fetch(u);if(!fr.ok)throw new Error('HFA_FAIL');return await fr.blob()}
      say(last+el+' s')}}
  throw new Error('HFA_FAIL')}
function igSave(){try{db.put('settings',{k:'igimg:'+(S.iPid||'draft'),v:S.ig.map(g=>({prompt:g.prompt,blob:g.blob||null}))})}catch(e){}}
function igGrid(){return (S.ig||[]).map((g,i)=>{if(!g.blob)return '';if(!g.url)g.url=URL.createObjectURL(g.blob);return `<div class="mt"><span class="lim">${T('Scene ','सीन ')}${i+1}</span><img src="${g.url}" style="width:100%;border-radius:12px;display:block"><button class="btn sec mt" data-act="igdl" data-i="${i}">⬇ ${T('Download','डाउनलोड')}</button></div>`}).join('')}
function keepIg(){document.querySelectorAll('[data-ig]').forEach(t=>{if(S.ig&&S.ig[+t.dataset.ig]&&S.ig[+t.dataset.ig].prompt!==t.value){S.ig[+t.dataset.ig].prompt=t.value;S.ig[+t.dataset.ig].blob=null;S.ig[+t.dataset.ig].url=null}});if($('isty'))S.iSty=$('isty').value;if($('icc'))S.iChar=$('icc').value;if($('iprov'))S.iProv=$('iprov').value;if($('hit')&&$('hit').value)S.hfTok=$('hit').value;if($('ir'))S.iRatio=$('ir').value;if($('ip'))S.iPid=$('ip').value}
function keepScript(){if($('st'))S.sText=$('st').value;if($('sp'))S.sPid=$('sp').value;document.querySelectorAll('[data-sc]').forEach(t=>{if(S.scenes&&S.scenes[+t.dataset.sc])S.scenes[+t.dataset.sc].text=t.value});document.querySelectorAll('[data-sl]').forEach(t=>{if(S.scenes&&S.scenes[+t.dataset.sl])S.scenes[+t.dataset.sl].location=t.value});document.querySelectorAll('[data-ss]').forEach(t=>{if(S.scenes&&S.scenes[+t.dataset.ss])S.scenes[+t.dataset.ss].shoot=t.value})}
function dl(name,text,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
async function go(p,scr){S.page=p;S.openId=null;await load();draw();history_push();if(scr){const e=document.getElementById(scr);if(e)e.scrollIntoView({block:'start'})}}
function history_push(){try{location.hash=S.page}catch(e){}}
const A={
 async vload(){const id=$('vp').value;S.vPid=id;S.vRatio=$('vr').value;const p=id?projects.find(x=>x.id==id):null;const sc=(p?p.scenes:S.scenes)||[];if(!sc.length){toast(T('No scenes yet. Make scenes on the Script screen first','अभी सीन नहीं हैं। पहले स्क्रिप्ट स्क्रीन पर सीन बनाइए'));return}S.vsc=sc.map(c=>({text:c.text}));S.vimgs={};S.vurl=null;draw()},
 fcprompts(){const sc=S.scenes||[];if(!sc.length){toast(T('No scenes yet. Make scenes on the Script screen first','अभी सीन नहीं हैं। पहले स्क्रिप्ट स्क्रीन पर सीन बनाइए'));return}S.fcp=sc.map((c,i)=>`${i+1}. 8-second cinematic clip. ${c.text} Natural ambient sound and soft music.`).join('\n\n');draw()},
 async fccopy(){const t=($('fcp')||{}).value||'';try{await navigator.clipboard.writeText(t);toast(T('Copied','कॉपी हो गया'))}catch(e){toast(T('Could not copy. Select the text and copy it.','कॉपी नहीं हुआ। टेक्स्ट चुनकर कॉपी करें।'))}},
 fcup(el){S.fcp=($('fcp')||{}).value||S.fcp;const i=+el.dataset.i,a=S.fcf;if(i>0){[a[i-1],a[i]]=[a[i],a[i-1]]}draw()},
 fcdel(el){S.fcp=($('fcp')||{}).value||S.fcp;S.fcf.splice(+el.dataset.i,1);draw()},
 async hfmake(){const pr=$('hfprog');const prompt=$('hfp').value.trim();if(!prompt){toast(T('Describe the motion first','पहले बताइए क्या हिले'));return}
  const sec=+$('hfs').value,tok=$('hft').value.trim();S.hftok=tok;pr.textContent=T('Connecting…','जुड़ रहा है…');
  try{const r=await hfClip({prompt,image:S.hff||null,seconds:sec,token:tok||undefined,onStatus:s=>{pr.textContent=T('Working… ','चल रहा है… ')+s}});S.hfurl=r.url;await db.log('hf-clip-made',null,(S.hff?'img2vid ':'txt2vid ')+sec+'s');await load();draw();toast(T('Clip ready','क्लिप तैयार'))}
  catch(e){const m=String(e&&e.message||e);if(/quota/i.test(m))pr.textContent=T('Free limit reached for now. Try again later, or paste your own free Hugging Face token above.','फ्री सीमा अभी खत्म। बाद में फिर कोशिश करें, या ऊपर अपना फ्री Hugging Face टोकन डालें।');else pr.textContent=T('Could not make the clip: ','क्लिप नहीं बनी: ')+m.slice(0,200)}},
 async ivmake(){const fs=S.ivf||[];if(!fs.length)return;if(!window.MediaRecorder){toast(T('This browser cannot record video','यह ब्राउज़र वीडियो रिकॉर्ड नहीं कर सकता'));return}
  const sec=+$('ivs').value,ratio=$('ivr').value,txt=$('ivt').value.trim();const pr=$('ivprog');const im={};fs.forEach((f,i)=>im[i]=f);
  try{const r=await makeVideo(fs.map(()=>({text:txt,sec})),{ratio,images:im,caption:txt?'bottom':'off',onProgress:x=>{if(pr)pr.textContent=T('Making video… ','वीडियो बन रहा है… ')+Math.round(x*100)+'%'}});S.vurl=URL.createObjectURL(r.blob);S.vext=r.ext;S.vwho='iv';await db.log('photo-video-made',null,r.seconds.toFixed(0)+'s '+r.width+'x'+r.height);await load();draw();toast(T('Video ready','वीडियो तैयार'))}catch(e){toast(T('Could not make video: ','वीडियो नहीं बना: ')+e.message)}},
 async mkvid(){if(!S.vsc||!S.vsc.length)return;if(!window.MediaRecorder){toast(T('This browser cannot record video','यह ब्राउज़र वीडियो रिकॉर्ड नहीं कर सकता'));return}
  S.vRatio=$('vr').value;const pr=$('vprog');const L0=+$('vlen').value;let usc=S.vsc;let note='';if(L0){if(L0<=60)S.vRatio='9:16';const base=S.vsc.map(c=>sceneSeconds(c.text));let sum=base.reduce((a,b)=>a+b,0);let n=base.length;if(sum>L0*1.4){let acc=0;n=0;while(n<base.length&&acc+base[n]<=L0*1.15){acc+=base[n];n++}n=Math.max(1,n);sum=base.slice(0,n).reduce((a,b)=>a+b,0)}const f=L0/sum;usc=S.vsc.slice(0,n).map((c,i)=>({...c,sec:base[i]*f}));note=T('Video of '+L0+' s: used '+n+' of '+S.vsc.length+' scenes','वीडियो '+L0+' सेकंड: '+S.vsc.length+' में से '+n+' सीन लिए')}if(note)toast(note);try{const r=await makeVideo(usc,{ratio:S.vRatio,images:S.vimgs||{},caption:$('vcap').value,onProgress:x=>{if(pr)pr.textContent=T('Making video… ','वीडियो बन रहा है… ')+Math.round(x*100)+'%'}});S.vurl=URL.createObjectURL(r.blob);S.vext=r.ext;S.vwho='tv';await db.log('video-made',S.vPid||null,r.seconds.toFixed(0)+'s '+r.width+'x'+r.height);await load();draw();toast(T('Video ready','वीडियो तैयार'))}catch(e){toast(T('Could not make video: ','वीडियो नहीं बना: ')+e.message)}},
async i10make(){if(S.i10busy){toast(T('Already working','काम चल रहा है'));return}keepIg();const p=($('i10p')||{value:''}).value.trim();if(!p){toast(T('Describe the image first','पहले इमेज का वर्णन लिखें'));return}
  const st=m=>{const e=$('i10st');if(e)e.textContent=m};const f=$('i10f')&&$('i10f').files[0];const ratio=S.iRatio||'16:9';const prov=S.iProv||'cf';
  S.i10busy=true;try{let blob;
   if(f){if(prov==='cf'){st(T('Editing your photo…','आपकी फ़ोटो बदल रहे हैं…'));blob=await cfEdit(p,await fileB64(f))}else{const src=await refB64(f);blob=await hordeImage(p,ratio,s=>st(T('Editing your photo, free queue (s / estimate) ','आपकी फ़ोटो बदल रहे हैं, मुफ़्त कतार (सेकंड / अनुमान) ')+s),src)}}
   else if(prov==='pol'){st(T('Making image…','इमेज बन रही है…'));blob=await pollImage(p,ratio,Date.now()%100000,s=>st(T('Free limit, waiting ','फ्री सीमा, इंतज़ार ')+s+' s'))}
   else if(prov==='horde'){blob=await hordeImage(p,ratio,s=>st(T('Free queue (s / estimate) ','मुफ़्त कतार में इंतज़ार (सेकंड / अनुमान) ')+s))}
   else if(prov==='cf'){st(T('Making image…','इमेज बन रही है…'));blob=await cfImage(p,ratio)}
   else{st(T('Making image…','इमेज बन रही है…'));blob=await hfImage({prompt:p,ratio,token:S.hfTok,seed:1})}
   S.i10={blob,url:URL.createObjectURL(blob)};const r=$('i10res');if(r)r.innerHTML=`<img src="${S.i10.url}" style="width:100%;border-radius:12px;display:block;margin-top:8px"><button class="btn sec mt" data-act="i10dl">⬇ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))
  }catch(e){const m=String(e&&e.message||e);S.igErr=m;st(m==='IMG_LIMIT'?T('Free image limit reached. Try again in a few minutes.','इमेज की फ्री सीमा अभी खत्म। कुछ मिनट बाद फिर कोशिश करें।'):(/quota|limit|gpu/i.test(m)?T('Hugging Face free daily limit is over. Try tomorrow, add a free HF token in the card below, or choose Pollinations (small logo).','Hugging Face की आज की फ्री सीमा अभी खत्म। कल फिर करें, नीचे वाले कार्ड में अपना फ्री HF टोकन डालें, या Pollinations चुनें (छोटा लोगो आएगा)।'):T('Image was not made. Try again.','यह इमेज नहीं बनी। फिर कोशिश करें।')))}
  finally{S.i10busy=false}},
 i10dl(){if(!S.i10)return;const a=document.createElement('a');a.href=S.i10.url;a.download='rk_image.jpg';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async i11all(){keepIg();const n=((S.iPid?((projects.find(p=>p.id==S.iPid)||{scenes:[]}).scenes):S.scenes)||[]).length;if(!n){toast(T('Make scenes on the Script screen first, then tap this.','पहले स्क्रिप्ट स्क्रीन पर सीन बनाओ, फिर यह दबाओ।'));return}await A.igload();await A.igmake()},
async cgmake(){if(S.cgBusy){toast(T('Already working','काम चल रहा है'));return}keepIg();const d=($('cgd')||{value:''}).value.trim();if(!d){toast(T('Describe the character first','पहले कैरेक्टर का वर्णन लिखें'));return}
  const st=m=>{const e=$('cgst');if(e)e.textContent=m};const p='character portrait, full body, standing, plain simple background, '+d;const ratio='9:16';const prov=S.iProv||'cf';
  S.cgBusy=true;try{let blob;
   if(prov==='pol'){st(T('Making image…','इमेज बन रही है…'));blob=await pollImage(p,ratio,Date.now()%100000,s=>st(T('Free limit, waiting ','फ्री सीमा, इंतज़ार ')+s+' s'))}
   else if(prov==='horde'){blob=await hordeImage(p,ratio,s=>st(T('Free queue (s / estimate) ','मुफ़्त कतार में इंतज़ार (सेकंड / अनुमान) ')+s))}
   else if(prov==='cf'){st(T('Making image…','इमेज बन रही है…'));blob=await cfImage(p,ratio)}
   else{st(T('Making image…','इमेज बन रही है…'));blob=await hfImage({prompt:p,ratio,token:S.hfTok,seed:1})}
   S.cg={blob,url:URL.createObjectURL(blob)};const r=$('cgres');if(r)r.innerHTML=`<img src="${S.cg.url}" style="width:100%;max-width:260px;border-radius:12px;display:block;margin-top:8px">`;st(T('Done. Tap Save to keep it.','पूरा। रखने के लिए सेव दबाओ।'))
  }catch(e){const m=String(e&&e.message||e);S.igErr=m;st(m==='IMG_LIMIT'?T('Free image limit reached. Try again in a few minutes.','इमेज की फ्री सीमा अभी खत्म। कुछ मिनट बाद फिर कोशिश करें।'):(/quota|limit|gpu/i.test(m)?T('Hugging Face free daily limit is over. Try tomorrow, add a free HF token above, or choose Pollinations (small logo).','Hugging Face की आज की फ्री सीमा अभी खत्म। कल फिर करें, ऊपर अपना फ्री HF टोकन डालें, या Pollinations चुनें (छोटा लोगो आएगा)।'):T('Image was not made. Try again.','यह इमेज नहीं बनी। फिर कोशिश करें।')))}
  finally{S.cgBusy=false}},
 async cgsave(){if(!S.cg||!S.cg.blob){toast(T('Make the character image first','पहले कैरेक्टर की इमेज बनाओ'));return}const name=($('cgn')||{value:''}).value.trim()||T('Character','कैरेक्टर');await db.put('characters',{id:db.uid(),name,desc:($('cgd')||{value:''}).value,image:S.cg.blob,created:Date.now(),made:true});await db.log('character',null,name);S.cg=null;await load();draw();toast(T('Character saved','कैरेक्टर सेव हुआ')+': '+name)},
 async icopy(){keepIg();const ch=(S.iChar&&chars.find(c=>c.id==S.iChar))||null;const list=((S.iPid?((projects.find(p=>p.id==S.iPid)||{scenes:[]}).scenes):S.scenes)||[]);if(!list.length){toast(T('Make scenes first','पहले सीन बनाओ'));return}const t=list.map((s,i)=>'Scene '+(i+1)+': '+(ch&&ch.desc?ch.desc+', ':'')+s.text+(s.location?', location: '+s.location:'')+(s.shoot?', shot: '+s.shoot:'')).join('\n\n');try{await navigator.clipboard.writeText(t);toast(T('Copied','कॉपी हो गया'))}catch(e){dl('flow-prompts.txt',t,'text/plain');toast(T('Saved as a file','फ़ाइल में सेव हुआ'))}},
async cvmake(){if(S.cvBusy){toast(T('Already working','काम चल रहा है'));return}const f=$('cvf')&&$('cvf').files[0];if(!f){toast(T('Choose a video first','पहले वीडियो चुनें'));return}
  const st=m=>{const e=$('cvst');if(e)e.textContent=m};const lvl=$('cvs')?$('cvs').value:'mid';S.cvBusy=true;
  try{st(T('Converting… keep this screen open','बदल रहे हैं… यह स्क्रीन खुली रखें'));const mode=$('cvm')?$('cvm').value:'basic';const blob=mode==='ondev'?await ondeviceVideo(f,$('cvo').value,st):mode==='ai'?await hfAnime(f,$('cvy').value,st):await cartoonVideo(f,lvl,s=>st(T('Converting (seconds) ','बदल रहे हैं (सेकंड) ')+s));
   S.cv={blob,url:URL.createObjectURL(blob)};const r=$('cvres');if(r)r.innerHTML=`<video src="${S.cv.url}" controls playsinline style="width:100%;border-radius:12px;display:block;margin-top:8px"></video><button class="btn sec mt" data-act="cvdl">⬇ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){const hm=String(e&&e.message||e);if(hm==='BIG'||hm.slice(0,3)==='HFA'||hm.slice(0,3)==='ODV'){st(hm.slice(0,3)==='ODV'?T('On-device AI could not run here (model download or browser support). Try the basic filter.','इस डिवाइस पर ऑन-डिवाइस AI नहीं चल सका (मॉडल डाउनलोड या ब्राउज़र सपोर्ट)। सादा फ़िल्टर आज़माएँ।'):hm==='BIG'?T('Video is too big for the free AI server (max 40 MB, use a short clip).','वीडियो फ्री AI सर्वर के लिए बहुत बड़ा है (40 MB तक, छोटी क्लिप लें)।'):T('The free AI server is busy or down right now. Try the basic filter, or try again later.','फ्री AI सर्वर अभी व्यस्त या बंद है। सादा फ़िल्टर आज़माएँ या बाद में फिर कोशिश करें।'))}else st(T('Could not convert this video. Try a shorter MP4 or WebM.','यह वीडियो नहीं बदल सका। छोटी MP4 या WebM वीडियो आज़माएँ।'))}finally{S.cvBusy=false}},
 cvdl(){if(!S.cv)return;const a=document.createElement('a');a.href=S.cv.url;a.download=(S.cv.blob.type||'').includes('mp4')?'rk_cartoon.mp4':'rk_cartoon.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},

async t15make(){if(S.t15busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t15f')&&$('t15f').files[0];if(!f){toast(T('Choose a video first','पहले वीडियो चुनें'));return}
  const st=m=>{const e=$('t15st');if(e)e.textContent=m};const mode=$('t15m')?$('t15m').value:'depth';S.t15busy=true;
  try{const blob=mode==='ai'?await ai3dVideo(f,st):await depthVideo(f,st);
   S.t15={blob,url:URL.createObjectURL(blob)};const r=$('t15res');if(r)r.innerHTML=`<video src="${S.t15.url}" controls playsinline style="width:100%;border-radius:12px;display:block;margin-top:8px"></video><button class="btn sec mt" data-act="t15dl">⬇ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){const hm=String(e&&e.message||e);st(hm==='T15_LOAD'?T('The depth model could not load (internet or browser support). Try again.','डेप्थ मॉडल लोड नहीं हो सका (इंटरनेट या ब्राउज़र सपोर्ट)। फिर कोशिश करें।'):hm==='IMG_LIMIT'?T('The free AI limit for today is over. Try tomorrow, or use the fast on-device mode.','आज की फ़्री AI सीमा खत्म। कल फिर करें, या फ़ास्ट ऑन-डिवाइस मोड चुनें।'):hm==='IMG_NET'?T('AI service not reachable. Check internet.','AI सेवा नहीं मिली। इंटरनेट जांचें।'):T('Could not convert this video. Try a shorter MP4 or WebM.','यह वीडियो नहीं बदल सका। छोटी MP4 या WebM वीडियो आज़माएँ।'))}
  finally{S.t15busy=false}},
 t15dl(){if(!S.t15)return;const a=document.createElement('a');a.href=S.t15.url;a.download='rk_3d.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},

 async t16make(){if(S.t16busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t16f')&&$('t16f').files[0];if(!f){toast(T('Choose a video first','पहले वीडियो चुनें'));return}
  const st=m=>{const e=$('t16st');if(e)e.textContent=m};const mode=$('t16m')?$('t16m').value:'blur';const color=$('t16c')?$('t16c').value:'#1a2b4a';const im=$('t16i')&&$('t16i').files[0]||null;
  if(mode==='img'&&!im){toast(T('Choose a background photo first','पहले बैकग्राउंड की तस्वीर चुनें'));return}
  S.t16busy=true;
  try{const blob=await bgVideo(f,mode,color,im,st);
   S.t16={blob,url:URL.createObjectURL(blob)};const r=$('t16res');if(r)r.innerHTML=`<video src="${S.t16.url}" controls playsinline style="width:100%;border-radius:12px"></video><button class="btn sec mt" data-act="t16dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){const hm=String(e&&e.message||e);st(hm==='T16_LOAD'?T('The person-finder model could not load (internet or browser support). Please try again.','इंसान-पहचान मॉडल लोड नहीं हुआ (इंटरनेट या ब्राउज़र सपोर्ट)। फिर कोशिश करें।'):hm==='T16_VID'?T('This video could not be read. Try another video.','यह वीडियो नहीं खुल पाया। कोई और वीडियो आज़माएँ।'):hm==='T16_IMG'?T('That photo could not be read. Try another photo.','वह तस्वीर नहीं खुल पाई। कोई और तस्वीर आज़माएँ।'):T('Something went wrong. Please try again.','कुछ गड़बड़ हुई। फिर कोशिश करें।'))}
  finally{S.t16busy=false}},
 t16dl(){if(!S.t16)return;const a=document.createElement('a');a.href=S.t16.url;a.download='rk_bg.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},

 async t17make(){if(S.t17busy){toast(T('Already working','काम चल रहा है'));return}const pf=$('t17p')&&$('t17p').files[0];const vf=$('t17v')&&$('t17v').files[0];
  if(!pf){toast(T('Choose a face photo first','पहले चेहरे वाली तस्वीर चुनें'));return}
  if(!vf){toast(T('Choose the reference video too','reference वीडियो भी चुनें'));return}
  const st=m=>{const e=$('t17st');if(e)e.textContent=m};S.t17busy=true;
  try{const blob=await motionPhoto(pf,vf,st);
   S.t17={blob,url:URL.createObjectURL(blob)};const r=$('t17res');if(r)r.innerHTML=`<video src="${S.t17.url}" controls playsinline style="width:100%;border-radius:12px"></video><button class="btn sec mt" data-act="t17dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){const hm=String(e&&e.message||e);st(hm==='T17_LOAD'?T('The motion engine could not load (internet or browser support). Please try again.','मोशन इंजन लोड नहीं हुआ (इंटरनेट या ब्राउज़र सपोर्ट)। फिर कोशिश करें।'):hm==='T17_NOFACE_PHOTO'?T('No face found in this photo. Try a clear front-facing photo.','इस तस्वीर में चेहरा नहीं मिला। साफ़ सामने वाली तस्वीर डालें।'):hm==='T17_NOFACE_VID'?T('No face found in this video. Try a video with one clear face.','इस वीडियो में चेहरा नहीं मिला। एक साफ़ चेहरे वाला वीडियो डालें।'):hm==='T17_VID'||hm==='T17_IMG'?T('That file could not be read. Try another file.','वह फ़ाइल नहीं खुल पाई। कोई और फ़ाइल आज़माएँ।'):T('Something went wrong. Please try again.','कुछ गड़बड़ हुई। फिर कोशिश करें।'))}
  finally{S.t17busy=false}},
 t17dl(){if(!S.t17)return;const a=document.createElement('a');a.href=S.t17.url;a.download='rk_motion.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t18make(){if(S.t18busy){toast(T('Already working','काम चल रहा है'));return}const pf=$('t18p')&&$('t18p').files[0];const af=$('t18a')&&$('t18a').files[0];
  if(!pf){toast(T('Choose a face photo first','पहले चेहरे वाली तस्वीर चुनें'));return}
  if(!af){toast(T('Choose an audio file too','आवाज़ वाली फ़ाइल भी चुनें'));return}
  const mode=$('t18m')?$('t18m').value:'puppet';const tok=($('t18tok')&&$('t18tok').value.trim())||S.hfTok||'';
  const st=m=>{const e=$('t18st');if(e)e.textContent=m};S.t18busy=true;
  try{let blob;
   if(mode==='ai'){if(!tok)throw new Error('T18_TOKEN');S.hfTok=tok;blob=await lipAI(pf,af,tok,st)}
   else blob=await lipPuppet(pf,af,st);
   S.t18={blob,url:URL.createObjectURL(blob)};const r=$('t18res');if(r)r.innerHTML=`<video src="${S.t18.url}" controls playsinline style="width:100%;border-radius:12px"></video><button class="btn sec mt" data-act="t18dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){const hm=String(e&&e.message||e);st(hm==='T18_TOKEN'?T('AI mode needs your free Hugging Face token. Paste it above, or use the unlimited puppet mode.','AI मोड के लिए अपना फ्री Hugging Face टोकन ऊपर डालें, या अनलिमिटेड पपेट मोड चुनें।'):hm==='T18_LOAD'?T('The voice engine could not load (internet or browser support). Please try again.','आवाज़ इंजन लोड नहीं हुआ (इंटरनेट या ब्राउज़र सपोर्ट)। फिर कोशिश करें।'):hm==='T18_NOFACE'?T('No face found in this photo. Try a clear front-facing photo.','इस तस्वीर में चेहरा नहीं मिला। साफ़ सामने वाली तस्वीर डालें।'):hm==='T18_QUOTA'?T('Free AI quota finished or token problem. Try later, check the token, or use the unlimited puppet mode.','फ्री AI कोटा खत्म या टोकन की दिक्कत। बाद में कोशिश करें, टोकन जाँचें, या अनलिमिटेड पपेट मोड चुनें।'):hm==='T18_DOWN'?T('The free AI server could not be reached. Try again later, or use the puppet mode.','फ्री AI सर्वर नहीं मिला। बाद में कोशिश करें, या पपेट मोड चुनें।'):hm==='T18_AUDIO'||hm==='T18_IMG'||hm==='T18_VID'?T('That file could not be read. Try another file.','वह फ़ाइल नहीं खुल पाई। कोई और फ़ाइल आज़माएँ।'):hm==='T18_FAIL'?T('The free AI server could not sync this. Try another photo/audio, or the puppet mode.','फ्री AI सर्वर यह लिप-सिंक नहीं कर पाया। दूसरी तस्वीर/आवाज़ या पपेट मोड आज़माएँ।'):T('Something went wrong. Please try again.','कुछ गड़बड़ हुई। फिर कोशिश करें।'))}
  finally{S.t18busy=false}},
 t18dl(){if(!S.t18)return;const a=document.createElement('a');a.href=S.t18.url;a.download='rk_lipsync.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t19make(){if(S.t19busy){toast(T('Already working','काम चल रहा है'));return}const vf=$('t19f')&&$('t19f').files[0];
  if(!vf){toast(T('Choose a video first','पहले वीडियो चुनें'));return}
  const st=m=>{const e=$('t19st');if(e)e.textContent=m};S.t19busy=true;
  try{const blob=await upscaleVideo(vf,$('t19s')?$('t19s').value:'mid',st);
   S.t19={blob,url:URL.createObjectURL(blob)};const r=$('t19res');if(r)r.innerHTML=`<video src="${S.t19.url}" controls playsinline style="width:100%;border-radius:12px"></video><button class="btn sec mt" data-act="t19dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(T('That video could not be read. Try another video.','वह वीडियो नहीं खुल पाया। कोई और वीडियो आज़माएँ।'))}
  finally{S.t19busy=false}},
 t19dl(){if(!S.t19)return;const a=document.createElement('a');a.href=S.t19.url;a.download='rk_hd.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t20make(){if(S.t20busy){toast(T('Already working','काम चल रहा है'));return}const vf=$('t20f')&&$('t20f').files[0];
  if(!vf){toast(T('Choose a video first','पहले वीडियो चुनें'));return}
  const st=m=>{const e=$('t20st');if(e)e.textContent=m};S.t20busy=true;
  try{const blob=await styleVideo(vf,$('t20s')?$('t20s').value:'cinematic',st);
   S.t20={blob,url:URL.createObjectURL(blob)};const r=$('t20res');if(r)r.innerHTML=`<video src="${S.t20.url}" controls playsinline style="width:100%;border-radius:12px"></video><button class="btn sec mt" data-act="t20dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(T('That video could not be read. Try another video.','वह वीडियो नहीं खुल पाया। कोई और वीडियो आज़माएँ।'))}
  finally{S.t20busy=false}},
 t20dl(){if(!S.t20)return;const a=document.createElement('a');a.href=S.t20.url;a.download='rk_style.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 t21dl(){if(!S.t21)return;const a=document.createElement('a');a.href=S.t21.url;a.download='rk_avatar.png';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t21make(){if(S.t21busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t21f')&&$('t21f').files[0];
  if(!f){toast(T('Choose a face photo first','पहले चेहरे वाली तस्वीर चुनें'));return}
  const st=m=>{const e=$('t21st');if(e)e.textContent=m};S.t21busy=true;
  try{const blob=await makeAvatar(f,st);
   S.t21={blob,url:URL.createObjectURL(blob)};const r=$('t21res');if(r)r.innerHTML=`<img src="${S.t21.url}" style="width:180px;border-radius:12px;display:block"><button class="btn sec mt" data-act="t21save">💾 ${T('Save to characters','कैरेक्टर में सेव करें')}</button> <button class="btn sec mt" data-act="t21dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(e&&e.message=='T21_NOFACE'?T('No face found in this photo. Try a clear front-facing photo.','इस तस्वीर में चेहरा नहीं मिला। साफ़ सामने वाली तस्वीर आज़माएँ।'):T('That photo could not be read. Try another photo.','वह तस्वीर नहीं खुल पाई। कोई और तस्वीर आज़माएँ।'))}
  finally{S.t21busy=false}},
 async t21save(){if(!S.t21)return;const name=(($('t21n')||{}).value||'').trim()||T('My AI avatar','मेरा AI अवतार');await db.put('characters',{id:db.uid(),name,desc:T('AI avatar (on-device MediaPipe)','AI अवतार (ऑन-डिवाइस MediaPipe)'),image:S.t21.blob,created:Date.now(),made:true});await db.log('character',null,name);S.t21=null;await load();draw();toast(T('Character saved','कैरेक्टर सेव हुआ')+': '+name)},
 async t62make(){if(S.t62busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t62f')&&$('t62f').files[0],tg=$('t62t')&&$('t62t').files[0];
  if(!f){toast(T('Choose your face photo first','पहले चेहरे की तस्वीर चुनें'));return}
  if(!tg){toast(T('Choose the video or photo for the face','वह वीडियो/फ़ोटो चुनें जिस पर चेहरा लगाना है'));return}
  if(!$('t62ok')||!$('t62ok').checked){toast(T('Please tick "I have the right" first','पहले "मेरे पास अधिकार है" टिक करें'));return}
  const st=m=>{const e=$('t62st');if(e)e.textContent=m};S.t62busy=true;
  try{const r=await swapFace(f,tg,st);
   S.t62={blob:r.blob,url:URL.createObjectURL(r.blob),kind:r.kind};
   const rr=$('t62res');if(rr)rr.innerHTML=(r.kind=='img'?`<img src="${S.t62.url}" style="width:100%;border-radius:12px">`:`<video src="${S.t62.url}" controls playsinline style="width:100%;border-radius:12px"></video>`)+`<button class="btn sec mt" data-act="t62dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(e&&e.message=='T62_NOFACE_SRC'?T('No face in your photo. Use a clear front-facing photo.','आपकी तस्वीर में चेहरा नहीं मिला। साफ़ सामने वाली तस्वीर डालें।'):e&&e.message=='T62_NOFACE_TGT'?T('No face found in the target. Use one clear face.','टारगेट में चेहरा नहीं मिला। एक साफ़ चेहरा वाली वीडियो/फ़ोटो डालें।'):T('Could not read those files. Try others.','फ़ाइलें नहीं खुल पाईं। दूसरी फ़ाइलें आज़माएँ।'))}
  finally{S.t62busy=false}},
 t62dl(){if(!S.t62)return;const a=document.createElement('a');a.href=S.t62.url;a.download=S.t62.kind=='img'?'rk_faceswap.png':'rk_faceswap.webm';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t63make(){if(S.t63busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t63f')&&$('t63f').files[0],tg=$('t63t')&&$('t63t').files[0];
  if(!f||!tg){toast(T('Pick both files first','पहले दोनों फ़ाइलें चुनें'));return}
  if(!$('t63ok')||!$('t63ok').checked){toast(T('Please tick "I have the right" first','पहले "मेरे पास अधिकार है" टिक करें'));return}
  const st=m=>{const e=$('t63st');if(e)e.textContent=m};S.t63busy=true;
  try{const mode=$('t63m')?$('t63m').value:'puppet';const r=mode=='ai'?await wanAnim(f,tg,($('t63tok')?$('t63tok').value.trim():''),st):await swapChar(f,tg,st);
   if(S.t63)URL.revokeObjectURL(S.t63.url);
   S.t63={blob:r.blob,url:URL.createObjectURL(r.blob),kind:r.kind};
   const rr=$('t63res');if(rr)rr.innerHTML=(r.kind=='img'?`<img src="${S.t63.url}" style="width:100%;border-radius:12px">`:`<video src="${S.t63.url}" controls playsinline style="width:100%;border-radius:12px"></video>`)+`<button class="btn sec mt" data-act="t63dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(e&&e.message=='T63_NOPOSE_SRC'?T('No person found in the character photo. Use a clear full-body photo of one person.','कैरेक्टर तस्वीर में इंसान नहीं मिला। एक इंसान की साफ़ फुल-बॉडी तस्वीर डालें।'):e&&e.message=='T63_NOPOSE_TGT'?T('No person found in the target. Use one clear standing person.','टारगेट में इंसान नहीं मिला। एक साफ़ खड़े इंसान वाली वीडियो/फ़ोटो डालें।'):e&&e.message=='T63_POSE_WEAK'?T('The person in the target is not clear enough. A clear front-facing standing person works best - try another target.','टारगेट में इंसान साफ़ नहीं दिख रहा। साफ़ सामने से खड़ा इंसान सबसे अच्छा रहता है - दूसरी टारगेट फ़ाइल आज़माएँ।'):e&&e.message=='T63_TOKEN'?T('Free AI needs your own free Hugging Face token - paste it in the token box (make one free at huggingface.co/settings/tokens), or try again tomorrow.','फ्री AI के लिए अपना फ्री Hugging Face टोकन टोकन-खाने में डालें (huggingface.co/settings/tokens से मुफ़्त बनाएँ), या कल फिर कोशिश करें।'):e&&e.message=='T63_BUSY'?T('The free AI server is busy or its daily quota is over - try again later or add your free HF token.','फ्री AI सर्वर व्यस्त है या रोज़ की फ्री सीमा खत्म - बाद में कोशिश करें या अपना फ्री HF टोकन डालें।'):T('Could not read those files. Try others.','फ़ाइलें नहीं खुल पाईं। दूसरी फ़ाइलें आज़माएँ।')+(window.__RKDBG?' ['+(e&&e.message)+']':''))}
  finally{S.t63busy=false}},
 t63dl(){if(!S.t63)return;const a=document.createElement('a');a.href=S.t63.url;a.download=S.t63.kind=='img'?'rk_charswap.png':(S.t63.kind=='mp4'?'rk_charswap.mp4':'rk_charswap.webm');document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 async t64make(){if(S.t64busy){toast(T('Already working','काम चल रहा है'));return}const f=$('t64p')&&$('t64p').files[0],g=$('t64g')&&$('t64g').files[0];
  if(!f||!g){toast(T('Pick both photos first','पहले दोनों तस्वीरें चुनें'));return}
  if(!$('t64ok')||!$('t64ok').checked){toast(T('Please tick "I have the right" first','पहले "मेरे पास अधिकार है" टिक करें'));return}
  const st=m=>{const e=$('t64st');if(e)e.textContent=m};S.t64busy=true;
  try{const r=await vton(f,g,($('t64d')&&$('t64d').value)||'kurta',st);
   if(S.t64)URL.revokeObjectURL(S.t64.url);
   S.t64={blob:r.blob,url:URL.createObjectURL(r.blob),kind:r.kind};
   const rr=$('t64res');if(rr)rr.innerHTML=`<img src="${S.t64.url}" style="width:100%;border-radius:12px"><button class="btn sec mt" data-act="t64dl">⬇️ ${T('Download','डाउनलोड')}</button>`;st(T('Done.','पूरा।'))}
  catch(e){st(e&&e.message=='T64_TOKEN'?T('The free AI daily quota is over - it resets in some hours, or a free Hugging Face token gives more quota. Try again later.','फ्री AI की रोज़ की सीमा खत्म - कुछ घंटों में रीसेट होगी, या फ्री Hugging Face टोकन से ज़्यादा सीमा मिलती है। बाद में कोशिश करें।'):e&&e.message=='T64_BUSY'?T('The free AI queue is busy right now. Try again in a few minutes.','फ़्री AI कतार अभी व्यस्त है। कुछ मिनट बाद फिर कोशिश करें।'):T('Could not reach the free try-on server. Check internet and try again.','फ़्री ट्राय-ऑन सर्वर नहीं मिला। इंटरनेट जाँचकर फिर कोशिश करें।'))}
  finally{S.t64busy=false}},
 t64dl(){if(!S.t64)return;const a=document.createElement('a');a.href=S.t64.url;a.download='rk_outfit.png';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},

 async igload(){keepIg();const pid=S.iPid;const ch=(S.iChar&&chars.find(c=>c.id==S.iChar))||null;const list=pid?((projects.find(p=>p.id==pid)||{scenes:[]}).scenes):(S.scenes||[]);if(!list.length){toast(T('No scenes yet. Make scenes on the Script screen first.','अभी सीन नहीं हैं। पहले स्क्रिप्ट स्क्रीन पर सीन बनाओ।'));return}S.ig=list.map(s=>({text:s.text,prompt:(ch&&ch.desc?ch.desc+', ':'')+s.text+(s.location?', location: '+s.location:'')+(s.shoot?', shot: '+s.shoot:''),blob:null,url:null}));let back=0;try{const sv=await db.get('settings','igimg:'+(pid||'draft'));if(sv&&sv.v)S.ig.forEach((g,i)=>{const o=sv.v[i];if(o&&o.blob&&o.prompt===g.prompt){g.blob=o.blob;back++}})}catch(e){}draw();toast(list.length+' '+T('scenes loaded','सीन लोड हुए')+(back?' ('+back+' '+T('saved images restored','सेव इमेज वापस आईं')+')':''))},
 async igmake(){if(S.igBusy){toast(T('Already working','काम चल रहा है'));return}keepIg();if(!S.ig||!S.ig.length){toast(T('Load scenes first','पहले सीन लोड करो'));return}
  S.igBusy=true;S.igStop=false;const st=m=>{const e=$('igst');if(e)e.textContent=m};const n=S.ig.length;let made=0;
  try{for(let i=0;i<n;i++){if(S.igStop)break;if(S.ig[i].blob)continue;
    st(T('Scene ','सीन ')+(i+1)+'/'+n+': '+T('making image…','इमेज बन रही है…'));
    const t0=Date.now();const blob=(S.iProv==='cf'||!S.iProv)?await cfImage(S.ig[i].prompt+', '+(S.iSty||''),S.iRatio):S.iProv==='pol'?await pollImage(S.ig[i].prompt+', '+(S.iSty||''),S.iRatio,(S.iChar?7:i+1),s=>st(T('Scene ','सीन ')+(i+1)+'/'+n+': '+T('free limit, waiting ','फ्री सीमा, इंतज़ार ')+s+' s')):S.iProv==='horde'?await hordeImage(S.ig[i].prompt+', '+(S.iSty||''),S.iRatio,s=>st(T('Scene ','सीन ')+(i+1)+'/'+n+': '+T('waiting in the free queue (s / estimate) ','मुफ़्त कतार में इंतज़ार (सेकंड / अनुमान) ')+s)):await hfImage({prompt:S.ig[i].prompt+', '+(S.iSty||''),ratio:S.iRatio,token:S.hfTok,seed:(S.iChar?7:i+1)});S.ig[i].secs=((Date.now()-t0)/1000).toFixed(1);
    S.ig[i].blob=blob;S.ig[i].url=null;made++;igSave();const rs=$('igres');if(rs)rs.innerHTML=igGrid();
    if(S.iProv==='pol'&&S.ig.slice(i+1).some(x=>!x.blob)){for(let s=46;s>0&&!S.igStop;s--){st(T('Next image in ','अगली इमेज ')+s+' s ('+T('free limit: 1 per 45 s','फ्री सीमा: 45 सेकंड में 1')+')');await new Promise(o=>setTimeout(o,1000))}}}
   st(S.igStop?T('Stopped','रोका गया'):T('Done. ','पूरा। ')+S.ig.filter(x=>x.blob).length+'/'+n);toast(S.igStop?T('Stopped','रोका गया'):T('Images ready','इमेज तैयार'))}
  catch(e){S.igErr=e.message;const m=(/quota|limit|gpu/i.test(e.message)&&e.message!=='IMG_LIMIT')?T('Hugging Face free daily limit finished for now (shared with AI clips). Try tomorrow, add your free HF token above, or choose Pollinations (small logo).','Hugging Face की आज की फ्री सीमा अभी खत्म (AI क्लिप के साथ साझा)। कल फिर करें, ऊपर अपना फ्री HF टोकन डालें, या Pollinations चुनें (छोटा लोगो आएगा)।'):e.message==='IMG_LIMIT'?T('Free image limit reached for now. Try again in a few minutes.','इमेज की फ्री सीमा अभी खत्म। कुछ मिनट बाद फिर कोशिश करें।'):e.message==='IMG_NET'?T('Image service not reachable. Check internet.','इमेज सेवा नहीं मिली। इंटरनेट जाँचें।'):T('Could not make this image. Try again.','यह इमेज नहीं बनी। फिर कोशिश करें।');st(m);toast(m)}
  finally{S.igBusy=false}},
 igstop(){S.igStop=true},
 igdl(el){const g=S.ig&&S.ig[+el.dataset.i];if(!g||!g.blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(g.blob);a.download='rk_scene_'+(+el.dataset.i+1)+'.jpg';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)},
 igvid(){const ok=(S.ig||[]).filter(g=>g.blob).length;if(!ok){toast(T('Make images first','पहले इमेज बनाओ'));return}S.vimgs={};S.ig.forEach((g,i)=>{if(g.blob)S.vimgs[i]=new File([g.blob],'scene'+(i+1)+'.jpg',{type:g.blob.type})});toast(ok+' '+T('images set for Video','इमेज वीडियो के लिए लगीं'))},
 async split(){keepScript();const sc=splitScenes(S.sText);if(!sc.length){toast(T('Write or upload a script first','पहले स्क्रिप्ट लिखें या फ़ाइल डालें'));return}S.scenes=sc;draw();toast(sc.length+' '+T('scenes made','सीन बने'))},
 scdel(el){keepScript();S.scenes.splice(+el.dataset.i,1);S.scenes.forEach((c,i)=>c.id=i+1);draw()},
 async stadd(){const t=document.getElementById('stt').value,h=parseInt(document.getElementById('sth').value),v=parseInt(document.getElementById('stv').value);if(!(h>=0&&h<=23)||!(v>=0)){toast(T('Enter hour 0-23 and views','घंटा 0-23 और व्यूज़ डालें'));return}S.stats=[...(S.stats||[]),{type:t,hour:h,views:v}];await db.setSetting('poststats',S.stats);draw()},
 async stdel(el){S.stats.splice(+el.dataset.i,1);await db.setSetting('poststats',S.stats);draw()},
 kmake(){const id=document.getElementById('kp').value;S.kpid=id;const p=projects.find(x=>x.id==id);if(!p){toast(T('Choose a project first','पहले प्रोजेक्ट चुनें'));return}try{S.pack=uploadPack(p,S.stats)}catch(e){S.pack=null;toast(T('This project has no script. Add it on the Script screen first.','इस प्रोजेक्ट में स्क्रिप्ट नहीं है। पहले स्क्रिप्ट स्क्रीन पर डालें।'))}draw()},
 async kthumb(){const c=document.getElementById('kc');const blob=await makeThumb(c,document.getElementById('k5').value,'77-bg_7918a59c.jpg');S.thumb=blob},
 kthumbdl(){if(!S.thumb){toast(T('Make the thumbnail first','पहले थंबनेल बनाएँ'));return}const a=document.createElement('a');a.href=URL.createObjectURL(S.thumb);a.download='thumbnail.png';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)},
 kcur(){const g=i=>document.getElementById(i).value;return {...S.pack,title:g('k1'),description:g('k2'),hashtags:g('k3').split(/\s+/).filter(Boolean),caption:g('k4'),thumbText:g('k5')}},
 kdl(){dl('upload-pack.txt',packToText(A.kcur()),'text/plain')},
 async kcp(){try{await navigator.clipboard.writeText(packToText(A.kcur()));toast(T('Copied','कॉपी हो गया'))}catch(e){toast(T('Copy not allowed, use Download','कॉपी नहीं हुआ, डाउनलोड करें'))}},
 pub(){keepScript();const p=projects.find(x=>x.id==S.sPid);const txt=S.sText||'';if(!txt.trim()){toast(T('Write or upload a script first','पहले स्क्रिप्ट लिखें या डालें'));return}S.pub={hooks:makeHooks(txt,p?p.name:'',S.lang),...makePublish(txt,p?p.name:'',S.lang)};draw()},
 async cp(el){try{await navigator.clipboard.writeText(el.dataset.v);toast(T('Copied','कॉपी हो गया'))}catch(e){toast(T('Copy not allowed, select the text','कॉपी नहीं हुआ, टेक्स्ट चुनकर कॉपी करें'))}},
 async cpall(){const g=i=>document.getElementById(i).value;try{await navigator.clipboard.writeText(g('pbt')+'\n\n'+g('pbd')+'\n\n'+g('pbh'));toast(T('Copied','कॉपी हो गया'))}catch(e){toast(T('Copy not allowed','कॉपी नहीं हुआ'))}},
 scadd(){keepScript();S.scenes.push({id:S.scenes.length+1,text:'',shoot:'',location:''});draw()},
 async scsave(){keepScript();const p=projects.find(x=>x.id==S.sPid);if(!p){toast(T('Choose a project first','पहले प्रोजेक्ट चुनें'));return}p.notes=S.sText;p.scenes=S.scenes;await db.saveProject(p,'scenes');await load();draw();toast(T('Scenes saved to','सीन सेव हुए:')+' '+p.name)},

 async lang(){S.lang=S.lang=='hi'?'en':'hi';await db.setSetting('lang',S.lang);draw()},
 async theme(){S.th=S.th=='dark'?'light':'dark';await db.setSetting('th',S.th);draw()},
 async guest(){await db.setSetting('guest',true);go('home')},
 async install(){if(S.installEvt){S.installEvt.prompt();S.installEvt=null;draw()}},
 more(){S.moreOpen=true;toast(T('More: Script, Editor, Remix, Publish, Admin. Tap the left menu on a wide screen.','और: स्क्रिप्ट, एडिटर, रीमिक्स, पब्लिश, एडमिन।'));showMore()},
 tab(el){S.tab=el.dataset.v;S.openId=null;draw()},
 ntype(el){S.nt=el.dataset.v;const v=$('nn')&&$('nn').value;draw();if(v)$('nn').value=v},
 async create(){const name=$('nn').value.trim();if(!name){toast(T('Write a name first','पहले नाम लिखें'));return}const p=await db.newProject({name,type:S.nt||'short'});S.nt=null;await load();S.openId=p.id;draw();toast(T('Project created','प्रोजेक्ट बन गया'))},
 open(el){S.page='projects';S.openId=el.dataset.id;draw()},
 close(){S.openId=null;draw()},
 type(el){const p=projects.find(x=>x.id==S.openId);p.name=$('pn').value;p.notes=$('pt').value;p.type=el.dataset.v;draw()},
 async save(){const p=projects.find(x=>x.id==S.openId);p.name=$('pn').value.trim()||p.name;p.notes=$('pt').value;await db.saveProject(p);await load();draw();toast(T('Saved','सेव हो गया'))},
 async trash(){const p=projects.find(x=>x.id==S.openId);p.trashed=true;await db.saveProject(p,'trash');await load();S.openId=null;draw();toast(T('Moved to trash','ट्रैश में गया'))},
 async restore(){const p=projects.find(x=>x.id==S.openId);p.trashed=false;await db.saveProject(p,'restore');await load();draw();toast(T('Restored','वापस आ गया'))},
 async exp1(){const p=projects.find(x=>x.id==S.openId);dl((p.name||'project').replace(/[^\w\u0900-\u097F-]+/g,'_')+'.rkproject.json',JSON.stringify({app:'RK Studio',version:1,projects:[p],history:history.filter(h=>h.projectId==p.id),characters:[]},null,1));await db.log('export',p.id);await load()},
 async expall(){dl('RK-Studio-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(await db.exportAll()));await db.log('backup',null);await load();toast(T('Backup file downloaded','बैकअप फ़ाइल डाउनलोड हुई'))},
 async impall(){const f=$('rf').files[0];if(!f){toast(T('Choose a file first','पहले फ़ाइल चुनें'));return}try{const n=await db.importAll(JSON.parse(await f.text()));await load();draw();toast(T('Restored','वापस आया')+': '+n)}catch(e){toast(T('This file is not an RK Studio backup','यह RK Studio बैकअप फ़ाइल नहीं है'))}},
 async addchar(){const name=$('cn').value.trim();if(!name){toast(T('Write a name first','पहले नाम लिखें'));return}const f=$('ci').files[0];await db.put('characters',{id:db.uid(),name,desc:$('cd').value,image:f||null,created:Date.now()});await db.log('character',null,name);await load();draw();toast(T('Character saved','कैरेक्टर सेव हुआ'))},
 async delchar(el){await db.del('characters',el.dataset.id);await db.log('character-removed',null);await load();draw()}
};
function showMore(){const items=NAV.filter(n=>[1,5,6,7,9].includes(NAV.indexOf(n)));document.getElementById('toast').innerHTML=`<div class="toast" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${items.map(n=>`<span class="chip on" data-go="${n[0]}">${n[1]} ${T(n[2],n[3])}</span>`).join('')}</div>`}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-go],[data-act]');if(!el)return;if(el.dataset.go){document.getElementById('toast').innerHTML='';return go(el.dataset.go,el.dataset.scroll)}const f=A[el.dataset.act];if(f)await f(el)});

document.addEventListener('change',async e=>{const el=e.target;if(el.dataset&&el.dataset.change==='ivfiles'){S.ivf=[...el.files];draw();return}if(el.dataset&&el.dataset.change==='fcfiles'){S.fcp=(document.getElementById('fcp')||{}).value||S.fcp;S.fcf=[...(S.fcf||[]),...el.files];draw();return}if(el.dataset&&el.dataset.change==='hffile'){S.hff=el.files[0]||null;const n=document.getElementById('hffn');if(n)n.textContent=S.hff?S.hff.name:'';return}if(el.dataset&&el.dataset.change==='vimg'){const f=el.files[0];S.vimgs=S.vimgs||{};if(f){S.vimgs[+el.dataset.i]=f;toast(T('Photo added to scene ','फ़ोटो जुड़ी: सीन ')+(+el.dataset.i+1))}return}if(el.dataset&&el.dataset.change==='sfile'){const f=el.files[0];if(!f)return;keepScript();window.rkProg=m=>toast(m);try{S.sText=await extractText(f.name,await f.arrayBuffer());draw();toast(T('File loaded','फ़ाइल लोड हुई'))}catch(err){toast(err.message==='PDF_EMPTY'?T('No readable text found in this PDF (blank or unclear scan). Use a clearer scan or paste the text.','इस PDF में पढ़ने लायक टेक्स्ट नहीं मिला (खाली या धुंधली स्कैन)। साफ़ स्कैन दें या टेक्स्ट पेस्ट करें।'):err.message==='OCR_LIB'?T('Scan reader could not load. Check internet and try again.','स्कैन पढ़ने वाला टूल लोड नहीं हुआ। इंटरनेट जाँचकर फिर कोशिश करें।'):err.message==='OCR_FAIL'?T('Could not read this scanned PDF. Try a clearer scan or paste the text.','यह स्कैन PDF पढ़ी नहीं जा सकी। साफ़ स्कैन दें या टेक्स्ट पेस्ट करें।'):err.message==='PDF_LIB'?T('PDF reader could not load. Check internet once.','PDF रीडर लोड नहीं हुआ। एक बार इंटरनेट जाँचें।'):err.message==='UNSUPPORTED'?T('This file type is not supported. Use txt, docx or xlsx.','यह फ़ाइल प्रकार नहीं चलता। txt, docx या xlsx इस्तेमाल करें।'):T('Could not read this file','यह फ़ाइल पढ़ी नहीं जा सकी'))}}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();S.installEvt=e;draw()});
window.addEventListener('hashchange',async()=>{const h=location.hash.slice(1);if(h&&h!==S.page&&(R[h]||pages[h])){S.page=h;S.openId=null;await load();draw()}});
export async function boot(){
 S.lang=await db.getSetting('lang','hi');S.th=await db.getSetting('th','light');
 const g=await db.getSetting('guest',false);await load();
 const h=location.hash.slice(1);S.page=g?((R[h]||pages[h])?h:'home'):'login';draw();
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
window.__rk={S,A,db,load,draw,go};
boot();
