// Match accented/unaccented spellings without rewriting editorial names in the Sheet.
function authorNameKey(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
}
module.exports={authorNameKey};
