const {test}=require('node:test');
const assert=require('node:assert/strict');
const H=require('./model');
const day='2026-12-25';
test('seed contains ten rooms, synthetic stays and dashboard totals',()=>{
 const seed=H.seed(day);assert.equal(H.rooms.length,10);assert.equal(seed.length,6);assert.ok(seed.every(x=>/^Demo Guest \d+$/.test(x.guest)));
 const s=H.dashboard(seed,day);assert.equal(s.occupied,2);assert.equal(s.arrivals,1);assert.equal(s.available,7);assert.equal(s.occupancy,20);
});
test('date validation and half-open boundaries',()=>{
 assert.equal(H.date('2026-02-31'),false);assert.equal(H.date('2024-02-29'),true);assert.throws(()=>H.nights(day,day));assert.equal(H.offset('2024-02-28',1),'2024-02-29');assert.equal(H.nights(day,H.offset(day,3)),3);
 assert.ok(!H.overlaps(day,H.offset(day,1),H.offset(day,1),H.offset(day,2)));
});
test('collision rejected, back-to-back stay accepted',()=>{
 let data=H.seed(day);assert.throws(()=>H.create(data,{roomId:'103',start:day,end:H.offset(day,1)},day), /unavailable/);
 const r=H.create(data,{roomId:'103',start:H.offset(day,2),end:H.offset(day,3)},day);assert.equal(r.roomId,'103');assert.equal(r.status,'Reserved');assert.equal(r.id,'HH-1007');
});
test('date and invalid room checks',()=>{
 assert.throws(()=>H.create([],{roomId:'999',start:day,end:H.offset(day,1)},day),/valid room/);
 assert.throws(()=>H.create([],{roomId:'101',start:H.offset(day,-1),end:day},day),/today/);
 assert.throws(()=>H.create([],{roomId:'101',start:day,end:H.offset(day,31)},day),/30 nights/);
});
test('check in followed by checkout, cancellation releases future nights',()=>{
 let data=H.seed(day);data=H.transition(data,'HH-1002','Checked in',day);assert.equal(H.roomStatus(data,'103',day),'Occupied');
 data=H.transition(data,'HH-1002','Checked out',day);assert.equal(H.roomStatus(data,'103',day),'Available');
 data=H.transition(data,'HH-1004','Cancelled',day);assert.ok(H.available(data,'302',H.offset(day,1),H.offset(day,2)));
 assert.throws(()=>H.transition(data,'HH-1002','Reserved',day));assert.throws(()=>H.transition(data,'HH-1005','Cancelled',day));
});
test('cannot check in early or before previous guest checks out',()=>{
 const data=H.seed(day);
 assert.throws(()=>H.transition(data,'HH-1004','Checked in',day),/stay period/);
 const next=H.create(data,{roomId:'101',start:H.offset(day,1),end:H.offset(day,2)},day);
 assert.throws(()=>H.transition([...data,next],next.id,'Checked in',H.offset(day,1)),/still checked in/);
});
test('storage roundtrip and graceful failure',()=>{
 const mem=new Map(),storage={getItem:key=>mem.get(key),setItem:(key,value)=>mem.set(key,value)};
 const data=H.seed(day);assert.equal(H.save(storage,data),true);assert.deepEqual(H.load(storage,day),data);assert.equal(H.save(null,data),false);assert.deepEqual(H.load(null,day),data);
});
test('maintenance blocks booking and check-in, resolving requires housekeeping',()=>{
 let ops=H.seedOps(day);
 let data=H.seed(day);
 assert.equal(H.roomStatus(data,'301',day,ops),'Maintenance');
 assert.equal(H.available(data,'301',day,H.offset(day,2),ops),false);
 assert.throws(()=>H.create(data,{roomId:'301',start:day,end:H.offset(day,1)},day,ops),/unavailable/);
 ops=H.openTicket(ops,data,'103','HVAC',day);
 assert.throws(()=>H.transition(data,'HH-1002','Checked in',day,ops),/maintenance/);
 assert.throws(()=>H.openTicket(ops,data,'103','Furniture',day),/already/);
 assert.throws(()=>H.openTicket(ops,data,'101','Lighting',day),/occupied/);
 const ticket=ops.tickets.at(-1);
 ops=H.closeTicket(ops,ticket.id,day);
 assert.equal(ops.tickets.at(-1).closed,day);assert.equal(ops.housekeeping['103'],'Needs cleaning');
 assert.throws(()=>H.transition(data,'HH-1002','Checked in',day,ops),/housekeeping/);
 ops=H.housekeeping(ops,data,'103','Cleaning',day);ops=H.housekeeping(ops,data,'103','Ready',day);
 data=H.transition(data,'HH-1002','Checked in',day,ops);assert.equal(H.roomStatus(data,'103',day,ops),'Occupied');
});
test('checkout marks room dirty and records condition change',()=>{
 let w={bookings:H.seed(day),operations:H.seedOps(day)};
 w=H.transitionWorkspace(w,'HH-1001','Checked out',day);
 assert.equal(w.operations.housekeeping['101'],'Needs cleaning');assert.equal(w.operations.conditionLog.at(-1).roomId,'101');
 assert.throws(()=>H.housekeeping(w.operations,w.bookings,'101','Ready',day),/sequence/);
 assert.throws(()=>H.housekeeping(w.operations,w.bookings,'203','Needs cleaning',day),/occupied/);
});
test('forecast filters room types, exposes blocked overlap and exports CSV',()=>{
 let data=H.seed(day),ops=H.openTicket(H.seedOps(day),data,'302','Furniture',day);
 const rows=H.forecast(data,ops,H.offset(day,1),H.offset(day,3),'Harbour Suite');
 assert.equal(rows.length,2);assert.equal(rows[0].capacity,2);assert.equal(rows[0].booked,1);assert.equal(rows[0].bookedBlocked,1);assert.equal(rows[0].blockedNow,2);
 assert.match(H.forecastCSV(rows),/currently_blocked_rooms/);assert.match(H.forecastCSV(rows),/Harbour Suite,2,1,2,1,7500/);
 assert.throws(()=>H.forecast(data,ops,day,H.offset(day,32)),/31 nights/);
});
test('new workspace persistence and migration preserve legacy reservations',()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
 const data=H.seed(day);H.save(storage,data);
 let workspace=H.loadWorkspace(storage,day);assert.deepEqual(workspace.bookings,data);
 workspace.operations=H.openTicket(workspace.operations,data,'104','Lighting',day);
 assert.equal(H.saveWorkspace(storage,workspace),true);assert.deepEqual(H.loadWorkspace(storage,day),workspace);
});

const reportApi=require('./report-kit.js');

test('filtered reports preserve inclusive ranges, status and undated records',()=>{
 const {filterRows}=reportApi;
 const rows=[{start:'2027-01-01',end:'2027-01-02',status:'Open',cells:[1]},{start:'2027-01-03',end:'2027-01-03',status:'Closed',cells:[2]}];
 assert.equal(filterRows(rows,'2027-01-02','2027-01-02').length,1);
 assert.equal(filterRows(rows,'2027-01-03','2027-01-03','Closed').length,1);
 assert.equal(filterRows(rows,'2027-01-04','2027-01-05').length,0);
 assert.throws(()=>filterRows(rows,'2027-02-30',''));
 assert.throws(()=>filterRows(rows,'2027-01-03','2027-01-02'));
 assert.equal(filterRows([{status:'Open',cells:[3]}],'2027-01-01','2027-01-01','Open',false).length,1);
 assert.equal(rows.length,2);
});
test('filtered CSV escapes formula strings, quotes, and integer INR paise',()=>{
 const {toCSV,cash,inr,sum}=reportApi;
 const rows=[{cells:['=cmd()','a,"b"',cash(12500,100)]},{cells:[' \t@formula','sample',cash(2500,100)]}];
 const csv=toCSV(['label','detail','net_inr_paise'],rows);
 assert.ok(csv.includes("\"'=cmd()\""));
 assert.ok(csv.includes('"a,""b"""'));
 assert.ok(csv.includes('"12500"'));
 assert.ok(csv.includes("\"' \t@formula\""));
 assert.equal(sum(rows,2),15000);
 assert.equal(inr(15000,100),'₹150.00');
});
