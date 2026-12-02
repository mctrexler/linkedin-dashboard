// Prepare a status-only publication script; no Google calls or writes.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {publicRecords}=require('../utils/sheetRecords.cjs');
const [snapshotFile,candidateFile,out]=process.argv.slice(2);
if(!snapshotFile||!candidateFile||!out||fs.existsSync(out))throw Error('Provide snapshot, candidates, and NEW output directory');
const snapshot=JSON.parse(fs.readFileSync(snapshotFile,'utf8')),candidates=JSON.parse(fs.readFileSync(candidateFile,'utf8')).records;
const [headers,...rows]=snapshot.values,idCol=headers.indexOf('Record ID'),statusCol=headers.indexOf('Publication status');
if(idCol<0||statusCol<0)throw Error('Missing publication columns');
const candidateIds=new Set(candidates.map(r=>r['Record ID']));
const ids=rows.filter(r=>candidateIds.has(r[idCol])&&r[statusCol]==='Ready').map(r=>r[idCol]);
if(ids.length!==84)throw Error('Approved 84 Ready records changed; inspect current Sheet before proceeding');
const selected=new Set(ids),after=rows.map(r=>r.map((v,i)=>i===statusCol&&selected.has(r[idCol])?'Published':v));
const valid=new Set(publicRecords([headers,...after]).map(r=>r.id));
if(ids.some(id=>!valid.has(id)))throw Error('An approved record would be rejected by the public feed');
const hash=row=>createHash('sha256').update(JSON.stringify(row)).digest('hex');
const checks=rows.map(row=>({id:row[idCol],status:row[statusCol],hash:hash(row.filter((_,i)=>i!==statusCol))}));
if(checks.some(r=>!r.id)||new Set(checks.map(r=>r.id)).size!==checks.length)throw Error('Blank or duplicate IDs');
const plan={spreadsheet_id:snapshot.spreadsheet_id,headers,idCol,statusCol,ids,checks};
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'expected-after.json'),JSON.stringify({...snapshot,values:[headers,...after]},null,2)+'\n');
fs.writeFileSync(path.join(out,'publication-plan.json'),JSON.stringify(plan,null,2)+'\n');
const script=`// Only publishes the 84 approved new LinkedIn summaries. All other values stay unchanged.
function publishNewLinkedInSummaries() {
 const plan=${JSON.stringify(plan)};
 const lock=LockService.getDocumentLock();lock.waitLock(10000);
 try {
  const ss=SpreadsheetApp.getActiveSpreadsheet();if(ss.getId()!==plan.spreadsheet_id)throw Error('Wrong spreadsheet');
  const sheet=ss.getSheetByName('Posts');if(!sheet)throw Error('Missing Posts tab');
  const width=plan.headers.length;
  if(JSON.stringify(sheet.getRange(1,1,1,width).getDisplayValues()[0])!==JSON.stringify(plan.headers))throw Error('Headers changed');
  const selected=new Set(plan.ids);
  function hash(row){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(row.filter((_,i)=>i!==plan.statusCol)),Utilities.Charset.UTF_8).map(n=>('0'+((n+256)%256).toString(16)).slice(-2)).join('');}
  function read(){const result=new Map();for(const [i,row]of sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),width).getDisplayValues().entries()){if(row.every(v=>!v.trim()))continue;const id=row[plan.idCol];if(!id||result.has(id))throw Error('Missing or duplicate ID');result.set(id,{row,index:i+2});}return result;}
  const current=read();if(current.size!==plan.checks.length)throw Error('Record count changed; prepare a fresh publication proposal');
  const writes=[];
  for(const check of plan.checks){const item=current.get(check.id);if(!item||hash(item.row)!==check.hash)throw Error('An editorial value changed; nothing published');const status=item.row[plan.statusCol];
   if(selected.has(check.id)){if(!['Ready','Published'].includes(status))throw Error('Publication decision changed; nothing published');if(status==='Ready')writes.push(item.index);}
   else if(status!==check.status)throw Error('An existing publication decision changed; nothing published');
  }
  for(const row of writes)sheet.getRange(row,plan.statusCol+1,1,1).setValues([['Published']]);
  SpreadsheetApp.flush();const after=read();if(after.size!==plan.checks.length)throw Error('Readback record count differs');
  for(const check of plan.checks){const item=after.get(check.id),expected=selected.has(check.id)?'Published':check.status;if(!item||hash(item.row)!==check.hash||item.row[plan.statusCol]!==expected)throw Error('Readback differs; inspect before proceeding');}
  console.log('Publication verified: 84 approved summaries Published; '+writes.length+' status cells changed this run. All tags, summaries, notes, and existing publication decisions preserved.');
 }finally{lock.releaseLock();}
}
`;
fs.writeFileSync(path.join(out,'publish-new-linkedin-summaries.gs'),script);
console.log(JSON.stringify({ready_to_publish:ids.length,expected_public_records:valid.size,sheet_modified:false}));
