// Simulate the generated Apps Script without contacting Google.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [candidatePath,scriptPath]=process.argv.slice(2);
const records=JSON.parse(fs.readFileSync(candidatePath,'utf8')).records;
const headers=['Publication status','Author','Title','Publication date','Date precision','ISO week','Tags','LinkedIn URL','Summary preview','Record ID','Full summary Markdown','Source path','Source SHA256','Summary SHA256','Date captured','Review issues','Notes','Extra editorial field'];
const initial=records.slice(0,2).map((r,i)=>headers.map(h=>h==='Publication status'?(i?'Hidden':'Published'):h==='Record ID'?'old-'+i:h==='Notes'?'Keep my notes':h==='Title'?'Edited title':h==='Tags'?'Editorial tags':String(r[h]??'')));
const width=headers.length,rows=[headers,...initial.map(r=>[...r]),...Array.from({length:400},()=>Array(width).fill(''))];let writes=0;
const sheet={getLastColumn:()=>width,getLastRow:()=>rows.length,getMaxRows:()=>rows.length,insertRowsAfter:(_,n)=>{rows.push(...Array.from({length:n},()=>Array(width).fill('')));},getRange:(r,c,n,w)=>({getDisplayValues:()=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>String(rows[r-1+i]?.[c-1+j]??''))),setValues:values=>{writes++;values.forEach((row,i)=>row.forEach((v,j)=>{rows[r-1+i][c-1+j]=String(v).replace(/^'/,'');}));}})};
const context={SpreadsheetApp:{getActiveSpreadsheet:()=>({getId:()=> '1k-yWaFYLCOyAIALFJswDlqfF-cgonkWxfOxn5l42bJ4',getSheetByName:()=>sheet}),flush:()=>{}},LockService:{getDocumentLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},console:{log:()=>{}}};
vm.createContext(context);new vm.Script(fs.readFileSync(scriptPath,'utf8')).runInContext(context);
context.importNewLinkedInSummaries();assert.equal(writes,1);assert.deepEqual(rows.slice(1,3),initial);
const added=rows.slice(3,3+records.length-2);assert.equal(added.length,records.length-2);assert(added.every(row=>row[0]==='Ready'));
context.importNewLinkedInSummaries();assert.equal(writes,1);
rows[3][2]='Later editorial title';context.importNewLinkedInSummaries();assert.equal(writes,1);assert.equal(rows[3][2],'Later editorial title');
console.log('Import simulation passed: published/Hidden records, edited tags/titles/notes preserved; only new Ready records append; repeats preserve later edits.');
