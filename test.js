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
