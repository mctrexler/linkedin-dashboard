// Presentation only: UTC avoids shifting calendar dates with the viewer's time zone.
function isoWeekMonday(value){
 const match=/^(\d{4})-W(\d{2})$/.exec(String(value||''));
 if(!match)return null;
 const year=Number(match[1]),week=Number(match[2]);if(week<1||week>53)return null;
 const date=new Date(Date.UTC(year,0,4));date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7)+(week-1)*7);
 const thursday=new Date(date);thursday.setUTCDate(date.getUTCDate()+3);
 return thursday.getUTCFullYear()===year?date:null;
}
function calendarDate(value){
 if(value instanceof Date)return Number.isNaN(value.getTime())?null:new Date(Date.UTC(value.getUTCFullYear(),value.getUTCMonth(),value.getUTCDate()));
 const text=String(value||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return null;
 const date=new Date(text+'T00:00:00Z');return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===text?date:null;
}
function postWeekLabel(row){
 let monday=isoWeekMonday(row.iso_week);
 if(!monday){
  const day=[row.posted_iso,row.posted_iso_abs,row.posted_at,row.dateObj,row.dateRaw].map(calendarDate).find(Boolean);
  if(day){monday=new Date(day);monday.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7));}
 }
 if(!monday)return 'Posting week unknown';
 return 'Week of '+new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(monday);
}
module.exports={postWeekLabel};
