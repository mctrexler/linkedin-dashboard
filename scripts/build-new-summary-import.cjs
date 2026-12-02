// Offline generation of a user-run, append-only LinkedIn import.
const fs=require('node:fs'),path=require('node:path');
const [input,out]=process.argv.slice(2);
if(!input||!out||fs.existsSync(out))throw Error('Provide candidates JSON and NEW output directory');
const {records,held}=JSON.parse(fs.readFileSync(input,'utf8'));
if(held.length)throw Error('Resolve parser holds before generating import');
const id='1k-yWaFYLCOyAIALFJswDlqfF-cgonkWxfOxn5l42bJ4';
const code=`// Imports only new post summaries as Ready. Existing editorial records are never overwritten.
function importNewLinkedInSummaries() {
 const candidates=${JSON.stringify(records)};
 const ss=SpreadsheetApp.getActiveSpreadsheet();if(ss.getId()!=='${id}')throw Error('Wrong spreadsheet');
 const sheet=ss.getSheetByName('Posts');if(!sheet)throw Error('Missing Posts tab');
 const lock=LockService.getDocumentLock();lock.waitLock(10000);
 try {
  const width=sheet.getLastColumn(),headers=sheet.getRange(1,1,1,width).getDisplayValues()[0];
  const required=['Publication status','Author','Title','Publication date','Date precision','ISO week','Tags','LinkedIn URL','Summary preview','Record ID','Full summary Markdown'];
  for(const h of required)if(headers.filter(x=>x===h).length!==1)throw Error('Missing or duplicate column: '+h);
  const idCol=headers.indexOf('Record ID'),urlCol=headers.indexOf('LinkedIn URL');
  function postKey(url){const m=String(url).match(/(?:activity[:\\-]|ugcPost:|share:)(\\d+)/);if(m)return 'activity:'+m[1];return String(url).split(/[?#]/)[0].replace('https://linkedin.com/','https://www.linkedin.com/').replace(/\\/+$/,'').toLowerCase();}
  function read(){return sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),width).getDisplayValues().map((row,i)=>({row,index:i+2})).filter(x=>x.row.some(v=>v.trim()));}
  const prior=read(),byId=new Map(),byPost=new Map();
  for(const x of prior){if(!x.row[idCol]||byId.has(x.row[idCol]))throw Error('Missing or duplicate existing Record ID');byId.set(x.row[idCol],x);if(x.row[urlCol])byPost.set(postKey(x.row[urlCol]),x);}
  const additions=[],skipped=[];
  for(const record of candidates){
   const oldId=byId.get(record['Record ID']),oldPost=byPost.get(postKey(record['LinkedIn URL']));
   if(oldId||oldPost){if(oldId&&postKey(oldId.row[urlCol])!==postKey(record['LinkedIn URL']))throw Error('Record ID points to a different post');skipped.push(record['Record ID']);continue;}
   const aliases={'Source file':'Source path','Source file path':'Source path','Source hash':'Source SHA256','Source SHA-256':'Source SHA256','Capture date':'Date captured','Review notes':'Review issues'};
   const row=headers.map(h=>String(record[h]??record[aliases[h]]??''));
   if(row.some(v=>v.length>49000))throw Error('A source exceeds safe cell size; split review required');
   additions.push(row);byId.set(record['Record ID'],{row});byPost.set(postKey(record['LinkedIn URL']),{row});
  }
  if(!additions.length){console.log('No new records: all '+skipped.length+' candidates already exist. Existing editorial values preserved.');return;}
  const start=Math.max(1,...prior.map(x=>x.index))+1,needed=start+additions.length-1;
  if(needed>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),needed-sheet.getMaxRows());
  const target=sheet.getRange(start,1,additions.length,width);if(target.getDisplayValues().some(row=>row.some(v=>v.trim())))throw Error('Destination not empty');
  target.setValues(additions.map(row=>row.map(v=>v.startsWith('=')?"'"+v:v)));SpreadsheetApp.flush();
  const after=read(),actual=new Map(after.map(x=>[x.row[idCol],x.row]));
  if(after.length!==prior.length+additions.length||actual.size!==after.length)throw Error('Unexpected readback count or IDs');
  for(const x of prior)if(JSON.stringify(actual.get(x.row[idCol]))!==JSON.stringify(x.row))throw Error('Existing record changed during import; inspect before proceeding');
  for(const row of additions)if(JSON.stringify(actual.get(row[idCol]))!==JSON.stringify(row))throw Error('New record readback differs; inspect before proceeding');
  console.log(JSON.stringify({appended_ready:additions.length,already_present_preserved:skipped.length,prior_records_unchanged:prior.length,total_records:after.length,publication_changed:false,readback_verified:true}));
 } finally {lock.releaseLock();}
}
`;
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'import-new-linkedin-summaries.gs'),code);
console.log(JSON.stringify({candidates:records.length,script:path.join(out,'import-new-linkedin-summaries.gs'),sheet_modified:false}));
