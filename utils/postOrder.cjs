// Newest first; undated posts last; then author and headline. Matches the page's default sort,
// so the first page served is the first page shown.
function newestFirst(posts) {
 return [...posts].sort((a,b)=>{
  if(a.posted_iso!==b.posted_iso){
   if(!a.posted_iso)return 1;
   if(!b.posted_iso)return -1;
   return a.posted_iso<b.posted_iso?1:-1;
  }
  return a.author.localeCompare(b.author)||a.headline.localeCompare(b.headline);
 });
}
module.exports={newestFirst};
