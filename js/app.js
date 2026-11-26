/* PrintEase prototype app (no backend).
   Everything is stored in this browser with localStorage, falling back to memory.
   Sections: helpers, store, notifications, router, home, services, order wizard,
   tracking, account, admin (overview, orders, production, catalog, inventory), wiring. */
{
'use strict';

/* ================= Helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const peso = n => '₱' + Math.round(Number(n) || 0).toLocaleString('en-PH');
const pad = n => String(n).padStart(2, '0');
const ymd = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtD = s => s ? new Date(s.length === 10 ? s + 'T00:00' : s).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const fmtDT = s => new Date(s).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtSize = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const nowISO = () => new Date().toISOString();
const prod = id => PRODUCTS.find(p => p.id === id);
const cat = id => CATEGORIES.find(c => c.id === id);
const ICON = { documents: 'i-doc', large: 'i-large', business: 'i-business', custom: 'i-custom' };
const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const normPhone = v => String(v).replace(/[\s-]/g, '');
const isPhone = v => /^(09|\+639)\d{9}$/.test(normPhone(v));

function defaults(p) { const s = {}; p.fields.forEach(f => s[f.k] = f.type === 'number' ? f.def : f.opts[0]); return s; }
function priceOf(pid, spec, qty) { const p = prod(pid); try { const v = p.price(spec, Number(qty)); return isFinite(v) ? v : 0; } catch (e) { return 0; } }
function unitRate(p) {
  const s = defaults(p), q = p.qty.def; let t = p.price(s, q) / q;
  if (p.basis === 'per sq ft') t /= (s.w * s.h);
  if (p.basis === 'per 100 cards') t *= 100;
  return t;
}
function specList(pid, spec) {
  const p = prod(pid); if (!p) return [];
  return p.fields.map(f => [f.label, f.type === 'number' ? `${spec[f.k]} ${f.unit}`.trim() : spec[f.k]]);
}
function estimateRange(pid, spec, qty) {
  const b = priceOf(pid, spec, qty);
  return [Math.floor(b * 0.9 / 10) * 10, Math.ceil(b * 1.15 / 10) * 10];
}

/* Own print-ready file = fixed price, no quotation. Templates and custom design = quotation.
   Documents are always the customer's own file, so they have no design options. */
const DELIVERY_FEE = { 'Baguio City': 80, 'La Trinidad': 100 };
const deliveryFee = x => x.fulfillment === 'delivery' ? (DELIVERY_FEE[x.area] || 150) : 0;
const isDocs = pid => !!pid && prod(pid).cat === 'documents';
function fixedTotal(x) { const sub = Math.round(priceOf(x.product, x.spec, x.qty)), del = deliveryFee(x); return { sub, del, total: sub + del }; }
const isFixed = o => o.pricing === 'fixed';
const pctOf = o => o.declined ? 0 : isFixed(o) ? Math.round((o.status - 2) / 6 * 100) : Math.round(o.status / 8 * 100);

/* ================= Store ================= */
const KEY = 'printease-proto-v1';
function fresh() {
  const t = Date.now();
  return {
    orders: buildSeed(), users: SEED_USERS.map(u => ({ ...u })), inventory: SEED_INVENTORY.map(i => ({ ...i })),
    disabled: [], session: null, draft: null, seq: 1049,
    notifs: [
      { id: 'n1', to: 'juan@example.com', orderId: 'PE-1047', text: 'Quotation ready for PE-1047: ₱1,060. Please approve or decline.', at: new Date(t - 3e6).toISOString(), read: false },
      { id: 'n2', to: 'staff', orderId: 'PE-1048', text: 'New quotation request PE-1048 (Restaurant menus).', at: new Date(t - 2e6).toISOString(), read: false },
      { id: 'n3', to: 'staff', orderId: 'PE-1045', text: 'Payment reference submitted for PE-1045 (GCash).', at: new Date(t - 5e6).toISOString(), read: false }
    ]
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
if (S.session && S.sessionTemp) { let alive = null; try { alive = sessionStorage.getItem('pe-alive'); } catch (e) { } if (!alive) S.session = null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* memory only */ } }
const user = () => S.users.find(u => u.email === S.session) || null;
const isStaff = () => user()?.role === 'staff';
const findOrder = id => S.orders.find(o => o.id.toLowerCase() === String(id).trim().toLowerCase());

function notify(to, orderId, text) {
  S.notifs.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), to, orderId, text, at: nowISO(), read: false });
}
function setStatus(o, idx, by) {
  o.status = idx; o.declined = false;
  o.history.push({ status: idx, at: nowISO(), by });
  if (idx === 8) o.completedAt = nowISO();
  if (by === 'Staff') notify(o.email, o.id, `${o.id}: ${STATUSES[idx].label}. ${STATUSES[idx].cust}`);
  else notify('staff', o.id, `${o.id} moved to ${STATUSES[idx].label} by customer.`);
}
function addMsg(o, from, text) { o.messages.push({ from, text, at: nowISO() }); }

/* ================= UI primitives ================= */
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  const box = $('#toasts'); while (box.children.length > 1) box.firstChild.remove(); box.append(t); setTimeout(() => t.remove(), 3600);
}
let lastFocus = null, modalOnClose = null;
function openModal(html, onClose, cls = '') {
  if ($('#modal').hidden) lastFocus = document.activeElement;
  modalOnClose = onClose || null;
  $('.modal-box').className = 'modal-box ' + cls;
  $('#modalBody').innerHTML = html; $('#modal').hidden = false; document.body.style.overflow = 'hidden';
  setTimeout(() => ($('#modalBody [autofocus]') || $('#modalBody input:not([type=checkbox])') || $('#modalX')).focus(), 30);
}
function closeModal() {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true; document.body.style.overflow = '';
  const cb = modalOnClose; modalOnClose = null; if (cb) cb();
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
function confirmBox(title, text, okLabel, onOk, danger) {
  openModal(`<h2 id="modalTitle">${esc(title)}</h2><p>${esc(text)}</p>
    <div class="btn-row" style="justify-content:flex-end"><button class="btn ghost" data-close>Cancel</button>
    <button class="btn ${danger ? 'danger' : 'primary'}" id="cfOk" autofocus>${esc(okLabel)}</button></div>`);
  $('#cfOk').onclick = () => { closeModal(); onOk(); };
}
const pill = o => o.declined ? `<span class="pill dec">Quotation declined</span>` : `<span class="pill s${o.status}">${esc(STATUSES[o.status].label)}</span>`;

/* ================= Router ================= */
const VIEWS = ['home', 'services', 'order', 'account', 'profile', 'about', 'admin'];
const TITLES = { home: 'PrintEase Prototype', services: 'Services · PrintEase', order: 'New order · PrintEase', account: 'My orders · PrintEase', profile: 'My profile · PrintEase', about: 'About · PrintEase', admin: 'Staff dashboard · PrintEase' };
let current = 'home', booted = false;
function route(scroll = true) {
  let v = location.hash.slice(1) || 'home';
  if (v === 'main') return;
  if (v === 'track') { history.replaceState(null, '', '#account'); v = 'account'; }
  if (!VIEWS.includes(v)) v = 'home';
  current = v;
  $$('.view').forEach(s => s.hidden = s.dataset.view !== v);
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
  $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  $('#notifPanel').hidden = true;
  document.title = TITLES[v];
  RENDER[v](); renderHeader();
  if (scroll) window.scrollTo({ top: 0 });

}
const refresh = () => route(false);
function go(v) { if (location.hash === '#' + v) route(); else location.hash = v; }

/* ================= Header + notifications ================= */
function renderHeader() {
  const u = user();
  renderAcctSlot(u);
  $$('.staff-only').forEach(e => e.hidden = !isStaff());
  $('#bellBtn').hidden = !u;
  const unread = myNotifs().filter(n => !n.read).length;
  $('#bellDot').hidden = !unread;
  $('#bellBtn').setAttribute('aria-label', `Notifications${unread ? `, ${unread} unread` : ''}`);
}
const myNotifs = () => { const u = user(); if (!u) return []; const to = u.role === 'staff' ? 'staff' : u.email; return S.notifs.filter(n => n.to === to); };
function renderNotifs() {
  const list = myNotifs().slice(0, 20);
  $('#notifPanel').innerHTML = `<h4>Notifications</h4>` + (list.length ? list.map(n =>
    `<button class="notif ${n.read ? '' : 'unread'}" data-notif="${esc(n.id)}">${esc(n.text)}<small>${fmtDT(n.at)} · simulated email/SMS</small></button>`).join('')
    : `<p class="hint" style="padding:10px">No notifications yet.</p>`);
}

/* ================= HOME ================= */
const FLOW = [
  ['Browse', 'Pick a service from the catalog.'], ['Specify', 'Size, material, quantity, color and deadline.'],
  ['Upload', 'Send your file or ask for design help.'], ['See your price', 'Fixed price for your own file, or a quotation for design work.'],
  ['Approve & pay', 'Approve, then enter your payment reference.'], ['Print & check', 'We print in-house and inspect quality.'],
  ['Pickup or delivery', 'We notify you when it is ready.']
];
const SHOWCASE = [['business-cards', 'bold', 'sunset'], ['invitations', 'elegant', 'royal'], ['tarpaulin', 'wave', 'ocean'], ['flyers', 'confetti', 'berry'], ['labels', 'split', 'forest'], ['menus', 'minimal', 'mono']];
const HASSLE = ['Visit the shop', 'Ask what is available', 'Send files by chat', 'Wait for a price', 'Follow up again'];
const EASE = ['Order online', 'Approve your quote', 'Pick up or receive'];
const WHO = [
  ['Students and educators', 'Thesis and research papers, reports, booklets, certificates and school materials.'],
  ['Small and medium businesses', 'Business cards, flyers, brochures, menus, catalogs, labels and stationery.'],
  ['Organizations and institutions', 'Forms, event materials, posters, banners and certificates.'],
  ['Event organizers and households', 'Invitations, tarpaulins, backdrops and personalized printed designs.']
];
function renderHome() {
  if ($('#homeCats').childElementCount) return; // static content, render once
  $('#homeCats').innerHTML = CATEGORIES.map(c => `
    <a class="card cat" href="#services" data-cat-link="${c.id}">
      <span class="art-tile">${ART.category(c.id)}</span>
      <span class="cat-name"><span class="swatch" style="background:${c.color}"></span>${esc(c.short)}</span>
      <h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p>
      <span class="more">${PRODUCTS.filter(p => p.cat === c.id).length} products →</span>
    </a>`).join('');
  const lane = (cls, title, sub, icons, labels) => `<div class="lane ${cls}"><div class="lane-head"><b>${title}</b><span>${sub}</span></div>
    <ol class="lane-track">${labels.map((l, i) => `<li><span class="stop">${icons[i]}</span><span class="stop-l">${l}</span></li>`).join('')}</ol></div>`;
  $('#compare').innerHTML = lane('slow', 'The usual way', 'Several trips and messages', ART.hassle, HASSLE) +
    lane('fast', 'With PrintEase', 'One order page, start to finish', ART.ease, EASE);
  $('#flow').innerHTML = FLOW.map(([b, s], i) => `<li><span class="bubble">${ART.steps[i]}<span class="n">${i + 1}</span></span><div><b>${b}</b><span>${s}</span></div></li>`).join('');
  $('#whoGrid').innerHTML = WHO.map(([b, s], i) => `<div class="card who-card"><span class="who-ico">${ART.who[i]}</span><h3>${b}</h3><p>${s}</p></div>`).join('');
  $('#tplShow').innerHTML = SHOWCASE.map(([pid, sid, pal]) => { const st = TPL.style(sid);
    return `<button type="button" class="show-card" data-tpl-start="${pid}|${sid}|${pal}"><span class="tpl-stage">${TPL.render(TPL.familyOf(pid), sid, pal, TPL.sample(pid))}</span>
      <span class="show-meta"><span><b>${st.name}</b><small>${esc(prod(pid).name)} · ${st.mood}</small></span><span class="show-cta">Use this ${icon('i-chev-r')}</span></span></button>`; }).join('');
  $('#mapBox').innerHTML = ART.map();
  $('#areaChips').innerHTML = AREAS.slice(0, 6).map(a => `<li>${esc(a)}</li>`).join('');
  $('#ctaArt').innerHTML = ['flyers', 'business-cards', 'invitations'].map(id => `<span class="art-tile">${ART.product(id)}</span>`).join('');
}
function renderAbout() {
  if ($('#storeArt').childElementCount) return;
  $('#storeArt').innerHTML = ART.storefront();
  $('#missionArt').innerHTML = ART.mission();
  $('#visionArt').innerHTML = ART.vision();
}

/* ================= SERVICES ================= */
let svcCat = 'all', svcQuery = '';
function renderServices() {
  $('#svcTabs').innerHTML = [{ id: 'all', short: 'All services' }, ...CATEGORIES].map(c => {
    const n = c.id === 'all' ? PRODUCTS.length : PRODUCTS.filter(p => p.cat === c.id).length;
    return `<button class="tab" role="tab" aria-selected="${svcCat === c.id}" data-svc-cat="${c.id}">${esc(c.short)}<span class="n">${n}</span></button>`;
  }).join('');
  $('#svcSearch').value = svcQuery;
  renderProdGrid();
}
function renderProdGrid() {
  const q = svcQuery.trim().toLowerCase();
  const list = PRODUCTS.filter(p => (svcCat === 'all' || p.cat === svcCat) &&
    (!q || (p.name + ' ' + p.desc + ' ' + cat(p.cat).name).toLowerCase().includes(q)));
  $('#prodGrid').innerHTML = list.length ? list.map(p => {
    const off = S.disabled.includes(p.id), c = cat(p.cat);
    return `<article class="card prod ${off ? 'off' : ''}">
      <span class="art-tile">${ART.product(p.id)}</span>
      <span class="tag"><i style="background:${c.color}"></i>${esc(c.short)}${TPL.familyOf(p.id) ? `<span class="tpl-badge">${icon('i-grid')}${TPL.STYLES.length} templates</span>` : ''}</span>
      <h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      <ul class="specs">${p.fields.slice(0, 3).map(f => `<li>${esc(f.label)}${f.type === 'select' ? `: ${esc(f.opts.slice(0, 3).join(', '))}${f.opts.length > 3 ? '…' : ''}` : ` (${f.min} to ${f.max} ${esc(f.unit)})`}</li>`).join('')}
        <li>Usual lead time: ${p.lead} working day${p.lead > 1 ? 's' : ''}</li></ul>
      <div class="foot-row">
        <span class="rate">${peso(unitRate(p))} <small>${esc(p.basis)}</small></span>
        ${off ? `<span class="hint">Temporarily unavailable</span>` : `<button class="btn primary sm" data-order="${p.id}">Order</button>`}
      </div>
      <p class="price-note">${icon('i-check')}${isDocs(p.id) ? 'Fixed price. Printed from your own file.' : 'Fixed price with your own file. Design help is quoted.'}</p></article>`;
  }).join('') : `<div class="empty card">No services match “${esc(svcQuery)}”. Try another word, or <a href="#order" data-order-new>send a custom request</a>.</div>`;
}

/* ================= ORDER WIZARD ================= */
const STEPS = ['Service', 'Specifications', 'Files & design', 'Delivery & contact', 'Review'];
function newDraft(pid) {
  const u = user(), p = pid ? prod(pid) : null;
  return {
    step: p ? 1 : 0, cat: p ? p.cat : 'documents', product: p ? p.id : null, spec: p ? defaults(p) : {}, qty: p ? p.qty.def : 0,
    files: [], design: false, designNotes: '', designMode: 'upload', tpl: null, notes: '', deadline: '', fulfillment: 'pickup', area: 'Baguio City', address: '',
    ...(u && u.role !== 'staff' && u.address ? { area: u.area || 'Baguio City', address: u.address } : {}),
    name: u && u.role !== 'staff' ? u.name : '', email: u && u.role !== 'staff' ? u.email : '', phone: u && u.role !== 'staff' ? u.phone : '', consent: false, done: null
  };
}
function startOrder(pid, extra) { S.draft = Object.assign(newDraft(pid), extra || {}); save(); go('order'); }
let errs = {};

const orderIsFixed = d => isDocs(d.product) || dMode(d) === 'upload';
function renderOrder() {
  if (!S.draft) { S.draft = newDraft(); save(); }
  const d = S.draft;
  $('#steps').innerHTML = STEPS.map((s, i) => `<li class="${d.done || i < d.step ? 'done' : i === d.step ? 'on' : ''}" ${i === d.step && !d.done ? 'aria-current="step"' : ''}>${s}</li>`).join('');
  if (d.done) { renderOrderDone(d.done); return; }
  const f = $('#orderForm');
  f.innerHTML = [stepService, stepSpecs, stepFiles, stepDelivery, stepReview][d.step](d) + `
    <div class="form-nav">
      ${d.step > 0 ? `<button type="button" class="btn ghost" data-step="back">Back</button>` : `<button type="button" class="btn ghost" data-step="reset">Start over</button>`}
      ${d.step < 4 ? `<button type="submit" class="btn dark">Continue</button>` : orderIsFixed(d) ? `<button type="submit" class="btn primary">Place order · ${peso(fixedTotal(d).total)}</button>` : `<button type="submit" class="btn primary">Submit for quotation</button>`}
    </div>`;
  renderSummary();
  if (d.step === 2) bindDrop();
}
const errHtml = k => errs[k] ? `<span class="err" id="e-${k}">${esc(errs[k])}</span>` : '';
const inv = k => errs[k] ? `aria-invalid="true" aria-describedby="e-${k}"` : '';

function stepService(d) {
  const list = PRODUCTS.filter(p => p.cat === d.cat && !S.disabled.includes(p.id));
  return `<h2>What do you need printed?</h2><p class="sub">Choose a category, then a product.</p>
    <div class="pick-cats" role="tablist">${CATEGORIES.map(c => `<button type="button" class="tab" role="tab" aria-selected="${d.cat === c.id}" data-pick-cat="${c.id}">${esc(c.short)}</button>`).join('')}</div>
    <div class="radio-cards pick-grid">${list.map(p => `
      <label class="radio-card pick"><input type="radio" name="product" value="${p.id}" ${d.product === p.id ? 'checked' : ''}>
      <span class="art-tile">${ART.product(p.id)}</span><span><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></span></label>`).join('')}</div>
    ${errHtml('product')}
    <p class="hint" style="margin-top:16px">Need something not listed? Choose the closest product and describe it in the special instructions.</p>`;
}
function fieldHtml(f, d) {
  const id = 'f-' + f.k, v = d.spec[f.k];
  if (f.type === 'select') return `<label for="${id}">${esc(f.label)}<select id="${id}" name="spec.${f.k}">${f.opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  return `<label for="${id}">${esc(f.label)}<span class="unit-in"><input id="${id}" name="spec.${f.k}" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.step}" value="${esc(v)}" ${inv('spec.' + f.k)}><span>${esc(f.unit)}</span></span>${errHtml('spec.' + f.k)}</label>`;
}
function stepSpecs(d) {
  const p = prod(d.product);
  const pairs = []; for (let i = 0; i < p.fields.length; i += 2) pairs.push(p.fields.slice(i, i + 2));
  return `<h2>${esc(p.name)} specifications</h2><p class="sub">${esc(p.desc)} <button type="button" class="linkish" data-goto="0">Change product</button></p>
    <div class="fields">
      ${pairs.map(pr => `<div class="field-row">${pr.map(f => fieldHtml(f, d)).join('')}</div>`).join('')}
      <div class="field-row"><label for="f-qty">${esc(p.qty.label)}<input id="f-qty" name="qty" type="number" inputmode="numeric" min="${p.qty.min}" step="${p.qty.step}" value="${esc(d.qty)}" ${inv('qty')}>
        <span class="hint">Minimum ${p.qty.min}${p.qty.step > 1 ? `, in steps of ${p.qty.step}` : ''}</span>${errHtml('qty')}</label></div>
      <label for="f-notes">Special instructions <span class="hint">(optional)</span><textarea id="f-notes" name="notes" placeholder="e.g. trim to edge, collate in sets of 5, include page numbers">${esc(d.notes)}</textarea></label>
    </div>`;
}
const dMode = x => x.designMode || (x.design ? 'custom' : 'upload');
function designText(x) {
  const m = dMode(x);
  if (m === 'template' && x.tpl) return `Template: ${TPL.style(x.tpl.id).name}, ${TPL.pal(x.tpl.pal).name} colors. Text: ${[x.tpl.a, x.tpl.b, x.tpl.c].filter(Boolean).join(' / ')}`;
  if (m === 'custom') return 'Custom design: ' + x.designNotes;
  return 'Print-ready file uploaded';
}
function tplStage(x, cls = 'small') {
  const fam = TPL.familyOf(x.product);
  return dMode(x) === 'template' && x.tpl && fam ? `<div class="tpl-stage ${cls}">${TPL.render(fam, x.tpl.id, x.tpl.pal, x.tpl)}</div>` : '';
}
function tplPicker(d, fam) {
  const text = d.tpl || TPL.sample(d.product), F = TPL.FAM[fam];
  return `<div class="tpl-gallery fam-${fam}" role="radiogroup" aria-label="Design templates">${TPL.STYLES.map(st => {
    const on = !!(d.tpl && d.tpl.id === st.id);
    return `<button type="button" class="tpl-card ${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-tpl="${st.id}">
      <span class="tpl-thumb">${TPL.render(fam, st.id, on ? d.tpl.pal : st.pal, text)}</span>
      <span class="tpl-meta"><b>${st.name}</b><small>${st.mood}</small></span><span class="tpl-check">${icon('i-check')}</span></button>`;
  }).join('')}</div>${errHtml('tpl')}
  ${d.tpl ? `<div class="tpl-edit">
    <div class="tpl-preview"><div class="tpl-stage big fam-${fam}" id="tplPreview">${TPL.render(fam, d.tpl.id, d.tpl.pal, d.tpl)}</div>
      <p class="hint">Live preview. Our designer fine-tunes the layout, adds your logo or photos, and sends a proof before printing.</p></div>
    <div class="fields">
      <h3 style="margin:0">Personalize ${esc(TPL.style(d.tpl.id).name)}</h3>
      ${['a', 'b', 'c'].map((k, i) => `<label for="f-t${k}">${F.labels[i]}${i ? ' <span class="hint">(optional)</span>' : ''}<input id="f-t${k}" name="tpl.${k}" maxlength="${[40, 50, 60][i]}" value="${esc(d.tpl[k])}" ${inv('tpl.' + k)}>${errHtml('tpl.' + k)}</label>`).join('')}
      <fieldset class="pal-set"><legend>Color scheme</legend><div class="swatches">${TPL.PAL.map(pl => `<button type="button" class="swatch-btn" data-pal="${pl.id}" aria-pressed="${d.tpl.pal === pl.id}">
        <span style="background:${pl.bg}"></span><span style="background:${pl.a}"></span><span style="background:${pl.b}"></span><small>${pl.name}</small></button>`).join('')}</div></fieldset>
    </div></div>` : `<p class="hint" style="margin-top:12px">Choose a template above to personalize it with your own text and colors.</p>`}`;
}
function stepFiles(d) {
  const docs = isDocs(d.product);
  const fam = docs ? null : TPL.familyOf(d.product), mode = docs ? 'upload' : dMode(d) === 'template' && !fam ? 'upload' : dMode(d);
  const modes = [['upload', 'i-upload', 'Upload my file', 'Fixed price, order right away'],
    ...(fam ? [['template', 'i-grid', 'Choose a template', 'Add your own text. Quoted by staff']] : []),
    ['custom', 'i-pen', 'Custom design', 'Our designer creates it. Quoted by staff']];
  const drop = (title, help) => `<div class="drop ${mode !== 'upload' ? 'compact' : ''}" id="drop" tabindex="0" role="button" aria-describedby="dropHelp">
      ${icon('i-upload')}<span class="drop-t"><b>${title}</b><small id="dropHelp">${help}</small></span>
      <input type="file" id="fileIn" multiple accept="${ACCEPT_EXT.map(e => '.' + e).join(',')}" hidden></div>
    ${errHtml('files')}
    <ul class="files">${d.files.map((f, i) => `<li><span class="ext">${esc(f.name.split('.').pop())}</span><span class="fn">${esc(f.name)}</span><small>${fmtSize(f.size)}</small>
      <button type="button" class="icon-btn" data-rm-file="${i}" aria-label="Remove ${esc(f.name)}">${icon('i-x')}</button></li>`).join('')}</ul>`;
  let body;
  if (mode === 'upload') body = drop('Drag files here or choose files', `Accepted: ${ACCEPT_EXT.map(e => e.toUpperCase()).join(', ')}. Up to ${MAX_FILES} files, ${MAX_FILE_MB} MB each. Files stay in your browser in this prototype.`);
  else if (mode === 'template') body = tplPicker(d, fam) + `<div style="margin-top:20px">${drop('Add your logo or photos (optional)', 'Our designer places them in the layout.')}</div>`;
  else body = `<label for="f-dn">Describe the design you want<textarea id="f-dn" name="designNotes" ${inv('designNotes')} placeholder="Text to include, colors, style and anything you like or dislike">${esc(d.designNotes)}</textarea>${errHtml('designNotes')}</label>
    <div style="margin-top:16px">${drop('Reference images (optional)', 'Logos, photos or designs you like.')}</div>`;
  if (docs) return `<h2>Upload your file</h2><p class="sub">${esc(prod(d.product).name)} is printed exactly from your own file, so the price is fixed and shown right away. No quotation needed.</p>
    <div class="mode-body">${body}</div>`;
  return `<h2>Your design</h2><p class="sub">Upload your own print-ready file for a fixed price, or get design help from a template or our designer. Design work is quoted and comes with a proof for your approval before printing.</p>
    <fieldset class="mode-set"><legend class="sr-only">How will you provide the design?</legend><div class="radio-cards mode-cards">${modes.map(([v, ic, t, sub]) =>
      `<label class="radio-card mode-card"><input type="radio" name="designMode" value="${v}" ${mode === v ? 'checked' : ''}>${icon(ic)}<b>${t}</b><span>${sub}</span></label>`).join('')}</div></fieldset>
    <div class="mode-body">${body}</div>`;
}
function stepDelivery(d) {
  const p = prod(d.product);
  return (user() ? '' : `<div class="signin-hint">${IC('i-user')}<span>Have an account? <button type="button" class="linkish" data-auth="login">Log in</button> and we will fill in your details.</span></div>`) + `<h2>Deadline, delivery and contact</h2><p class="sub">Usual lead time for ${esc(p.name.toLowerCase())} is ${p.lead} working day${p.lead > 1 ? 's' : ''}. Staff confirm the final completion date in the quotation.</p>
    <div class="fields">
      <label for="f-dl">Needed by<input id="f-dl" type="date" name="deadline" min="${ymd(p.lead)}" value="${esc(d.deadline)}" ${inv('deadline')}>${errHtml('deadline')}</label>
      <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:500;margin-bottom:8px">How will you receive it?</legend>
        <div class="radio-cards">
          <label class="radio-card"><input type="radio" name="fulfillment" value="pickup" ${d.fulfillment === 'pickup' ? 'checked' : ''}><b>Pickup</b><span>At the PrintEase facility, Baguio City</span></label>
          <label class="radio-card"><input type="radio" name="fulfillment" value="delivery" ${d.fulfillment === 'delivery' ? 'checked' : ''}><b>Local delivery</b><span>From ${peso(80)}, added to your total</span></label>
        </div></fieldset>
      ${d.fulfillment === 'delivery' ? `<div class="field-row">
        <label for="f-area">Area<select id="f-area" name="area">${AREAS.map(a => `<option value="${esc(a)}" ${a === d.area ? 'selected' : ''}>${esc(a)} · ${peso(DELIVERY_FEE[a] || 150)}</option>`).join('')}</select></label>
        <label for="f-addr">Delivery address<input id="f-addr" name="address" value="${esc(d.address)}" ${inv('address')} placeholder="Street, barangay">${errHtml('address')}</label></div>` : ''}
      <div class="field-row">
        <label for="f-name">Full name<input id="f-name" name="name" autocomplete="name" value="${esc(d.name)}" ${inv('name')}>${errHtml('name')}</label>
        <label for="f-phone">Mobile number<input id="f-phone" name="phone" type="tel" autocomplete="tel" placeholder="09XX XXX XXXX" value="${esc(d.phone)}" ${inv('phone')}>${errHtml('phone')}</label>
      </div>
      <label for="f-email">Email<input id="f-email" name="email" type="email" autocomplete="email" value="${esc(d.email)}" ${inv('email')}>${errHtml('email')}</label>
      <label class="check"><input type="checkbox" name="consent" ${d.consent ? 'checked' : ''} ${inv('consent')}><span>I agree that PrintEase may use my contact details and files only to process this order, as described in the privacy notice.</span></label>${errHtml('consent')}
    </div>`;
}
function stepReview(d) {
  const p = prod(d.product);
  const sec = (title, step, rows) => `<section><h4>${title}<button type="button" class="linkish" data-goto="${step}">Edit</button></h4><dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>`;
  return (orderIsFixed(d) ? `<h2>Review your order</h2><p class="sub">Check everything, then place your order. You pay after placing it, and printing starts once payment is verified.</p>`
    : `<h2>Review your request</h2><p class="sub">Nothing is charged yet. We will send a quotation and estimated completion date for your approval.</p>`) + `
    <div class="review">
      ${sec('Product', 1, [['Service', p.name], ['Category', cat(p.cat).name], ...specList(d.product, d.spec), [p.qty.label, d.qty], ...(d.notes ? [['Instructions', d.notes]] : [])])}
      ${sec('Files & design', 2, [['Files', d.files.length ? d.files.map(f => f.name).join(', ') : 'None'], ['Design', designText(d)]])}
      ${orderIsFixed(d) ? (() => { const f = fixedTotal(d); return `<section class="price-box"><h4>Price</h4><dl class="kv">
        <dt>Printing</dt><dd>${peso(f.sub)}</dd>${f.del ? `<dt>Delivery (${esc(d.area)})</dt><dd>${peso(f.del)}</dd>` : ''}<dt><b>Total</b></dt><dd><b>${peso(f.total)}</b></dd></dl>
        <p class="hint" style="margin:8px 0 0">Fixed price. You pay after placing the order; printing starts once payment is verified.</p></section>`; })()
        : `<section class="price-box quote"><h4>Price</h4><p style="margin:0">Staff will send a quotation for the design and printing. You approve it before paying anything.</p></section>`}
      ${tplStage(d) ? `<section><h4>Design preview<button type="button" class="linkish" data-goto="2">Edit</button></h4>${tplStage(d)}</section>` : ''}
      ${sec('Delivery & contact', 3, [['Needed by', fmtD(d.deadline)], ['Fulfillment', d.fulfillment === 'pickup' ? 'Pickup at facility' : `Delivery to ${d.address}, ${d.area}`], ['Name', d.name], ['Mobile', d.phone], ['Email', d.email]])}
    </div>`;
}
function renderSummary() {
  const d = S.draft, el = $('#orderSummary');
  if (!d || d.done) { el.hidden = true; return; }
  el.hidden = false;
  if (!d.product) { el.innerHTML = `<h3>Your order</h3><p class="hint">Choose a product to see a live summary and an indicative estimate.</p>`; return; }
  const p = prod(d.product), [lo, hi] = estimateRange(d.product, d.spec, d.qty);
  const hasSize = p.fields.some(f => f.k === 'w') && p.fields.some(f => f.k === 'h');
  const showTpl = d.step >= 2 && dMode(d) === 'template' && d.tpl && TPL.familyOf(d.product);
  el.innerHTML = `${showTpl ? `<div class="sum-art">${tplStage(d)}</div>` : `<div class="sum-art ${hasSize ? 'size' : 'art-tile'}">${hasSize ? ART.sizePreview(d.spec.w, d.spec.h) : ART.product(p.id)}</div>`}
    ${hasSize && !showTpl ? '<p class="hint" style="margin:6px 0 0">Size preview next to a 5.5 ft person</p>' : ''}<h3>${esc(p.name)}</h3><dl>
    ${specList(d.product, d.spec).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
    <dt>Quantity</dt><dd>${esc(d.qty)}</dd>
    ${d.step >= 2 ? `<dt>Files</dt><dd>${d.files.length}</dd><dt>Design</dt><dd>${({ upload: 'Your file', template: d.tpl ? esc(TPL.style(d.tpl.id).name) : 'Template', custom: 'Custom design' })[dMode(d)]}</dd>` : ''}
    ${d.deadline ? `<dt>Needed by</dt><dd>${fmtD(d.deadline)}</dd>` : ''}
    ${d.step >= 3 ? `<dt>Receive by</dt><dd>${d.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}</dd>` : ''}</dl>
    ${orderIsFixed(d) ? (() => { const f = fixedTotal(d); return `<div class="estimate fixed"><span class="hint">${f.del ? 'Total with delivery' : 'Fixed price'}</span><span class="big">${peso(f.total)}</span>
      <small>${f.del ? `Printing ${peso(f.sub)} + delivery ${peso(f.del)}. ` : ''}${isDocs(d.product) ? 'Printed from your own file.' : 'With your own print-ready file. Design help is quoted.'} Sample prototype rates.</small></div>`; })()
      : `<div class="estimate"><span class="hint">Printing estimate</span><span class="big">${peso(lo)} to ${peso(hi)}</span>
      <small>Design work is quoted by staff. You approve the quotation before paying. Sample prototype rates.</small></div>`}`;
}

function readField(t) {
  const d = S.draft; if (!d || !t.name) return;
  const v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.name.startsWith('spec.')) { const k = t.name.slice(5); d.spec[k] = t.type === 'number' ? v : v; }
  else if (t.name.startsWith('tpl.')) { if (d.tpl) d.tpl[t.name.slice(4)] = v; }
  else if (t.name === 'designMode') { if (!t.checked) return; d.designMode = v; d.design = v !== 'upload'; }
  else if (t.name === 'product') { if (t.type === 'radio' && !t.checked) return; if (v !== d.product) { const p = prod(v); d.product = v; d.spec = defaults(p); d.qty = p.qty.def; if (isDocs(v) || (d.tpl && TPL.familyOf(v) !== TPL.familyOf(d.product))) { d.designMode = 'upload'; d.design = false; d.tpl = null; } } }
  else if (t.type === 'radio' && !t.checked) return;
  else d[t.name] = v;
  save();
}
function validateStep(d) {
  errs = {};
  if (d.step === 0 && !d.product) errs.product = 'Please choose a product.';
  if (d.step === 1) {
    const p = prod(d.product);
    p.fields.filter(f => f.type === 'number').forEach(f => {
      const n = Number(d.spec[f.k]);
      if (d.spec[f.k] === '' || !isFinite(n) || n < f.min || n > f.max) errs['spec.' + f.k] = `Enter ${f.min} to ${f.max} ${f.unit}.`;
      else if (f.step === 4 && n % 4) errs['spec.' + f.k] = 'Page count must be a multiple of 4 for saddle-stitching.';
    });
    const q = Number(d.qty);
    if (!Number.isInteger(q) || q < p.qty.min) errs.qty = `Enter a whole number of at least ${p.qty.min}.`;
    else if (p.qty.step > 1 && q % p.qty.step) errs.qty = `Quantity must be in steps of ${p.qty.step}.`;
  }
  if (d.step === 2) {
    const m = isDocs(d.product) ? 'upload' : dMode(d);
    if (m === 'upload' && !d.files.length) errs.files = isDocs(d.product) ? 'Upload the file you want printed.' : 'Upload at least one file, or choose a template or custom design.';
    if (m === 'template') { if (!d.tpl) errs.tpl = 'Choose one of the templates.'; else if (!String(d.tpl.a || '').trim()) errs['tpl.a'] = 'Enter the main text for your design.'; }
    if (m === 'custom' && d.designNotes.trim().length < 10) errs.designNotes = 'Please describe the design (at least 10 characters).';
  }
  if (d.step === 3) {
    const p = prod(d.product);
    if (!d.deadline) errs.deadline = 'Choose the date you need it.';
    else if (d.deadline < ymd(p.lead)) errs.deadline = `Earliest possible date is ${fmtD(ymd(p.lead))}.`;
    if (d.fulfillment === 'delivery' && d.address.trim().length < 5) errs.address = 'Enter the delivery address.';
    if (d.name.trim().length < 2) errs.name = 'Enter your name.';
    if (!isPhone(d.phone)) errs.phone = 'Enter a PH mobile number, e.g. 0917 123 4567.';
    if (!isEmail(d.email.trim())) errs.email = 'Enter a valid email address.';
    if (!d.consent) errs.consent = 'Please agree to the privacy notice to continue.';
  }
  return !Object.keys(errs).length;
}
function submitOrder() {
  const d = S.draft, id = 'PE-' + (S.seq++);
  if (isDocs(d.product)) { d.designMode = 'upload'; d.design = false; d.tpl = null; }
  const fixed = orderIsFixed(d), f = fixedTotal(d), now = nowISO();
  const o = {
    id, name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: normPhone(d.phone), product: d.product, spec: { ...d.spec }, qty: Number(d.qty),
    files: d.files, design: dMode(d) !== 'upload', designMode: dMode(d), tpl: dMode(d) === 'template' && d.tpl ? { ...d.tpl } : null,
    designNotes: dMode(d) === 'custom' ? d.designNotes : '', notes: d.notes, deadline: d.deadline, fulfillment: d.fulfillment,
    area: d.fulfillment === 'delivery' ? d.area : '', address: d.address, createdAt: now, messages: [], proof: 'none', payment: null,
    pricing: fixed ? 'fixed' : 'quote', status: fixed ? 2 : 0, history: [{ status: fixed ? 2 : 0, at: now, by: 'Customer' }],
    quote: fixed ? { amount: f.total, sub: f.sub, del: f.del, eta: ymd(prod(d.product).lead), note: 'Fixed price' } : null
  };
  S.orders.unshift(o);
  if (fixed) {
    notify(o.email, id, `Order ${id} placed. Pay ${peso(f.total)} and enter your reference number to start printing.`);
    notify('staff', id, `New fixed-price order ${id} (${prod(o.product).name}, ${peso(f.total)}) from ${o.name}.`);
  } else {
    notify(o.email, id, `We received ${id}. You will get a quotation after staff review.`);
    notify('staff', id, `New quotation request ${id} (${prod(o.product).name}) from ${o.name}.`);
  }
  trackOk.add(id);
  d.done = id; save();
  renderOrder(); window.scrollTo({ top: 0 });
  toast(fixed ? 'Order placed. Confirmation sent to your email (simulated).' : 'Request submitted. Confirmation sent to your email (simulated).');
}
function renderOrderDone(id) {
  const o = findOrder(id), fixed = o && isFixed(o);
  $('#orderSummary').hidden = true;
  $('#orderForm').innerHTML = `<div class="success"><div class="tick">${icon('i-check')}</div>
    <h2>${fixed ? 'Order placed' : 'Quotation request received'}</h2><p>Your order number is</p><div class="oid">${esc(id)}</div>
    ${fixed ? `<p>Amount to pay: <b>${peso(o.quote.amount)}</b>. Ready by about ${fmtD(o.quote.eta)} after payment is verified.</p>
      <p class="hint">Pay by GCash, Maya, bank transfer or at the counter, then enter your reference number in My orders. Printing starts once staff verify your payment.</p>`
      : `<p class="hint">Staff will review your request and send a quotation with an estimated completion date. You will be notified by email and SMS (simulated in this prototype).</p>`}
    <div class="btn-row"><button type="button" class="btn ${fixed ? 'primary' : 'dark'}" data-open-track="${esc(id)}">${fixed ? 'Pay now in My orders' : 'View in My orders'}</button><button type="button" class="btn ghost" data-step="reset">Start another order</button></div></div>`;
}

/* ---- file drop */
function addFiles(list) {
  const d = S.draft; const bad = [];
  [...list].forEach(f => {
    const ext = f.name.split('.').pop().toLowerCase();
    if (!ACCEPT_EXT.includes(ext)) bad.push(`${f.name}: file type not accepted`);
    else if (f.size > MAX_FILE_MB * 1e6) bad.push(`${f.name}: larger than ${MAX_FILE_MB} MB`);
    else if (d.files.length >= MAX_FILES) bad.push(`${f.name}: maximum of ${MAX_FILES} files`);
    else if (d.files.some(x => x.name === f.name && x.size === f.size)) bad.push(`${f.name}: already added`);
    else d.files.push({ name: f.name, size: f.size });
  });
  errs = bad.length ? { files: bad.join('. ') + '.' } : {};
  save(); renderOrder();
}
function bindDrop() {
  const z = $('#drop'), fi = $('#fileIn');
  z.onclick = () => fi.click();
  z.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } };
  fi.onchange = () => addFiles(fi.files);
  z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
  z.ondragleave = () => z.classList.remove('over');
  z.ondrop = e => { e.preventDefault(); z.classList.remove('over'); addFiles(e.dataTransfer.files); };
}

/* ================= TRACKING (customer order view) ================= */
const trackOk = new Set();
const STAGE_STEP = [3, 3, 4, 4, 1, 5, 5, 6, 6];
let trackId = null;
function canSee(o) { const u = user(); return trackOk.has(o.id) || (u && (u.role === 'staff' || u.email === o.email)); }
let orderFilter = 'all', lookupErr = '';
function timelineHtml(o) {
  const at = {}; o.history.forEach(h => at[h.status] = h.at);
  const first = isFixed(o) ? 2 : 0;
  return `<ol class="timeline">${STATUSES.map((s, i) => {
    if (i < first) return '';
    const cls = i < o.status || o.status === 8 ? 'done' : i === o.status ? (o.declined ? '' : 'now') : '';
    const label = i === 7 ? (o.fulfillment === 'delivery' ? 'Out for delivery' : 'Ready for pickup') : i === 2 && isFixed(o) ? 'Order placed, payment pending' : s.label;
    return `<li class="${cls}"><span class="dotc">${cls === 'done' ? icon('i-check') : ''}</span><div><b>${esc(label)}</b>${at[i] && i <= o.status ? `<small>${fmtDT(at[i])}</small>` : ''}</div></li>`;
  }).join('')}</ol>`;
}
function detailsHtml(o) {
  const p = prod(o.product);
  const rows = [['Service', p.name], ...specList(o.product, o.spec), ['Quantity', o.qty], ...(o.notes ? [['Instructions', o.notes]] : []),
    ['Files', o.files.length ? o.files.map(f => `${f.name} (${fmtSize(f.size)})`).join(', ') : 'None'],
    ['Design', designText(o)], ['Needed by', fmtD(o.deadline)],
    ['Fulfillment', o.fulfillment === 'pickup' ? 'Pickup at facility' : `Delivery: ${o.address}, ${o.area}`],
    ['Pricing', isFixed(o) ? 'Fixed price (customer file)' : 'Quotation (design work)'],
    ...(o.quote ? [[isFixed(o) ? 'Price' : 'Quotation', `${peso(o.quote.amount)}${o.quote.del ? ` (printing ${peso(o.quote.sub)} + delivery ${peso(o.quote.del)})` : ''}, ready by ${fmtD(o.quote.eta)}`]] : []),
    ...(o.payment ? [['Payment', `${o.payment.method}, ref ${o.payment.ref} (${o.payment.verified ? 'verified' : 'awaiting verification'})`]] : [])];
  return `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
function msgsHtml(o, me) {
  return `<div class="msgs">${o.messages.length ? o.messages.map(m => `<div class="msg ${m.from === me ? 'me' : ''}">${esc(m.text)}<small>${esc(m.from)} · ${fmtDT(m.at)}</small></div>`).join('') : `<p class="hint">No messages yet.</p>`}</div>
    <form class="msg-form" data-msg="${esc(o.id)}" data-from="${me}"><input name="m" placeholder="Write a message" aria-label="Message" maxlength="500" required><button class="btn dark sm">Send</button></form>`;
}
function actionHtml(o) {
  if (o.declined) return `<div class="notice bad">You declined this quotation.</div><p></p><button class="btn dark" data-reorder="${o.id}">Request a new quotation</button>`;
  switch (o.status) {
    case 0: return `<h3>Waiting for quotation</h3><p>${STATUSES[0].cust}</p><div class="notice">You will be notified as soon as the quotation is ready.</div>`;
    case 1: return `<h3>Your quotation</h3><div class="amt">${peso(o.quote.amount)}</div>
      <p>Estimated completion: <b>${fmtD(o.quote.eta)}</b>${o.quote.note ? `<br><span class="hint">${esc(o.quote.note)}</span>` : ''}</p>
      <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-approve="${o.id}">Approve quotation</button><button class="btn ghost" data-decline="${o.id}">Decline</button></div>`;
    case 2: return o.payment && !o.payment.verified
      ? `<h3>Payment submitted</h3><div class="notice warn">${esc(o.payment.method)} reference <b>${esc(o.payment.ref)}</b> is awaiting verification by staff.</div>`
      : `<h3>${isFixed(o) ? 'Pay to start printing' : 'Send your payment'}</h3><div class="amt">${peso(o.quote.amount)}</div>
      <p>${isFixed(o) ? `Fixed price${o.quote.del ? ` (printing ${peso(o.quote.sub)} + delivery ${peso(o.quote.del)})` : ''}. ` : ''}Pay through any option below, then enter the reference number.</p>
      <p class="hint">GCash / Maya: 0917 000 0000 (PrintEase, sample) · Bank transfer: details given by staff · Cash: pay at the counter.</p>
      <form class="fields" data-pay="${o.id}" novalidate>
        <div class="field-row"><label>Payment method<select name="method">${PAY_METHODS.map(m => `<option>${m}</option>`).join('')}</select></label>
        <label>Reference number<input name="ref" placeholder="e.g. 1029384756" maxlength="30" autocomplete="off"></label></div>
        <span class="err" data-pay-err></span>
        <p class="hint" style="margin:0">Never enter card numbers or passwords. PrintEase only records your payment reference.</p>
        <button class="btn primary">Submit payment reference</button></form>`;
    case 3: return `<h3>Payment verified</h3><p>${STATUSES[3].cust}</p>`;
    case 4: if (o.design && o.proof === 'sent') return `<h3>Please review your design proof</h3>
      <div class="notice proof-box">${tplStage(o, 'proof') || `<svg viewBox="0 0 60 80" style="width:60px;height:80px;flex:none"><rect width="60" height="80" fill="#fff" stroke="#94a3a8"/><rect x="8" y="8" width="44" height="30" fill="#F26A1B"/><rect x="8" y="46" width="34" height="5" fill="#1C2428"/></svg>`}
      <span>Proof version ${o.proofV || 1} for ${esc(prod(o.product).name.toLowerCase())}. In the live system the PDF proof opens here.</span></div><p></p>
      <div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-proof-ok="${o.id}">Approve proof</button><button class="btn ghost" data-proof-change="${o.id}">Request changes</button></div>`;
      if (o.design && o.proof === 'changes') return `<h3>Changes requested</h3><div class="notice warn">Our designer is revising the proof. You will be notified when the new version is ready.</div>`;
      return `<h3>Preparing for production</h3><p>${STATUSES[4].cust}</p>${o.design && o.proof === 'approved' ? '<div class="notice ok">Design proof approved.</div>' : ''}`;
    case 5: case 6: return `<h3>${STATUSES[o.status].label}</h3><p>${STATUSES[o.status].cust}</p><p>Expected ready date: <b>${fmtD(o.quote.eta)}</b></p>`;
    case 7: return `<h3>${o.fulfillment === 'pickup' ? 'Ready for pickup' : 'Out for delivery'}</h3>
      <p>${o.fulfillment === 'pickup' ? 'Pick up at the PrintEase facility, Mon to Sat, 8:00 AM to 6:00 PM. Show your order number.' : `Your order is on its way to ${esc(o.area)}.`}</p>
      <button class="btn primary" data-received="${o.id}">I received my order</button>`;
    default: return `<h3>Completed</h3><div class="notice ok">Order received${o.completedAt ? ' on ' + fmtD(o.completedAt) : ''}. Thank you for choosing PrintEase.</div>
      <p></p><button class="btn ghost" data-reorder="${o.id}">Order this again</button>`;
  }
}
function customerOrderHtml(o) {
  const p = prod(o.product);
  return `<div class="order-view">
    <div class="ov-hero card">
      ${o.tpl && TPL.familyOf(o.product) ? `<span class="tpl-stage ov-art">${TPL.render(TPL.familyOf(o.product), o.tpl.id, o.tpl.pal, o.tpl)}</span>` : `<span class="art-tile ov-art">${ART.product(o.product)}</span>`}
      <div class="ov-main"><div class="ov-head"><div><h2>Order ${esc(o.id)}</h2><p>${esc(p.name)} · ${esc(o.qty)} · placed ${fmtD(o.createdAt)}</p></div>${pill(o)}</div>
        <div class="prog"><div class="prog-bar"><i style="width:${pctOf(o)}%"></i></div>
        <div class="prog-row"><span class="stage-ico">${ART.steps[STAGE_STEP[o.status]]}</span><span><b>${o.declined ? 'Quotation declined' : esc(STATUSES[o.status].label)}</b><br><span class="hint">${o.declined ? 'Request a new quotation any time.' : o.status === 2 && isFixed(o) ? 'Order placed. Send your payment and enter the reference number.' : esc(STATUSES[o.status].cust)}</span></span>
        <span class="prog-pct">${o.declined ? '' : pctOf(o) + '%'}</span></div></div></div></div>
    <div class="ov-grid">
      <div class="card ${custNeedsAction(o) ? 'action-card' : ''}">${actionHtml(o)}</div>
      <div class="card"><h3>Progress</h3>${timelineHtml(o)}</div>
      <div class="card"><h3>Order details</h3>${tplStage(o)}${detailsHtml(o)}</div>
      <div class="card"><h3>Messages</h3>${msgsHtml(o, 'Customer')}</div>
    </div></div>`;
}
function custNeedsAction(o) { return !o.declined && (o.status === 1 || (o.status === 2 && !o.payment) || (o.status === 4 && o.proof === 'sent') || o.status === 7); }
function openTrack(id) { trackId = id; trackOk.add(id); lookupErr = ''; if (current === 'account') { route(); } else go('account'); }

/* ================= ACCOUNT ================= */
function orderThumb(o) {
  const fam = TPL.familyOf(o.product);
  return o.tpl && fam ? `<span class="tpl-stage o-thumb">${TPL.render(fam, o.tpl.id, o.tpl.pal, o.tpl)}</span>` : `<span class="art-tile o-thumb">${ART.product(o.product)}</span>`;
}
const needText = o => o.declined ? '' : o.status === 1 ? 'Action needed: approve your quotation' : o.status === 2 && !o.payment ? 'Action needed: submit payment reference'
  : o.status === 4 && o.proof === 'sent' ? 'Action needed: review design proof' : o.status === 7 ? (o.fulfillment === 'pickup' ? 'Ready for pickup' : 'Out for delivery') : '';
function lookupHtml(compact) {
  return `<form class="card lookup" id="trackForm" novalidate>
    <span class="lookup-ico">${IC('i-search')}</span>
    <h2>${compact ? 'Find an order' : 'Find your order'}</h2>
    <p class="hint">No account? Enter the order number from your confirmation and the email you used.</p>
    <div class="af-row">
      <label>Order number<input id="tId" name="tId" placeholder="PE-1042" autocomplete="off" value="${esc(trackId && !user() ? trackId : '')}"></label>
      <label>Email<input id="tEmail" name="tEmail" type="email" placeholder="you@example.com" inputmode="email"></label></div>
    ${lookupErr ? `<div class="form-alert" role="alert">${IC('i-alert')}<span>${esc(lookupErr)}</span></div>` : ''}
    <button class="btn dark block" type="submit">Find order</button>
    <p class="hint" style="margin:12px 0 0">Demo: try <button type="button" class="linkish" data-demo-track>PE-1047 with juan@example.com</button></p></form>`;
}
function renderAccount() {
  const u = user(), head = $('#accountHead'), body = $('#accountBody');
  if (u && u.role === 'staff') {
    head.innerHTML = `<h1>Staff account</h1>`;
    body.innerHTML = `<div class="card acct-staff">${avatar(u, 'xl')}<div><h2>${esc(u.name)}</h2><p class="hint">${esc(u.email)} · Staff</p>
      <div class="btn-row" style="justify-content:flex-start"><a href="#admin" class="btn dark">${IC('i-grid')}Open staff dashboard</a></div></div></div>`;
    return;
  }
  // one order open: show its full tracking view on this page
  const open = trackId && findOrder(trackId);
  if (open && canSee(open)) {
    const mineCount = u ? S.orders.filter(o => o.email === u.email).length : 0;
    head.innerHTML = `<button type="button" class="back-link" data-close-order>${IC('i-chev-r')}${u ? `All my orders (${mineCount})` : 'Back to My orders'}</button>
      <h1>Order ${esc(open.id)}</h1>`;
    body.innerHTML = customerOrderHtml(open);
    return;
  }
  if (!u) {
    head.innerHTML = `<h1>My orders</h1><p class="lede">Follow your quotations, payments, proofs and pickups in one place.</p>`;
    body.innerHTML = `<div class="guest-grid">
      <div class="card signin-card compact">
        <div class="signin-art">${['invitations', 'business-cards', 'tarpaulin'].map(id => `<span class="art-tile">${ART.product(id)}</span>`).join('')}</div>
        <div><h2>Log in to see all your orders</h2>
          <p>Approve quotations, send payment references, review design proofs and follow every job from the press to pickup.</p>
          <div class="btn-row" style="justify-content:flex-start"><button class="btn dark lg" data-auth="login">${IC('i-user')}Log in</button><button class="btn ghost lg" data-auth="register">Create an account</button></div></div></div>
      ${lookupHtml()}</div>`;
    return;
  }
  const mine = S.orders.filter(o => o.email === u.email);
  const groups = {
    all: ['All', () => true],
    action: ['Needs action', o => custNeedsAction(o)],
    active: ['In progress', o => !o.declined && o.status < 8],
    done: ['Completed', o => o.status === 8 || o.declined]
  };
  const list = mine.filter(groups[orderFilter][1]);
  const act = mine.filter(custNeedsAction).length;
  const nlist = myNotifs().slice(0, 5);
  head.innerHTML = `<div class="ov-head"><div class="hello">${avatar(u, 'xl')}<div><h1>My orders</h1>
    <p class="lede" style="margin:0">Hello, ${esc(firstName(u))}. ${act ? `<b class="act-note">${act} order${act === 1 ? ' needs' : 's need'} your action.</b>` : `${mine.length} order${mine.length === 1 ? '' : 's'} on record.`}</p></div></div></div>`;
  body.innerHTML = `<div class="acct-grid">
    <div>
      <div class="tabs order-tabs" role="tablist">${Object.entries(groups).map(([k, [l, f]]) => `<button class="tab" role="tab" aria-selected="${orderFilter === k}" data-ofilter="${k}">${l}<span class="n">${mine.filter(f).length}</span></button>`).join('')}</div>
      <div class="olist">${list.length ? list.map(o => {
        const pct = pctOf(o), need = needText(o);
        return `<button class="orow ${custNeedsAction(o) ? 'needs' : ''}" data-open-track="${o.id}">${orderThumb(o)}
          <span class="o-main"><span class="o-top"><b>${esc(o.id)} · ${esc(prod(o.product).name)}</b>${pill(o)}</span>
          <small>Qty ${esc(o.qty)} · placed ${fmtD(o.createdAt)}${o.quote ? ' · ' + peso(o.quote.amount) : ''}</small>
          <span class="o-prog"><i style="width:${pct}%"></i></span>
          ${need ? `<span class="need">${need}</span>` : ''}</span>${IC('i-chev-r')}</button>`;
      }).join('') : `<div class="empty card">${mine.length ? 'No orders in this group.' : `No orders yet. <a href="#order" data-order-new>Start your first order</a>.`}</div>`}</div>
    </div>
    <div style="display:grid;gap:20px;align-content:start">
      <div class="card"><h3>Recent notifications</h3>${nlist.length ? nlist.map(n => `<button class="notif ${n.read ? '' : 'unread'}" data-notif="${esc(n.id)}">${esc(n.text)}<small>${fmtDT(n.at)}</small></button>`).join('') : '<p class="hint">Nothing yet.</p>'}</div>
      <a href="#profile" class="card profile-link">${avatar(u, 'lg')}<span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span><span class="pl-cta">My profile ${IC('i-chev-r')}</span></a>
    </div></div>`;
}
function renderProfile() {
  const u = user(), head = $('#profileHead'), body = $('#profileBody');
  if (!u) {
    head.innerHTML = `<h1>My profile</h1><p class="lede">Your contact details and saved delivery address.</p>`;
    body.innerHTML = `<div class="card gate"><span class="gate-ico">${IC('i-user')}</span><h2>Log in to see your profile</h2>
      <p>Your name, mobile number and delivery address fill in automatically when you order.</p><button class="btn dark lg" data-auth="login">${IC('i-user')}Log in</button></div>`;
    return;
  }
  if (u.role === 'staff') { head.innerHTML = '<h1>My profile</h1>'; body.innerHTML = `<div class="card acct-staff">${avatar(u, 'xl')}<div><h2>${esc(u.name)}</h2><p class="hint">${esc(u.email)} · Staff</p></div></div>`; return; }
  const mine = S.orders.filter(o => o.email === u.email), spent = mine.filter(o => o.status >= 3 && !o.declined).reduce((a, o) => a + o.quote.amount, 0);
  head.innerHTML = `<div class="hello">${avatar(u, 'xl')}<div><h1>My profile</h1><p class="lede" style="margin:0">${esc(u.email)} · Customer</p></div></div>`;
  body.innerHTML = `<div class="profile-grid">
    <div style="display:grid;gap:20px;align-content:start">
      <form class="card fields" id="profileForm" novalidate><h2>Personal details</h2>
        <div class="field-row"><label>Full name<input name="name" autocomplete="name" value="${esc(u.name)}"></label>
        <label>Mobile number<input name="phone" type="tel" autocomplete="tel" value="${esc(u.phone)}"></label></div>
        <label>Email<input value="${esc(u.email)}" disabled><span class="hint">Your email is your login and cannot be changed here.</span></label>
        <h3 style="margin:8px 0 0">Saved delivery address</h3>
        <div class="field-row"><label>Area<select name="area">${AREAS.map(a => `<option ${a === (u.area || 'Baguio City') ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
        <label>Street and barangay<input name="address" autocomplete="street-address" value="${esc(u.address || '')}" placeholder="Optional"></label></div>
        <span class="err" id="profErr"></span><div><button class="btn dark">Save changes</button></div></form>
      <form class="card fields" id="passForm" novalidate><h2>Change password</h2>
        <label>Current password<input name="cur" type="password" autocomplete="current-password"></label>
        <div class="field-row"><label>New password<input name="np" type="password" autocomplete="new-password" placeholder="At least 8 characters"></label>
        <label>Confirm new password<input name="np2" type="password" autocomplete="new-password"></label></div>
        <span class="err" id="passErr"></span><div><button class="btn ghost">Update password</button></div></form>
    </div>
    <div style="display:grid;gap:20px;align-content:start">
      <div class="card stat-card"><h3>Your PrintEase activity</h3>
        <div class="stats"><div><b>${mine.length}</b><span>orders and requests</span></div><div><b>${mine.filter(o => o.status === 8).length}</b><span>completed</span></div><div><b>${peso(spent)}</b><span>paid orders</span></div></div>
        <a href="#account" class="btn ghost block">${IC('i-orders')}Go to My orders</a></div>
      <div class="card"><h3>Privacy</h3><p class="hint" style="margin:0">We use your details only to process orders and send updates, as required by the Data Privacy Act of 2012. Uploaded files are deleted according to our retention policy.</p></div>
    </div></div>`;
}
/* ================= AUTH: popout login, sign up, password reset, account menu, logout ================= */
const IC = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avatar = (u, cls = '') => `<span class="avatar ${u.role === 'staff' ? 'staff' : ''} ${cls}" aria-hidden="true">${esc(initials(u.name))}</span>`;
const firstName = u => u.name.split(' ')[0];
const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let auth = { mode: 'login', staff: false, after: null, email: '' };

function busy(btn, ms, fn) {
  btn.classList.add('loading'); btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  setTimeout(() => {
    if (document.contains(btn)) { btn.classList.remove('loading'); btn.disabled = false; btn.removeAttribute('aria-busy'); }
    fn();
  }, REDUCE ? 120 : ms);
}
function afield(id, label, type, ico, attrs = '', extra = '') {
  const pw = type === 'password';
  return `<div class="af" id="af-${id}"><label for="au-${id}">${label}</label>
    <div class="af-in">${IC(ico)}<input id="au-${id}" name="${id}" type="${type}" ${attrs} aria-describedby="au-${id}-err">
    ${pw ? `<button type="button" class="pw-tog" data-pw="au-${id}" aria-label="Show password" aria-pressed="false">${IC('i-eye')}</button>` : ''}</div>
    ${extra}<span class="af-err" id="au-${id}-err"></span></div>`;
}
function setErr(id, msg) {
  const f = $('#af-' + id); if (!f) return;
  f.classList.toggle('bad', !!msg);
  $('#au-' + id + '-err').innerHTML = msg ? IC('i-alert') + esc(msg) : '';
  $('#au-' + id).setAttribute('aria-invalid', msg ? 'true' : 'false');
}
function authAlert(msg) {
  const a = $('#authAlert'); if (!a) return;
  a.hidden = !msg; a.innerHTML = msg ? IC('i-alert') + `<span>${esc(msg)}</span>` : '';
  if (msg) { const box = $('.modal-box'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
}
function pwScore(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) n++;
  return pw ? Math.max(1, n) : 0;
}
const PW_LABEL = ['Use 8 or more characters with a number', 'Weak', 'Fair', 'Good', 'Strong'];

function authSide() {
  const st = auth.staff;
  const perks = st ? ['Prepare quotations and verify payments', 'Move jobs across the production board', 'Watch stock levels and daily KPIs']
    : ['Track every order from quotation to pickup', 'Get notified when your quote or proof is ready', 'Your details fill in automatically at checkout'];
  return `<aside class="auth-side">
    <div class="auth-brand"><svg class="brand-mark"><use href="#logo"/></svg><span>Print<b>Ease</b></span></div>
    <div class="auth-collage">${(st ? ['catalogs', 'tarpaulin', 'labels'] : ['flyers', 'business-cards', 'stickers']).map(id => `<span class="art-tile">${ART.product(id)}</span>`).join('')}</div>
    <div><h3>${st ? 'Run the shop from one dashboard' : 'Your print jobs, all in one place'}</h3>
    <ul class="auth-perks">${perks.map(x => `<li>${IC('i-check')}<span>${x}</span></li>`).join('')}</ul></div>
    <p class="auth-note">${IC('i-shield')}<span>Prototype: accounts live in this browser only. Never use a real password here.</span></p>
    <div class="cmyk" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  </aside>`;
}
function authView() {
  const m = auth.mode, st = auth.staff;
  const demo = SEED_USERS.filter(u => !st || u.role === 'staff').map(u => `<button type="button" class="demo-chip" data-demo="${esc(u.email)}">
    ${avatar(u)}<span><b>${esc(u.name)}</b><small>${u.role === 'staff' ? 'Staff' : 'Customer'} · ${esc(u.email)}</small></span>${IC('i-chev-r')}</button>`).join('');
  if (m === 'login') return `<div class="auth-head"><h2 id="modalTitle">${st ? 'Staff sign in' : 'Welcome back'}</h2>
      <p>${st ? 'Sign in with your PrintEase staff account.' : 'Log in to track orders and approve quotations.'}</p></div>
    <form id="authLogin" novalidate>
      ${afield('email', 'Email', 'email', 'i-mail', `autocomplete="username" placeholder="you@example.com" value="${esc(auth.email)}" inputmode="email"`)}
      ${afield('pass', 'Password', 'password', 'i-lock', 'autocomplete="current-password" placeholder="Your password"')}
      <div class="row-between"><label class="check sm"><input type="checkbox" name="remember" checked><span>Keep me logged in</span></label>
        <button type="button" class="linkish" data-auth-mode="forgot">Forgot password?</button></div>
      <div class="form-alert" id="authAlert" role="alert" hidden></div>
      <button class="btn dark block lg" type="submit">Log in</button>
    </form>
    <div class="or">or use a demo account</div><div class="demo-chips">${demo}</div>
    ${st ? '' : `<p class="auth-switch">New to PrintEase? <button type="button" class="linkish" data-auth-mode="register">Create an account</button></p>`}`;
  if (m === 'register') return `<div class="auth-head"><h2 id="modalTitle">Create your account</h2><p>Track orders, get quotation alerts and check out faster.</p></div>
    <form id="authRegister" novalidate>
      ${afield('name', 'Full name', 'text', 'i-user', 'autocomplete="name" placeholder="Juan dela Cruz"')}
      <div class="af-row">${afield('email', 'Email', 'email', 'i-mail', `autocomplete="email" placeholder="you@example.com" inputmode="email" value="${esc(auth.email)}"`)}
      ${afield('phone', 'Mobile number', 'tel', 'i-phone', 'autocomplete="tel" placeholder="0917 123 4567" inputmode="tel"')}</div>
      ${afield('pass', 'Password', 'password', 'i-lock', 'autocomplete="new-password" placeholder="At least 8 characters"',
        `<div class="strength" id="pwStrength" data-s="0" aria-live="polite"><i></i><i></i><i></i><i></i><span>${PW_LABEL[0]}</span></div>`)}
      <div class="af" id="af-agree"><label class="check sm"><input type="checkbox" name="agree" id="au-agree" aria-describedby="au-agree-err"><span>I agree to the <button type="button" class="linkish" data-privacy>privacy notice</button>.</span></label>
        <p class="privacy-note" id="privacyNote" hidden>PrintEase uses your name, email and mobile number only to process orders and send updates. Uploaded files are kept for order fulfillment and deleted according to our retention policy.</p>
        <span class="af-err" id="au-agree-err"></span></div>
      <div class="form-alert" id="authAlert" role="alert" hidden></div>
      <button class="btn primary block lg" type="submit">Create account</button>
    </form>
    <p class="auth-switch">Already have an account? <button type="button" class="linkish" data-auth-mode="login">Log in</button></p>`;
  if (m === 'forgot') return `<button type="button" class="back-link" data-auth-mode="login">${IC('i-chev-r')}Back to log in</button>
    <div class="auth-head"><span class="head-ico">${IC('i-lock')}</span><h2 id="modalTitle">Reset your password</h2><p>Enter the email on your account and we will send you a link to set a new password.</p></div>
    <form id="authForgot" novalidate>
      ${afield('email', 'Email', 'email', 'i-mail', `autocomplete="email" placeholder="you@example.com" inputmode="email" value="${esc(auth.email)}"`)}
      <div class="form-alert" id="authAlert" role="alert" hidden></div>
      <button class="btn dark block lg" type="submit">Send reset link</button>
    </form>`;
  return `<div class="sent-state"><span class="sent-ico">${IC('i-mail')}<i>${IC('i-check')}</i></span>
    <h2 id="modalTitle">Check your inbox</h2>
    <p>If an account exists for <b>${esc(auth.email)}</b>, a password reset link is on its way. It expires in 30 minutes.</p>
    <p class="hint">Prototype: no email is actually sent.</p>
    <button type="button" class="btn dark block lg" data-auth-mode="login">Back to log in</button></div>`;
}
function authHtml() {
  const showTabs = !auth.staff && (auth.mode === 'login' || auth.mode === 'register');
  return `<div class="auth">${authSide()}<div class="auth-main">
    <div class="auth-mbrand"><svg class="brand-mark"><use href="#logo"/></svg><span>Print<b>Ease</b></span></div>
    ${showTabs ? `<div class="seg" role="tablist" aria-label="Account">
      <button type="button" role="tab" aria-selected="${auth.mode === 'login'}" data-auth-mode="login">Log in</button>
      <button type="button" role="tab" aria-selected="${auth.mode === 'register'}" data-auth-mode="register">Create account</button></div>` : ''}
    <div class="auth-view">${authView()}</div></div></div>`;
}
function openAuth(mode = 'login', opts = {}) {
  closeUserMenu();
  auth = { mode, staff: !!opts.staff, after: opts.after || null, email: opts.email || '' };
  openModal(authHtml(), null, 'auth-box');
}
function setAuthMode(mode) {
  const em = $('#au-email'); if (em && em.value.trim()) auth.email = em.value.trim();
  auth.mode = mode;
  $('#modalBody').innerHTML = authHtml();
  setTimeout(() => { const f = $('#modalBody .auth-view input:not([type=checkbox])') || $('#modalBody .auth-view button'); f && f.focus(); }, 20);
}
function completeLogin(u, remember, isNew) {
  S.session = u.email; S.sessionTemp = !remember;
  try { sessionStorage.setItem('pe-alive', '1'); } catch (e) { }
  if (S.draft && !S.draft.done && u.role !== 'staff') {
    if (!S.draft.name) S.draft.name = u.name;
    if (!S.draft.email) S.draft.email = u.email;
    if (!S.draft.phone) S.draft.phone = u.phone;
  }
  save();
  const after = auth.after; auth.after = null;
  closeModal();
  toast(isNew ? `Welcome to PrintEase, ${firstName(u)}! Your account is ready.` : `Welcome back, ${firstName(u)}!`);
  if (after) after();
  else if (u.role === 'staff' && current !== 'admin') go('admin');
  else refresh();
}
function confirmLogout() {
  const u = user(); if (!u) return;
  closeUserMenu();
  const draft = S.draft && !S.draft.done && S.draft.product;
  openModal(`<div class="confirm">
    <span class="confirm-ico">${IC('i-logout')}</span>
    <h2 id="modalTitle">Log out of PrintEase?</h2>
    <div class="who-chip">${avatar(u)}<span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span></div>
    <p>${u.role === 'staff' ? 'You will need to sign in again to manage orders and production.' : 'You will need to log in again to approve quotations and see your order history.'}${draft ? ' Your unfinished order stays saved on this device.' : ''}</p>
    <div class="confirm-actions"><button class="btn ghost" data-close>Stay logged in</button><button class="btn danger-fill" id="doLogout" autofocus>${IC('i-logout')}Log out</button></div></div>`, null, 'confirm-box');
}
function doLogout(btn) {
  const u = user();
  busy(btn, 450, () => {
    S.session = null; S.sessionTemp = false; save();
    trackOk.clear(); trackId = null; orderFilter = 'all';
    closeModal();
    toast(`You are logged out. See you soon, ${u ? firstName(u) : 'friend'}!`);
    if (current === 'admin' || current === 'account') go('home'); else refresh();
  });
}

/* account menu in the header */
function renderAcctSlot(u) {
  const slot = $('#acctSlot');
  if (!u) { slot.innerHTML = `<button class="btn ghost sm login-btn" data-auth="login">${IC('i-user')}<span>Log in</span></button>`; return; }
  const unread = myNotifs().filter(n => !n.read).length;
  const cnt = n => n ? `<span class="cnt">${n}</span>` : '';
  let items;
  if (u.role === 'staff') {
    const todo = S.orders.filter(needsStaff).length;
    items = `<a class="um-item" role="menuitem" href="#admin" data-adm-go="overview">${IC('i-grid')}Dashboard</a>
      <a class="um-item" role="menuitem" href="#admin" data-adm-go="orders">${IC('i-orders')}Orders${cnt(todo)}</a>
      <a class="um-item" role="menuitem" href="#admin" data-adm-go="production">${IC('i-board')}Production board</a>`;
  } else {
    const act = S.orders.filter(o => o.email === u.email && custNeedsAction(o)).length;
    items = `<a class="um-item" role="menuitem" href="#account">${IC('i-orders')}My orders${cnt(act)}</a>
      <a class="um-item" role="menuitem" href="#profile">${IC('i-user')}My profile</a>`;
  }
  slot.innerHTML = `<button class="user-btn" id="userBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="userMenu" aria-label="Account menu for ${esc(u.name)}">
      ${avatar(u)}<span class="un">${esc(firstName(u))}</span>${IC('i-chev')}</button>
    <div class="user-menu" id="userMenu" role="menu" aria-label="Account" hidden>
      <div class="um-head">${avatar(u, 'lg')}<div><b>${esc(u.name)}</b><small>${esc(u.email)}</small><span class="role ${u.role}">${u.role === 'staff' ? 'Staff' : 'Customer'}</span></div></div>
      ${items}
      <button class="um-item" role="menuitem" data-open-notifs>${IC('i-bell')}Notifications${cnt(unread)}</button>
      <div class="um-sep" role="separator"></div>
      <button class="um-item danger" role="menuitem" data-logout>${IC('i-logout')}Log out</button>
    </div>`;
}
function closeUserMenu() { const m = $('#userMenu'); if (m && !m.hidden) { m.hidden = true; $('#userBtn').setAttribute('aria-expanded', 'false'); } }
function toggleUserMenu() {
  const m = $('#userMenu'), b = $('#userBtn'); if (!m) return;
  m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden));
  $('#notifPanel').hidden = true;
  if (!m.hidden) setTimeout(() => $('.um-item', m).focus(), 10);
}

/* ================= ADMIN ================= */
let admTab = 'overview', admQuery = '', admStatus = 'all';
const ADM_TABS = [['overview', 'Overview'], ['orders', 'Orders'], ['production', 'Production board'], ['catalog', 'Catalog'], ['inventory', 'Inventory']];
const needsStaff = o => !o.declined && (o.status === 0 || (o.status === 2 && o.payment && !o.payment.verified) || (o.status === 4 && o.design && o.proof !== 'sent' && o.proof !== 'approved'));
function renderAdmin() {
  if (!isStaff()) {
    const u = user();
    $('#adminTitle').textContent = 'Staff area';
    $('#adminTabs').innerHTML = '';
    $('#adminBody').innerHTML = `<div class="card gate"><span class="gate-ico">${IC('i-lock')}</span>
      <h2>${u ? 'This area is for staff' : 'Sign in to continue'}</h2>
      <p>${u ? `You are logged in as <b>${esc(u.email)}</b>, which is a customer account.` : 'The dashboard, production board and inventory are only for PrintEase staff.'}</p>
      ${u ? `<button class="btn dark lg" data-switch-acct>Switch to a staff account</button>` : `<button class="btn dark lg" data-auth="login" data-staff>${IC('i-lock')}Staff sign in</button>`}
      <p class="hint">A demo staff account is available in the sign-in window.</p></div>`;
    return;
  }
  $('#adminTitle').textContent = 'Staff dashboard';
  const att = S.orders.filter(needsStaff).length;
  $('#adminTabs').innerHTML = ADM_TABS.map(([k, l]) => `<button class="tab" role="tab" aria-selected="${admTab === k}" data-adm="${k}">${l}${k === 'orders' && att ? `<span class="n">${att} to do</span>` : ''}</button>`).join('');
  $('#adminBody').innerHTML = ({ overview: admOverview, orders: admOrders, production: admBoard, catalog: admCatalog, inventory: admInventory })[admTab]();
  labelTables($('#adminBody'));
}
/* give each table cell its column name so phones can show rows as labelled cards */
function labelTables(root) {
  $$('table.stack', root).forEach(t => {
    const head = t.tHead ? [...t.tHead.rows[0].cells].map(c => c.textContent.trim()) : [];
    [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, i) => { c.dataset.l = head[i] || ''; }));
  });
}
function admOverview() {
  const O = S.orders, Q = O.filter(o => !isFixed(o)), quoted = Q.filter(o => o.status >= 1 || o.declined), qConf = Q.filter(o => o.status >= 2 && !o.declined), conf = O.filter(o => o.status >= 2 && !o.declined);
  const done = O.filter(o => o.status === 8 && o.completedAt), ontime = done.filter(o => o.completedAt.slice(0, 10) <= o.deadline);
  const aov = conf.length ? conf.reduce((a, o) => a + o.quote.amount, 0) / conf.length : 0;
  const active = O.filter(o => o.status >= 3 && o.status <= 7).length;
  const kpis = [
    [O.length, 'Orders and requests', `${O.filter(isFixed).length} fixed price · ${Q.length} quotations`],
    [quoted.length ? Math.round(qConf.length / quoted.length * 100) + '%' : '0%', 'Quote-to-order conversion', `${qConf.length} of ${quoted.length} quotations approved`],
    [peso(aov), 'Average order value', 'Confirmed orders'],
    [done.length ? Math.round(ontime.length / done.length * 100) + '%' : '–', 'On-time completion', `${ontime.length} of ${done.length} completed jobs`],
    [active, 'Jobs in production', 'Payment verified to ready']];
  const sales = CATEGORIES.map(c => [c, conf.filter(o => prod(o.product).cat === c.id).reduce((a, o) => a + o.quote.amount, 0)]);
  const max = Math.max(1, ...sales.map(s => s[1]));
  const todo = O.filter(needsStaff);
  const inv = S.inventory.filter(i => i.qty <= i.reorder);
  return `<div class="kpis">${kpis.map(([v, l, s]) => `<div class="card kpi"><span class="l">${l}</span><span class="v">${esc(v)}</span><span class="s">${esc(s)}</span></div>`).join('')}</div>
    <div class="dash-grid">
      <div class="card"><h3>Needs attention</h3>${todo.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Order</th><th>Customer</th><th>Task</th><th>Due</th></tr></thead><tbody>
        ${todo.map(o => `<tr class="click" data-adm-order="${o.id}" tabindex="0"><td><b>${esc(o.id)}</b></td><td>${esc(o.name)}</td><td>${o.status === 0 ? 'Prepare quotation' : o.status === 2 ? 'Verify payment' : o.proof === 'changes' ? 'Revise and resend proof' : 'Send design proof'}</td><td>${fmtD(o.deadline)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">All caught up.</p>'}</div>
      <div style="display:grid;gap:20px">
        <div class="card"><h3>Orders by stage</h3>${statusDonut()}</div>
        <div class="card"><h3>Confirmed sales by category</h3><div class="hbars">${sales.map(([c, v]) => `<div class="hbar"><span>${esc(c.short)}</span><span class="track"><i style="width:${v / max * 100}%;background:${c.id === 'custom' ? 'var(--orange)' : c.color}"></i></span><span class="num">${peso(v)}</span></div>`).join('')}</div></div>
        <div class="card"><h3>Low stock</h3>${inv.length ? `<ul style="margin:0;padding-left:18px">${inv.map(i => `<li><span class="low">${esc(i.name)}</span>: ${i.qty} ${esc(i.unit)} (reorder at ${i.reorder})</li>`).join('')}</ul>` : '<p class="hint">Stock levels are fine.</p>'}
        <p style="margin-top:10px"><button class="linkish" data-adm="inventory">Open inventory</button></p></div>
      </div></div><p class="hint" style="margin-top:16px">Figures are computed from the sample orders in this prototype.</p>`;
}
function statusDonut() {
  const O = S.orders, groups = [
    ['Awaiting quotation', '#FFD200', O.filter(o => o.status === 0 && !o.declined).length],
    ['Quote or payment pending', '#F26A1B', O.filter(o => (o.status === 1 || o.status === 2) && !o.declined).length],
    ['In production', '#00A3E0', O.filter(o => o.status >= 3 && o.status <= 6).length],
    ['Ready', '#5BD08F', O.filter(o => o.status === 7).length],
    ['Completed', '#0D4A5E', O.filter(o => o.status === 8).length],
    ['Declined', '#E6007E', O.filter(o => o.declined).length]];
  return `<div class="donut-wrap">${ART.donut(groups.map(g => ({ v: g[2], c: g[1] })), 'Orders by stage')}
    <ul class="legend">${groups.map(g => `<li><i style="background:${g[1]}"></i>${g[0]}<b>${g[2]}</b></li>`).join('')}</ul></div>`;
}
function admOrders() {
  const q = admQuery.toLowerCase();
  const list = S.orders.filter(o => (admStatus === 'all' || (admStatus === 'todo' ? needsStaff(o) : admStatus === 'declined' ? o.declined : String(o.status) === admStatus && !o.declined)) &&
    (!q || `${o.id} ${o.name} ${o.email} ${prod(o.product).name}`.toLowerCase().includes(q)));
  return `<div class="toolbar"><input type="search" id="admSearch" placeholder="Search order, customer or product" value="${esc(admQuery)}" aria-label="Search orders">
    <select id="admStatus" aria-label="Filter by status"><option value="all">All statuses</option><option value="todo" ${admStatus === 'todo' ? 'selected' : ''}>Needs attention</option>
    ${STATUSES.map((s, i) => `<option value="${i}" ${admStatus === String(i) ? 'selected' : ''}>${s.label}</option>`).join('')}<option value="declined" ${admStatus === 'declined' ? 'selected' : ''}>Declined</option></select>
    <span class="hint">${list.length} order${list.length === 1 ? '' : 's'}</span></div>
    <div class="card" style="padding:8px 12px"><div class="scroll"><table class="stack"><thead><tr><th>Order</th><th>Customer</th><th>Product</th><th class="num">Qty</th><th>Needed by</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>
    ${list.map(o => `<tr class="click" data-adm-order="${o.id}" tabindex="0"><td><b>${esc(o.id)}</b></td><td>${esc(o.name)}</td><td>${esc(prod(o.product).name)} <span class="type-tag ${isFixed(o) ? 'fixed' : 'quote'}">${isFixed(o) ? 'Fixed' : 'Quote'}</span></td><td class="num">${esc(o.qty)}</td><td>${fmtD(o.deadline)}</td><td>${pill(o)}</td><td class="num">${o.quote ? peso(o.quote.amount) : '–'}</td></tr>`).join('')}
    </tbody></table></div>${list.length ? '' : '<p class="empty">No orders match.</p>'}</div>`;
}
const blocked = o => o.design && o.status === 4 && o.proof !== 'approved';
function admBoard() {
  const cols = [3, 4, 5, 6, 7];
  return `<p class="board-hint">Swipe sideways to see every stage →</p><p class="hint">Approved and paid jobs move left to right. Customized and design-assisted jobs cannot start printing until the customer approves the proof.</p>
    <div class="board">${cols.map(c => { const jobs = S.orders.filter(o => o.status === c && !o.declined); return `<div class="col"><h4>${esc(STATUSES[c].label)}<span>${jobs.length}</span></h4>
    ${jobs.map(o => { const late = o.deadline < ymd(0); return `<div class="job"><b>${esc(o.id)}</b><span>${esc(prod(o.product).name)} × ${esc(o.qty)}</span>
      <span class="meta">${esc(o.name)}</span><span class="due ${late ? 'late' : ''}">Due ${fmtD(o.deadline)}${late ? ' (overdue)' : ''}</span>
      ${blocked(o) ? `<span class="flag">Waiting for proof approval</span>` : ''}
      <div class="btn-row" style="justify-content:flex-start"><button class="btn dark" data-advance="${o.id}" ${blocked(o) ? 'disabled' : ''}>${c === 7 ? 'Mark completed' : 'Move to ' + esc(STATUSES[c + 1].label.split(' ')[0].toLowerCase())}</button><button class="btn ghost" data-adm-order="${o.id}">Open</button></div></div>`; }).join('') || '<p class="hint" style="padding:4px">No jobs.</p>'}</div>`; }).join('')}</div>`;
}
function admCatalog() {
  return `<p class="hint">Turn a product off when equipment or materials are not available. It disappears from the order form and shows as unavailable in the catalog. Rates are sample values.</p>
    <div class="card" style="padding:8px 12px"><div class="scroll"><table class="stack"><thead><tr><th>Product</th><th>Category</th><th class="num">Sample rate</th><th class="num">Lead time</th><th>Available</th></tr></thead><tbody>
    ${PRODUCTS.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(cat(p.cat).short)}</td><td class="num">${peso(unitRate(p))} ${esc(p.basis)}</td><td class="num">${p.lead} day${p.lead > 1 ? 's' : ''}</td>
    <td><label class="switch"><input type="checkbox" data-toggle-prod="${p.id}" ${S.disabled.includes(p.id) ? '' : 'checked'} aria-label="${esc(p.name)} available"><span></span></label></td></tr>`).join('')}</tbody></table></div></div>`;
}
function admInventory() {
  return `<p class="hint">Basic material stock. Items at or below the reorder level are flagged. Quantities are sample values.</p>
    <div class="card" style="padding:8px 12px"><div class="scroll"><table class="stack"><thead><tr><th>Material</th><th>On hand</th><th class="num">Reorder level</th><th>Status</th></tr></thead><tbody>
    ${S.inventory.map(i => `<tr><td><b>${esc(i.name)}</b></td><td><span class="qty-ctl"><button data-inv="${i.id}" data-d="-1" aria-label="Decrease ${esc(i.name)}">−</button><b style="min-width:3ch;text-align:center">${i.qty}</b><button data-inv="${i.id}" data-d="1" aria-label="Increase ${esc(i.name)}">+</button> ${esc(i.unit)}</span></td>
    <td class="num">${i.reorder} ${esc(i.unit)}</td><td>${i.qty <= i.reorder ? '<span class="low">Low stock: reorder</span>' : 'OK'}</td></tr>`).join('')}</tbody></table></div></div>`;
}

/* ---- staff order modal */
function staffActions(o) {
  if (o.declined) return `<div class="notice bad">Customer declined this quotation.</div>`;
  const quoteForm = (label) => { const [lo, hi] = estimateRange(o.product, o.spec, o.qty); const sug = Math.round(priceOf(o.product, o.spec, o.qty) / 10) * 10;
    return `<form data-quote="${o.id}" novalidate><label>Quotation amount (₱)<input name="amount" type="number" min="1" value="${o.quote?.amount || sug}" autofocus></label>
      <span class="hint">Sample-rate estimate: ${peso(lo)} to ${peso(hi)}${o.design ? '. Add the design fee.' : ''}${o.fulfillment === 'delivery' ? ' Add delivery.' : ''}</span>
      <label>Estimated completion<input name="eta" type="date" min="${ymd(0)}" value="${o.quote?.eta || (o.deadline >= ymd(0) ? o.deadline : ymd(prod(o.product).lead))}"></label>
      <label>Note to customer<input name="note" value="${esc(o.quote?.note || '')}" placeholder="e.g. Includes ₱200 layout fee"></label>
      <span class="err" data-q-err></span><button class="btn primary">${label}</button></form>`; };
  switch (o.status) {
    case 0: return `<h3>Prepare quotation</h3>${quoteForm('Send quotation')}`;
    case 1: return `<h3>Quotation sent</h3><p>${peso(o.quote.amount)}, ready by ${fmtD(o.quote.eta)}. Waiting for the customer to approve.</p><details><summary>Revise quotation</summary><div style="margin-top:12px">${quoteForm('Send revised quotation')}</div></details>`;
    case 2: return o.payment
      ? `<h3>Verify payment</h3><p>${esc(o.payment.method)} · reference <b>${esc(o.payment.ref)}</b> · ${peso(o.quote.amount)}</p><div class="btn-row" style="justify-content:flex-start"><button class="btn primary" data-verify="${o.id}">Mark payment verified</button><button class="btn danger" data-reject-pay="${o.id}">Reference not found</button></div>`
      : `<h3>Waiting for payment</h3><p>No reference submitted yet.</p><button class="btn ghost" data-cash="${o.id}">Record payment received at counter</button>`;
    default: {
      if (o.status === 8) return `<h3>Completed</h3><p>${o.completedAt ? 'Completed ' + fmtD(o.completedAt) : ''}</p>`;
      const proof = o.design && o.status === 4 ? `<div class="notice ${o.proof === 'approved' ? 'ok' : 'warn'}">Design proof: ${({ none: 'not sent yet', sent: 'sent, waiting for customer', changes: 'customer requested changes', approved: 'approved by customer' })[o.proof]}</div>
        ${o.proof !== 'approved' && o.proof !== 'sent' ? `<button class="btn dark" data-send-proof="${o.id}">${o.proof === 'changes' ? 'Send revised proof' : 'Send proof to customer'}</button>` : ''}` : '';
      return `<h3>Production</h3>${proof}<button class="btn primary" data-advance="${o.id}" ${blocked(o) ? 'disabled' : ''}>${o.status === 7 ? 'Mark completed' : 'Move to: ' + esc(STATUSES[o.status + 1].label)}</button>${blocked(o) ? '<span class="hint">Printing starts only after proof approval.</span>' : ''}`;
    }
  }
}
function openAdminOrder(id) {
  const o = findOrder(id); if (!o) return;
  const html = `<h2 id="modalTitle">${esc(o.id)} · ${esc(prod(o.product).name)}</h2>
    <p style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${pill(o)}<span class="type-tag ${isFixed(o) ? 'fixed' : 'quote'}">${isFixed(o) ? 'Fixed price' : 'Quotation'}</span><span class="hint">${esc(o.name)} · ${esc(o.email)} · ${esc(o.phone)}</span></p>
    <div class="adm-grid"><div><div class="adm-actions">${staffActions(o)}</div><div><h3>Messages</h3>${msgsHtml(o, 'Staff')}</div></div>
    <div><h3>Specification</h3>${tplStage(o)}${detailsHtml(o)}<h3 style="margin-top:8px">History</h3>
    <ul style="margin:0;padding-left:18px;font-size:14px">${o.history.map(h => `<li>${esc(STATUSES[h.status].label)} · ${fmtDT(h.at)} · ${esc(h.by)}</li>`).join('')}</ul></div></div>`;
  if ($('#modal').hidden) openModal(html, () => { if (current === 'admin') renderAdmin(); });
  else $('#modalBody').innerHTML = html;
}

/* ================= Event wiring ================= */
const RENDER = { home: renderHome, services: renderServices, order: renderOrder, account: renderAccount, profile: renderProfile, about: renderAbout, admin: renderAdmin };
function afterChange() { save(); if (!$('#modal').hidden && $('#modalBody [data-quote], #modalBody .adm-actions')) { const id = $('#modalTitle')?.textContent.split(' ')[0]; if (id && current === 'admin') openAdminOrder(id); } refresh(); }

document.addEventListener('click', e => {
  if (!e.target.closest('#userMenu, #userBtn')) closeUserMenu();
  const t = e.target.closest('button, a, [data-adm-order]'); if (!t) {
    if (!$('#notifPanel').hidden && !e.target.closest('#notifPanel')) $('#notifPanel').hidden = true;
    return;
  }
  const ds = t.dataset;
  if (t.id === 'modalX' || 'close' in ds) return closeModal();
  if (t.id === 'userBtn') return toggleUserMenu();
  if (t.id === 'doLogout') return doLogout(t);
  if ('logout' in ds) return confirmLogout();
  if (ds.auth) { e.preventDefault(); return openAuth(ds.auth, { staff: 'staff' in ds }); }
  if (ds.authMode) return setAuthMode(ds.authMode);
  if (ds.pw) { const i = $('#' + ds.pw), show = i.type === 'password'; i.type = show ? 'text' : 'password'; t.setAttribute('aria-pressed', String(show)); t.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); t.innerHTML = IC(show ? 'i-eye-off' : 'i-eye'); i.focus(); return; }
  if ('privacy' in ds) { const n = $('#privacyNote'); n.hidden = !n.hidden; return; }
  if (ds.demo) { const u = S.users.find(x => x.email === ds.demo); if (!u || (auth.staff && u.role !== 'staff')) return; return busy(t, 550, () => completeLogin(u, true)); }
  if ('switchAcct' in ds) { S.session = null; save(); renderHeader(); return openAuth('login', { staff: true }); }
  if ('openNotifs' in ds) { closeUserMenu(); $('#notifPanel').hidden = false; renderNotifs(); return; }
  if (ds.admGo) { e.preventDefault(); closeUserMenu(); admTab = ds.admGo; return go('admin'); }
  if (t.id === 'menuBtn') { const n = $('#nav'); n.classList.toggle('open'); t.setAttribute('aria-expanded', n.classList.contains('open')); return; }
  if (t.id === 'bellBtn') { closeUserMenu(); const p = $('#notifPanel'); p.hidden = !p.hidden; if (!p.hidden) renderNotifs(); return; }
  if (t.id === 'resetDemo') return confirmBox('Reset demo data?', 'This restores the sample orders, inventory and accounts, and logs you out.', 'Reset', () => { S = fresh(); save(); trackId = null; trackOk.clear(); go('home'); toast('Demo data reset.'); }, true);
  if ('orderNew' in ds) { e.preventDefault(); if (!S.draft || S.draft.done) { S.draft = newDraft(); save(); } errs = {}; return go('order'); }
  if (ds.order) { errs = {}; return startOrder(ds.order); }
  if (ds.catLink) { e.preventDefault(); svcCat = ds.catLink; return go('services'); }
  if (ds.svcCat) { svcCat = ds.svcCat; return renderServices(); }
  if (ds.notif) {
    const n = S.notifs.find(x => x.id === ds.notif); if (!n) return;
    n.read = true; save(); $('#notifPanel').hidden = true;
    if (isStaff()) { admTab = 'orders'; go('admin'); setTimeout(() => openAdminOrder(n.orderId), 30); } else openTrack(n.orderId);
    return;
  }
  // order wizard
  if (ds.tpl) {
    const d = S.draft, st = TPL.style(ds.tpl), prev = d.tpl, smp = TPL.sample(d.product);
    d.tpl = { id: st.id, pal: prev && prev.palTouched ? prev.pal : st.pal, palTouched: !!(prev && prev.palTouched), a: prev ? prev.a : smp.a, b: prev ? prev.b : smp.b, c: prev ? prev.c : smp.c };
    d.designMode = 'template'; d.design = true; delete errs.tpl; save(); renderOrder();
    $(`[data-tpl="${st.id}"]`).focus(); if (!prev) $('.tpl-edit').scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });
    return;
  }
  if (ds.pal) { const d = S.draft; d.tpl.pal = ds.pal; d.tpl.palTouched = true; save(); renderOrder(); return $(`[data-pal="${ds.pal}"]`).focus(); }
  if (ds.tplStart) {
    const [pid, sid, pal] = ds.tplStart.split('|');
    errs = {}; startOrder(pid, { designMode: 'template', design: true, tpl: { id: sid, pal, palTouched: true, ...TPL.sample(pid) } });
    return toast(`${TPL.style(sid).name} template selected. Set your size and quantity first.`);
  }
  if (ds.pickCat) { S.draft.cat = ds.pickCat; save(); return renderOrder(); }
  if (ds.step === 'back') { errs = {}; S.draft.step--; save(); renderOrder(); return window.scrollTo({ top: 0 }); }
  if (ds.step === 'reset') { errs = {}; S.draft = newDraft(); save(); renderOrder(); return window.scrollTo({ top: 0 }); }
  if (ds.goto) { errs = {}; S.draft.step = Number(ds.goto); save(); renderOrder(); return window.scrollTo({ top: 0 }); }
  if (ds.rmFile) { S.draft.files.splice(Number(ds.rmFile), 1); save(); return renderOrder(); }
  if (ds.openTrack) return openTrack(ds.openTrack);
  if ('closeOrder' in ds) { trackId = null; return route(); }
  if (ds.ofilter) { orderFilter = ds.ofilter; return renderAccount(); }
  if ('demoTrack' in ds) { $('#tId').value = 'PE-1047'; $('#tEmail').value = 'juan@example.com'; return $('#trackForm').requestSubmit(); }
  // customer actions
  if (ds.approve) { const o = findOrder(ds.approve); setStatus(o, 2, 'Customer'); save(); toast('Quotation approved. Please send your payment.'); return refresh(); }
  if (ds.decline) {
    openModal(`<h2 id="modalTitle">Decline quotation</h2><form class="fields" id="declineForm" data-id="${esc(ds.decline)}"><label>Reason (helps us improve)<select name="r" autofocus><option>Price is higher than expected</option><option>Completion date is too late</option><option>I no longer need the order</option><option>Other</option></select></label>
      <div class="btn-row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn danger">Decline quotation</button></div></form>`);
    return;
  }
  if (ds.proofOk) { const o = findOrder(ds.proofOk); o.proof = 'approved'; addMsg(o, 'Customer', 'Proof approved.'); notify('staff', o.id, `${o.id}: customer approved the design proof.`); save(); toast('Proof approved. Your order can now be printed.'); return refresh(); }
  if (ds.proofChange) {
    openModal(`<h2 id="modalTitle">Request changes to the proof</h2><form class="fields" id="changeForm" data-id="${esc(ds.proofChange)}"><label>What should we change?<textarea name="c" required minlength="5" autofocus></textarea></label><span class="err" id="chErr"></span>
      <div class="btn-row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">Send to designer</button></div></form>`);
    return;
  }
  if (ds.received) { const o = findOrder(ds.received); setStatus(o, 8, 'Customer'); save(); toast('Thank you! Order marked as completed.'); return refresh(); }
  if (ds.reorder) { const o = findOrder(ds.reorder); errs = {}; return startOrder(o.product, { spec: { ...o.spec }, qty: o.qty, notes: o.notes }); }
  // account
  // admin
  if (ds.adm) { admTab = ds.adm; return renderAdmin(); }
  if (ds.admOrder) return openAdminOrder(ds.admOrder);
  if (ds.verify) { const o = findOrder(ds.verify); o.payment.verified = true; setStatus(o, 3, 'Staff'); toast(`${o.id}: payment verified.`); return afterChange(); }
  if (ds.rejectPay) { const o = findOrder(ds.rejectPay); const ref = o.payment.ref; o.payment = null; addMsg(o, 'Staff', `We could not find payment reference ${ref}. Please check and submit it again.`); notify(o.email, o.id, `${o.id}: payment reference could not be verified. Please resubmit.`); toast('Customer asked to resubmit.'); return afterChange(); }
  if (ds.cash) { const o = findOrder(ds.cash); o.payment = { method: 'Cash on pickup', ref: 'Paid at counter', verified: true }; setStatus(o, 3, 'Staff'); toast('Cash payment recorded.'); return afterChange(); }
  if (ds.sendProof) { const o = findOrder(ds.sendProof); o.proofV = (o.proofV || 0) + 1; o.proof = 'sent'; notify(o.email, o.id, `${o.id}: design proof v${o.proofV} is ready for your approval.`); toast('Proof sent to customer.'); return afterChange(); }
  if (ds.advance) { const o = findOrder(ds.advance); if (blocked(o)) return; setStatus(o, o.status + 1, 'Staff'); toast(`${o.id}: ${STATUSES[o.status].label}.`); return afterChange(); }
  if (ds.inv) { const i = S.inventory.find(x => x.id === ds.inv); i.qty = Math.max(0, i.qty + Number(ds.d)); save(); return renderAdmin(); }
});

document.addEventListener('keydown', e => {
  const um = $('#userMenu');
  if (e.key === 'Escape') {
    if (um && !um.hidden) { closeUserMenu(); $('#userBtn').focus(); return; }
    closeModal(); $('#notifPanel').hidden = true;
  }
  if (um && !um.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault(); const it = $$('.um-item', um), i = it.indexOf(document.activeElement);
    it[(i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length].focus();
  }
  if (e.key === 'Tab' && !$('#modal').hidden) {
    const f = $$('#modal button:not([disabled]), #modal a[href], #modal input:not([disabled]), #modal select, #modal textarea').filter(x => x.offsetParent !== null);
    if (f.length) {
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  if (e.key === 'Enter' && e.target.matches('tr[data-adm-order]')) openAdminOrder(e.target.dataset.admOrder);
});
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });

document.addEventListener('input', e => {
  const t = e.target;
  if (t.closest('#trackForm') && lookupErr) { lookupErr = ''; $('#trackForm .form-alert')?.remove(); }
  if (t.closest('.auth')) {
    const f = t.closest('.af'); if (f && f.classList.contains('bad')) setErr(f.id.slice(3), '');
    authAlert('');
    if (t.id === 'au-pass' && auth.mode === 'register') { const sc = pwScore(t.value), m = $('#pwStrength'); m.dataset.s = sc; $('span', m).textContent = PW_LABEL[sc]; }
    return;
  }
  if (t.id === 'svcSearch') { svcQuery = t.value; return renderProdGrid(); }
  if (t.id === 'admSearch') { admQuery = t.value; const pos = t.selectionStart; renderAdmin(); const n = $('#admSearch'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (t.closest('#orderForm') && t.type !== 'radio' && t.type !== 'checkbox' && t.type !== 'file') {
    readField(t); renderSummary();
    if (t.name.startsWith('tpl.') && S.draft.tpl) {
      const d = S.draft, fam = TPL.familyOf(d.product);
      if (errs[t.name]) { delete errs[t.name]; t.removeAttribute('aria-invalid'); $('#e-' + CSS.escape(t.name))?.remove(); }
      $('#tplPreview').innerHTML = TPL.render(fam, d.tpl.id, d.tpl.pal, d.tpl);
      $$('.tpl-card').forEach(c => { const st = TPL.style(c.dataset.tpl); $('.tpl-thumb', c).innerHTML = TPL.render(fam, st.id, st.id === d.tpl.id ? d.tpl.pal : st.pal, d.tpl); });
    }
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'au-agree') { if (t.checked) setErr('agree', ''); return; }
  if (t.closest('.auth')) return;
  if (t.id === 'admStatus') { admStatus = t.value; return renderAdmin(); }
  if (t.dataset.toggleProd) { const id = t.dataset.toggleProd; S.disabled = t.checked ? S.disabled.filter(x => x !== id) : [...S.disabled, id]; save(); return toast(`${prod(id).name} ${t.checked ? 'is available' : 'marked unavailable'}.`); }
  if (t.closest('#orderForm') && t.type !== 'file') {
    readField(t);
    if (['product', 'design', 'designMode', 'fulfillment'].includes(t.name)) { renderOrder(); const n = $(`#orderForm [name="${t.name}"]${t.type === 'radio' ? `[value="${t.value}"]` : ''}`); n && n.focus(); }
    else renderSummary();
  }
});

document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  const fd = new FormData(f), v = k => String(fd.get(k) ?? '').trim();
  if (f.id === 'orderForm') {
    const d = S.draft;
    $$('input,select,textarea', f).forEach(readField);
    if (!validateStep(d)) { renderOrder(); const bad = $('#orderForm [aria-invalid=true]') || $('#orderForm .err'); bad && bad.scrollIntoView({ block: 'center' }); bad && bad.focus && bad.focus(); return; }
    if (d.step === 4) return submitOrder();
    d.step++; save(); renderOrder(); window.scrollTo({ top: 0 }); return;
  }
  if (f.id === 'trackForm') {
    const id = v('tId'), em = v('tEmail').toLowerCase(), o = id && findOrder(id);
    if (!id || !em) { lookupErr = 'Enter both your order number and email.'; renderAccount(); return; }
    if (!o || o.email !== em) { lookupErr = 'We could not find an order with that number and email. Check both and try again.'; trackId = null; renderAccount(); return; }
    lookupErr = ''; trackOk.add(o.id); trackId = o.id; renderAccount(); window.scrollTo({ top: 0 }); return;
  }
  if (f.dataset.msg) {
    const o = findOrder(f.dataset.msg), m = v('m'); if (!m) return;
    addMsg(o, f.dataset.from, m);
    if (f.dataset.from === 'Staff') notify(o.email, o.id, `New message from PrintEase about ${o.id}.`); else notify('staff', o.id, `New message from ${o.name} on ${o.id}.`);
    save(); if (f.dataset.from === 'Staff') openAdminOrder(o.id); else renderAccount();
    const inp = $(`form[data-msg="${o.id}"] input`); inp && inp.focus(); return;
  }
  if (f.dataset.pay) {
    const o = findOrder(f.dataset.pay), method = v('method'); let ref = v('ref');
    if (method === 'Cash on pickup') ref = ref || 'Pay at counter';
    else if (!/^[A-Za-z0-9-]{6,30}$/.test(ref)) { $('[data-pay-err]', f).textContent = 'Enter the 6 to 30 character reference number from your receipt.'; return; }
    else if (/^\d{13,19}$/.test(ref)) { $('[data-pay-err]', f).textContent = 'That looks like a card number. Please enter the transaction reference instead.'; return; }
    o.payment = { method, ref, verified: false };
    notify('staff', o.id, `Payment reference submitted for ${o.id} (${method}).`);
    save(); toast('Reference submitted. Staff will verify it.'); return refresh();
  }
  if (f.id === 'declineForm') { const o = findOrder(f.dataset.id); o.declined = true; addMsg(o, 'Customer', 'Declined quotation: ' + v('r')); notify('staff', o.id, `${o.id}: quotation declined (${v('r')}).`); save(); closeModal(); toast('Quotation declined.'); return refresh(); }
  if (f.id === 'changeForm') {
    if (v('c').length < 5) { $('#chErr').textContent = 'Please describe the changes.'; return; }
    const o = findOrder(f.dataset.id); o.proof = 'changes'; addMsg(o, 'Customer', 'Proof changes: ' + v('c')); notify('staff', o.id, `${o.id}: customer requested proof changes.`); save(); closeModal(); toast('Sent to the designer.'); return refresh();
  }
  if (f.dataset.quote) {
    const o = findOrder(f.dataset.quote), amt = Number(v('amount')), eta = v('eta');
    if (!(amt > 0)) { $('[data-q-err]', f).textContent = 'Enter an amount.'; return; }
    if (!eta || eta < ymd(0)) { $('[data-q-err]', f).textContent = 'Choose a completion date from today onward.'; return; }
    o.quote = { amount: Math.round(amt), eta, note: v('note') };
    if (o.status === 0) setStatus(o, 1, 'Staff'); else notify(o.email, o.id, `${o.id}: revised quotation ${peso(amt)}.`);
    toast(`Quotation sent for ${o.id}.`); return afterChange();
  }
  if (f.id === 'authLogin') {
    const email = v('email').toLowerCase(), pass = String(fd.get('pass') || '');
    setErr('email', !email ? 'Enter your email address.' : !isEmail(email) ? 'That email address does not look right.' : '');
    setErr('pass', !pass ? 'Enter your password.' : '');
    const bad = $('.af.bad input', f); if (bad) return bad.focus();
    return busy($('button[type=submit]', f), 700, () => {
      const u = S.users.find(x => x.email === email && x.pass === pass);
      if (!u) { authAlert('The email or password you entered is incorrect. Try again or use a demo account below.'); $('#au-pass').value = ''; return $('#au-pass').focus(); }
      if (auth.staff && u.role !== 'staff') return authAlert('This account does not have staff access.');
      completeLogin(u, !!fd.get('remember'));
    });
  }
  if (f.id === 'authRegister') {
    const name = v('name'), email = v('email').toLowerCase(), phone = v('phone'), pass = String(fd.get('pass') || '');
    setErr('name', name.length < 2 ? 'Enter your full name.' : '');
    setErr('email', !isEmail(email) ? 'Enter a valid email address.' : S.users.some(x => x.email === email) ? 'An account with this email already exists. Try logging in.' : '');
    setErr('phone', !isPhone(phone) ? 'Enter a PH mobile number, for example 0917 123 4567.' : '');
    setErr('pass', pass.length < 8 ? 'Use at least 8 characters.' : !/\d/.test(pass) || !/[A-Za-z]/.test(pass) ? 'Include at least one letter and one number.' : '');
    setErr('agree', !fd.get('agree') ? 'Please agree to the privacy notice.' : '');
    const bad = $('.af.bad input', f); if (bad) return bad.focus();
    return busy($('button[type=submit]', f), 800, () => {
      const u = { email, pass, name, phone: normPhone(phone), role: 'customer' };
      S.users.push(u); completeLogin(u, true, true);
    });
  }
  if (f.id === 'authForgot') {
    const email = v('email').toLowerCase();
    setErr('email', !isEmail(email) ? 'Enter the email address on your account.' : '');
    if (!isEmail(email)) return $('#au-email').focus();
    return busy($('button[type=submit]', f), 700, () => { auth.email = email; setAuthMode('sent'); });
  }
  if (f.id === 'profileForm') {
    const u = user();
    if (v('name').length < 2) return $('#profErr').textContent = 'Enter your name.';
    if (!isPhone(v('phone'))) return $('#profErr').textContent = 'Enter a PH mobile number.';
    u.name = v('name'); u.phone = normPhone(v('phone')); u.area = v('area'); u.address = v('address'); save(); toast('Profile saved.'); return refresh();
  }
  if (f.id === 'passForm') {
    const u = user(), e = $('#passErr');
    if (fd.get('cur') !== u.pass) return e.textContent = 'Your current password is incorrect.';
    const np = String(fd.get('np') || '');
    if (np.length < 8 || !/\d/.test(np) || !/[A-Za-z]/.test(np)) return e.textContent = 'Use at least 8 characters with a letter and a number.';
    if (np !== fd.get('np2')) return e.textContent = 'The new passwords do not match.';
    u.pass = np; save(); f.reset(); e.textContent = ''; return toast('Password updated.');
  }
});

window.addEventListener('hashchange', () => route());
const topBar = $('.top');
window.addEventListener('scroll', () => topBar.classList.toggle('scrolled', window.scrollY > 4), { passive: true });
route(false);
}
