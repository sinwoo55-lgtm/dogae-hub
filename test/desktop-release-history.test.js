import test from 'node:test';
import assert from 'node:assert/strict';
import {createDistributionHandler} from '../lib/desktop-distribution-store.js';
function fixture(){
 const values=new Map();const ref=id=>({id,get:async()=>({exists:values.has(id),data:()=>values.get(id)})});
 const db={collection:()=>({doc:ref}),runTransaction:async task=>{const writes=[];await task({get:r=>r.get(),set:(r,v)=>writes.push([r.id,v])});for(const [key,value]of writes)values.set(key,value);}};
 const handler=createDistributionHandler({db,authorize:async h=>h.key==='admin',network:(_req,res)=>{if(_req.headers.network==='no'){res.status(403).json({error:'network'});return false;}return true;}});
 return {values,async call(method,body,query={},headers={key:'admin'}){const res={setHeader(){},status(c){this.code=c;return this},json(v){this.value=v;return this}};await handler({method,body,query,headers},res);return res;}};
}
const release=i=>({version:'1.3.'+i,title:'제목 '+i,notes:'수정 내용 '+i,url:'https://github.com/a/b/releases/download/v1.3.'+i+'/setup.exe',sha256:'a'.repeat(64),size:100,kind:'installer'});
test('등록된 제목·본문을 최근 열 버전까지 서버에서 조회한다',async()=>{
 const f=fixture();for(let i=0;i<12;i++){const result=await f.call('POST',{action:'release',data:release(i)});assert.equal(result.code,200);}
 const result=await f.call('GET',null,{history:'1'},{});assert.equal(result.code,200);assert.equal(result.value.releases.length,10);assert.equal(result.value.releases[0].title,'제목 11');assert.equal(result.value.releases[0].notes,'수정 내용 11');assert.equal(result.value.releases.at(-1).version,'1.3.2');
 await f.call('POST',{action:'release',data:{...release(11),title:'고친 제목',notes:'고친 본문'}});
 assert.equal(f.values.get('release').history.length,10);assert.equal(f.values.get('release').history[0].title,'고친 제목');
});
test('기존 단일 버전은 이력으로 읽으며 권한과 최소 필수 버전을 보존한다',async()=>{
 const f=fixture();f.values.set('release',{...release(1),minimumVersion:'1.3.0'});
 assert.equal((await f.call('GET',null,{history:'1'},{})).value.releases[0].version,'1.3.1');
 assert.equal((await f.call('POST',{action:'release',data:release(2)},{},{})).code,403);
 assert.equal((await f.call('GET',null,{history:'1'},{network:'no'})).code,403);
 await f.call('POST',{action:'release',data:release(2)});assert.equal(f.values.get('release').minimumVersion,'1.3.0');assert.equal(f.values.get('release').history.length,2);
});
