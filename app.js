'use strict';
const $ = id=>document.getElementById(id);
const H=window.Hotel, day=H.today();
let storage;
try { storage=window.localStorage; } catch { storage=null; }
let bookings=H.load(storage,day);
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const fmt=s=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
function node(tag, text, className) {const n=document.createElement(tag); if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}
function message(text,error=false){$('formMessage').textContent=text;$('formMessage').className=error?'error':'success';}
function persist(){if(!H.save(storage,bookings))message('Session updated; browser storage is unavailable.',true);}
function render() {
  const stats=H.dashboard(bookings,day), metrics=$('metrics');metrics.replaceChildren();
  [['Occupied rooms',stats.occupied+'/'+H.rooms.length,stats.occupancy+'% physical occupancy','▤'],['Available tonight',stats.available,'Unbooked room nights','◫'],['Arrivals / departures',stats.arrivals+' / '+stats.departures,'Front desk tasks','⇄'],['Projected room revenue',money(stats.projected),'Fictional nightly room rates','₹']].forEach(([label,value,detail,icon])=>{
    const c=node('article',undefined,'metric');const heading=node('div',undefined,'metric-top');heading.append(node('span',label),node('i',icon)); c.append(heading,node('strong',value),node('small',detail)); metrics.append(c);
  });
  const grid=$('roomGrid');grid.replaceChildren();
  H.rooms.forEach(room=>{
    const status=H.roomStatus(bookings,room.id,day);const card=node('article',undefined,'room-card '+status.toLowerCase());
    const top=node('div',undefined,'room-top');top.append(node('strong',room.id),node('span',status,'status '+status.toLowerCase()));
    card.append(top,node('span',room.type,'room-type'),node('small',money(room.rate)+' / night'));
    grid.append(card);
  });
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
      button.setAttribute('aria-label',label+' '+b.id);button.addEventListener('click',()=>{try{bookings=H.transition(bookings,b.id,next,day);message(b.id+' updated to '+next+'.');persist();render();}catch(e){message(e.message,true);}});
      actions.append(button);
    });
    if(!options.length)actions.append(node('span','—','muted'));
    tr.append(guest,node('td',b.roomId),stay,badge,actions);rows.append(tr);
  });
  renderAvailability();
}
function renderAvailability(){
  const a=$('arrival').value,b=$('departure').value,select=$('roomSelect'),prior=select.value;
  select.replaceChildren();
  let valid=[];
  try{if(a<day||H.nights(a,b)>30) throw Error();valid=H.rooms.filter(r=>H.available(bookings,r.id,a,b));}catch{}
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
$('bookingForm').addEventListener('submit',event=>{event.preventDefault();try{const r=H.create(bookings,{roomId:$('roomSelect').value,start:$('arrival').value,end:$('departure').value},day);bookings.push(r);message(r.id+' created for '+r.guest+'.');persist();render();}catch(e){message(e.message,true);}});
$('reset').addEventListener('click',()=>{if(window.confirm('Reset all demo reservations to the original fictional data?')){bookings=H.seed(day);$('filter').value='all';message('Demo reset.');persist();render();}});
document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));link.classList.add('active');}));
render();
