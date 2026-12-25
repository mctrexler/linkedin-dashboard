const test=require('node:test'),assert=require('node:assert/strict');
const {loadPosts}=require('../utils/loadPosts.cjs');
const pageOf=n=>({posts:[{id:'p'+n}],pageCount:5,total:5});
test('reports the first page before requesting others, then all in order',async()=>{
 const calls=[],reports=[];
 await loadPosts(async n=>{calls.push(n);await new Promise(r=>setTimeout(r,n===1?20:1));return pageOf(n);},(posts,total)=>reports.push([posts.map(p=>p.id),total,calls.length]));
 assert.deepEqual(reports[0],[['p0'],5,1]);
 assert.deepEqual(reports.at(-1)[0],['p0','p1','p2','p3','p4']);
});
test('never exceeds the concurrency limit',async()=>{
 let active=0,max=0;
 await loadPosts(async n=>{max=Math.max(max,++active);await new Promise(r=>setTimeout(r,2));active--;return pageOf(n);},()=>{},2);
 assert.equal(max,2);
});
test('drops posts repeated across pages',async()=>{
 let last;await loadPosts(async()=>({posts:[{id:'same'}],pageCount:3,total:3}),p=>{last=p;});
 assert.equal(last.length,1);
});
test('retries a failed page once, then reports the failure',async()=>{
 let failed=false,last;
 await loadPosts(async n=>{if(n===2&&!failed){failed=true;throw new Error('blip');}return pageOf(n);},p=>{last=p;});
 assert.equal(last.length,5);
 await assert.rejects(loadPosts(async n=>{if(n===2)throw new Error('down');return pageOf(n);},()=>{}),/down/);
});
