const test=require('node:test'),assert=require('node:assert/strict');
const {newestFirst}=require('../utils/postOrder.cjs');
const p=(id,posted_iso,author='A',headline='H')=>({id,posted_iso,author,headline});
test('newest first, undated last, ties by author then headline',()=>{
 const input=[p('old','2025-01-01'),p('none',''),p('b','2026-12-01','B'),p('a2','2026-12-01','A','Z'),p('a1','2026-12-01','A','C')];
 assert.deepEqual(newestFirst(input).map(x=>x.id),['a1','a2','b','old','none']);
 assert.equal(input[0].id,'old');
});
