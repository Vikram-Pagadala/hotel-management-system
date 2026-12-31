'use strict';
const $ = id=>document.getElementById(id);
const H=window.Hotel, day=H.today();
let storage;
try { storage=window.localStorage; } catch { storage=null; }
let workspace=H.loadWorkspace(storage,day), bookings=workspace.bookings, ops=workspace.operations;
let reportRows=[];
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const fmt=s=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
function node(tag, text, className) {const n=document.createElement(tag); if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}
function message(text,error=false){['formMessage','operationMessage'].forEach(id=>{$(id).textContent=text;$(id).className=error?'error':'success';});}
function persist(){workspace={bookings,operations:ops};if(!H.saveWorkspace(storage,workspace))message('Session updated; browser storage is unavailable.',true);}
function render() {
  const stats=H.dashboard(bookings,day,ops), metrics=$('metrics');metrics.replaceChildren();
  [['Occupied rooms',stats.occupied+'/'+H.rooms.length,stats.occupancy+'% physical occupancy','▤'],['Available tonight',stats.available,'Unbooked room nights','◫'],['Arrivals / departures',stats.arrivals+' / '+stats.departures,'Front desk tasks','⇄'],['Projected room revenue',money(stats.projected),'Sample nightly room rates','₹']].forEach(([label,value,detail,icon])=>{
    const c=node('article',undefined,'metric');const heading=node('div',undefined,'metric-top');heading.append(node('span',label),node('i',icon)); c.append(heading,node('strong',value),node('small',detail)); metrics.append(c);
  });
  renderOverviewCharts();
  const grid=$('roomGrid');grid.replaceChildren();
  H.rooms.forEach(room=>{
    const status=H.roomStatus(bookings,room.id,day,ops);if (($('roomTypeFilter').value!=='all'&&$('roomTypeFilter').value!==room.type)||($('roomStatusFilter').value!=='all'&&$('roomStatusFilter').value!==status))return;const card=node('article',undefined,'room-card '+status.toLowerCase());
    const top=node('div',undefined,'room-top');top.append(node('strong',room.id),node('span',status,'status '+status.toLowerCase()));
    card.append(top,node('span',room.type,'room-type'),node('small',money(room.rate)+' / night'),node('span',ops.housekeeping[room.id],'condition-text'));
    grid.append(card);
  });
  if(!grid.children.length)grid.append(node('p','No rooms match these filters.','caption'));
  const rows=$('bookingRows'), filter=$('filter').value;rows.replaceChildren();
  const items=bookings.slice().sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id)).filter(b=>filter==='all'||b.status===filter);
  if(!items.length){const tr=node('tr');const td=node('td','No reservations with this status.','empty');td.colSpan=5;tr.append(td);rows.append(tr);}
  items.forEach(b=>{
    const tr=node('tr'), guest=node('td');guest.append(node('strong',b.guest),node('small',b.id));
    const stay=node('td');stay.append(node('span',fmt(b.start)+' – '+fmt(b.end)),node('small',H.nights(b.start,b.end)+' night(s)'));
    const badge=node('td');badge.append(node('span',b.status,'status '+b.status.toLowerCase().replace(' ','-')));
    const actions=node('td',undefined,'actions');
    const options=b.status==='Reserved'?(day>=b.start&&day<b.end?['Checked in','Cancelled']:['Cancelled']):b.status==='Checked in'?['Checked out']:[];
    options.forEach(next=>{
      const label={'Checked in':'Check in','Checked out':'Check out','Cancelled':'Cancel'}[next];
      const button=node('button',label,'action-button');button.type='button';
      button.setAttribute('aria-label',label+' '+b.id);button.addEventListener('click',()=>{try{workspace=H.transitionWorkspace({bookings,operations:ops},b.id,next,day);bookings=workspace.bookings;ops=workspace.operations;message(b.id+' updated to '+next+'.');persist();render();}catch(e){message(e.message,true);}});
      actions.append(button);
    });
    if(!options.length)actions.append(node('span','—','muted'));
    tr.append(guest,node('td',b.roomId),stay,badge,actions);rows.append(tr);
  });
  renderAvailability();renderHousekeeping();renderMaintenance();renderForecast();globalThis.PortfolioReports?.refresh();
}
function renderAvailability(){
  const a=$('arrival').value,b=$('departure').value,select=$('roomSelect'),prior=select.value;
  select.replaceChildren();
  let valid=[];
  try{if(a<day||H.nights(a,b)>30) throw Error();valid=H.rooms.filter(r=>H.available(bookings,r.id,a,b,ops));}catch{}
  if(!valid.length){const option=node('option','No rooms available');option.value='';select.append(option);}
  else valid.forEach(r=>{const option=node('option',r.id+' · '+r.type+' · '+money(r.rate));option.value=r.id;select.append(option);});
  if(valid.some(r=>r.id===prior))select.value=prior;
  $('bookBtn').disabled=!valid.length;
  const choice=valid.find(r=>r.id===select.value);
  if(choice){const n=H.nights(a,b);$('estimate').textContent=n+' night(s) × '+money(choice.rate)+' = '+money(n*choice.rate)+' (simulated)';}
  else $('estimate').textContent='Choose a valid future date range (maximum 30 nights) with an available room.';
}
$('todayLabel').textContent=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium'}).format(new Date());
$('arrival').min=day;$('arrival').value=day;$('departure').min=H.offset(day,1);$('departure').value=H.offset(day,1);
$('arrival').addEventListener('change',()=>{if(H.date($('arrival').value)){$('departure').min=H.offset($('arrival').value,1);if($('departure').value<=$('arrival').value)$('departure').value=$('departure').min;}renderAvailability();});
$('departure').addEventListener('change',renderAvailability);$('roomSelect').addEventListener('change',renderAvailability);$('filter').addEventListener('change',render);
$('bookingForm').addEventListener('submit',event=>{event.preventDefault();try{const r=H.create(bookings,{roomId:$('roomSelect').value,start:$('arrival').value,end:$('departure').value},day,ops);bookings.push(r);message(r.id+' created for '+r.guest+'.');persist();render();}catch(e){message(e.message,true);}});
$('reset').addEventListener('click',()=>{if(window.confirm('Reset all sample reservations to the original sample records?')){bookings=H.seed(day);ops=H.seedOps(day);$('filter').value='all';message('Sample records restored.');persist();render();}});
document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));link.classList.add('active');}));
function cellRow(tbody, values){const row=node('tr');values.forEach(v=>row.append(v instanceof HTMLElement?v:node('td',String(v))));tbody.append(row);}
function badgeCell(text){const td=node('td');td.append(node('span',text,'status '+text.toLowerCase().replaceAll(' ','-')));return td;}
function actionCell(label,fn){const td=node('td');if(!label){td.append(node('span','—','muted'));return td;}const b=node('button',label,'action-button');b.type='button';b.addEventListener('click',fn);td.append(b);return td;}
function emptyRows(tbody,n,text){if(!tbody.children.length){const td=node('td',text,'empty');td.colSpan=n;cellRow(tbody,[td]);}}
function renderHousekeeping(){
 const summary=$('houseSummary');summary.replaceChildren();
 H.HK.forEach(status=>summary.append(node('span',status+': '+H.rooms.filter(r=>ops.housekeeping[r.id]===status).length)));
 const tbody=$('hkRows');tbody.replaceChildren();
 H.rooms.filter(r=>$('houseFilter').value==='all'||ops.housekeeping[r.id]===$('houseFilter').value).forEach(r=>{
  const state=ops.housekeeping[r.id], roomState=H.roomStatus(bookings,r.id,day,ops);
  const next={'Ready':'Needs cleaning','Needs cleaning':'Cleaning','Cleaning':'Ready'}[state], label={'Ready':'Mark dirty','Needs cleaning':'Start cleaning','Cleaning':'Mark ready'}[state];
  const action=actionCell(roomState==='Occupied'||roomState==='Maintenance'?null:label,()=>{try{ops=H.housekeeping(ops,bookings,r.id,next,day);message('Room '+r.id+' set to '+next+'.');persist();render();}catch(e){message(e.message,true);}});
  cellRow(tbody,[r.id+' · '+r.type,badgeCell(roomState),badgeCell(state),action]);
 });
 emptyRows(tbody,4,'No rooms with this housekeeping condition.');
 const history=$('conditionRows');history.replaceChildren();ops.conditionLog.slice().reverse().forEach(x=>cellRow(history,[x.day,x.roomId,x.from,x.to]));emptyRows(history,4,'No condition changes recorded.');
}
function renderMaintenance(){
 const select=$('ticketRoom'),prior=select.value;select.replaceChildren();
 const rooms=H.rooms.filter(r=>!H.maintenanceOpen(ops,r.id)&&!bookings.some(b=>b.roomId===r.id&&b.status==='Checked in'));
 rooms.forEach(r=>{const o=node('option',r.id+' · '+r.type);o.value=r.id;select.append(o);});
 if(rooms.some(r=>r.id===prior))select.value=prior;
 $('ticketBtn').disabled=!rooms.length;
 const tbody=$('ticketRows');tbody.replaceChildren();
 ops.tickets.slice().reverse().filter(t=>$('ticketFilter').value==='all'||($('ticketFilter').value==='open'?t.closed===null:t.closed!==null)).forEach(t=>{
 const action=node('td');
 if(t.closed===null){const impacted=bookings.filter(b=>b.roomId===t.roomId&&b.status==='Reserved'&&b.end>day).length;action.append(node('small',impacted+' active reservation(s) impacted'));const btn=node('button','Resolve ticket','action-button');btn.type='button';btn.addEventListener('click',()=>{try{ops=H.closeTicket(ops,t.id,day);message(t.id+' resolved. Room '+t.roomId+' needs cleaning.');persist();render();}catch(e){message(e.message,true);}});action.append(btn);}else action.append(node('span','Resolved','status available'));
 cellRow(tbody,[t.id+' / '+t.roomId,t.issue,t.opened,t.closed||'Open',action]);
 });
 emptyRows(tbody,5,'No tickets match this filter.');
}
function renderForecast(){
 const tbody=$('forecastRows'), summary=$('forecastSummary');tbody.replaceChildren();summary.replaceChildren();reportRows=[];
 try{
 if($('forecastStart').value<day)throw Error('Forecast dates must begin today or later.');
 reportRows=H.forecast(bookings,ops,$('forecastStart').value,$('forecastEnd').value,$('forecastType').value);
 let booked=0,capacity=0,projected=0;reportRows.forEach(r=>{booked+=r.booked;capacity+=r.capacity;projected+=r.projected;cellRow(tbody,[r.date,r.capacity,r.booked,r.blockedNow,r.bookedBlocked,money(r.projected)]);});
 summary.append(node('span','Booked room-nights: '+booked+' / '+capacity),node('span','Forecast demand: '+Math.round(booked/capacity*100)+'%'),node('span','Projected revenue: '+money(projected)));
 $('reportMessage').textContent='';
 }catch(e){$('reportMessage').textContent=e.message;}
 $('exportForecast').disabled=!reportRows.length;
}
['roomTypeFilter','forecastType'].forEach(id=>[...new Set(H.rooms.map(r=>r.type))].forEach(type=>{const o=node('option',type);o.value=type;$(id).append(o);}));
H.ISSUES.forEach(issue=>{const o=node('option',issue);o.value=issue;$('ticketIssue').append(o);});
['roomTypeFilter','roomStatusFilter','houseFilter','ticketFilter'].forEach(id=>$(id).addEventListener('change',render));
$('ticketForm').addEventListener('submit',e=>{e.preventDefault();try{ops=H.openTicket(ops,bookings,$('ticketRoom').value,$('ticketIssue').value,day);$('ticketMessage').textContent='Maintenance ticket opened.';message('Maintenance ticket opened.');persist();render();}catch(err){$('ticketMessage').textContent=err.message;}});
$('forecastStart').min=day;$('forecastStart').value=day;$('forecastEnd').min=H.offset(day,1);$('forecastEnd').value=H.offset(day,7);
$('forecastStart').addEventListener('change',()=>{if(H.date($('forecastStart').value)){const min=H.offset($('forecastStart').value,1);$('forecastEnd').min=min;if($('forecastEnd').value<min)$('forecastEnd').value=min;}renderForecast();});
['forecastEnd','forecastType'].forEach(id=>$(id).addEventListener('change',renderForecast));
$('forecastForm').addEventListener('submit',e=>{e.preventDefault();renderForecast();});
$('exportForecast').addEventListener('click',()=>{if(!reportRows.length)return;const file=new Blob([H.forecastCSV(reportRows)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(file);const link=node('a');link.href=url;link.download='harbour-house-demo-forecast.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
render();

function barChart(title,subtitle,rows,max){
 const card=node('article',undefined,'overview-chart');card.append(node('h3',title),node('p',subtitle,'chart-subtitle'));
 rows.forEach(([label,value,variant])=>{const row=node('div',undefined,'chart-row');const text=node('div',undefined,'chart-label');text.append(node('span',label),node('strong',String(value)));
 const track=node('div',undefined,'chart-track');track.setAttribute('aria-hidden','true');const fill=node('span',undefined,'chart-fill '+variant);fill.style.width=(max?Math.max(0,Math.min(100,value/max*100)):0)+'%';track.append(fill);row.append(text,track);card.append(row);});
 return card;
}
function renderOverviewCharts(){
 const c=$('overviewCharts');c.replaceChildren();
 const states=['Available','Reserved','Occupied','Maintenance'];
 c.append(barChart('Room inventory','Today’s room status · count of '+H.rooms.length+' rooms',states.map((status,i)=>[status,H.rooms.filter(r=>H.roomStatus(bookings,r.id,day,ops)===status).length,['green','gold','clay','plum'][i]]),H.rooms.length));
 c.append(barChart('Housekeeping readiness','Current cleaning condition across all rooms',H.HK.map((status,i)=>[status,H.rooms.filter(r=>ops.housekeeping[r.id]===status).length,['green','gold','clay'][i]]),H.rooms.length));
 const days=Number(document.getElementById('dashboard-horizon')?.value||7);
 const horizon=H.forecast(bookings,ops,day,H.offset(day,days));
 c.append(barChart(days+'-night demand','Reserved and checked-in rooms · forecast, not actual occupancy',horizon.map(r=>[fmt(r.date),r.booked,'green']),H.rooms.length));
}

function buildPortfolioReports(){
 const P=globalThis.PortfolioReports;
 return [
 {id:'reservations',title:'Reservations',dated:true,note:'Filters the recorded arrival date, inclusive. Departure is shown for context. Stay estimates use sample nightly INR rates; cancelled stays contribute zero. Not collected revenue.',headers:['Arrival','Departure','Reservation ID','Room','Status','Nights','Stay estimate (INR)'],rows:bookings.map(b=>({start:b.start,end:b.start,status:b.status,cells:[b.start,b.end,b.id,b.roomId,b.status,H.nights(b.start,b.end),P.cash(b.status==='Cancelled'?0:H.nights(b.start,b.end)*b.rate)]})),totals:r=>[['Stay estimates',P.inr(P.sum(r,6))],['Non-cancelled nights',P.sum(r.filter(x=>x.status!=='Cancelled'),5)]]},
 {id:'maintenance',title:'Maintenance tickets',dated:true,note:'Filters the recorded ticket-open date, inclusive. No monetary information is stored for tickets.',headers:['Opened','Closed','Ticket','Room','Issue','Status'],rows:ops.tickets.map(t=>({start:t.opened,end:t.opened,status:t.closed?'Resolved':'Open',cells:[t.opened,t.closed||'Open',t.id,t.roomId,t.issue,t.closed?'Resolved':'Open']}))}
 ];
}
window.addEventListener?.('load',()=>globalThis.PortfolioReports?.mount(document.getElementById('reports'),'Harbour House',buildPortfolioReports),{once:true});
