const {test}=require('node:test'),assert=require('node:assert/strict');
const {postWeekLabel}=require('../utils/postWeek.cjs');
test('daily and ISO-week records share a Monday display',()=>{
 assert.equal(postWeekLabel({posted_iso:'2026-10-22'}),'Week of October 19, 2026');
 assert.equal(postWeekLabel({iso_week:'2026-W43'}),'Week of October 19, 2026');
 assert.equal(postWeekLabel({posted_iso:'2026-10-25'}),'Week of October 19, 2026');
 assert.equal(postWeekLabel({posted_iso:'2026-10-26'}),'Week of October 26, 2026');
});
test('year boundaries and leap days use UTC calendar dates',()=>{
 assert.equal(postWeekLabel({iso_week:'2020-W53'}),'Week of December 28, 2020');
 assert.equal(postWeekLabel({posted_iso:'2021-01-01'}),'Week of December 28, 2020');
 assert.equal(postWeekLabel({posted_iso:'2024-02-29'}),'Week of February 26, 2024');
});
test('supplied ISO week takes precedence; missing or invalid data does not invent a week',()=>{
 assert.equal(postWeekLabel({iso_week:'2026-W43',posted_iso:'2026-10-26'}),'Week of October 19, 2026');
 for(const row of [{},{iso_week:'2021-W53'},{posted_iso:'2026-02-30'},{dateRaw:'three weeks ago'}])assert.equal(postWeekLabel(row),'Posting week unknown');
});
