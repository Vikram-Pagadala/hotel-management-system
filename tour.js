// Project-specific walkthrough; navigation only.
const config = {
  "brand": "Harbour House",
  "steps": [
    [
      "Welcome to Harbour House",
      "#overview",
      "#overview .section-heading",
      "Explore the dashboard and ten workflows with sample reservations. The tour only navigates between sections; it never changes records."
    ],
    [
      "Explore room inventory",
      "#rooms",
      "#rooms .section-heading",
      "Use Room type and Room status filters. Occupied rooms show checked-in stays; Maintenance blocks new reservations."
    ],
    [
      "Create a reservation",
      "#new-reservation",
      "#new-reservation .section-heading",
      "Choose an arrival and departure. Select a free room to see the simulated rate, then create a reservation. Overlapping stays are rejected."
    ],
    [
      "Check in and check out",
      "#reservations",
      "#reservations .section-heading",
      "Filter the register by status. Check in only within the stay dates when the room is ready; check out an occupied room or cancel a reserved stay."
    ],
    [
      "Housekeeping and readiness",
      "#housekeeping",
      "#housekeeping .section-heading",
      "Use the condition filter and next-action buttons to move rooms through Needs cleaning, Cleaning and Ready. Checkout automatically marks a room dirty. Open the condition history below."
    ],
    [
      "Maintenance tickets",
      "#maintenance",
      "#maintenance .section-heading",
      "Select an unoccupied room and a sample issue category. An open ticket blocks new reservations and check-in; resolve it and complete cleaning to make the room ready. Existing booking impacts are shown."
    ],
    [
      "Reports and local reset",
      "#reports",
      "#reports .section-heading",
      "Choose a forward date range and room type. Review the forecast and download CSV; it is a projection, not actual revenue. Use Reset sample records in the header to restore sample records."
    ]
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
  panel.innerHTML = '<div class="site-tour-top"><span id="site-tour-progress"></span><button type="button" id="site-tour-close" class="site-tour-close" aria-label="Close walkthrough">×</button></div><h2 tabindex="-1" id="site-tour-heading"></h2><p id="site-tour-text" aria-live="polite"></p><div class="site-tour-actions"><button type="button" id="site-tour-skip">Skip tour</button><button type="button" id="site-tour-prev">Back</button><button type="button" class="site-tour-primary" id="site-tour-next">Next</button></div>';
  document.body.append(panel);
  const opener=el('site-tour-open');
  opener.setAttribute('aria-controls', panel.id); opener.setAttribute('aria-expanded', 'false');
  function highlight() {
    if(target)target.classList.remove('site-tour-target');
    target=null;
    if(!active)return;
    const current=config.steps[step];
    if(location.hash!==current[1] && !(step===0&&!location.hash))return;
    target=document.querySelector(current[2]);
    if(target)target.classList.add('site-tour-target');
  }
  function navigate() {
    const current=config.steps[step];
    if(location.hash!==current[1])location.hash=current[1];
    // Allow the page’s own route handler to render the destination first.
    setTimeout(()=>{if(!active||config.steps[step]!==current)return;highlight();target?.scrollIntoView({block:'start',behavior:'auto'});},50);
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
    showStep(move);
  }
  function close() {
    if(!active)return;
    const hadFocus=panel.contains(document.activeElement);
    active=false;panel.hidden=true;document.body.classList.remove('site-tour-active');opener.setAttribute('aria-expanded','false');
    if(target)target.classList.remove('site-tour-target');
    try{localStorage.setItem(key,'1');}catch{}
    if(hadFocus){const destination=priorFocus?.isConnected&&priorFocus!==document.body?priorFocus:opener;destination.focus({preventScroll:true});}
  }
  opener.addEventListener('click',()=>{if(active)close();else open(true);});
  el('site-tour-close').addEventListener('click',close);el('site-tour-skip').addEventListener('click',close);
  el('site-tour-prev').addEventListener('click',()=>{if(step>0){step--;showStep(true);}});
  el('site-tour-next').addEventListener('click',()=>{if(step===config.steps.length-1)close();else{step++;showStep(true);}});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  window.addEventListener('hashchange',()=>setTimeout(highlight,50));
  let dismissed=false;try{dismissed=localStorage.getItem(key)==='1';}catch{}
  if(!dismissed){if(document.body.dataset?.access==='locked')window.addEventListener('workspace:open',()=>open(false),{once:true});else open(false);}
  window.addEventListener('workspace:close',close);
})();
