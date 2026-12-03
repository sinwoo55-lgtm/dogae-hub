import core from '../desktop/distribution-core.cjs';
export function releaseHistory(rows){
 const unique=new Map();
 for(const row of Array.isArray(rows)?rows:[]){
  try{
   const version=core.version(row?.version),notes=typeof row.notes==='string'?row.notes.slice(0,3000):'',title=typeof row.title==='string'?row.title.trim().slice(0,120):'';
   if(!title&&!notes.trim())continue;
   unique.set(version,{version,title,notes,...(typeof row.publishedAt==='string'?{publishedAt:row.publishedAt}:{})});
  }catch{}
 }
 return [...unique.values()].sort((a,b)=>core.newer(a.version,b.version)?-1:core.newer(b.version,a.version)?1:0).slice(0,10);
}
export async function registerRelease(db,ref,value){
 await db.runTransaction(async tx=>{
  const previous=await tx.get(ref),old=previous.exists?previous.data():null;
  let minimum=value.required?value.version:old?.minimumVersion||null;
  if(minimum&&core.newer(minimum,value.version))minimum=value.version;
  const current={...value,...(minimum?{minimumVersion:minimum}:{}),publishedAt:new Date().toISOString()};
  tx.set(ref,{...current,history:releaseHistory([...(Array.isArray(old?.history)?old.history:[]),old,current])});
 });
}
