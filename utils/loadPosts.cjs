// Fetch page 0, report it at once, then fetch the remaining pages a few at a time.
// onBatch receives every post loaded so far, in page order, without duplicates.
async function loadPosts(fetchPage, onBatch, concurrency = 3) {
 const attempt=async page=>{
  try{return await fetchPage(page);}
  catch(error){if(error.name==='AbortError')throw error;return fetchPage(page);}
 };
 const first=await attempt(0);
 const pages=[first.posts];
 const total=first.total;
 const report=()=>{
  const seen=new Set();
  onBatch(pages.flatMap(p=>p||[]).filter(p=>!seen.has(p.id)&&seen.add(p.id)),total);
 };
 report();
 let next=1;
 const worker=async()=>{
  while(next<first.pageCount){
   const page=next++;
   pages[page]=(await attempt(page)).posts;
   report();
  }
 };
 await Promise.all(Array.from({length:concurrency},worker));
}
module.exports={loadPosts};
