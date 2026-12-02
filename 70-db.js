// Local database (IndexedDB). Stores: projects, history, characters, settings.
let _db;
export function open(name='rkstudio'){
  if(_db&&_db.name===name)return Promise.resolve(_db);
  return new Promise((res,rej)=>{
    const r=indexedDB.open(name,1);
    r.onupgradeneeded=()=>{const d=r.result;
      d.createObjectStore('projects',{keyPath:'id'});
      d.createObjectStore('history',{keyPath:'id'});
      d.createObjectStore('characters',{keyPath:'id'});
      d.createObjectStore('settings',{keyPath:'k'});};
    r.onsuccess=()=>{_db=r.result;res(_db)};r.onerror=()=>rej(r.error);
  });
}
const tx=(s,m,f)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction(s,m);const st=t.objectStore(s);const rq=f(st);t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error)}));
export const all=s=>tx(s,'readonly',st=>st.getAll());
export const get=(s,k)=>tx(s,'readonly',st=>st.get(k));
export const put=(s,v)=>tx(s,'readwrite',st=>st.put(v));
export const del=(s,k)=>tx(s,'readwrite',st=>st.delete(k));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export async function log(action,projectId,note=''){return put('history',{id:uid(),ts:Date.now(),action,projectId:projectId||null,note})}
export async function setSetting(k,v){return put('settings',{k,v})}
export async function getSetting(k,d){const r=await get('settings',k);return r?r.v:d}
// Projects never get hard-deleted by the app: "trash" flag, restorable.
export async function newProject({name,type}){const p={id:uid(),name:name||'Untitled',type:type||'short',notes:'',created:Date.now(),updated:Date.now(),trashed:false};await put('projects',p);await log('create',p.id,p.name);return p}
export async function saveProject(p,action='save'){p.updated=Date.now();await put('projects',p);await log(action,p.id,p.name);return p}
export async function exportAll(){
  const chars=await all('characters');
  for(const c of chars){if(c.image instanceof Blob){c.image=await blobToData(c.image)}}
  return {app:'RK Studio',version:1,exported:Date.now(),projects:await all('projects'),history:await all('history'),characters:chars,settings:await all('settings')};
}
export async function importAll(o,{merge=true}={}){
  if(!o||o.app!=='RK Studio'||!Array.isArray(o.projects))throw new Error('not an RK Studio backup');
  let n=0;
  for(const p of o.projects){const cur=await get('projects',p.id);if(!cur||(merge&&cur.updated<p.updated)){await put('projects',p);n++}}
  for(const h of o.history||[]){await put('history',h)}
  for(const c of o.characters||[]){if(typeof c.image==='string'&&c.image.startsWith('data:'))c.image=await dataToBlob(c.image);await put('characters',c)}
  await log('restore',null,`${n} projects`);return n;
}
export const blobToData=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
export const dataToBlob=async d=>(await fetch(d)).blob();
