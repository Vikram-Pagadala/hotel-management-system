// Project-specific, action-target walkthrough; navigation only.
const config = {
  "brand": "Harbour House",
  "steps": [
    [
      "Start a booking",
      "#overview",
      "#overview .hero a[href=\"#new-reservation\"]",
      "Click Online reservation, outlined in blue, to open the booking form. Next will take you to the room inventory without changing records."
    ],
    [
      "Filter rooms",
      "#rooms",
      "#roomTypeFilter",
      "Open the outlined Room type selector to choose a room category. The adjacent Room status selector narrows availability."
    ],
    [
      "Choose arrival",
      "#new-reservation",
      "#arrival",
      "Click the outlined Arrival date field and pick a future date. Departure must be later than arrival."
    ],
    [
      "Choose departure",
      "#new-reservation",
      "#departure",
      "Click the outlined Departure date field. The available room list will update."
    ],
    [
      "Select an available room",
      "#new-reservation",
      "#roomSelect",
      "Open the outlined Room selector and choose a free room. The estimated sample price appears below."
    ],
    [
      "Create a sample reservation",
      "#new-reservation",
      "#bookBtn",
      "Click the outlined Create reservation button only when you want to save a valid sample booking. The tour never creates bookings automatically."
    ],
    [
      "Find a reservation",
      "#reservations",
      "#filter",
      "Open the outlined reservation Status filter. Use the row actions to check in, check out or cancel a reservation; the tour does not execute them."
    ],
    [
      "Check room readiness",
      "#housekeeping",
      "#houseFilter",
      "Open the outlined Condition filter. Choose Ready, Needs cleaning or Cleaning, then inspect eligible next-action buttons."
    ],
    [
      "Select a maintenance room",
      "#maintenance",
      "#ticketRoom",
      "Open the outlined Room selector, choose an eligible room and a sample issue. Submit only when you want to open a ticket."
    ],
    [
      "Run a forecast",
      "#reports",
      "#forecastStart",
      "Click the outlined forecast From date field, choose the end date and optionally room type to update projected room nights."
    ],
    [
      "Export the forecast",
      "#reports",
      "#exportForecast",
      "Click the outlined Download CSV button to download the currently displayed forecast when available."
    ],
    ["Reports & exports","#reports",".report-kit select","Choose the outlined Report type, then Status and From/To dates if available. Use Export filtered CSV or Print / Save as PDF for matching rows. Reset filters clears the choices. Finish closes the guide."]
  ]
};
(() => {
  'use strict';
  const key = config.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-tour-dismissed-v1';
  let step = 0, active = false, priorFocus = null, target = null;
  const el = id => document.getElementById(id);
  const panel = document.createElement('section');
  panel.className = 'site-tour'; panel.id = 'site-tour-panel'; panel.hidden = true;
  panel.setAttribute('role', 'region'); panel.setAttribute('aria-labelledby', 'site-tour-heading');
  panel.innerHTML = '<div class="site-tour-top"><span id="site-tour-progress"></span><button type="button" id="site-tour-close" class="site-tour-close" aria-label="Close walkthrough">×</button></div><h2 tabindex="-1" id="site-tour-heading"></h2><p id="site-tour-text" aria-live="polite"></p><div class="site-tour-actions"><button type="button" id="site-tour-locate">Locate control</button><button type="button" id="site-tour-skip">Skip tour</button><button type="button" id="site-tour-prev">Back</button><button type="button" class="site-tour-primary" id="site-tour-next">Next</button></div>';
  document.body.append(panel);
  const pointer=document.createElement('span');pointer.id='guide-pointer';pointer.className='guide-pointer';pointer.hidden=true;pointer.textContent='➜';pointer.setAttribute('aria-hidden','true');document.body.append(pointer);
  const opener=el('site-tour-open');
  opener.setAttribute('aria-controls', panel.id); opener.setAttribute('aria-expanded', 'false');
  function placePointer(){if(!target||!target.getBoundingClientRect||!pointer.style)return;const rect=target.getBoundingClientRect();pointer.hidden=rect.bottom<60||rect.top>window.innerHeight-35;const above=rect.left<36;pointer.style.left=Math.max(4,above?rect.left+12:rect.left-32)+'px';pointer.style.top=Math.max(4,above?rect.top-32:rect.top+Math.min(rect.height/2,24)-16)+'px';pointer.style.transform=above?'rotate(90deg)':'none';}
  function highlight() {
    if(target)target.classList.remove('site-tour-target');
    target=null;pointer.hidden=true;
    if(!active)return;
    const current=config.steps[step];
    if(location.hash!==current[1] && !(step===0&&!location.hash))return;
    target=document.querySelector(current[2]);
    if(target){target.classList.add('site-tour-target');placePointer();}
  }
  function navigate() {
    const current=config.steps[step];
    if(location.hash!==current[1])location.hash=current[1];
    // Allow the page’s own route handler to render the destination first.
    setTimeout(()=>{if(!active||config.steps[step]!==current)return;highlight();target?.scrollIntoView({block:'start',behavior:'auto'});placePointer();},50);
  }
  function showStep(move) {
    const current=config.steps[step];
    el('site-tour-progress').textContent='EXPLORE · STEP '+(step+1)+' OF '+config.steps.length;
    el('site-tour-heading').textContent=current[0];
    el('site-tour-text').textContent=current[3];
    el('site-tour-prev').disabled=step===0;
    el('site-tour-next').textContent=step===config.steps.length-1?'Finish':'Next →';
    if(move)navigate();else highlight();
    el('site-tour-heading').focus({preventScroll:true});
  }
  function open(move=false) {
    if(active)return;
    priorFocus=document.activeElement;step=0;active=true;panel.hidden=false;
    document.body.classList.add('site-tour-active');opener.setAttribute('aria-expanded','true');
    showStep(true);
  }
  function close() {
    if(!active)return;
    const hadFocus=panel.contains(document.activeElement);
    active=false;panel.hidden=true;pointer.hidden=true;document.body.classList.remove('site-tour-active');opener.setAttribute('aria-expanded','false');
    if(target)target.classList.remove('site-tour-target');
    try{localStorage.setItem(key,'1');}catch{}
    if(hadFocus){const destination=priorFocus?.isConnected&&priorFocus!==document.body?priorFocus:opener;destination.focus({preventScroll:true});}
  }
  opener.addEventListener('click',()=>{if(active)close();else open(true);});
  el('site-tour-close').addEventListener('click',close);el('site-tour-skip').addEventListener('click',close);
  el('site-tour-locate').addEventListener('click',()=>{highlight();target?.scrollIntoView({block:'start',behavior:'auto'});placePointer();target?.focus({preventScroll:true});});
  el('site-tour-prev').addEventListener('click',()=>{if(step>0){step--;showStep(true);}});
  el('site-tour-next').addEventListener('click',()=>{if(step===config.steps.length-1)close();else{step++;showStep(true);}});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  window.addEventListener('hashchange',()=>setTimeout(highlight,50));window.addEventListener('scroll',placePointer,{passive:true});window.addEventListener('resize',placePointer);
  let dismissed=false;try{dismissed=localStorage.getItem(key)==='1';}catch{}
  if(!dismissed){if(document.body.dataset?.access==='locked')window.addEventListener('workspace:open',()=>open(false),{once:true});else open(false);}
  window.addEventListener('workspace:close',close);
})();
