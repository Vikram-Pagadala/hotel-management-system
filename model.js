/* Harbour House — local, fictional hotel operations model. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hotel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const rooms = [
    {id:'101',type:'Classic Queen',rate:3200},{id:'102',type:'Classic Queen',rate:3200},
    {id:'103',type:'Classic King',rate:3800},{id:'104',type:'Classic King',rate:3800},
    {id:'201',type:'Garden Twin',rate:4200},{id:'202',type:'Garden Twin',rate:4200},
    {id:'203',type:'Premium King',rate:5200},{id:'204',type:'Premium King',rate:5200},
    {id:'301',type:'Harbour Suite',rate:7500},{id:'302',type:'Harbour Suite',rate:7500}
  ];
  const active = r => r.status === 'Reserved' || r.status === 'Checked in';
  const date = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s;
  const iso = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  const today = () => iso(new Date());
  function offset(day, n) { if(!date(day)) throw Error('Invalid date'); const d=new Date(day+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
  function overlaps(a,b,c,d) { return a < d && c < b; }
  function nights(start,end) { if(!date(start)||!date(end)||start>=end) throw Error('Departure must follow arrival.'); return (Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000; }
  function available(reservations, roomId,start,end) {
    nights(start,end);
    return rooms.some(r=>r.id===roomId) && !reservations.some(r=>r.roomId===roomId && active(r) && overlaps(start,end,r.start,r.end));
  }
  function create(reservations, input, day=today()) {
    const {roomId,start,end}=input;
    const room=rooms.find(r=>r.id===roomId);
    if(!room) throw Error('Select a valid room.');
    const length=nights(start,end);
    if(!date(day)||start<day) throw Error('Arrival must be today or later.');
    if(length>30) throw Error('Demo stays are limited to 30 nights.');
    if(!available(reservations,roomId,start,end)) throw Error('Room is unavailable for the selected dates.');
    const serial=reservations.reduce((max,r)=>Math.max(max,Number(r.id.replace(/^HH-/,''))||0),1000)+1;
    return {id:'HH-'+serial,guest:'Demo Guest '+serial,roomId,start,end,status:'Reserved',rate:room.rate};
  }
  function transition(reservations,id,next,day=today()) {
    if(!date(day)) throw Error('Invalid operational date.');
    const r=reservations.find(x=>x.id===id);
    if(!r) throw Error('Unknown reservation.');
    const allowed={Reserved:['Checked in','Cancelled'],'Checked in':['Checked out'],'Checked out':[],Cancelled:[]};
    if(!allowed[r.status]?.includes(next)) throw Error('That status transition is not allowed.');
    if(next==='Checked in' && (day<r.start||day>=r.end)) throw Error('Check-in is allowed only within the stay period.');
    if(next==='Checked in' && reservations.some(x=>x.id!==id&&x.roomId===r.roomId&&x.status==='Checked in')) throw Error('Another guest is still checked in to this room.');
    return reservations.map(x=>x.id===id?{...x,status:next}:x);
  }
  function seed(day=today()) {
    const items=[
      ['1001','101',-1,1,'Checked in'],['1002','103',0,2,'Reserved'],
      ['1003','203',0,3,'Checked in'],['1004','302',1,4,'Reserved'],
      ['1005','202',-4,-1,'Checked out'],['1006','104',2,4,'Reserved']
    ];
    return items.map(([id,roomId,a,b,status])=>({id:'HH-'+id,guest:'Demo Guest '+id,roomId,start:offset(day,a),end:offset(day,b),status,rate:rooms.find(x=>x.id===roomId).rate}));
  }
  function dashboard(reservations,day=today()) {
    const occupied=rooms.filter(room=>reservations.some(r=>r.roomId===room.id&&r.status==='Checked in')).length;
    const unavailable=rooms.filter(room=>!available(reservations,room.id,day,offset(day,1))||reservations.some(r=>r.roomId===room.id&&r.status==='Checked in')).length;
    const arrivals=reservations.filter(r=>r.start===day&&r.status==='Reserved').length;
    const departures=reservations.filter(r=>r.end<=day&&r.status==='Checked in').length;
    const projected=reservations.filter(r=>active(r)&&r.start<=day&&day<r.end).reduce((n,r)=>n+r.rate,0);
    return {occupied,available:rooms.length-unavailable,arrivals,departures,projected,occupancy:Math.round(occupied/rooms.length*100)};
  }
  function roomStatus(reservations,roomId,day=today()) {
    if(reservations.some(r=>r.roomId===roomId&&r.status==='Checked in')) return 'Occupied';
    if(!available(reservations,roomId,day,offset(day,1))) return 'Reserved';
    return 'Available';
  }
  const KEY='harbour-house-demo-v1';
  function load(storage,day=today()) {
    try{
      const raw=storage.getItem(KEY); if(!raw)return seed(day);
      const val=JSON.parse(raw);
      if(!Array.isArray(val) || !val.every(r=>r&&/^HH-\d+$/.test(r.id)&&/^Demo Guest \d+$/.test(r.guest)&&rooms.some(x=>x.id===r.roomId&&x.rate===r.rate)&&date(r.start)&&date(r.end)&&r.start<r.end&&['Reserved','Checked in','Checked out','Cancelled'].includes(r.status))) return seed(day);
      return val;
    } catch {return seed(day);}
  }
  function save(storage,reservations) { try{storage.setItem(KEY,JSON.stringify(reservations));return true;}catch{return false;} }
  return {rooms,date,today,offset,overlaps,nights,available,create,transition,seed,dashboard,roomStatus,load,save};
});
