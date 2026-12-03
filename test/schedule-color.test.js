import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {text} from '../lib/http.js';
const source=fs.readFileSync(new URL('../api/dashboard.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('function postData('),source.indexOf('\nfunction linkData('));
const postData=vm.runInNewContext('('+body+')',{text,date:value=>/^\d{4}-\d{2}-\d{2}$/.test(value)||value===''?value:null,validParticipantId:()=>true});
const input={author:'검증 교사',title:'색상 일정',content:'',link:'',dept:'교무기획부',start:'2026-12-03',end:'2026-12-03'};
test('일정별 색상을 검증하여 저장하고 비어 있으면 부서 기본값으로 복원한다',()=>{
 assert.equal(postData({...input,color:'#ab12ef'}).color,'#AB12EF');
 assert.equal(postData({...input,color:''}).color,'');
 for(const color of ['red','#fff','#001122;display:none',null,{},['#001122']])assert.equal(postData({...input,color}),null);
});
test('구버전에서 색상 없이 수정하면 저장되어 있는 개별 색상을 보존한다',()=>{
 const next=postData(input);assert.equal(Object.hasOwn(next,'color'),false);
 assert.equal(({color:'#123456',...next}).color,'#123456');
});
