const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const [snapshot,folder]=process.argv.slice(2),source=JSON.parse(fs.readFileSync(snapshot,'utf8')),plan=JSON.parse(fs.readFileSync(folder+'/publication-plan.json','utf8')),code=fs.readFileSync(folder+'/publish-new-linkedin-summaries.gs','utf8');
function harness(change){
 const data=source.values.slice(1).map(r=>[...r]).reverse();if(change)change(data);
 const rows=[source.values[0],...data];let writes=0;
 const sheet={getLastRow:()=>rows.length,getRange:(r,c,n,w)=>({getDisplayValues:()=>rows.slice(r-1,r-1+n).map(row=>row.slice(c-1,c-1+w)),setValues:values=>{assert.equal(c,plan.statusCol+1);assert.equal(n,1);assert.equal(w,1);writes++;rows[r-1][c-1]=values[0][0];}})};
 const context={SpreadsheetApp:{getActiveSpreadsheet:()=>({getId:()=>source.spreadsheet_id,getSheetByName:()=>sheet}),flush:()=>{}},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,str)=>Array.from(createHash('sha256').update(str).digest()).map(n=>n>127?n-256:n)},LockService:{getDocumentLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},console:{log:()=>{}}};
 vm.createContext(context);new vm.Script(code).runInContext(context);return {run:()=>context.publishNewLinkedInSummaries(),rows,writes:()=>writes};
}
const selected=new Set(plan.ids),good=harness();good.run();assert.equal(good.writes(),84);good.run();assert.equal(good.writes(),84);
const byId=new Map(good.rows.slice(1).map(r=>[r[plan.idCol],r]));for(const row of source.values.slice(1))assert.deepEqual(byId.get(row[plan.idCol]),row.map((v,i)=>i===plan.statusCol&&selected.has(row[plan.idCol])?'Published':v));
for(const mutate of [rows=>{rows[0][source.values[0].indexOf('Tags')]='Changed editorial tag';},rows=>{rows.find(r=>selected.has(r[plan.idCol]))[plan.statusCol]='Excluded';}]){const h=harness(mutate);assert.throws(h.run);assert.equal(h.writes(),0);}
const partial=harness(rows=>{rows.find(r=>selected.has(r[plan.idCol]))[plan.statusCol]='Published';});partial.run();assert.equal(partial.writes(),83);
console.log('Publication simulation passed: exactly84status changes, all other cells preserved, sorted rows, repeat/partial resume, and changed-editorial rejection.');
