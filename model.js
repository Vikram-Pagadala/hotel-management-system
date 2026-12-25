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
  function available(reservations, roomId,start,end,operations=null) {
    nights(start,end);
    return rooms.some(r=>r.id===roomId) && !maintenanceOpen(operations,roomId) && !reservations.some(r=>r.roomId===roomId && active(r) && overlaps(start,end,r.start,r.end));
  }
  function create(reservations, input, day=today(),operations=null) {
    const {roomId,start,end}=input;
    const room=rooms.find(r=>r.id===roomId);
    if(!room) throw Error('Select a valid room.');
    const length=nights(start,end);
    if(!date(day)||start<day) throw Error('Arrival must be today or later.');
    if(length>30) throw Error('Demo stays are limited to 30 nights.');
    if(!available(reservations,roomId,start,end,operations)) throw Error('Room is unavailable for the selected dates.');
    const serial=reservations.reduce((max,r)=>Math.max(max,Number(r.id.replace(/^HH-/,''))||0),1000)+1;
    return {id:'HH-'+serial,guest:'Demo Guest '+serial,roomId,start,end,status:'Reserved',rate:room.rate};
  }
  function transition(reservations,id,next,day=today(),operations=null) {
    if(!date(day)) throw Error('Invalid operational date.');
    const r=reservations.find(x=>x.id===id);
    if(!r) throw Error('Unknown reservation.');
    const allowed={Reserved:['Checked in','Cancelled'],'Checked in':['Checked out'],'Checked out':[],Cancelled:[]};
    if(!allowed[r.status]?.includes(next)) throw Error('That status transition is not allowed.');
    if(next==='Checked in' && (day<r.start||day>=r.end)) throw Error('Check-in is allowed only within the stay period.');
    if(next==='Checked in' && maintenanceOpen(operations,r.roomId)) throw Error('Complete room maintenance before check-in.');
    if(next==='Checked in' && operations && operations.housekeeping[r.roomId]!=='Ready') throw Error('Mark the room ready after housekeeping before check-in.');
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
  function dashboard(reservations,day=today(),operations=null) {
    const occupied=rooms.filter(room=>reservations.some(r=>r.roomId===room.id&&r.status==='Checked in')).length;
    const unavailable=rooms.filter(room=>!available(reservations,room.id,day,offset(day,1),operations)||reservations.some(r=>r.roomId===room.id&&r.status==='Checked in')).length;
    const arrivals=reservations.filter(r=>r.start===day&&r.status==='Reserved').length;
    const departures=reservations.filter(r=>r.end<=day&&r.status==='Checked in').length;
    const projected=reservations.filter(r=>active(r)&&r.start<=day&&day<r.end).reduce((n,r)=>n+r.rate,0);
    return {occupied,available:rooms.length-unavailable,arrivals,departures,projected,occupancy:Math.round(occupied/rooms.length*100)};
  }
  function roomStatus(reservations,roomId,day=today(),operations=null) {
    if(reservations.some(r=>r.roomId===roomId&&r.status==='Checked in')) return 'Occupied';
    if(maintenanceOpen(operations,roomId)) return 'Maintenance';
    if(!available(reservations,roomId,day,offset(day,1),operations)) return 'Reserved';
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
  const HK=['Ready','Needs cleaning','Cleaning'];
  const ISSUES=['Lighting','HVAC','Water fixture','Furniture','Door hardware','Other demo task'];
  const V2='harbour-house-workspace-v2';
  const roomExists=id=>rooms.some(r=>r.id===id);
  const occupied=(bookings,id)=>bookings.some(r=>r.roomId===id&&r.status==='Checked in');
  function seedOps(day=today()) {
    return {housekeeping:Object.fromEntries(rooms.map(r=>[r.id,r.id==='202'?'Needs cleaning':r.id==='201'?'Cleaning':'Ready'])),
      tickets:[{id:'MT-1',roomId:'301',issue:'Lighting',opened:offset(day,-2),closed:null},
               {id:'MT-2',roomId:'102',issue:'Door hardware',opened:offset(day,-5),closed:offset(day,-3)}],
      conditionLog:[{roomId:'201',day,from:'Needs cleaning',to:'Cleaning'},
                    {roomId:'202',day,from:'Ready',to:'Needs cleaning'}]};
  }
  function maintenanceOpen(ops,roomId) { return !!ops?.tickets.some(t=>t.roomId===roomId&&t.closed===null); }
  function recordCondition(ops,roomId,next,day=today()) {
    const from=ops.housekeeping[roomId];
    if(from===next)return ops;
    return {...ops,housekeeping:{...ops.housekeeping,[roomId]:next},conditionLog:[...ops.conditionLog,{roomId,day,from,to:next}]};
  }
  function housekeeping(ops,bookings,roomId,next,day=today()) {
    if(!roomExists(roomId)||!date(day)||!HK.includes(next)) throw Error('Invalid room or housekeeping status.');
    if(occupied(bookings,roomId)||maintenanceOpen(ops,roomId)) throw Error('Housekeeping changes are blocked while occupied or in maintenance.');
    const allowed={'Ready':['Needs cleaning'],'Needs cleaning':['Cleaning'],'Cleaning':['Ready']};
    if(!allowed[ops.housekeeping[roomId]]?.includes(next)) throw Error('Follow the housekeeping status sequence.');
    return recordCondition(ops,roomId,next,day);
  }
  function openTicket(ops,bookings,roomId,issue,day=today()){
    if(!roomExists(roomId)||!ISSUES.includes(issue)||!date(day))throw Error('Choose a valid room and simulated issue.');
    if(occupied(bookings,roomId))throw Error('Check out the guest before taking an occupied room out of service.');
    if(maintenanceOpen(ops,roomId))throw Error('This room already has an open maintenance ticket.');
    const serial=ops.tickets.reduce((max,t)=>Math.max(max,Number(t.id.slice(3))||0),0)+1;
    return {...ops,tickets:[...ops.tickets,{id:'MT-'+serial,roomId,issue,opened:day,closed:null}]};
  }
  function closeTicket(ops,id,day=today()){
    const ticket=ops.tickets.find(t=>t.id===id);
    if(!ticket||ticket.closed!==null||!date(day)||day<ticket.opened)throw Error('Select an open maintenance ticket.');
    const next={...ops,tickets:ops.tickets.map(t=>t.id===id?{...t,closed:day}:t)};
    return recordCondition(next,ticket.roomId,'Needs cleaning',day);
  }
  function transitionWorkspace(workspace,id,next,day=today()) {
    const r=workspace.bookings.find(b=>b.id===id);
    const bookings=transition(workspace.bookings,id,next,day,workspace.operations);
    return {bookings, operations:next==='Checked out'?recordCondition(workspace.operations,r.roomId,'Needs cleaning',day):workspace.operations};
  }
  function loadWorkspace(storage,day=today()){
    try{
      const raw=storage?.getItem(V2);
      if(raw){
        const w=JSON.parse(raw),o=w.operations;
        if(w&&Array.isArray(w.bookings)&&w.bookings.every(r=>r&&/^HH-\d+$/.test(r.id)&&/^Demo Guest \d+$/.test(r.guest)&&rooms.some(x=>x.id===r.roomId&&x.rate===r.rate)&&date(r.start)&&date(r.end)&&r.start<r.end&&['Reserved','Checked in','Checked out','Cancelled'].includes(r.status)) &&
           o&&rooms.every(r=>HK.includes(o.housekeeping?.[r.id]))&&Array.isArray(o.tickets)&&o.tickets.every(t=>t&&/^MT-\d+$/.test(t.id)&&roomExists(t.roomId)&&ISSUES.includes(t.issue)&&date(t.opened)&&(t.closed===null||(date(t.closed)&&t.closed>=t.opened)))&&Array.isArray(o.conditionLog)&&o.conditionLog.every(x=>x&&roomExists(x.roomId)&&date(x.day)&&HK.includes(x.from)&&HK.includes(x.to)))return w;
      }
    }catch{}
    const bookings=load(storage,day), operations=seedOps(day);
    // Avoid marking migrated occupied rooms as offline or dirty.
    operations.tickets=operations.tickets.filter(t=>t.closed!==null||!occupied(bookings,t.roomId));
    rooms.filter(r=>occupied(bookings,r.id)).forEach(r=>{operations.housekeeping[r.id]='Ready';});
    return {bookings,operations};
  }
  function saveWorkspace(storage,w){try{storage.setItem(V2,JSON.stringify(w));return true;}catch{return false;}}
  function forecast(bookings,ops,start,end,type='all'){
    const length=nights(start,end);
    if(length>31)throw Error('Forecast is limited to 31 nights.');
    const group=rooms.filter(r=>type==='all'||r.type===type);
    if(!group.length)throw Error('Select a valid room type.');
    const rows=[];
    for(let i=0;i<length;i++){
      const day=offset(start,i), booked=group.filter(r=>bookings.some(b=>active(b)&&b.roomId===r.id&&b.start<=day&&day<b.end));
      const blocked=group.filter(r=>maintenanceOpen(ops,r.id));
      rows.push({date:day,roomType:type,capacity:group.length,booked:booked.length,blockedNow:blocked.length,bookedBlocked:booked.filter(r=>blocked.includes(r)).length,
        projected:booked.reduce((sum,r)=>sum+r.rate,0)});
    }
    return rows;
  }
  function forecastCSV(rows){
    return ['date,room_type,capacity,booked_rooms,currently_blocked_rooms,booked_and_blocked_rooms,projected_room_revenue_inr',...rows.map(r=>[r.date,r.roomType,r.capacity,r.booked,r.blockedNow,r.bookedBlocked,r.projected].join(','))].join('\n')+'\n';
  }
  return {rooms,date,today,offset,overlaps,nights,available,create,transition,seed,dashboard,roomStatus,load,save,HK,ISSUES,seedOps,maintenanceOpen,housekeeping,openTicket,closeTicket,transitionWorkspace,loadWorkspace,saveWorkspace,forecast,forecastCSV};
});
