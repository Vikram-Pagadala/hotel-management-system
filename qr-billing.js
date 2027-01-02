/* Harbour House — QR-verified billing fraud control (browser-local sample).
   Takeaway: KOT reaches the kitchen only after the customer scans the bill QR.
   Dine-in: scanning/paying the bill QR auto-closes the table.
   Blocked or unverified attempts are kept in a fraud audit log.
   Synthetic data only — no real payments are taken. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QrBilling = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KINDS = ['takeaway', 'dine-in'];
  const KEY = 'harbour-house-qr-billing-v1';
  const clone = v => JSON.parse(JSON.stringify(v));
  function emptyState() { return { bills: [], audit: [], serial: 1000 }; }
  function codeFor(serial, kind, amount) {
    let h = 2166136261;
    const s = serial + '|' + kind + '|' + amount;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return String((h >>> 0) % 900000 + 100000);
  }
  function log(state, type, billId, detail, at) {
    state.audit.push({ id: 'AUD-' + (state.audit.length + 1), type, billId, detail, at: at || new Date().toISOString() });
  }
  function createBill(state, input, at) {
    const next = clone(state);
    const kind = input && input.kind;
    if (!KINDS.includes(kind)) throw Error('Choose takeaway or dine-in.');
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw Error('Enter a positive bill amount.');
    const table = kind === 'dine-in' ? String(input.table || '').trim() : '';
    if (kind === 'dine-in' && !table) throw Error('Enter the table for a dine-in bill.');
    if (kind === 'dine-in' && next.bills.some(b => b.kind === 'dine-in' && b.table === table && b.status === 'awaiting-scan'))
      throw Error('That table already has an open bill.');
    next.serial += 1;
    const id = 'BILL-' + next.serial;
    const code = codeFor(next.serial, kind, amount);
    const bill = { id, kind, table, items: String(input.items || 'Sample order').slice(0, 80),
      amount, code, qrPayload: 'harbourhouse://bill/' + id + '?code=' + code,
      status: 'awaiting-scan', kotStatus: kind === 'takeaway' ? 'held' : 'n/a',
      tableStatus: kind === 'dine-in' ? 'open' : 'n/a', createdAt: at || new Date().toISOString() };
    next.bills.push(bill);
    log(next, 'bill-created', id, kind === 'takeaway' ? 'Bill generated; KOT held until customer QR scan.' : 'Dine-in bill generated for table ' + table + '.', at);
    return { state: next, bill };
  }
  function find(state, id) { return state.bills.find(b => b.id === id); }
  function attemptKot(state, billId, at) {
    const next = clone(state); const bill = find(next, billId);
    if (!bill) throw Error('Unknown bill.');
    if (bill.kind !== 'takeaway') throw Error('KOT release applies to takeaway bills.');
    if (bill.kotStatus === 'sent') return { state: next, ok: true, message: 'KOT already sent to kitchen.' };
    log(next, 'kot-blocked', billId, 'KOT release blocked: customer QR not scanned yet.', at);
    return { state: next, ok: false, message: 'Blocked: KOT cannot print before the customer scans the bill QR.' };
  }
  function verifyScan(state, billId, code, at) {
    const next = clone(state); const bill = find(next, billId);
    if (!bill) throw Error('Unknown bill.');
    if (bill.status !== 'awaiting-scan') {
      log(next, 'scan-blocked', billId, 'Scan blocked: bill already ' + bill.status + '.', at);
      return { state: next, ok: false, message: 'Bill already ' + bill.status + '.' };
    }
    if (String(code || '').trim() !== bill.code) {
      log(next, 'scan-blocked', billId, 'Unverified QR scan blocked (code mismatch).', at);
      return { state: next, ok: false, message: 'QR code does not match this bill. Attempt logged.' };
    }
    if (bill.kind === 'takeaway') {
      bill.status = 'kot-sent'; bill.kotStatus = 'sent';
      log(next, 'kot-sent', billId, 'Customer QR verified; KOT sent to kitchen.', at);
      return { state: next, ok: true, message: 'QR verified. KOT sent to kitchen.' };
    }
    bill.status = 'paid-closed'; bill.tableStatus = 'auto-closed';
    log(next, 'table-auto-closed', billId, 'Bill QR scanned and paid (sample); table ' + bill.table + ' auto-closed.', at);
    return { state: next, ok: true, message: 'Paid (sample). Table ' + bill.table + ' auto-closed.' };
  }
  function summary(state) {
    return { bills: state.bills.length,
      awaiting: state.bills.filter(b => b.status === 'awaiting-scan').length,
      kotSent: state.bills.filter(b => b.kotStatus === 'sent').length,
      tablesClosed: state.bills.filter(b => b.tableStatus === 'auto-closed').length,
      blocked: state.audit.filter(a => a.type.endsWith('blocked')).length };
  }
  function load(storage) {
    try { const v = JSON.parse(storage.getItem(KEY));
      if (v && Array.isArray(v.bills) && Array.isArray(v.audit) && Number.isInteger(v.serial)) return v;
    } catch {}
    return emptyState();
  }
  function save(storage, state) { try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }

  /* ---- Browser UI (skipped under Node/tests) ---- */
  function qrPattern(payload) {
    let h = 2166136261; const cells = [];
    for (let i = 0; i < 121; i++) { h ^= payload.charCodeAt(i % payload.length) + i; h = Math.imul(h, 16777619); cells.push((h >>> 0) % 2 === 0); }
    return cells;
  }
  function initUi() {
    const rootEl = document.getElementById('qr-billing');
    if (!rootEl) return;
    let state = load(window.localStorage);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const msg = rootEl.querySelector('#qr-message');
    function render(note) {
      save(window.localStorage, state);
      const s = summary(state);
      rootEl.querySelector('#qr-summary').innerHTML =
        [['Bills', s.bills], ['Awaiting scan', s.awaiting], ['KOT sent', s.kotSent], ['Tables auto-closed', s.tablesClosed], ['Blocked attempts', s.blocked]]
        .map(([k, v]) => '<div><strong>' + v + '</strong><small>' + k + '</small></div>').join('');
      rootEl.querySelector('#qr-bills').innerHTML = state.bills.length ? state.bills.slice().reverse().map(b =>
        '<article class="qr-bill"><div class="qr-code" aria-hidden="true">' + qrPattern(b.qrPayload).map(on => '<i class="' + (on ? 'on' : '') + '"></i>').join('') + '</div>' +
        '<div><strong>' + esc(b.id) + '</strong> · ' + esc(b.kind) + (b.table ? ' · Table ' + esc(b.table) : '') +
        '<br>' + esc(b.items) + ' · ₹' + esc(b.amount) + '<br>Status: <b>' + esc(b.status) + '</b>' +
        (b.kind === 'takeaway' ? ' · KOT: <b>' + esc(b.kotStatus) + '</b>' : ' · Table: <b>' + esc(b.tableStatus) + '</b>') +
        '<br><small>Sample QR code (customer scan): <code>' + esc(b.code) + '</code></small>' +
        (b.status === 'awaiting-scan'
          ? '<div class="qr-actions"><label>Scan code <input data-scan="' + esc(b.id) + '" inputmode="numeric" autocomplete="off"></label>' +
            '<button type="button" data-verify="' + esc(b.id) + '">Verify customer scan</button>' +
            (b.kind === 'takeaway' ? '<button type="button" data-kot="' + esc(b.id) + '">Try printing KOT</button>' : '') + '</div>'
          : '') + '</div></article>').join('')
        : '<p>No bills yet. Generate a takeaway or dine-in bill to try the flow.</p>';
      rootEl.querySelector('#qr-audit').innerHTML = state.audit.length
        ? state.audit.slice().reverse().map(a => '<li><b>' + esc(a.type) + '</b> · ' + esc(a.billId) + ' — ' + esc(a.detail) + '</li>').join('')
        : '<li>No audit events yet.</li>';
      if (note) msg.textContent = note;
    }
    rootEl.querySelector('#qr-form').addEventListener('submit', e => {
      e.preventDefault();
      try {
        const r = createBill(state, { kind: rootEl.querySelector('#qr-kind').value,
          table: rootEl.querySelector('#qr-table').value, items: rootEl.querySelector('#qr-items').value,
          amount: rootEl.querySelector('#qr-amount').value });
        state = r.state; render(r.bill.id + ' generated. ' + (r.bill.kind === 'takeaway' ? 'KOT is held until the customer scans the QR.' : 'Table closes when the bill QR is scanned and paid.'));
      } catch (err) { msg.textContent = err.message; }
    });
    rootEl.addEventListener('click', e => {
      const v = e.target.closest('[data-verify]'), k = e.target.closest('[data-kot]');
      try {
        if (v) { const input = rootEl.querySelector('[data-scan="' + v.dataset.verify + '"]');
          const r = verifyScan(state, v.dataset.verify, input.value); state = r.state; render(r.message); }
        if (k) { const r = attemptKot(state, k.dataset.kot); state = r.state; render(r.message); }
      } catch (err) { msg.textContent = err.message; }
    });
    const kindEl=rootEl.querySelector('#qr-kind'), tableEl=rootEl.querySelector('#qr-table');
    const syncKind=()=>{const dine=kindEl.value==='dine-in';tableEl.disabled=!dine;if(!dine)tableEl.value='';};
    kindEl.addEventListener('change',syncKind);syncKind();
    render();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUi); else initUi();
  }
  return { KINDS, emptyState, createBill, attemptKot, verifyScan, summary, load, save };
});
