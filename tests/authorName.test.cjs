const {test}=require('node:test'),assert=require('node:assert/strict');
const {authorNameKey}=require('../utils/authorName.cjs');
test('author filtering treats accented and unaccented spellings equivalently',()=>{
 for(const name of ['Robert Höglund','Robert Hoglund',' Robert  HÖGLUND ','Robert Ho\u0308glund'])assert.equal(authorNameKey(name),'robert hoglund');
 assert.notEqual(authorNameKey('Robert Vautard'),authorNameKey('Robert Höglund'));
});
