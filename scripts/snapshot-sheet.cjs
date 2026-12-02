// Read-only Sheet snapshot. Credentials are loaded in memory and never printed or copied.
const fs=require('node:fs'),path=require('node:path'),{createSign}=require('node:crypto');
const ID='1k-yWaFYLCOyAIALFJswDlqfF-cgonkWxfOxn5l42bJ4';
async function main(){
 const [credential,output,expectedFile]=process.argv.slice(2);
 if(!credential||!output||fs.existsSync(output))throw Error('Provide credential path and NEW snapshot filename');
 const key=JSON.parse(fs.readFileSync(credential,'utf8')),now=Math.floor(Date.now()/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const unsigned=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:key.client_email,scope:'https://www.googleapis.com/auth/spreadsheets.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const signer=createSign('RSA-SHA256');signer.update(unsigned);signer.end();
 const auth=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:unsigned+'.'+signer.sign(key.private_key,'base64url')}),signal:AbortSignal.timeout(45000)});
 if(!auth.ok)throw Error('Authentication HTTP '+auth.status);
 const token=await auth.json(),r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+ID+'/values/'+encodeURIComponent("'Posts'!A1:R10000")+'?valueRenderOption=FORMATTED_VALUE',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(45000)});
 if(!r.ok)throw Error('Sheet read HTTP '+r.status+'; this reader may need Viewer sharing');
 const data=await r.json(),values=data.values;
 if(!values?.length||values.length>=10000)throw Error('Missing data or reader capacity reached');
 const width=values[0].length,normalized=values.map(row=>Array.from({length:width},(_,i)=>String(row[i]??'')));
 const snapshot={checked_at:new Date().toISOString(),spreadsheet_id:ID,values:normalized};
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
 if(expectedFile){const expected=JSON.parse(fs.readFileSync(expectedFile,'utf8'));if(JSON.stringify(normalized)!==JSON.stringify(expected.values))throw Error('Full snapshot differs from expected; inspect by IDs before proceeding');}
 const status=values[0].indexOf('Publication status'),counts={};for(const row of normalized.slice(1)){if(row.every(v=>!v))continue;counts[row[status]]=(counts[row[status]]||0)+1;}
 console.log(JSON.stringify({snapshot_saved:true,records:normalized.length-1,statuses:counts,sheet_modified:false},null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
