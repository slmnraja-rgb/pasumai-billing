/* Pasumai Agri Tech – Billing & Stock (offline-first, optional free cloud sync) */
'use strict';

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const now = () => Date.now();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const money = n => '₹' + r2(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = n => '₹' + Math.round(n).toLocaleString('en-IN');
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}-${m}-${y}`; };

function amountInWords(amount) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = n => n < 20 ? a[n] : b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
  const three = n => (n >= 100 ? a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
  let n = Math.floor(Math.abs(amount)); const paise = Math.round((Math.abs(amount) - n) * 100);
  if (n === 0 && !paise) return 'Rupees Zero Only';
  const parts = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const th = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(three(crore) + ' Crore');
  if (lakh) parts.push(two(lakh) + ' Lakh');
  if (th) parts.push(two(th) + ' Thousand');
  if (n) parts.push(three(n));
  let s = 'Rupees ' + (parts.join(' ') || 'Zero');
  if (paise) s += ' and ' + two(paise) + ' Paise';
  return s + ' Only';
}

const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  inv: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',
  quote: '<path d="M4 4h16v13H8l-4 4z"/><path d="M8 9h8M8 13h5"/>',
  credit: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 9h6M9 13h6"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 010 8M22 21c0-3-2-5-4-6"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  pay: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ico = (k, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

// ---------- data ----------
const KINDS = ['customers', 'products', 'quotations', 'invoices', 'credits', 'payments', 'stock'];
function logoSrc() { const l = DB.settings.logo; return l === 'none' ? '' : (l || window.PAT_LOGO || ''); }
const DEFAULT_SETTINGS = {
  name: 'Pasumai Agri Tech',
  tagline: 'Authorised Dealer of Rivulis Irrigation India Private Limited',
  address: '8th Ward, Near Kamarajar Market, Thevaram,\nTheni District, Tamil Nadu - 625530',
  gstin: '33BDIPR5193K1Z1', phone: '7010382793', email: '', state: 'Tamil Nadu (33)',
  upi: '', bank: '', signatory: '', logo: '',
  defaultGst: 'hide', showGstinOnNonGst: false, inclusiveNote: true,
  prefixInv: 'INV-', prefixInvGst: '', prefixOld: 'OLD-', prefixQuo: 'QT-', prefixCn: 'CN-',
  terms: 'Goods once sold cannot be taken back.\nSubject to Theni jurisdiction.',
  quoteTerms: 'Quotation valid for 15 days.\nInstallation charges extra unless mentioned.',
  sync: { url: '', key: '', email: '', password: '', auto: true },
  updatedAt: 0,
};
let DB = { settings: { ...DEFAULT_SETTINGS }, meta: { dirty: {}, lastPull: 0, token: null, tokenExp: 0 } };
KINDS.forEach(k => DB[k] = []);
let storageOK = true;

const idb = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open('pasumai-billing', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  },
  get(k) { return new Promise((res, rej) => { const t = this.db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); }); },
  set(k, v) { return new Promise((res, rej) => { const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
};
async function loadDB() {
  try {
    await idb.open();
    const saved = await idb.get('db');
    if (saved) {
      DB = saved;
      KINDS.forEach(k => DB[k] = DB[k] || []);
      DB.settings = { ...DEFAULT_SETTINGS, ...DB.settings, sync: { ...DEFAULT_SETTINGS.sync, ...(DB.settings.sync || {}) } };
      DB.meta = DB.meta || { dirty: {}, lastPull: 0 };
      DB.meta.dirty = DB.meta.dirty || {};
    }
  } catch (e) {
    try {
      const s = localStorage.getItem('pasumai-db');
      if (s) DB = JSON.parse(s);
    } catch (e2) { storageOK = false; }
  }
}
let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { if (idb.db) await idb.set('db', DB); else localStorage.setItem('pasumai-db', JSON.stringify(DB)); }
    catch (e) { storageOK = false; renderBanner(); }
  }, 150);
  scheduleSync();
}
const live = k => DB[k].filter(x => !x.deleted);
const byId = (k, id) => DB[k].find(x => x.id === id && !x.deleted);
function upsert(kind, rec) {
  rec.updatedAt = now();
  const i = DB[kind].findIndex(x => x.id === rec.id);
  if (i >= 0) DB[kind][i] = rec; else DB[kind].push(rec);
  DB.meta.dirty[kind + ':' + rec.id] = 1;
  persist();
  return rec;
}
function remove(kind, id) {
  const r = DB[kind].find(x => x.id === id);
  if (!r) return;
  r.deleted = true; r.updatedAt = now();
  DB.meta.dirty[kind + ':' + id] = 1;
  persist();
}
function saveSettings() { DB.settings.updatedAt = now(); DB.meta.dirty['settings:settings'] = 1; persist(); }

function prefixFor(kind, gst) {
  const S = DB.settings;
  if (kind === 'invoices') return (gst && S.prefixInvGst) ? S.prefixInvGst : S.prefixInv;
  return kind === 'quotations' ? S.prefixQuo : S.prefixCn;
}
function nextNumber(kind, gst, old) {
  if (gst === undefined) gst = DB.settings.defaultGst === 'show';
  const pref = (old ? (DB.settings.prefixOld || 'OLD-') : prefixFor(kind, gst)) || '';
  let max = 0, pad = 4;
  DB[kind].forEach(d => {
    if (!!d.oldBill !== !!old) return;
    const n = String(d.number || '');
    if (!n.startsWith(pref)) return;
    const m = n.slice(pref.length).match(/^(\d+)$/);
    if (m) { max = Math.max(max, parseInt(m[1], 10)); pad = Math.max(pad, m[1].length); }
  });
  return pref + String(max + 1).padStart(pad, '0');
}

// ---------- calculations ----------
function calcDoc(doc) {
  let sub = 0, taxable = 0, tax = 0;
  const lines = (doc.items || []).map(it => {
    const qty = num(it.qty), rate = num(it.rate), g = num(it.gst ?? 5);
    const gross = qty * rate;
    const disc = it.dt === '₹' ? Math.min(num(it.disc), gross) : gross * num(it.disc) / 100;
    const amt = gross - disc;
    const tx = amt / (1 + g / 100);
    sub += amt; taxable += tx; tax += amt - tx;
    return { ...it, qty, rate, gst: g, gross, discAmt: disc, amount: amt, taxable: tx, tax: amt - tx };
  });
  const extra = Math.min(num(doc.discount), sub);
  const factor = sub ? (sub - extra) / sub : 1;
  taxable *= factor; tax *= factor;
  const total = sub - extra;
  const rounded = Math.round(total);
  return { lines, sub, extra, taxable, tax, total, roundOff: rounded - total, grand: rounded };
}
const docTotal = d => calcDoc(d).grand;

// FIFO allocation of payments & credit notes to invoices, per customer
function balances() {
  const inv = {}; const cust = {};
  live('customers').forEach(c => cust[c.id] = { billed: 0, paid: 0, credit: 0, opening: num(c.opening), balance: num(c.opening) });
  const invs = live('invoices').slice().sort((a, b) => (a.date + a.number).localeCompare(b.date + b.number));
  invs.forEach(i => { const t = docTotal(i); inv[i.id] = { total: t, paid: 0, credit: 0, balance: t }; if (cust[i.customerId]) { cust[i.customerId].billed += t; } });
  const apply = (custId, invoiceId, amt, field) => {
    if (cust[custId]) cust[custId][field] += amt;
    let left = amt;
    if (invoiceId && inv[invoiceId]) { const take = Math.min(left, Math.max(inv[invoiceId].balance, 0)); inv[invoiceId][field] += take; inv[invoiceId].balance -= take; left -= take; }
    if (left > 0.001) for (const i of invs) { if (i.customerId !== custId) continue; const b = inv[i.id]; if (b.balance <= 0.001) continue; const take = Math.min(left, b.balance); b[field] += take; b.balance -= take; left -= take; if (left <= 0.001) break; }
  };
  live('credits').forEach(c => apply(c.customerId, c.invoiceId, docTotal(c), 'credit'));
  live('payments').slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(p => apply(p.customerId, p.invoiceId, num(p.amount), 'paid'));
  Object.values(cust).forEach(c => c.balance = r2(c.opening + c.billed - c.paid - c.credit));
  Object.values(inv).forEach(b => b.balance = r2(Math.max(b.balance, 0)));
  return { inv, cust };
}
function invStatus(i, bal) {
  const b = bal.inv[i.id]; if (!b) return 'unpaid';
  if (b.balance <= 0.5) return 'paid';
  if (i.dueDate && i.dueDate < todayISO()) return 'overdue';
  return b.balance < b.total - 0.5 ? 'partial' : 'unpaid';
}
const STATUS_LBL = { paid: 'Paid', partial: 'Partly paid', unpaid: 'Unpaid', overdue: 'Overdue', open: 'Open', conv: 'Converted' };

function stockOf(pid) {
  const p = byId('products', pid); if (!p) return 0;
  let s = num(p.opening);
  live('stock').forEach(m => { if (m.productId === pid) s += num(m.qty); });
  live('invoices').forEach(i => { if (!i.oldBill) (i.items || []).forEach(it => { if (it.productId === pid) s -= num(it.qty); }); });
  live('credits').forEach(c => { if (c.restock) (c.items || []).forEach(it => { if (it.productId === pid) s += num(it.qty); }); });
  return r2(s);
}

// ---------- UI infra ----------
let route = { view: 'dashboard', params: {} };
const NAV = [
  ['dashboard', 'Dashboard', 'home'], ['invoices', 'Invoices', 'inv'], ['quotations', 'Quotations', 'quote'],
  ['credits', 'Credit Notes', 'credit'], ['customers', 'Farmers', 'users'], ['products', 'Stock / Items', 'box'],
  ['payments', 'Payments', 'pay'], ['reports', 'Reports', 'chart'], ['settings', 'Settings', 'gear'],
];
const BOTTOM = [['dashboard', 'Home', 'home'], ['invoices', 'Invoices', 'inv'], ['quotations', 'Quotes', 'quote'], ['customers', 'Farmers', 'users'], ['_more', 'More', 'more']];
const view = () => $('#view');

function go(v, params = {}) {
  route = { view: v, params };
  $('#sidebar').classList.remove('open');
  render();
  window.scrollTo(0, 0);
}
function setTitle(t, actions = '') { $('#pageTitle').textContent = t; $('#topActions').innerHTML = actions; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); }

function modal(title, body, buttons = []) {
  return new Promise(resolve => {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true"><div class="modal-h"><span>${esc(title)}</span><button class="icon-btn" data-x aria-label="Close">${ico('x')}</button></div><div class="modal-b">${body}</div><div class="modal-f">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div></div>`;
    const close = v => { root.innerHTML = ''; resolve(v); };
    root.querySelector('[data-x]').onclick = () => close(null);
    root.querySelector('.modal-bg').onclick = e => { if (e.target.classList.contains('modal-bg')) close(null); };
    root.querySelectorAll('[data-i]').forEach(el => el.onclick = () => {
      const b = buttons[+el.dataset.i];
      if (b.validate && !b.validate(root)) return;
      const v = b.value !== undefined ? b.value : (b.collect ? b.collect(root) : true);
      close(v);
    });
    const first = root.querySelector('input,select,textarea'); if (first) setTimeout(() => first.focus(), 50);
  });
}
const confirmBox = (title, msg, ok = 'Delete') => modal(title, `<p style="margin:0">${msg}</p>`, [{ label: 'Cancel', value: false }, { label: ok, cls: 'danger', value: true }]);

function renderNav() {
  $('#sideNav').innerHTML = NAV.map(([k, l, i]) => `<button class="nav-item ${baseView() === k ? 'active' : ''}" data-go="${k}">${ico(i)}<span>${l}</span></button>`).join('');
  $('#bottomNav').innerHTML = BOTTOM.map(([k, l, i]) => `<button class="${baseView() === k || (k === '_more' && ['credits', 'products', 'payments', 'reports', 'settings'].includes(baseView())) ? 'active' : ''}" data-go="${k}">${ico(i)}<span>${l}</span></button>`).join('');
  $$('[data-go]').forEach(b => b.onclick = () => b.dataset.go === '_more' ? $('#sidebar').classList.add('open') : go(b.dataset.go));
  $('#brandName').textContent = DB.settings.name || 'Billing';
  renderSyncBox();
}
const baseView = () => ({ invoice: 'invoices', quotation: 'quotations', credit: 'credits', customer: 'customers', product: 'products', editor: route.params.kind || 'invoices' }[route.view] || route.view);

function renderBanner() {
  const b = $('#banner');
  if (!storageOK) b.innerHTML = `<div class="banner">This preview window blocks saving on the device, so data will be lost when you close it. Open the published link or the downloaded file to save data permanently.</div>`;
  else b.innerHTML = '';
}

function render() {
  renderNav(); renderBanner();
  const v = route.view;
  const fn = VIEWS[v] || VIEWS.dashboard;
  fn(route.params);
}

// ---------- views ----------
const VIEWS = {};

// ----- dashboard (charts drawn as inline SVG, work offline) -----
let dashPeriod = 'month';
function rangeFor(p) {
  const t = todayISO(), [y, m] = t.split('-').map(Number), pad = n => String(n).padStart(2, '0');
  const fy = m >= 4 ? y : y - 1;
  if (p === 'month') return [`${y}-${pad(m)}-01`, t, 'This month'];
  if (p === 'lastmonth') { const lm = m === 1 ? 12 : m - 1, ly = m === 1 ? y - 1 : y; return [`${ly}-${pad(lm)}-01`, `${ly}-${pad(lm)}-${pad(new Date(ly, lm, 0).getDate())}`, 'Last month']; }
  if (p === 'fy') return [`${fy}-04-01`, `${fy + 1}-03-31`, `FY ${fy}-${String(fy + 1).slice(2)}`];
  return ['0000-01-01', '9999-12-31', 'All time'];
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = n => { const a = Math.abs(n); return a >= 1e7 ? (n / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr' : a >= 1e5 ? (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L' : a >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n)); };
const C = { green: '#1f6b3a', leaf: '#5aa469', blue: '#1d5f8a', sky: '#7fb3d5', red: '#c0392b', amber: '#d68910', grey: '#d5dbd0' };

function niceStep(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
function niceMax(v, ticks = 4) { return niceStep(Math.max(v, 1) / ticks) * ticks; }
function svgGroupedBars(rows, series) {
  const W = 560, H = 230, L = 44, B = 26, T = 12, R = 8;
  const max = niceMax(Math.max(1, ...rows.flatMap(r => series.map(s => r[s.k]))));
  const iw = W - L - R, ih = H - T - B, gw = iw / rows.length, bw = Math.min(26, (gw - 14) / series.length);
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = T + ih - ih * i / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#e6eae1"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7a867c">${short(max * i / 4)}</text>`; }
  rows.forEach((r, i) => {
    const x0 = L + gw * i + (gw - bw * series.length - 4 * (series.length - 1)) / 2;
    series.forEach((s, j) => { const h = ih * r[s.k] / max, x = x0 + j * (bw + 4), y = T + ih - h; g += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(h, r[s.k] ? 2 : 0)}" rx="3" fill="${s.c}"><title>${r.label} · ${s.l}: ${money0(r[s.k])}</title></rect>`; });
    g += `<text x="${L + gw * i + gw / 2}" y="${H - 8}" text-anchor="middle" font-size="11.5" fill="#5f6d62">${r.label}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Bar chart">${g}</svg>`;
}
function svgArea(points, color) {
  const W = 560, H = 170, L = 44, B = 24, T = 10, R = 10;
  const max = niceMax(Math.max(1, ...points.map(p => p.v)), 3);
  const iw = W - L - R, ih = H - T - B, n = points.length;
  const X = i => L + (n === 1 ? iw / 2 : iw * i / (n - 1)), Y = v => T + ih - ih * v / max;
  let g = '';
  for (let i = 0; i <= 3; i++) { const y = T + ih - ih * i / 3; g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#e6eae1"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7a867c">${short(max * i / 3)}</text>`; }
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
  g += `<defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  g += `<path d="${line}L${X(n - 1)},${T + ih}L${X(0)},${T + ih}Z" fill="url(#ag)"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>`;
  const step = Math.ceil(n / 7);
  points.forEach((p, i) => { if (p.v) g += `<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.2" fill="#fff" stroke="${color}" stroke-width="2"><title>${p.label}: ${money0(p.v)}</title></circle>`; if (i % step === 0 || i === n - 1) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#5f6d62">${p.label}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Sales trend">${g}</svg>`;
}
function svgDonut(segs, center, sub) {
  const tot = segs.reduce((s, x) => s + x.v, 0); const r = 54, cx = 70, cy = 70, sw = 18, circ = 2 * Math.PI * r;
  let off = 0, g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#eef1e8" stroke-width="${sw}"/>`;
  if (tot > 0) segs.forEach(s => { const len = circ * s.v / tot; if (len > 0) g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.c}" stroke-width="${sw}" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"><title>${s.l}: ${money0(s.v)}</title></circle>`; off += len; });
  g += `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="20" font-weight="700" fill="#1b2a1f">${center}</text><text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="10.5" fill="#7a867c">${sub}</text>`;
  const legend = segs.map(s => `<div class="lg"><span class="dot" style="background:${s.c}"></span><span class="lg-l">${s.l}</span><span class="lg-v">${money0(s.v)}${tot ? `<small> · ${Math.round(s.v * 100 / tot)}%</small>` : ''}</span></div>`).join('');
  return `<div class="donut"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="Ring chart">${g}</svg><div class="legend">${legend}</div></div>`;
}
const hbars = (rows, color, fmt = money0) => { const max = Math.max(1, ...rows.map(r => r.v)); return rows.map(r => `<div class="hb" ${r.attr || ''}><div class="hb-top"><span class="hb-l">${esc(r.l)}</span><span class="hb-v">${fmt(r.v)}</span></div><div class="hb-track"><div class="hb-fill" style="width:${Math.max(2, r.v * 100 / max)}%;background:${color}"></div></div>${r.sub ? `<div class="small faint">${r.sub}</div>` : ''}</div>`).join(''); };

VIEWS.dashboard = () => {
  setTitle('Dashboard', `<button class="btn primary" data-new="invoices">${ico('plus')}<span class="lbl-t">New Invoice</span></button>`);
  const bal = balances();
  const [from, to, plabel] = rangeFor(dashPeriod);
  const inR = d => d >= from && d <= to;
  const invs = live('invoices').filter(i => inR(i.date));
  const sales = invs.reduce((s, i) => s + docTotal(i), 0);
  const cnAmt = live('credits').filter(c => inR(c.date)).reduce((s, c) => s + docTotal(c), 0);
  const recv = live('payments').filter(p => inR(p.date)).reduce((s, p) => s + num(p.amount), 0);
  const pendingAll = Object.values(bal.cust).reduce((s, c) => s + Math.max(c.balance, 0), 0);
  const dueFarmers = Object.values(bal.cust).filter(c => c.balance > 0.5).length;
  const openQs = live('quotations').filter(q => !q.convertedTo);
  const openQv = openQs.reduce((s, q) => s + docTotal(q), 0);
  const allQ = live('quotations').filter(q => inR(q.date)); const convRate = allQ.length ? Math.round(allQ.filter(q => q.convertedTo).length * 100 / allQ.length) : 0;
  const todaySales = live('invoices').filter(i => i.date === todayISO()).reduce((s, i) => s + docTotal(i), 0);
  const empty = !live('invoices').length && !live('products').length && !live('customers').length;

  // collection status of bills in period
  let pPaid = 0, pCredit = 0, pBal = 0;
  invs.forEach(i => { const b = bal.inv[i.id]; pPaid += b.paid; pCredit += b.credit; pBal += b.balance; });
  const collPct = sales ? Math.round((pPaid + pCredit) * 100 / sales) : 0;
  // GST split
  const gstV = invs.filter(i => i.showGst).reduce((s, i) => s + docTotal(i), 0), nonV = sales - gstV;
  const gstIncl = invs.reduce((s, i) => s + calcDoc(i).tax, 0);
  // 6-month bars
  const now0 = new Date(todayISO() + 'T00:00:00'); const months = [];
  for (let k = 5; k >= 0; k--) { const d = new Date(now0.getFullYear(), now0.getMonth() - k, 1); months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MON[d.getMonth()], s: 0, r: 0 }); }
  live('invoices').forEach(i => { const m = months.find(x => i.date.startsWith(x.key)); if (m) m.s += docTotal(i); });
  live('payments').forEach(p => { const m = months.find(x => p.date.startsWith(x.key)); if (m) m.r += num(p.amount); });
  // trend
  let trend = [];
  if (dashPeriod === 'month' || dashPeriod === 'lastmonth') {
    const last = dashPeriod === 'month' ? +todayISO().slice(8, 10) : +to.slice(8, 10);
    for (let dd = 1; dd <= last; dd++) { const key = from.slice(0, 8) + String(dd).padStart(2, '0'); trend.push({ label: String(dd), v: invs.filter(i => i.date === key).reduce((s, i) => s + docTotal(i), 0) }); }
  } else {
    const keys = [...new Set(invs.map(i => i.date.slice(0, 7)))].sort();
    if (dashPeriod === 'fy') { keys.length = 0; for (let k = 0; k < 12; k++) { const d = new Date(+from.slice(0, 4), 3 + k, 1); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; if (key <= todayISO().slice(0, 7)) keys.push(key); } }
    trend = keys.map(k => ({ label: MON[+k.slice(5) - 1], v: invs.filter(i => i.date.startsWith(k)).reduce((s, i) => s + docTotal(i), 0) }));
  }
  // top items
  const itm = {};
  invs.forEach(i => { const c = calcDoc(i); const f = c.sub ? (c.sub - c.extra) / c.sub : 1; c.lines.forEach(l => { if (!l.productId && /freight|transport|install/i.test(l.name)) return; const k = l.productId || l.name; itm[k] = itm[k] || { l: l.name, v: 0, q: 0, u: l.unit }; itm[k].v += l.amount * f; itm[k].q += l.qty; }); });
  const topItems = Object.values(itm).sort((a, b) => b.v - a.v).slice(0, 6).map(x => ({ ...x, sub: `${r2(x.q)} ${esc(x.u || '')} sold` }));
  // top dues
  const dues = live('customers').map(c => ({ c, b: bal.cust[c.id].balance })).filter(x => x.b > 0.5).sort((a, b) => b.b - a.b).slice(0, 6)
    .map(x => ({ l: x.c.name, v: x.b, sub: esc(x.c.village || ''), attr: `data-open-cust="${x.c.id}" style="cursor:pointer"` }));
  // stock health
  const tracked = live('products').filter(p => p.track !== false);
  const out = tracked.filter(p => stockOf(p.id) <= 0), low = tracked.filter(p => { const s = stockOf(p.id); return s > 0 && s <= num(p.min); });
  const ok = tracked.length - out.length - low.length;
  const stockVal = tracked.reduce((s, p) => s + Math.max(stockOf(p.id), 0) * num(p.buy || p.rate), 0);
  const recent = live('invoices').sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number)).slice(0, 5);
  const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const longDate = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  view().innerHTML = `
  ${empty ? `<div class="card" style="margin-bottom:14px"><h3>Welcome to your billing app</h3><p class="muted" style="margin:0 0 10px">Add your items and farmers, or restore a backup from Settings. You can also load sample data to try things out.</p><div class="btn-row"><button class="btn primary" data-go2="products">Add items</button><button class="btn" data-go2="settings">Restore backup</button><button class="btn" id="demoBtn">Load sample data</button></div></div>` : ''}
  <div class="hero">
    <div class="hero-top"><div><div class="hero-greet">${greet} · ${esc(longDate)}</div><div class="hero-name">${esc(DB.settings.name)}</div></div>
      <div class="hero-chips">${[['month', 'This month'], ['lastmonth', 'Last month'], ['fy', 'This FY'], ['all', 'All time']].map(([k, l]) => `<button class="hchip ${dashPeriod === k ? 'on' : ''}" data-dp="${k}">${l}</button>`).join('')}</div></div>
    <div class="hero-stats">
      <div><div class="hs-l">Sales · ${esc(plabel)}</div><div class="hs-v">${money0(sales - cnAmt)}</div><div class="hs-s">${invs.length} bills${cnAmt ? ' · after ' + money0(cnAmt) + ' credit notes' : ''}</div></div>
      <div><div class="hs-l">Collected</div><div class="hs-v">${money0(recv)}</div><div class="hs-s">Today's sales ${money0(todaySales)}</div></div>
      <div><div class="hs-l">Pending from farmers</div><div class="hs-v warn">${money0(pendingAll)}</div><div class="hs-s">${dueFarmers} farmer${dueFarmers === 1 ? '' : 's'} · all time</div></div>
    </div>
    <div class="hero-actions"><button class="hbtn" data-new="invoices">${ico('plus')} Invoice</button><button class="hbtn" data-new="quotations">${ico('plus')} Quotation</button><button class="hbtn" id="dashPay">${ico('plus')} Payment</button><button class="hbtn" id="dashStock">${ico('plus')} Stock in</button><button class="hbtn" data-new="credits">${ico('plus')} Credit note</button><button class="hbtn" data-newold="1">${ico('plus')} Old bill</button></div>
  </div>

  <div class="grid kpis mini">
    <div class="card kpi"><div class="lbl">Average bill</div><div class="val">${money0(invs.length ? sales / invs.length : 0)}</div><div class="sub">${esc(plabel)}</div></div>
    <div class="card kpi"><div class="lbl">Open quotations</div><div class="val">${openQs.length}</div><div class="sub">Worth ${money0(openQv)}</div></div>
    <div class="card kpi"><div class="lbl">Quote → invoice</div><div class="val">${convRate}%</div><div class="sub">${allQ.length} quotes in period</div></div>
    <div class="card kpi"><div class="lbl">Stock value</div><div class="val">${money0(stockVal)}</div><div class="sub">${tracked.length} items</div></div>
  </div>

  <div class="dgrid">
    <div class="card span2"><div class="ch-h"><h3>Sales vs collection · last 6 months</h3><div class="keys"><span><i style="background:${C.green}"></i>Sales</span><span><i style="background:${C.sky}"></i>Collected</span></div></div>${svgGroupedBars(months, [{ k: 's', l: 'Sales', c: C.green }, { k: 'r', l: 'Collected', c: C.sky }])}</div>
    <div class="card"><h3>Collection status · ${esc(plabel)}</h3>${svgDonut([{ l: 'Received', v: pPaid, c: C.leaf }, { l: 'Credit notes', v: pCredit, c: C.amber }, { l: 'Pending', v: pBal, c: C.red }], collPct + '%', 'collected')}</div>
    <div class="card span2"><div class="ch-h"><h3>Sales trend · ${esc(plabel)}</h3><span class="small muted">${dashPeriod === 'month' || dashPeriod === 'lastmonth' ? 'Day-wise' : 'Month-wise'}</span></div>${trend.length && trend.some(p => p.v) ? svgArea(trend, C.green) : '<div class="empty small">No sales in this period yet.</div>'}</div>
    <div class="card"><h3>GST vs non-GST bills</h3>${svgDonut([{ l: 'GST bills', v: gstV, c: C.blue }, { l: 'Non-GST bills', v: nonV, c: C.grey }], String(invs.length), 'bills')}<div class="small muted" style="margin-top:8px">GST included in all sales: <b>${money0(gstIncl)}</b></div></div>
    <div class="card"><div class="ch-h"><h3>Top selling items</h3><button class="btn sm" data-go2="reports">Reports</button></div>${topItems.length ? hbars(topItems, C.green) : '<div class="small muted">No sales in this period.</div>'}</div>
    <div class="card"><div class="ch-h"><h3>Highest pending dues</h3><button class="btn sm" data-go2="payments">All</button></div>${dues.length ? hbars(dues, C.red) : '<div class="small muted">No pending payments. Well done.</div>'}</div>
    <div class="card"><div class="ch-h"><h3>Stock health</h3><button class="btn sm" data-go2="products">Stock</button></div>
      <div class="seg-bar">${tracked.length ? [[ok, C.leaf, 'In stock'], [low.length, C.amber, 'Low'], [out.length, C.red, 'Out']].map(([v, c, l]) => v ? `<div style="flex:${v};background:${c}" title="${l}: ${v}"></div>` : '').join('') : '<div style="flex:1;background:#eef1e8"></div>'}</div>
      <div class="keys" style="margin:8px 0 6px"><span><i style="background:${C.leaf}"></i>In stock ${ok}</span><span><i style="background:${C.amber}"></i>Low ${low.length}</span><span><i style="background:${C.red}"></i>Out ${out.length}</span></div>
      ${[...out, ...low].slice(0, 5).map(p => `<div class="list-row" style="cursor:pointer;padding:7px 0" data-open-prod="${p.id}"><span class="small">${esc(p.name)}</span><span class="badge low">${stockOf(p.id)} ${esc(p.unit || '')}</span></div>`).join('')}
    </div>
    <div class="card full"><div class="ch-h"><h3>Recent invoices</h3><button class="btn sm" data-go2="invoices">All</button></div>${recent.length ? recent.map(i => { const st = invStatus(i, bal); return `<div class="list-row" data-open-inv="${i.id}" style="cursor:pointer"><div style="display:flex;gap:10px;align-items:center;min-width:0"><span class="avatar">${esc((custName(i.customerId) || '?').trim().charAt(0).toUpperCase())}</span><div style="min-width:0"><div class="b">${esc(custName(i.customerId))}</div><div class="small muted">${esc(i.number)} · ${fmtDate(i.date)}</div></div></div><div style="text-align:right"><div class="b num">${money(docTotal(i))}</div><span class="badge ${st}">${STATUS_LBL[st]}</span></div></div>`; }).join('') : '<div class="muted small">No invoices yet.</div>'}</div>
  </div>`;
  bindCommon();
  const d = $('#demoBtn'); if (d) d.onclick = loadDemo;
  $('#dashPay').onclick = () => paymentDialog({});
  $('#dashStock').onclick = () => stockDialog();
  $$('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
  $$('[data-dp]').forEach(b => b.onclick = () => { dashPeriod = b.dataset.dp; render(); });
};

function bindCommon() {
  $$('[data-new]').forEach(b => b.onclick = () => { draft = null; go('editor', { kind: b.dataset.new }); });
  $$('[data-newold]').forEach(b => b.onclick = () => { draft = null; go('editor', { kind: 'invoices', old: 1 }); });
  $$('[data-open-inv]').forEach(b => b.onclick = () => go('invoice', { id: b.dataset.openInv }));
  $$('[data-open-cust]').forEach(b => b.onclick = () => go('customer', { id: b.dataset.openCust }));
  $$('[data-open-prod]').forEach(b => b.onclick = () => go('product', { id: b.dataset.openProd }));
}
const custName = id => byId('customers', id)?.name || DB.customers.find(c => c.id === id)?.name || '—';

// ----- document lists -----
const DOCK = {
  invoices: { title: 'Invoices', one: 'Invoice', detail: 'invoice' },
  quotations: { title: 'Quotations', one: 'Quotation', detail: 'quotation' },
  credits: { title: 'Credit Notes', one: 'Credit Note', detail: 'credit' },
};
let listState = { q: '', f: 'all' };
function docList(kind) {
  const K = DOCK[kind];
  setTitle(K.title, `${kind === 'invoices' ? `<button class="btn" data-newold="1">${ico('plus')}<span class="lbl-t">Old Bill</span></button>` : ''}<button class="btn primary" data-new="${kind}">${ico('plus')}<span class="lbl-t">New ${K.one}</span></button>`);
  const bal = balances();
  const filters = kind === 'invoices' ? [['all', 'All'], ['unpaid', 'Unpaid'], ['partial', 'Partly paid'], ['overdue', 'Overdue'], ['paid', 'Paid'], ['old', 'Old bills']] : kind === 'quotations' ? [['all', 'All'], ['open', 'Open'], ['conv', 'Converted']] : [['all', 'All']];
  const status = d => kind === 'invoices' ? invStatus(d, bal) : kind === 'quotations' ? (d.convertedTo ? 'conv' : 'open') : '';
  const draw = () => {
    const q = listState.q.toLowerCase();
    let rows = live(kind).filter(d => {
      const c = byId('customers', d.customerId) || {};
      return (!q || [d.number, c.name, c.phone, c.village].join(' ').toLowerCase().includes(q)) && (listState.f === 'all' || status(d) === listState.f || (listState.f === 'unpaid' && status(d) === 'overdue') || (listState.f === 'old' && d.oldBill));
    }).sort((a, b) => (b.date + b.number).localeCompare(a.date + a.number));
    const total = rows.reduce((s, d) => s + docTotal(d), 0);
    $('#listBody').innerHTML = rows.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Number</th><th>Date</th><th>Farmer</th><th class="hide-m">Type</th><th class="num">Amount</th>${kind === 'invoices' ? '<th class="num hide-m">Balance</th>' : ''}${kind !== 'credits' ? '<th>Status</th>' : ''}</tr></thead><tbody>${rows.map(d => `<tr class="click" data-id="${d.id}"><td class="b">${esc(d.number)}${d.oldBill ? ' <span class="badge old">Old</span>' : ''}</td><td>${fmtDate(d.date)}</td><td>${esc(custName(d.customerId))}</td><td class="hide-m"><span class="badge ${d.showGst ? 'gst' : 'nogst'}">${d.showGst ? 'GST' : 'Non-GST'}</span></td><td class="num">${money(docTotal(d))}</td>${kind === 'invoices' ? `<td class="num hide-m">${money(bal.inv[d.id]?.balance || 0)}</td>` : ''}${kind !== 'credits' ? `<td><span class="badge ${status(d)}">${STATUS_LBL[status(d)]}</span></td>` : ''}</tr>`).join('')}</tbody></table></div><div class="small muted" style="margin-top:8px">${rows.length} records · Total ${money(total)}</div>` : `<div class="card empty"><b>No ${K.title.toLowerCase()} found</b>${live(kind).length ? 'Try a different search or filter.' : `Create your first ${K.one.toLowerCase()}.`}<br><button class="btn primary" data-new="${kind}">New ${K.one}</button></div>`;
    $$('#listBody [data-id]').forEach(r => r.onclick = () => go(K.detail, { id: r.dataset.id }));
    bindCommon();
  };
  view().innerHTML = `<div class="toolbar"><input class="search" id="lq" placeholder="Search number, farmer, phone, village" value="${esc(listState.q)}"><div class="chips">${filters.map(([k, l]) => `<button class="chip ${listState.f === k ? 'active' : ''}" data-f="${k}">${l}</button>`).join('')}</div></div><div id="listBody"></div>`;
  $('#lq').oninput = e => { listState.q = e.target.value; draw(); };
  $$('[data-f]').forEach(c => c.onclick = () => { listState.f = c.dataset.f; $$('[data-f]').forEach(x => x.classList.toggle('active', x === c)); draw(); });
  bindCommon(); draw();
}
VIEWS.invoices = () => docList('invoices');
VIEWS.quotations = () => docList('quotations');
VIEWS.credits = () => docList('credits');

// ----- document editor -----
let draft = null;
VIEWS.editor = ({ kind, id, fromQuote, fromInvoice, customerId, copyOf, old }) => {
  const K = DOCK[kind];
  if (!draft || draft._key !== JSON.stringify(route.params)) {
    const existing = id ? byId(kind, id) : null;
    if (existing) draft = JSON.parse(JSON.stringify(existing));
    else {
      draft = { id: uid(), _auto: true, number: '', date: todayISO(), customerId: customerId || '', items: [], discount: 0, showGst: DB.settings.defaultGst === 'show', igst: false, notes: '', terms: kind === 'quotations' ? DB.settings.quoteTerms : kind === 'invoices' ? DB.settings.terms : '' };
      if (kind === 'invoices') draft.dueDate = '';
      if (kind === 'quotations') draft.validTill = addDays(todayISO(), 15);
      if (kind === 'credits') { draft.restock = true; draft.reason = ''; draft.invoiceId = ''; }
      const src = fromQuote ? byId('quotations', fromQuote) : copyOf ? byId(kind, copyOf) : fromInvoice ? byId('invoices', fromInvoice) : null;
      if (src) {
        Object.assign(draft, { customerId: src.customerId, items: JSON.parse(JSON.stringify(src.items)), discount: src.discount, showGst: src.showGst, igst: src.igst, notes: src.notes || '' });
        if (fromQuote) draft.fromQuote = fromQuote;
        if (copyOf && src.oldBill) { draft.oldBill = true; }
        if (fromInvoice) draft.invoiceId = fromInvoice;
      }
      if (kind === 'invoices' && !id) { draft._recv = ''; draft._mode = 'Cash'; }
      if (kind === 'invoices' && old) { draft.oldBill = true; draft.date = ''; draft.terms = ''; }
      draft.number = nextNumber(kind, draft.showGst, draft.oldBill);
    }
    if (!draft.items.length) draft.items.push(blankItem());
    draft._key = JSON.stringify(route.params);
  }
  const d = draft;
  setTitle((id ? 'Edit ' : 'New ') + (d.oldBill ? 'Old Bill' : K.one), '');
  const custOpts = live('customers').sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}" ${c.id === d.customerId ? 'selected' : ''}>${esc(c.name)}${c.village ? ' – ' + esc(c.village) : ''}${c.phone ? ' (' + esc(c.phone) + ')' : ''}</option>`).join('');
  const invOpts = kind === 'credits' ? live('invoices').filter(i => !d.customerId || i.customerId === d.customerId).sort((a, b) => b.date.localeCompare(a.date)).map(i => `<option value="${i.id}" ${i.id === d.invoiceId ? 'selected' : ''}>${esc(i.number)} · ${fmtDate(i.date)} · ${money(docTotal(i))}</option>`).join('') : '';
  view().innerHTML = `
  <div class="stack">
  ${kind === 'invoices' ? `<div class="card billtype"><div class="seg" role="group" aria-label="Bill type"><button type="button" id="bNew" class="${!d.oldBill ? 'on' : ''}">New sale</button><button type="button" id="bOld" class="${d.oldBill ? 'on' : ''}">Old bill</button></div>
    <span class="small muted">${d.oldBill ? 'For bills you gave farmers earlier. Stock is <b>not</b> changed; the amount is added to the farmer\'s pending dues for follow-up. Use the original bill number and date. If you don\'t remember the items, add one line like “Old balance” with the pending amount.' : 'Items are deducted from stock automatically when you save.'}</span></div>` : ''}
  <div class="card"><div class="form">
    <label class="f full">Farmer / Customer
      <div style="display:flex;gap:8px;margin-top:4px"><select id="eCust"><option value="">Select farmer…</option>${custOpts}</select><button class="btn" id="eNewCust" type="button">${ico('plus')} New</button></div>
    </label>
    <label class="f">${K.one} number<input id="eNum" value="${esc(d.number)}" ${d.oldBill ? 'placeholder="Original bill number"' : ''}></label>
    <label class="f">Date<input type="date" id="eDate" value="${d.date}" max="${todayISO()}"></label>
    ${kind === 'invoices' ? `<label class="f">Due date (optional)<input type="date" id="eDue" value="${d.dueDate || ''}"></label>` : ''}
    ${kind === 'quotations' ? `<label class="f">Valid till<input type="date" id="eValid" value="${d.validTill || ''}"></label>` : ''}
    ${kind === 'credits' ? `<label class="f">Against invoice<select id="eInv"><option value="">Not linked</option>${invOpts}</select></label><label class="f">Reason<input id="eReason" value="${esc(d.reason || '')}" placeholder="Returned items, rate correction…"></label><label class="check full"><input type="checkbox" id="eRestock" ${d.restock ? 'checked' : ''}> Add returned items back to stock</label>` : ''}
    <div class="full" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
      <div class="seg" role="group" aria-label="GST display"><button type="button" id="gHide" class="${!d.showGst ? 'on' : ''}">Hide GST</button><button type="button" id="gShow" class="${d.showGst ? 'on' : ''}">Show GST</button></div>
      <span class="small muted">Rates are inclusive of GST. ${d.showGst ? 'Bill will show taxable value with CGST/SGST.' : 'Bill shows only final amounts — no tax lines.'}</span>
      ${d.showGst ? `<label class="check small"><input type="checkbox" id="eIgst" ${d.igst ? 'checked' : ''}> Other state (IGST)</label>` : ''}
    </div>
  </div></div>

  <div class="card"><h3>Items</h3>
    <datalist id="prodList">${live('products').map(p => `<option value="${esc(p.name)}">${money(p.rate)} · Stock ${stockOf(p.id)}</option>`).join('')}</datalist>
    <table class="items"><thead><tr><th>Item</th><th class="c-qty">Qty</th><th class="c-rate">Rate (incl.)</th><th class="c-disc" title="Type 50 for ₹50 off, or 10% for percent">Disc ₹/%</th><th class="c-amt num">Amount</th><th class="c-x"></th></tr></thead><tbody id="eItems"></tbody></table>
    <button class="btn sm" id="eAdd" style="margin-top:8px">${ico('plus')} Add item</button>
    <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;align-items:flex-start">
      <div style="flex:1;min-width:220px" class="form">
        <label class="f">Extra discount (₹)<input id="eDisc" inputmode="decimal" value="${d.discount || ''}" placeholder="0"></label>
        ${kind === 'invoices' && !id ? `<label class="f">${d.oldBill ? 'Amount already received (₹)' : 'Amount received now (₹)'}<input id="eRecv" inputmode="decimal" value="${d._recv || ''}" placeholder="0"></label><label class="f">Payment mode<select id="eMode">${['Cash', 'UPI', 'Bank transfer', 'Cheque'].map(m => `<option ${d._mode === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="totals" id="eTotals"></div>
    </div>
  </div>

  <div class="card"><div class="form">
    <label class="f">Notes (printed)<textarea id="eNotes" placeholder="e.g. Land: 2 acres, crop: banana">${esc(d.notes || '')}</textarea></label>
    ${kind !== 'credits' ? `<label class="f">Terms (printed)<textarea id="eTerms">${esc(d.terms || '')}</textarea></label>` : ''}
  </div></div>

  <div class="btn-row" style="justify-content:flex-end">
    <button class="btn" id="eCancel">Cancel</button>
    <button class="btn primary" id="eSave">Save ${K.one}</button>
  </div>
  </div>`;

  const drawItems = () => {
    $('#eItems').innerHTML = d.items.map((it, i) => {
      const st = it.productId ? stockOf(it.productId) : null;
      return `<tr data-i="${i}">
      <td class="c-name"><input list="prodList" data-k="name" value="${esc(it.name)}" placeholder="Item name or pick from stock">${it.productId ? `<div class="small faint" style="margin-top:2px">${esc(it.unit || '')}${it.hsn ? ' · HSN ' + esc(it.hsn) : ''} · GST ${it.gst}% · In stock: ${st}</div>` : ''}</td>
      <td class="c-qty"><input data-k="qty" inputmode="decimal" value="${it.qty}" placeholder="Qty"></td>
      <td class="c-rate"><input data-k="rate" inputmode="decimal" value="${it.rate}" placeholder="Rate"></td>
      <td class="c-disc"><input data-k="disc" value="${esc(discText(it))}" placeholder="Disc"></td>
      <td class="c-amt num" data-amt>${money(lineAmt(it))}</td>
      <td class="c-x"><button class="icon-btn" data-del aria-label="Remove item">${ico('x')}</button></td></tr>`;
    }).join('');
    $$('#eItems tr').forEach(tr => {
      const i = +tr.dataset.i;
      tr.querySelectorAll('input').forEach(inp => {
        inp.oninput = () => {
          const it = d.items[i];
          if (inp.dataset.k === 'disc') { const v = inp.value.trim(); it.dt = v.endsWith('%') ? '%' : '₹'; it.disc = num(v.replace('%', '')); }
          else it[inp.dataset.k] = inp.value;
          if (inp.dataset.k === 'name') {
            const p = live('products').find(p => p.name.toLowerCase() === inp.value.trim().toLowerCase());
            if (p && it.productId !== p.id) { Object.assign(it, { productId: p.id, rate: p.rate, gst: num(p.gst ?? 5), unit: p.unit, hsn: p.hsn }); if (!num(it.qty)) it.qty = 1; drawItems(); const n = $(`#eItems tr[data-i="${i}"] [data-k="qty"]`); n && n.focus(); n && n.select(); return; }
            if (!p && it.productId) { it.productId = ''; }
          }
          tr.querySelector('[data-amt]').textContent = money(lineAmt(it));
          drawTotals();
        };
      });
      tr.querySelector('[data-del]').onclick = () => { d.items.splice(i, 1); if (!d.items.length) d.items.push(blankItem()); drawItems(); };
    });
    drawTotals();
  };
  const drawTotals = () => {
    const c = calcDoc(d);
    const half = c.tax / 2;
    $('#eTotals').innerHTML = `
      <div class="row"><span class="muted">Items total</span><span>${money(c.sub)}</span></div>
      ${c.extra ? `<div class="row"><span class="muted">Extra discount</span><span>− ${money(c.extra)}</span></div>` : ''}
      ${d.showGst ? `<div class="row"><span class="muted">Taxable value</span><span>${money(c.taxable)}</span></div>${d.igst ? `<div class="row"><span class="muted">IGST</span><span>${money(c.tax)}</span></div>` : `<div class="row"><span class="muted">CGST</span><span>${money(half)}</span></div><div class="row"><span class="muted">SGST</span><span>${money(half)}</span></div>`}` : `<div class="row small faint"><span>GST included (hidden on bill)</span><span>${money(c.tax)}</span></div>`}
      ${Math.abs(c.roundOff) > 0.001 ? `<div class="row"><span class="muted">Round off</span><span>${c.roundOff > 0 ? '+' : '−'} ${money(Math.abs(c.roundOff))}</span></div>` : ''}
      <div class="row grand"><span>Total</span><span>${money(c.grand)}</span></div>`;
  };
  drawItems();

  const sync = () => {
    d.customerId = $('#eCust').value; d.number = $('#eNum').value.trim(); d.date = $('#eDate').value || todayISO();
    if ($('#eDue')) d.dueDate = $('#eDue').value; if ($('#eValid')) d.validTill = $('#eValid').value;
    if ($('#eInv')) d.invoiceId = $('#eInv').value; if ($('#eReason')) d.reason = $('#eReason').value; if ($('#eRestock')) d.restock = $('#eRestock').checked;
    d.discount = num($('#eDisc').value); d.notes = $('#eNotes').value; if ($('#eTerms')) d.terms = $('#eTerms').value;
    if ($('#eRecv')) d._recv = $('#eRecv').value; if ($('#eMode')) d._mode = $('#eMode').value; if ($('#eIgst')) d.igst = $('#eIgst').checked;
  };
  $('#eDisc').oninput = () => { d.discount = num($('#eDisc').value); drawTotals(); };
  const setGst = v => { sync(); const auto = d._auto && d.number === nextNumber(kind, d.showGst, d.oldBill); d.showGst = v; if (auto) d.number = nextNumber(kind, v, d.oldBill); VIEWS.editor(route.params); };
  const setOld = v => { sync(); const auto = d._auto && d.number === nextNumber(kind, d.showGst, d.oldBill); d.oldBill = v; if (auto) d.number = nextNumber(kind, d.showGst, v); VIEWS.editor(route.params); };
  if ($('#bNew')) { $('#bNew').onclick = () => setOld(false); $('#bOld').onclick = () => setOld(true); }
  $('#gHide').onclick = () => setGst(false);
  $('#gShow').onclick = () => setGst(true);
  if ($('#eIgst')) $('#eIgst').onchange = () => { d.igst = $('#eIgst').checked; drawTotals(); };
  if (kind === 'credits') $('#eCust').onchange = () => { sync(); VIEWS.editor(route.params); };
  if ($('#eInv')) $('#eInv').onchange = () => {
    sync();
    const src = byId('invoices', d.invoiceId);
    if (src && (!d.items.length || (d.items.length === 1 && !d.items[0].name))) { d.items = JSON.parse(JSON.stringify(src.items)); d.showGst = src.showGst; d.igst = src.igst; d.customerId = src.customerId; }
    VIEWS.editor(route.params);
  };
  $('#eAdd').onclick = () => { d.items.push(blankItem()); drawItems(); const ins = $$('#eItems [data-k="name"]'); ins[ins.length - 1].focus(); };
  $('#eNewCust').onclick = async () => { sync(); const c = await customerDialog(); if (c) { d.customerId = c.id; VIEWS.editor(route.params); } };
  $('#eCancel').onclick = () => { draft = null; id ? go(K.detail, { id }) : go(kind); };
  $('#eSave').onclick = () => {
    sync();
    if (!d.customerId) return toast('Please select a farmer');
    if (d.oldBill && !$('#eDate').value) return toast('Enter the original bill date');
    d.items = d.items.filter(it => it.name && it.name.trim());
    if (!d.items.length) { d.items.push(blankItem()); drawItems(); return toast('Add at least one item'); }
    if (live(kind).some(x => x.number === d.number && x.id !== d.id)) return toast('This number is already used');
    d.items.forEach(it => { it.qty = num(it.qty); it.rate = num(it.rate); it.disc = num(it.disc); it.dt = it.dt || '%'; it.gst = num(it.gst ?? 5); });
    const recv = num(d._recv), mode = d._mode;
    const rec = { ...d }; delete rec._key; delete rec._recv; delete rec._mode; delete rec._auto;
    if (!rec.createdAt) rec.createdAt = now();
    upsert(kind, rec);
    if (kind === 'invoices' && rec.fromQuote) { const q = byId('quotations', rec.fromQuote); if (q && q.convertedTo !== rec.id) { q.convertedTo = rec.id; q.convertedNumber = rec.number; upsert('quotations', q); } }
    if (kind === 'invoices' && recv > 0) upsert('payments', { id: uid(), customerId: rec.customerId, invoiceId: rec.id, amount: recv, date: rec.date, mode, note: 'Received with ' + rec.number });
    draft = null;
    toast(K.one + ' saved');
    go(K.detail, { id: rec.id });
  };
};
const lineAmt = it => { const g = num(it.qty) * num(it.rate); return g - (it.dt === '₹' ? Math.min(num(it.disc), g) : g * num(it.disc) / 100); };
const discText = it => !num(it.disc) ? '' : it.dt === '₹' ? String(it.disc) : it.disc + '%';
const blankItem = () => ({ name: '', productId: '', qty: 1, rate: '', disc: '', dt: '%', gst: 5, unit: '', hsn: '' });

// ----- document detail -----
function docDetail(kind, id) {
  const K = DOCK[kind];
  const d = byId(kind, id);
  if (!d) { go(kind); return; }
  const bal = balances();
  const c = byId('customers', d.customerId) || {};
  let status = '', extra = '';
  if (kind === 'invoices') {
    const b = bal.inv[d.id]; status = invStatus(d, bal);
    const pays = live('payments').filter(p => p.invoiceId === d.id);
    const cns = live('credits').filter(x => x.invoiceId === d.id);
    extra = `<div class="card"><h3>Payments</h3>
      <div class="grid kpis" style="margin-bottom:10px"><div><div class="small muted">Total</div><div class="b">${money(b.total)}</div></div><div><div class="small muted">Received</div><div class="b" style="color:var(--ok)">${money(b.paid)}</div></div>${b.credit ? `<div><div class="small muted">Credit notes</div><div class="b">${money(b.credit)}</div></div>` : ''}<div><div class="small muted">Balance</div><div class="b" style="color:${b.balance > 0.5 ? 'var(--bad)' : 'var(--ok)'}">${money(b.balance)}</div></div></div>
      ${pays.length ? pays.map(p => `<div class="list-row"><div>${fmtDate(p.date)} · ${esc(p.mode)}${p.note ? ' · <span class="muted">' + esc(p.note) + '</span>' : ''}</div><div style="display:flex;gap:6px;align-items:center"><span class="b num">${money(p.amount)}</span><button class="btn sm" data-editpay="${p.id}">Edit</button></div></div>`).join('') : '<div class="small muted">No payments linked directly to this invoice.' + (b.paid ? ' Received amount comes from the farmer\'s general payments.' : '') + '</div>'}
      ${cns.length ? '<div class="small muted" style="margin-top:8px">Credit notes: ' + cns.map(x => `<a href="#" data-cn="${x.id}">${esc(x.number)}</a>`).join(', ') + '</div>' : ''}
    </div>`;
  }
  if (kind === 'quotations') status = d.convertedTo ? 'conv' : 'open';
  const actions = [];
  if (kind === 'invoices') actions.push(`<button class="btn primary" id="dPay">Record payment</button>`);
  if (kind === 'quotations' && !d.convertedTo) actions.push(`<button class="btn primary" id="dConvert">Convert to invoice</button>`);
  if (kind === 'quotations' && d.convertedTo) actions.push(`<button class="btn" id="dGoInv">Open ${esc(d.convertedNumber || 'invoice')}</button>`);
  actions.push(`<button class="btn" id="dPrint">Print / PDF</button>`, `<button class="btn wa" id="dWa">WhatsApp</button>`, `<button class="btn" id="dEdit">Edit</button>`, `<button class="btn" id="dCopy">Duplicate</button>`);
  if (kind === 'invoices') actions.push(`<button class="btn" id="dCn">Credit note</button>`);
  actions.push(`<button class="btn danger" id="dDel">Delete</button>`);
  setTitle(`${K.one} ${d.number}`, '');
  view().innerHTML = `<div class="stack">
    <div class="detail-head"><div><div class="b" style="font-size:16px">${esc(c.name || '—')}</div><div class="small muted">${fmtDate(d.date)} · ${money(docTotal(d))} ${status ? `· <span class="badge ${status}">${STATUS_LBL[status]}</span>` : ''} <span class="badge ${d.showGst ? 'gst' : 'nogst'}">${d.showGst ? 'GST bill' : 'Non-GST bill'}</span>${d.oldBill ? ' <span class="badge old">Old bill · stock not changed</span>' : ''}</div></div>
    <div class="btn-row">${actions.join('')}</div></div>
    <div class="card" style="padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="small b">GST on this bill:</span><div class="seg"><button id="tHide" class="${!d.showGst ? 'on' : ''}">Hide</button><button id="tShow" class="${d.showGst ? 'on' : ''}">Show</button></div><span class="small muted">Switch anytime and reprint — amounts stay the same.</span></div>
    ${extra}
    <div style="overflow-x:auto">${docHTML(kind, d)}</div>
  </div>`;
  const tog = v => { d.showGst = v; upsert(kind, d); render(); };
  $('#tHide').onclick = () => tog(false); $('#tShow').onclick = () => tog(true);
  $('#dPrint').onclick = () => printDoc(kind, d);
  $('#dWa').onclick = () => whatsappDoc(kind, d);
  $('#dEdit').onclick = () => { draft = null; go('editor', { kind, id: d.id }); };
  $('#dCopy').onclick = () => { draft = null; go('editor', { kind, copyOf: d.id }); };
  if ($('#dPay')) $('#dPay').onclick = () => paymentDialog({ customerId: d.customerId, invoiceId: d.id, amount: bal.inv[d.id].balance || '' });
  if ($('#dConvert')) $('#dConvert').onclick = () => { draft = null; go('editor', { kind: 'invoices', fromQuote: d.id }); };
  if ($('#dGoInv')) $('#dGoInv').onclick = () => go(byId('credits', d.convertedTo) ? 'credit' : 'invoice', { id: d.convertedTo });
  if ($('#dCn')) $('#dCn').onclick = () => { draft = null; go('editor', { kind: 'credits', fromInvoice: d.id }); };
  $$('[data-editpay]').forEach(b => b.onclick = () => paymentDialog(byId('payments', b.dataset.editpay)));
  $$('[data-cn]').forEach(a => a.onclick = e => { e.preventDefault(); go('credit', { id: a.dataset.cn }); });
  $('#dDel').onclick = async () => {
    const pays = kind === 'invoices' ? live('payments').filter(p => p.invoiceId === d.id) : [];
    const msg = `Delete ${K.one.toLowerCase()} <b>${esc(d.number)}</b>?` + (pays.length ? `<br><br>Its ${pays.length} linked payment(s) will also be deleted.` : '') + (kind === 'invoices' ? '<br>Stock will be added back automatically.' : '');
    if (!(await confirmBox('Delete ' + K.one, msg))) return;
    remove(kind, d.id);
    pays.forEach(p => remove('payments', p.id));
    if (kind === 'invoices') live('quotations').filter(q => q.convertedTo === d.id).forEach(q => { q.convertedTo = ''; q.convertedNumber = ''; upsert('quotations', q); });
    toast(K.one + ' deleted'); go(kind);
  };
}
VIEWS.invoice = p => docDetail('invoices', p.id);
VIEWS.quotation = p => docDetail('quotations', p.id);
VIEWS.credit = p => docDetail('credits', p.id);

function docHTML(kind, d) {
  const S = DB.settings, c = byId('customers', d.customerId) || DB.customers.find(x => x.id === d.customerId) || {};
  const t = calcDoc(d), g = d.showGst;
  const title = kind === 'quotations' ? 'QUOTATION' : kind === 'credits' ? 'CREDIT NOTE' : (g ? 'TAX INVOICE' : 'INVOICE');
  const showHsn = g && t.lines.some(l => l.hsn);
  const half = t.tax / 2;
  const linkedInv = kind === 'credits' && d.invoiceId ? byId('invoices', d.invoiceId) : null;
  return `<div class="doc">
    <div class="d-head">
      ${logoSrc() ? `<img class="d-logo" src="${logoSrc()}" alt="Logo">` : ''}
      <div class="d-biz"><div class="n">${esc(S.name)}</div>${S.tagline ? `<div class="tg">${esc(S.tagline)}</div>` : ''}<div class="ad" style="white-space:pre-line">${esc(S.address)}</div><div class="ad">${S.phone ? 'Ph: ' + esc(S.phone) : ''}${S.email ? ' · ' + esc(S.email) : ''}</div>${S.gstin && (g || S.showGstinOnNonGst) ? `<div><b>GSTIN: ${esc(S.gstin)}</b></div>` : ''}</div>
      <div class="d-title"><div class="tt">${title}</div><div>No: <b>${esc(d.number)}</b></div><div>Date: ${fmtDate(d.date)}</div>${d.dueDate ? `<div>Due: ${fmtDate(d.dueDate)}</div>` : ''}${d.validTill ? `<div>Valid till: ${fmtDate(d.validTill)}</div>` : ''}${linkedInv ? `<div>Against: ${esc(linkedInv.number)}</div>` : ''}</div>
    </div>
    <div class="d-meta"><div class="bx"><div class="lbl">${kind === 'quotations' ? 'Quotation for' : 'Bill to'}</div><div class="b" style="font-size:14px">${esc(c.name || '')}</div>${c.address || c.village ? `<div style="white-space:pre-line">${esc([c.address, c.village].filter(Boolean).join(', '))}</div>` : ''}${c.phone ? `<div>Ph: ${esc(c.phone)}</div>` : ''}${g && c.gstin ? `<div>GSTIN: ${esc(c.gstin)}</div>` : ''}</div>
    ${g ? `<div class="bx" style="text-align:right"><div class="lbl">Place of supply</div><div>${d.igst ? esc(c.state || 'Other state') : esc(S.state || 'Tamil Nadu (33)')}</div></div>` : ''}</div>
    <table><thead><tr><th style="width:28px">#</th><th>Item</th>${showHsn ? '<th>HSN</th>' : ''}<th class="r">Qty</th><th class="r">Rate</th>${t.lines.some(l => l.disc) ? '<th class="r">Disc</th>' : ''}${g ? '<th class="r">Taxable</th><th class="r">GST</th>' : ''}<th class="r">Amount</th></tr></thead>
    <tbody>${t.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.name)}</td>${showHsn ? `<td>${esc(l.hsn || '')}</td>` : ''}<td class="r">${l.qty} ${esc(l.unit || '')}</td><td class="r">${r2(l.rate).toFixed(2)}</td>${t.lines.some(x => x.disc) ? `<td class="r">${l.disc ? (l.dt === '₹' ? r2(l.disc).toFixed(2) : l.disc + '%') : ''}</td>` : ''}${g ? `<td class="r">${l.taxable.toFixed(2)}</td><td class="r">${l.gst}%</td>` : ''}<td class="r">${l.amount.toFixed(2)}</td></tr>`).join('')}</tbody></table>
    <div class="d-foot">
      <div style="flex:1">
        <div class="words"><span class="lbl">Amount in words</span><br>${amountInWords(t.grand)}</div>
        ${d.reason ? `<div class="note"><b>Reason:</b> ${esc(d.reason)}</div>` : ''}
        ${d.notes ? `<div class="note" style="white-space:pre-line"><b>Notes:</b> ${esc(d.notes)}</div>` : ''}
        ${kind !== 'credits' && (S.bank || S.upi) ? `<div class="note" style="white-space:pre-line"><b>Payment details:</b>${S.upi ? '\nUPI: ' + esc(S.upi) : ''}${S.bank ? '\n' + esc(S.bank) : ''}</div>` : ''}
        ${d.terms ? `<div class="note terms" style="white-space:pre-line"><b>Terms &amp; Conditions:</b>\n${esc(d.terms)}</div>` : ''}
      </div>
      <div class="d-tot">
        <div><span>Items total</span><span>${money(t.sub)}</span></div>
        ${t.extra ? `<div><span>Discount</span><span>− ${money(t.extra)}</span></div>` : ''}
        ${g ? `<div><span>Taxable value</span><span>${money(t.taxable)}</span></div>${d.igst ? `<div><span>IGST</span><span>${money(t.tax)}</span></div>` : `<div><span>CGST</span><span>${money(half)}</span></div><div><span>SGST</span><span>${money(half)}</span></div>`}` : ''}
        ${Math.abs(t.roundOff) > 0.001 ? `<div><span>Round off</span><span>${t.roundOff > 0 ? '+' : '−'} ${money(Math.abs(t.roundOff))}</span></div>` : ''}
        <div class="g"><span>${kind === 'credits' ? 'Credit amount' : 'Total'}</span><span>${money(t.grand)}</span></div>
        ${!g && S.inclusiveNote ? `<div class="note" style="justify-content:flex-end">Rates inclusive of all taxes</div>` : ''}
        <div class="sign">For <b>${esc(S.name)}</b><br><br><br>${esc(S.signatory || 'Authorised Signatory')}</div>
      </div>
    </div>
  </div>`;
}
function printDoc(kind, d) {
  $('#printArea').innerHTML = docHTML(kind, d);
  const old = document.title; document.title = `${d.number} ${custName(d.customerId)}`;
  setTimeout(() => { try { window.print(); } catch (e) { toast('Printing is blocked here. Use the published link.'); } document.title = old; }, 50);
}
function waLink(phone, text) {
  let p = String(phone || '').replace(/\D/g, ''); if (p.length === 10) p = '91' + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
function openExt(url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
function whatsappDoc(kind, d) {
  const c = byId('customers', d.customerId) || {}, t = calcDoc(d), S = DB.settings;
  const bal = kind === 'invoices' ? balances().inv[d.id] : null;
  const lines = t.lines.map(l => `• ${l.name} – ${l.qty} ${l.unit || ''} × ${r2(l.rate)} = ₹${l.amount.toFixed(2)}`).join('\n');
  const label = { invoices: 'Invoice', quotations: 'Quotation', credits: 'Credit Note' }[kind];
  let msg = `Vanakkam ${c.name || ''},\n\n${label} *${d.number}* dated ${fmtDate(d.date)} from *${S.name}*\n\n${lines}\n\n*Total: ${money(t.grand)}*`;
  if (bal && bal.balance > 0.5) msg += `\nBalance due: ${money(bal.balance)}`;
  if (kind !== 'credits' && S.upi) msg += `\n\nPay by UPI: ${S.upi}`;
  msg += `\n\nThank you,\n${S.name}\n${S.phone}`;
  openExt(waLink(c.phone, msg));
}

// ----- customers -----
async function customerDialog(c = {}) {
  const body = `<div class="form">
    <label class="f full">Farmer name *<input id="cName" value="${esc(c.name || '')}"></label>
    <label class="f">Phone<input id="cPhone" inputmode="tel" value="${esc(c.phone || '')}"></label>
    <label class="f">Village / Town<input id="cVillage" value="${esc(c.village || '')}"></label>
    <label class="f full">Address<textarea id="cAddr">${esc(c.address || '')}</textarea></label>
    <label class="f">Crop / land details<input id="cCrop" value="${esc(c.crop || '')}" placeholder="e.g. Banana, 3 acres"></label>
    <label class="f">Opening balance (₹)<input id="cOpen" inputmode="decimal" value="${c.opening || ''}" placeholder="Old dues, if any"></label>
    <label class="f">GSTIN (optional)<input id="cGst" value="${esc(c.gstin || '')}"></label>
    <label class="f">State<input id="cState" value="${esc(c.state || 'Tamil Nadu')}"></label>
  </div>`;
  const r = await modal(c.id ? 'Edit farmer' : 'New farmer', body, [{ label: 'Cancel', value: null }, {
    label: 'Save', cls: 'primary',
    validate: root => { if (!root.querySelector('#cName').value.trim()) { toast('Enter farmer name'); return false; } return true; },
    collect: root => ({ name: root.querySelector('#cName').value.trim(), phone: root.querySelector('#cPhone').value.trim(), village: root.querySelector('#cVillage').value.trim(), address: root.querySelector('#cAddr').value.trim(), crop: root.querySelector('#cCrop').value.trim(), opening: num(root.querySelector('#cOpen').value), gstin: root.querySelector('#cGst').value.trim(), state: root.querySelector('#cState').value.trim() }),
  }]);
  if (!r) return null;
  const rec = upsert('customers', { ...c, id: c.id || uid(), ...r });
  toast('Farmer saved');
  return rec;
}
VIEWS.customers = () => {
  setTitle('Farmers', `<button class="btn primary" id="cAddBtn">${ico('plus')}<span class="lbl-t">New Farmer</span></button>`);
  const bal = balances();
  view().innerHTML = `<div class="toolbar"><input class="search" id="cq" placeholder="Search name, phone, village" value="${esc(listState.cq || '')}"><div class="chips"><button class="chip ${!listState.cdue ? 'active' : ''}" data-cf="0">All</button><button class="chip ${listState.cdue ? 'active' : ''}" data-cf="1">With dues</button></div></div><div id="cBody"></div>`;
  const draw = () => {
    const q = (listState.cq || '').toLowerCase();
    const rows = live('customers').filter(c => (!q || [c.name, c.phone, c.village].join(' ').toLowerCase().includes(q)) && (!listState.cdue || (bal.cust[c.id]?.balance || 0) > 0.5)).sort((a, b) => a.name.localeCompare(b.name));
    $('#cBody').innerHTML = rows.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Name</th><th>Phone</th><th class="hide-m">Village</th><th class="num hide-m">Billed</th><th class="num">Balance</th></tr></thead><tbody>${rows.map(c => { const b = bal.cust[c.id]; return `<tr class="click" data-id="${c.id}"><td class="b">${esc(c.name)}</td><td>${esc(c.phone || '')}</td><td class="hide-m">${esc(c.village || '')}</td><td class="num hide-m">${money(b.billed)}</td><td class="num" style="color:${b.balance > 0.5 ? 'var(--bad)' : 'inherit'}">${money(b.balance)}</td></tr>`; }).join('')}</tbody></table></div><div class="small muted" style="margin-top:8px">${rows.length} farmers</div>` : `<div class="card empty"><b>No farmers yet</b>Add your farmer contacts to start billing.<br><button class="btn primary" id="cAdd2">New Farmer</button></div>`;
    $$('#cBody [data-id]').forEach(r => r.onclick = () => go('customer', { id: r.dataset.id }));
    const a2 = $('#cAdd2'); if (a2) a2.onclick = async () => { if (await customerDialog()) render(); };
  };
  $('#cq').oninput = e => { listState.cq = e.target.value; draw(); };
  $$('[data-cf]').forEach(b => b.onclick = () => { listState.cdue = b.dataset.cf === '1'; render(); });
  $('#cAddBtn').onclick = async () => { if (await customerDialog()) render(); };
  draw();
};
VIEWS.customer = ({ id }) => {
  const c = byId('customers', id); if (!c) return go('customers');
  const bal = balances(), b = bal.cust[id];
  setTitle(c.name, '');
  const ev = [];
  if (num(c.opening)) ev.push({ date: '0000', label: 'Opening balance', dr: num(c.opening), cr: 0 });
  live('invoices').filter(i => i.customerId === id).forEach(i => ev.push({ date: i.date, label: 'Invoice ' + i.number, dr: docTotal(i), cr: 0, go: ['invoice', i.id] }));
  live('credits').filter(i => i.customerId === id).forEach(i => ev.push({ date: i.date, label: 'Credit note ' + i.number, dr: 0, cr: docTotal(i), go: ['credit', i.id] }));
  live('payments').filter(p => p.customerId === id).forEach(p => ev.push({ date: p.date, label: 'Payment · ' + p.mode + (p.note ? ' · ' + p.note : ''), dr: 0, cr: num(p.amount), pay: p.id }));
  ev.sort((a, b) => a.date.localeCompare(b.date));
  let run = 0; ev.forEach(e => { run += e.dr - e.cr; e.bal = run; });
  const quotes = live('quotations').filter(q => q.customerId === id);
  view().innerHTML = `<div class="stack">
    <div class="detail-head"><div><div class="small muted">${esc([c.village, c.phone, c.crop].filter(Boolean).join(' · '))}</div>${c.address ? `<div class="small muted" style="white-space:pre-line">${esc(c.address)}</div>` : ''}</div>
    <div class="btn-row"><button class="btn primary" id="xInv">New invoice</button><button class="btn" id="xQuo">New quotation</button><button class="btn" id="xPay">Record payment</button>${c.phone ? `<a class="btn" href="tel:${esc(c.phone)}">Call</a><button class="btn wa" id="xWa">WhatsApp reminder</button>` : ''}<button class="btn" id="xEdit">Edit</button><button class="btn danger" id="xDel">Delete</button></div></div>
    <div class="grid kpis"><div class="card kpi"><div class="lbl">Total billed</div><div class="val">${money0(b.billed)}</div></div><div class="card kpi"><div class="lbl">Received</div><div class="val">${money0(b.paid)}</div></div><div class="card kpi"><div class="lbl">Credit notes</div><div class="val">${money0(b.credit)}</div></div><div class="card kpi"><div class="lbl">Balance due</div><div class="val" style="color:${b.balance > 0.5 ? 'var(--bad)' : 'var(--ok)'}">${money0(b.balance)}</div></div></div>
    <div class="card"><h3>Billing history / ledger</h3>${ev.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Details</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr></thead><tbody>${ev.map((e, i) => `<tr class="${e.go || e.pay ? 'click' : ''}" data-ev="${i}"><td>${e.date === '0000' ? '' : fmtDate(e.date)}</td><td>${esc(e.label)}</td><td class="num">${e.dr ? money(e.dr) : ''}</td><td class="num">${e.cr ? money(e.cr) : ''}</td><td class="num">${money(e.bal)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="muted small">No transactions yet.</div>'}</div>
    ${quotes.length ? `<div class="card"><h3>Quotations</h3>${quotes.map(q => `<div class="list-row" style="cursor:pointer" data-q="${q.id}"><div>${esc(q.number)} · ${fmtDate(q.date)}</div><div><span class="b">${money(docTotal(q))}</span> <span class="badge ${q.convertedTo ? 'conv' : 'open'}">${q.convertedTo ? 'Converted' : 'Open'}</span></div></div>`).join('')}</div>` : ''}
  </div>`;
  $$('[data-ev]').forEach(r => r.onclick = () => { const e = ev[+r.dataset.ev]; if (e.go) go(e.go[0], { id: e.go[1] }); else if (e.pay) paymentDialog(byId('payments', e.pay)); });
  $$('[data-q]').forEach(r => r.onclick = () => go('quotation', { id: r.dataset.q }));
  $('#xInv').onclick = () => { draft = null; go('editor', { kind: 'invoices', customerId: id }); };
  $('#xQuo').onclick = () => { draft = null; go('editor', { kind: 'quotations', customerId: id }); };
  $('#xPay').onclick = () => paymentDialog({ customerId: id, amount: b.balance > 0 ? b.balance : '' });
  $('#xEdit').onclick = async () => { if (await customerDialog(c)) render(); };
  if ($('#xWa')) $('#xWa').onclick = () => openExt(waLink(c.phone, `Vanakkam ${c.name},\n\nThis is a gentle reminder from ${DB.settings.name}. Your pending balance is *${money(b.balance)}*.${DB.settings.upi ? '\nUPI: ' + DB.settings.upi : ''}\n\nThank you,\n${DB.settings.name}\n${DB.settings.phone}`));
  $('#xDel').onclick = async () => {
    if (ev.some(e => e.go || e.pay) || quotes.length) return modal('Cannot delete', '<p style="margin:0">This farmer has bills or payments. Delete those first, or keep the contact for history.</p>', [{ label: 'OK', value: true }]);
    if (await confirmBox('Delete farmer', `Delete <b>${esc(c.name)}</b>?`)) { remove('customers', id); go('customers'); }
  };
};

// ----- payments -----
async function paymentDialog(p = {}) {
  const bal = balances();
  const custOpts = live('customers').sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}" ${c.id === p.customerId ? 'selected' : ''}>${esc(c.name)} — due ${money(bal.cust[c.id].balance)}</option>`).join('');
  const invOptions = cid => live('invoices').filter(i => i.customerId === cid && (bal.inv[i.id].balance > 0.5 || i.id === p.invoiceId)).map(i => `<option value="${i.id}" ${i.id === p.invoiceId ? 'selected' : ''}>${esc(i.number)} · balance ${money(bal.inv[i.id].balance)}</option>`).join('');
  const body = `<div class="form">
    <label class="f full">Farmer *<select id="pCust"><option value="">Select…</option>${custOpts}</select></label>
    <label class="f full">Against invoice<select id="pInv"><option value="">Auto (oldest pending first)</option>${p.customerId ? invOptions(p.customerId) : ''}</select></label>
    <label class="f">Amount (₹) *<input id="pAmt" inputmode="decimal" value="${p.amount ? r2(p.amount) : ''}"></label>
    <label class="f">Date<input type="date" id="pDate" value="${p.date || todayISO()}"></label>
    <label class="f">Mode<select id="pMode">${['Cash', 'UPI', 'Bank transfer', 'Cheque'].map(m => `<option ${p.mode === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="f">Note / Ref no.<input id="pNote" value="${esc(p.note || '')}"></label>
  </div>`;
  const btns = [{ label: 'Cancel', value: null }];
  if (p.id) btns.push({ label: 'Delete', cls: 'danger', value: 'delete' });
  btns.push({
    label: 'Save payment', cls: 'primary',
    validate: root => { if (!root.querySelector('#pCust').value) { toast('Select farmer'); return false; } if (!(num(root.querySelector('#pAmt').value) > 0)) { toast('Enter amount'); return false; } return true; },
    collect: root => ({ customerId: root.querySelector('#pCust').value, invoiceId: root.querySelector('#pInv').value, amount: num(root.querySelector('#pAmt').value), date: root.querySelector('#pDate').value || todayISO(), mode: root.querySelector('#pMode').value, note: root.querySelector('#pNote').value.trim() }),
  });
  const pr = modal(p.id ? 'Edit payment' : 'Record payment', body, btns);
  const cs = $('#pCust'); if (cs) cs.onchange = () => { $('#pInv').innerHTML = '<option value="">Auto (oldest pending first)</option>' + invOptions(cs.value); };
  const r = await pr;
  if (!r) return;
  if (r === 'delete') { if (await confirmBox('Delete payment', 'Delete this payment entry?')) { remove('payments', p.id); toast('Payment deleted'); } render(); return; }
  upsert('payments', { ...p, id: p.id || uid(), ...r });
  toast('Payment saved'); render();
}
VIEWS.payments = () => {
  setTitle('Payments', `<button class="btn primary" id="payAdd">${ico('plus')}<span class="lbl-t">Record Payment</span></button>`);
  const rows = live('payments').sort((a, b) => b.date.localeCompare(a.date));
  const bal = balances();
  const pend = live('invoices').filter(i => bal.inv[i.id].balance > 0.5).sort((a, b) => a.date.localeCompare(b.date));
  view().innerHTML = `<div class="stack">
  <div class="card"><h3>Pending invoices (${pend.length}) · ${money(pend.reduce((s, i) => s + bal.inv[i.id].balance, 0))}</h3>${pend.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Invoice</th><th>Date</th><th>Farmer</th><th class="num hide-m">Total</th><th class="num">Balance</th><th class="hide-m">Age</th></tr></thead><tbody>${pend.map(i => `<tr class="click" data-inv="${i.id}"><td class="b">${esc(i.number)}</td><td>${fmtDate(i.date)}</td><td>${esc(custName(i.customerId))}</td><td class="num hide-m">${money(bal.inv[i.id].total)}</td><td class="num" style="color:var(--bad)">${money(bal.inv[i.id].balance)}</td><td class="hide-m">${Math.max(0, Math.round((new Date(todayISO()) - new Date(i.date)) / 864e5))} days</td></tr>`).join('')}</tbody></table></div>` : '<div class="muted small">Nothing pending.</div>'}</div>
  <div class="card"><h3>Payment history</h3>${rows.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Farmer</th><th class="hide-m">Invoice</th><th>Mode</th><th class="num">Amount</th></tr></thead><tbody>${rows.map(p => `<tr class="click" data-pay="${p.id}"><td>${fmtDate(p.date)}</td><td>${esc(custName(p.customerId))}</td><td class="hide-m">${esc(byId('invoices', p.invoiceId)?.number || 'Auto')}</td><td>${esc(p.mode)}</td><td class="num b">${money(p.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="muted small">No payments recorded yet.</div>'}</div></div>`;
  $('#payAdd').onclick = () => paymentDialog({});
  $$('[data-pay]').forEach(r => r.onclick = () => paymentDialog(byId('payments', r.dataset.pay)));
  $$('[data-inv]').forEach(r => r.onclick = () => go('invoice', { id: r.dataset.inv }));
};

// ----- products / stock -----
const CATS = ['Drip lateral / Inline', 'Online dripper', 'Filter', 'Venturi / Fertigation', 'Mainline / PVC pipe', 'Sub-main / Flush', 'Fittings & accessories', 'Valves', 'Sprinkler / Rain hose', 'Installation / Service', 'Other'];
const UNITS = ['Nos', 'Mtr', 'Roll', 'Set', 'Kg', 'Ltr', 'Pkt', 'Job'];
const allCats = () => [...new Set([...live('products').map(p => p.category).filter(Boolean), ...CATS])];
const allUnits = () => [...new Set([...live('products').map(p => p.unit).filter(Boolean), ...UNITS])];
async function productDialog(p = {}) {
  const body = `<div class="form">
    <label class="f full">Item name *<input id="iName" value="${esc(p.name || '')}" placeholder="e.g. Rivulis 16mm Inline Lateral 40cm"></label>
    <label class="f">Category<select id="iCat">${allCats().map(c => `<option ${p.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="f">Unit<select id="iUnit">${allUnits().map(u => `<option ${p.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
    <label class="f">Selling rate (incl. GST) *<input id="iRate" inputmode="decimal" value="${p.rate ?? ''}"></label>
    <label class="f">GST %<select id="iGst">${[5, 12, 18, 0].map(g => `<option value="${g}" ${num(p.gst ?? 5) === g ? 'selected' : ''}>${g}%</option>`).join('')}</select></label>
    <label class="f">Purchase rate (optional)<input id="iBuy" inputmode="decimal" value="${p.buy ?? ''}"></label>
    <label class="f">HSN code<input id="iHsn" value="${esc(p.hsn || '')}" placeholder="8424"></label>
    ${p.id ? '' : `<label class="f">Opening stock<input id="iOpen" inputmode="decimal" value=""></label>`}
    <label class="f">Low stock alert at<input id="iMin" inputmode="decimal" value="${p.min ?? ''}"></label>
    <label class="check full"><input type="checkbox" id="iTrack" ${p.track !== false ? 'checked' : ''}> Track stock for this item</label>
  </div>`;
  const r = await modal(p.id ? 'Edit item' : 'New item', body, [{ label: 'Cancel', value: null }, {
    label: 'Save', cls: 'primary',
    validate: root => { if (!root.querySelector('#iName').value.trim()) { toast('Enter item name'); return false; } return true; },
    collect: root => { const o = { name: root.querySelector('#iName').value.trim(), category: root.querySelector('#iCat').value, unit: root.querySelector('#iUnit').value, rate: num(root.querySelector('#iRate').value), gst: num(root.querySelector('#iGst').value), buy: num(root.querySelector('#iBuy').value), hsn: root.querySelector('#iHsn').value.trim(), min: num(root.querySelector('#iMin').value), track: root.querySelector('#iTrack').checked }; const op = root.querySelector('#iOpen'); if (op) o.opening = num(op.value); return o; },
  }]);
  if (!r) return null;
  const rec = upsert('products', { ...p, id: p.id || uid(), ...r });
  toast('Item saved'); return rec;
}
async function stockDialog(pid = '') {
  const opts = live('products').sort((a, b) => a.name.localeCompare(b.name)).map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.name)} (stock ${stockOf(p.id)})</option>`).join('');
  if (!opts) { toast('Add items first'); return go('products'); }
  const r = await modal('Stock entry', `<div class="form">
    <label class="f full">Item<select id="sP">${opts}</select></label>
    <label class="f">Type<select id="sT"><option value="in">Stock in (purchase from Rivulis)</option><option value="out">Stock out (damage / own use)</option><option value="set">Set exact stock (after counting)</option></select></label>
    <label class="f">Quantity<input id="sQ" inputmode="decimal"></label>
    <label class="f">Date<input type="date" id="sD" value="${todayISO()}"></label>
    <label class="f">Note / Bill no.<input id="sN"></label></div>`, [{ label: 'Cancel', value: null }, { label: 'Save', cls: 'primary', validate: root => { if (root.querySelector('#sQ').value === '') { toast('Enter quantity'); return false; } return true; }, collect: root => ({ productId: root.querySelector('#sP').value, type: root.querySelector('#sT').value, q: num(root.querySelector('#sQ').value), date: root.querySelector('#sD').value, note: root.querySelector('#sN').value }) }]);
  if (!r) return;
  const qty = r.type === 'in' ? r.q : r.type === 'out' ? -r.q : r.q - stockOf(r.productId);
  upsert('stock', { id: uid(), productId: r.productId, qty, date: r.date || todayISO(), type: r.type, note: r.note });
  toast('Stock updated'); render();
}
VIEWS.products = () => {
  setTitle('Stock / Items', `<button class="btn" id="stIn">${ico('plus')}<span class="lbl-t">Stock In</span></button><button class="btn primary" id="prAdd">${ico('plus')}<span class="lbl-t">New Item</span></button>`);
  view().innerHTML = `<div class="toolbar"><input class="search" id="pq" placeholder="Search items" value="${esc(listState.pq || '')}"><select id="pcat" style="width:auto"><option value="">All categories</option>${allCats().map(c => `<option ${listState.pcat === c ? 'selected' : ''}>${c}</option>`).join('')}</select><div class="chips"><button class="chip ${listState.plow ? 'active' : ''}" id="plow">Low stock</button></div></div><div id="pBody"></div>`;
  const draw = () => {
    const q = (listState.pq || '').toLowerCase();
    const rows = live('products').filter(p => (!q || (p.name + ' ' + (p.hsn || '')).toLowerCase().includes(q)) && (!listState.pcat || p.category === listState.pcat) && (!listState.plow || (p.track !== false && stockOf(p.id) <= num(p.min)))).sort((a, b) => a.name.localeCompare(b.name));
    const val = rows.reduce((s, p) => s + Math.max(stockOf(p.id), 0) * num(p.buy || p.rate), 0);
    $('#pBody').innerHTML = rows.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Item</th><th class="hide-m">Category</th><th class="num">Rate</th><th class="num">Stock</th></tr></thead><tbody>${rows.map(p => { const s = stockOf(p.id); const low = p.track !== false && s <= num(p.min); return `<tr class="click" data-id="${p.id}"><td><div class="b">${esc(p.name)}</div><div class="small faint">${p.hsn ? 'HSN ' + esc(p.hsn) + ' · ' : ''}GST ${num(p.gst ?? 5)}%</div></td><td class="hide-m">${esc(p.category || '')}</td><td class="num">${money(p.rate)}</td><td class="num">${p.track === false ? '<span class="faint">—</span>' : `<span class="${low ? 'badge low' : 'b'}">${s} ${esc(p.unit || '')}</span>`}</td></tr>`; }).join('')}</tbody></table></div><div class="small muted" style="margin-top:8px">${rows.length} items · Stock value ${money(val)} (at purchase rate where entered)</div>` : `<div class="card empty"><b>No items</b>Add your Rivulis products with selling rate (including GST).<br><button class="btn primary" id="prAdd2">New Item</button></div>`;
    $$('#pBody [data-id]').forEach(r => r.onclick = () => go('product', { id: r.dataset.id }));
    const a2 = $('#prAdd2'); if (a2) a2.onclick = async () => { if (await productDialog()) render(); };
  };
  $('#pq').oninput = e => { listState.pq = e.target.value; draw(); };
  $('#pcat').onchange = e => { listState.pcat = e.target.value; draw(); };
  $('#plow').onclick = () => { listState.plow = !listState.plow; render(); };
  $('#prAdd').onclick = async () => { if (await productDialog()) render(); };
  $('#stIn').onclick = () => stockDialog();
  draw();
};
VIEWS.product = ({ id }) => {
  const p = byId('products', id); if (!p) return go('products');
  setTitle(p.name, '');
  const mv = [];
  if (num(p.opening)) mv.push({ date: '', label: 'Opening stock', q: num(p.opening) });
  live('stock').filter(m => m.productId === id).forEach(m => mv.push({ date: m.date, label: { in: 'Stock in', out: 'Stock out', set: 'Stock count adjustment' }[m.type] + (m.note ? ' · ' + m.note : ''), q: num(m.qty), sid: m.id }));
  live('invoices').forEach(i => !i.oldBill && i.items.forEach(it => { if (it.productId === id) mv.push({ date: i.date, label: `Sold · ${i.number} · ${custName(i.customerId)}`, q: -num(it.qty), go: ['invoice', i.id] }); }));
  live('credits').forEach(c => { if (c.restock) c.items.forEach(it => { if (it.productId === id) mv.push({ date: c.date, label: `Returned · ${c.number}`, q: num(it.qty), go: ['credit', c.id] }); }); });
  mv.sort((a, b) => a.date.localeCompare(b.date));
  let run = 0; mv.forEach(m => { run += m.q; m.bal = run; });
  view().innerHTML = `<div class="stack">
  <div class="detail-head"><div class="small muted">${esc(p.category || '')} · ${money(p.rate)} per ${esc(p.unit || 'unit')} (incl. GST ${num(p.gst ?? 5)}%)${p.hsn ? ' · HSN ' + esc(p.hsn) : ''}</div>
  <div class="btn-row"><button class="btn primary" id="pIn">Stock entry</button><button class="btn" id="pEd">Edit</button><button class="btn danger" id="pDel">Delete</button></div></div>
  <div class="grid kpis"><div class="card kpi"><div class="lbl">Current stock</div><div class="val">${stockOf(id)} ${esc(p.unit || '')}</div></div><div class="card kpi"><div class="lbl">Total sold</div><div class="val">${r2(-mv.filter(m => m.label.startsWith('Sold')).reduce((s, m) => s + m.q, 0))}</div></div><div class="card kpi"><div class="lbl">Alert level</div><div class="val">${num(p.min)}</div></div></div>
  <div class="card"><h3>Stock history</h3>${mv.length ? `<div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Details</th><th class="num">Qty</th><th class="num">Balance</th></tr></thead><tbody>${mv.map((m, i) => `<tr class="${m.go || m.sid ? 'click' : ''}" data-m="${i}"><td>${fmtDate(m.date)}</td><td>${esc(m.label)}</td><td class="num" style="color:${m.q < 0 ? 'var(--bad)' : 'var(--ok)'}">${m.q > 0 ? '+' : ''}${r2(m.q)}</td><td class="num">${r2(m.bal)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="small muted">No movement yet.</div>'}</div></div>`;
  $$('[data-m]').forEach(r => r.onclick = async () => { const m = mv[+r.dataset.m]; if (m.go) go(m.go[0], { id: m.go[1] }); else if (m.sid && await confirmBox('Delete stock entry', 'Remove this stock entry?')) { remove('stock', m.sid); render(); } });
  $('#pIn').onclick = () => stockDialog(id);
  $('#pEd').onclick = async () => { if (await productDialog(p)) render(); };
  $('#pDel').onclick = async () => { if (await confirmBox('Delete item', `Delete <b>${esc(p.name)}</b>? Old bills will keep the item name.`)) { remove('products', id); go('products'); } };
};

// ----- reports -----
let rep = { tab: 'summary', period: 'month', from: '', to: '' };
function periodRange() {
  const t = todayISO(), [y, m] = t.split('-').map(Number);
  const fyStart = m >= 4 ? y : y - 1;
  const pad = n => String(n).padStart(2, '0');
  switch (rep.period) {
    case 'today': return [t, t];
    case 'month': return [`${y}-${pad(m)}-01`, t];
    case 'lastmonth': { const lm = m === 1 ? 12 : m - 1, ly = m === 1 ? y - 1 : y; const end = new Date(ly, lm, 0).getDate(); return [`${ly}-${pad(lm)}-01`, `${ly}-${pad(lm)}-${pad(end)}`]; }
    case 'fy': return [`${fyStart}-04-01`, `${fyStart + 1}-03-31`];
    case 'lastfy': return [`${fyStart - 1}-04-01`, `${fyStart}-03-31`];
    case 'all': return ['0000-01-01', '9999-12-31'];
    default: return [rep.from || '0000-01-01', rep.to || '9999-12-31'];
  }
}
function csvDownload(name, rows) {
  const csv = rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
VIEWS.reports = () => {
  setTitle('Reports', `<button class="btn" id="rCsv">Export CSV</button>`);
  const [from, to] = periodRange();
  const inR = d => d >= from && d <= to;
  const bal = balances();
  const invs = live('invoices').filter(i => inR(i.date)).sort((a, b) => (a.date + a.number).localeCompare(b.date + b.number));
  const cns = live('credits').filter(i => inR(i.date));
  const pays = live('payments').filter(p => inR(p.date)).sort((a, b) => a.date.localeCompare(b.date));
  const ci = invs.map(i => ({ i, c: calcDoc(i) }));
  const gross = ci.reduce((s, x) => s + x.c.grand, 0);
  const cnT = cns.reduce((s, x) => s + docTotal(x), 0);
  const tax = ci.reduce((s, x) => s + x.c.tax + x.c.roundOff * 0, 0);
  const gstBills = ci.filter(x => x.i.showGst), gstVal = gstBills.reduce((s, x) => s + x.c.grand, 0);
  const recv = pays.reduce((s, p) => s + num(p.amount), 0);
  const pendingAll = Object.values(bal.cust).reduce((s, c) => s + Math.max(c.balance, 0), 0);
  const tabs = [['summary', 'Summary'], ['sales', 'Sales register'], ['product', 'Item-wise'], ['farmer', 'Farmer-wise'], ['payments', 'Payments'], ['pending', 'Pending'], ['stock', 'Stock'], ['gst', 'GST']];
  let body = '', csv = [];
  if (rep.tab === 'summary') {
    const byMonth = {};
    ci.forEach(x => { const k = x.i.date.slice(0, 7); byMonth[k] = byMonth[k] || { s: 0, n: 0, r: 0 }; byMonth[k].s += x.c.grand; byMonth[k].n++; });
    pays.forEach(p => { const k = p.date.slice(0, 7); byMonth[k] = byMonth[k] || { s: 0, n: 0, r: 0 }; byMonth[k].r += num(p.amount); });
    const ks = Object.keys(byMonth).sort();
    body = `<div class="grid kpis"><div class="card kpi"><div class="lbl">Gross sales</div><div class="val">${money0(gross)}</div><div class="sub">${invs.length} invoices</div></div><div class="card kpi"><div class="lbl">Credit notes</div><div class="val">${money0(cnT)}</div><div class="sub">${cns.length} notes</div></div><div class="card kpi"><div class="lbl">Net sales</div><div class="val">${money0(gross - cnT)}</div><div class="sub">GST included ${money0(tax)}</div></div><div class="card kpi"><div class="lbl">Received</div><div class="val">${money0(recv)}</div><div class="sub">${pays.length} payments</div></div><div class="card kpi"><div class="lbl">Total pending (all time)</div><div class="val" style="color:var(--bad)">${money0(pendingAll)}</div></div></div>
    ${ks.length ? `<div class="card" style="margin-top:14px"><h3>Month-wise</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>Month</th><th class="num">Invoices</th><th class="num">Sales</th><th class="num">Received</th></tr></thead><tbody>${ks.map(k => `<tr><td>${k}</td><td class="num">${byMonth[k].n}</td><td class="num">${money(byMonth[k].s)}</td><td class="num">${money(byMonth[k].r)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
    csv = [['Month', 'Invoices', 'Sales', 'Received'], ...ks.map(k => [k, byMonth[k].n, r2(byMonth[k].s), r2(byMonth[k].r)])];
  } else if (rep.tab === 'sales') {
    csv = [['Date', 'Invoice', 'Farmer', 'Type', 'Taxable', 'GST', 'Total', 'Balance']];
    ci.forEach(x => csv.push([fmtDate(x.i.date), x.i.number, custName(x.i.customerId), x.i.showGst ? 'GST' : 'Non-GST', r2(x.c.taxable), r2(x.c.tax), x.c.grand, bal.inv[x.i.id].balance]));
    body = tableFrom(csv, [4, 5, 6, 7], ci.map(x => ['invoice', x.i.id]));
  } else if (rep.tab === 'product') {
    const m = {};
    ci.forEach(x => x.c.lines.forEach(l => { const k = l.productId || l.name; m[k] = m[k] || { name: l.name, unit: l.unit, q: 0, a: 0 }; m[k].q += l.qty; m[k].a += l.amount * (x.c.sub ? (x.c.sub - x.c.extra) / x.c.sub : 1); }));
    const rows = Object.values(m).sort((a, b) => b.a - a.a);
    csv = [['Item', 'Qty sold', 'Unit', 'Sales amount'], ...rows.map(r => [r.name, r2(r.q), r.unit || '', r2(r.a)])];
    body = tableFrom(csv, [1, 3]);
  } else if (rep.tab === 'farmer') {
    const m = {};
    ci.forEach(x => { m[x.i.customerId] = m[x.i.customerId] || { s: 0, n: 0, r: 0 }; m[x.i.customerId].s += x.c.grand; m[x.i.customerId].n++; });
    pays.forEach(p => { m[p.customerId] = m[p.customerId] || { s: 0, n: 0, r: 0 }; m[p.customerId].r += num(p.amount); });
    const ids = Object.keys(m).sort((a, b) => m[b].s - m[a].s);
    csv = [['Farmer', 'Invoices', 'Sales', 'Received', 'Balance now'], ...ids.map(id => [custName(id), m[id].n, r2(m[id].s), r2(m[id].r), bal.cust[id]?.balance || 0])];
    body = tableFrom(csv, [1, 2, 3, 4], ids.map(id => ['customer', id]));
  } else if (rep.tab === 'payments') {
    const modes = {}; pays.forEach(p => modes[p.mode] = (modes[p.mode] || 0) + num(p.amount));
    csv = [['Date', 'Farmer', 'Invoice', 'Mode', 'Note', 'Amount'], ...pays.map(p => [fmtDate(p.date), custName(p.customerId), byId('invoices', p.invoiceId)?.number || 'Auto', p.mode, p.note || '', r2(num(p.amount))])];
    body = `<div class="chips" style="margin-bottom:10px">${Object.entries(modes).map(([k, v]) => `<span class="chip">${esc(k)}: <b>${money(v)}</b></span>`).join('')}</div>` + tableFrom(csv, [5]);
  } else if (rep.tab === 'pending') {
    const rows = live('customers').map(c => ({ c, b: bal.cust[c.id] })).filter(x => x.b.balance > 0.5).sort((a, b) => b.b.balance - a.b.balance);
    csv = [['Farmer', 'Phone', 'Village', 'Billed', 'Received', 'Balance'], ...rows.map(x => [x.c.name, x.c.phone || '', x.c.village || '', r2(x.b.billed + x.b.opening), r2(x.b.paid + x.b.credit), x.b.balance])];
    body = `<div class="small muted" style="margin-bottom:8px">All-time pending, as of today · ${money(pendingAll)}</div>` + tableFrom(csv, [3, 4, 5], rows.map(x => ['customer', x.c.id]));
  } else if (rep.tab === 'stock') {
    const ps = live('products').sort((a, b) => a.name.localeCompare(b.name));
    csv = [['Item', 'Category', 'Unit', 'Stock', 'Min', 'Rate', 'Stock value'], ...ps.map(p => [p.name, p.category || '', p.unit || '', stockOf(p.id), num(p.min), r2(num(p.rate)), r2(Math.max(stockOf(p.id), 0) * num(p.buy || p.rate))])];
    body = tableFrom(csv, [3, 4, 5, 6], ps.map(p => ['product', p.id]));
  } else if (rep.tab === 'gst') {
    const rates = {};
    gstBills.forEach(x => x.c.lines.forEach(l => { const f = x.c.sub ? (x.c.sub - x.c.extra) / x.c.sub : 1; rates[l.gst] = rates[l.gst] || { t: 0, g: 0 }; rates[l.gst].t += l.taxable * f; rates[l.gst].g += l.tax * f; }));
    const all = {};
    ci.forEach(x => x.c.lines.forEach(l => { const f = x.c.sub ? (x.c.sub - x.c.extra) / x.c.sub : 1; all[l.gst] = all[l.gst] || { t: 0, g: 0 }; all[l.gst].t += l.taxable * f; all[l.gst].g += l.tax * f; }));
    csv = [['Scope', 'GST %', 'Taxable', 'CGST', 'SGST', 'Total GST']];
    Object.entries(rates).forEach(([r, v]) => csv.push(['GST bills only', r + '%', r2(v.t), r2(v.g / 2), r2(v.g / 2), r2(v.g)]));
    Object.entries(all).forEach(([r, v]) => csv.push(['All bills (GST hidden + shown)', r + '%', r2(v.t), r2(v.g / 2), r2(v.g / 2), r2(v.g)]));
    body = `<div class="small muted" style="margin-bottom:8px">Your rates include GST, so tax is also calculated on bills where it is hidden. GST bills: ${gstBills.length} (${money(gstVal)}). Use “All bills” for your actual tax liability.</div>` + tableFrom(csv, [2, 3, 4, 5]);
  }
  rep._csv = csv;
  view().innerHTML = `<div class="toolbar"><select id="rPer" style="width:auto">${[['today', 'Today'], ['month', 'This month'], ['lastmonth', 'Last month'], ['fy', 'This financial year'], ['lastfy', 'Last financial year'], ['all', 'All time'], ['custom', 'Custom range']].map(([k, l]) => `<option value="${k}" ${rep.period === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${rep.period === 'custom' ? `<input type="date" id="rFrom" value="${rep.from}" style="width:auto"><input type="date" id="rTo" value="${rep.to}" style="width:auto">` : `<span class="small muted">${from.startsWith('0000') ? 'All dates' : fmtDate(from) + ' to ' + fmtDate(to)}</span>`}</div>
  <div class="chips" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button class="chip ${rep.tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>${body}`;
  $('#rPer').onchange = e => { rep.period = e.target.value; render(); };
  if ($('#rFrom')) { $('#rFrom').onchange = e => { rep.from = e.target.value; render(); }; $('#rTo').onchange = e => { rep.to = e.target.value; render(); }; }
  $$('[data-tab]').forEach(b => b.onclick = () => { rep.tab = b.dataset.tab; render(); });
  $$('[data-rgo]').forEach(r => r.onclick = () => { const [v, id] = r.dataset.rgo.split('|'); go(v, { id }); });
  $('#rCsv').onclick = () => csvDownload(`pasumai-${rep.tab}-${todayISO()}.csv`, rep._csv);
};
function tableFrom(rows, numCols = [], links = []) {
  if (rows.length < 2) return '<div class="card empty"><b>No data</b>Nothing in this period.</div>';
  const [h, ...b] = rows;
  const totals = numCols.length ? h.map((_, i) => numCols.includes(i) ? b.reduce((s, r) => s + num(r[i]), 0) : null) : null;
  return `<div class="tbl-wrap"><table class="t"><thead><tr>${h.map((x, i) => `<th class="${numCols.includes(i) ? 'num' : ''}">${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.map((r, ri) => `<tr class="${links[ri] ? 'click' : ''}" ${links[ri] ? `data-rgo="${links[ri][0]}|${links[ri][1]}"` : ''}>${r.map((x, i) => `<td class="${numCols.includes(i) ? 'num' : ''}">${numCols.includes(i) && typeof x === 'number' && h[i] !== 'Invoices' && !/Qty|Stock$|Min|GST %/.test(h[i]) ? money(x) : esc(x)}</td>`).join('')}</tr>`).join('')}
  ${totals ? `<tr>${totals.map((t, i) => `<td class="${t !== null ? 'num b' : 'b'}">${i === 0 ? 'Total' : t !== null ? (/Invoices|Qty|Stock$|Min/.test(h[i]) ? r2(t) : money(t)) : ''}</td>`).join('')}</tr>` : ''}</tbody></table></div>`;
}

// ----- settings -----
VIEWS.settings = () => {
  const S = DB.settings, Y = S.sync;
  setTitle('Settings', `<button class="btn primary" id="sSave">Save</button>`);
  view().innerHTML = `<div class="stack">
  <div class="card"><h3>Business details</h3><div class="form">
    <label class="f">Business name<input id="s_name" value="${esc(S.name)}"></label>
    <label class="f">Tagline<input id="s_tagline" value="${esc(S.tagline)}"></label>
    <label class="f full">Address<textarea id="s_address">${esc(S.address)}</textarea></label>
    <label class="f">GSTIN<input id="s_gstin" value="${esc(S.gstin)}"></label>
    <label class="f">Phone<input id="s_phone" value="${esc(S.phone)}"></label>
    <label class="f">Email<input id="s_email" value="${esc(S.email)}"></label>
    <label class="f">State (place of supply)<input id="s_state" value="${esc(S.state)}"></label>
    <label class="f">UPI ID<input id="s_upi" value="${esc(S.upi)}" placeholder="name@okaxis"></label>
    <label class="f">Authorised signatory name<input id="s_signatory" value="${esc(S.signatory)}"></label>
    <label class="f full">Bank details (printed on bills)<textarea id="s_bank" placeholder="A/c name, A/c no, IFSC, Bank">${esc(S.bank)}</textarea></label>
    <label class="f full">Logo (optional)<div style="display:flex;gap:10px;align-items:center;margin-top:4px">${logoSrc() ? `<img src="${logoSrc()}" style="height:64px;border:1px solid var(--border);border-radius:6px">` : ''}<input type="file" id="s_logo" accept="image/*" style="max-width:260px">${logoSrc() ? '<button class="btn sm" id="s_logo_rm">Remove</button>' : ''}</div></label>
  </div></div>
  <div class="card"><h3>Billing preferences</h3><div class="form">
    <label class="f">Default for new bills<select id="s_defaultGst"><option value="hide" ${S.defaultGst === 'hide' ? 'selected' : ''}>Hide GST (farmer bills)</option><option value="show" ${S.defaultGst === 'show' ? 'selected' : ''}>Show GST (tax invoice)</option></select></label>
    <label class="f">Invoice prefix (non-GST bills)<input id="s_prefixInv" value="${esc(S.prefixInv)}"></label>
    <label class="f">Old bill prefix<input id="s_prefixOld" value="${esc(S.prefixOld || 'OLD-')}"></label>
    <label class="f">GST invoice prefix (blank = same)<input id="s_prefixInvGst" value="${esc(S.prefixInvGst || '')}"></label>
    <label class="f">Quotation prefix<input id="s_prefixQuo" value="${esc(S.prefixQuo)}"></label>
    <label class="f">Credit note prefix<input id="s_prefixCn" value="${esc(S.prefixCn)}"></label>
    <label class="check full"><input type="checkbox" id="s_inclusiveNote" ${S.inclusiveNote ? 'checked' : ''}> Print “Rates inclusive of all taxes” on non-GST bills</label>
    <label class="check full"><input type="checkbox" id="s_showGstinOnNonGst" ${S.showGstinOnNonGst ? 'checked' : ''}> Show my GSTIN even on non-GST bills</label>
    <label class="f">Default invoice terms<textarea id="s_terms">${esc(S.terms)}</textarea></label>
    <label class="f">Default quotation terms<textarea id="s_quoteTerms">${esc(S.quoteTerms)}</textarea></label>
  </div></div>
  <div class="card"><h3>Cloud sync between PC and phone (free)</h3>
    <p class="small muted" style="margin-top:0">The app always saves on this device and works without internet. To see the same data on your PC and Android phone, connect a free Supabase account. <a href="#" id="syncHelp">How to set up (10 minutes)</a></p>
    <div class="form">
      <label class="f full">Supabase project URL<input id="y_url" value="${esc(Y.url)}" placeholder="https://xxxx.supabase.co"></label>
      <label class="f full">Supabase anon (public) key<input id="y_key" value="${esc(Y.key)}"></label>
      <label class="f">Login email<input id="y_email" value="${esc(Y.email)}"></label>
      <label class="f">Login password<input type="password" id="y_password" value="${esc(Y.password)}"></label>
      <label class="check full"><input type="checkbox" id="y_auto" ${Y.auto ? 'checked' : ''}> Sync automatically whenever online</label>
    </div>
    <div class="btn-row" style="margin-top:10px"><button class="btn" id="ySync">Save &amp; sync now</button><span class="small muted" id="yStatus">${esc(syncState.msg)}</span></div>
  </div>
  <div class="card"><h3>Backup &amp; data</h3>
    <p class="small muted" style="margin-top:0">Download a backup file every week and keep it in Google Drive or WhatsApp to yourself. You can restore it on any device.</p>
    <div class="btn-row"><button class="btn" id="bExp">Download backup</button><label class="btn">Restore backup<input type="file" id="bImp" accept=".json,application/json" hidden></label><button class="btn" id="bDemo">Load sample data</button><button class="btn danger" id="bClear">Clear all data</button></div>
    <p class="small faint">Records: ${KINDS.map(k => `${live(k).length} ${k}`).join(' · ')}</p>
  </div>
  <div class="card"><h3>Install as an app</h3><p class="small muted" style="margin:0">Android (Chrome): open the menu ⋮ → “Add to Home screen / Install app”. PC (Chrome or Edge): click the install icon in the address bar. After installing, the app opens even without internet.</p></div>
  </div>`;
  const collect = () => {
    ['name', 'tagline', 'address', 'gstin', 'phone', 'email', 'state', 'upi', 'signatory', 'bank', 'defaultGst', 'prefixInv', 'prefixInvGst', 'prefixOld', 'prefixQuo', 'prefixCn', 'terms', 'quoteTerms'].forEach(k => S[k] = $('#s_' + k).value);
    S.inclusiveNote = $('#s_inclusiveNote').checked; S.showGstinOnNonGst = $('#s_showGstinOnNonGst').checked;
    const ny = { url: $('#y_url').value.trim().replace(/\/$/, ''), key: $('#y_key').value.trim(), email: $('#y_email').value.trim(), password: $('#y_password').value, auto: $('#y_auto').checked };
    if (ny.url !== Y.url || ny.email !== Y.email) { DB.meta.token = null; DB.meta.lastPull = 0; }
    S.sync = ny;
    saveSettings();
  };
  $('#sSave').onclick = () => { collect(); toast('Settings saved'); render(); };
  $('#s_logo').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(); const rd = new FileReader();
    rd.onload = () => { img.onload = () => { const c = document.createElement('canvas'); const sc = Math.min(1, 240 / Math.max(img.width, img.height)); c.width = img.width * sc; c.height = img.height * sc; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); collect(); S.logo = c.toDataURL('image/png'); saveSettings(); render(); }; img.src = rd.result; };
    rd.readAsDataURL(f);
  };
  if ($('#s_logo_rm')) $('#s_logo_rm').onclick = () => { collect(); S.logo = 'none'; saveSettings(); render(); };
  $('#ySync').onclick = async () => { collect(); await syncNow(true); render(); };
  $('#syncHelp').onclick = e => { e.preventDefault(); syncHelp(); };
  $('#bExp').onclick = () => {
    const data = JSON.stringify({ app: 'pasumai-billing', version: 1, exportedAt: new Date().toISOString(), settings: { ...DB.settings, sync: { ...DB.settings.sync, password: '' } }, ...Object.fromEntries(KINDS.map(k => [k, DB[k]])) }, null, 1);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = `pasumai-backup-${todayISO()}.json`; document.body.appendChild(a); a.click(); a.remove();
  };
  $('#bImp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      let d = JSON.parse(await f.text());
      const old = d.app !== 'pasumai-billing' && isOldBackup(d);
      if (old) d = convertOldBackup(d);
      if (d.app !== 'pasumai-billing') throw new Error('bad');
      const cnt = `${(d.customers || []).length} farmers, ${(d.products || []).length} items, ${(d.invoices || []).length} invoices, ${(d.quotations || []).length} quotations, ${(d.credits || []).length} credit notes, ${(d.payments || []).length} payments`;
      if (!(await confirmBox('Restore backup', (old ? 'Backup from your previous billing app found.<br>' : `Backup from ${esc(d.exportedAt || '')}.<br>`) + `<b>${cnt}</b><br><br>These will be merged with the data on this device. Bill numbers, stock and balances are kept as they are.`, 'Merge data'))) return;
      mergeIn(d, old);
      KINDS.forEach(k => (d[k] || []).forEach(r => DB.meta.dirty[k + ':' + r.id] = 1));
      persist(); toast('Backup restored'); render();
    } catch (err) { toast('This is not a valid backup file'); }
  };
  $('#bDemo').onclick = loadDemo;
  $('#bClear').onclick = async () => {
    if (!(await confirmBox('Clear all data', 'This removes all farmers, items, bills and payments from this device. Download a backup first. Cloud data is not deleted.', 'Clear everything'))) return;
    KINDS.forEach(k => DB[k] = []); DB.meta.dirty = {}; DB.meta.lastPull = 0; persist(); toast('All data cleared'); go('dashboard');
  };
};
function mergeIn(d, forceSettings) {
  KINDS.forEach(k => (d[k] || []).forEach(r => {
    const i = DB[k].findIndex(x => x.id === r.id);
    if (i < 0) DB[k].push(r); else if ((DB[k][i].updatedAt || 0) < (r.updatedAt || 0)) DB[k][i] = r;
  }));
  if (d.settings && (forceSettings || (d.settings.updatedAt || 0) > (DB.settings.updatedAt || 0))) { const keep = DB.settings.sync; DB.settings = { ...DEFAULT_SETTINGS, ...DB.settings, ...d.settings, sync: keep }; if (forceSettings) saveSettings(); }
}
// ----- import from the previous billing app's backup format -----
const isOldBackup = d => d && Array.isArray(d.docs) && Array.isArray(d.products) && Array.isArray(d.customers);
function convertOldBackup(src) {
  const t = now();
  const out = { app: 'pasumai-billing', version: 1, exportedAt: new Date().toISOString(), customers: [], products: [], quotations: [], invoices: [], credits: [], payments: [], stock: [] };
  const S = src.settings || {};
  out.settings = { updatedAt: t };
  [['bizName', 'name'], ['tagline', 'tagline'], ['gstin', 'gstin'], ['phone', 'phone'], ['upi', 'upi'], ['bank', 'bank'], ['signName', 'signatory'], ['terms', 'terms']].forEach(([a, b]) => { if (S[a]) out.settings[b] = S[a]; });
  if (S.address) out.settings.address = S.address.replace(/, (Theni District)/, ',\n$1');
  if (src.ui && typeof src.ui.gst === 'boolean') out.settings.defaultGst = src.ui.gst ? 'show' : 'hide';
  // numbering series used by the old app
  const docs = src.docs || [];
  const series = type => { const sk = docs.filter(x => x.type === type && x.sk && String(x.no).startsWith(x.sk + '/')).map(x => x.sk); return sk.length ? sk[sk.length - 1] + '/' : null; };
  const bos = docs.find(x => x.type === 'invoice' && !x.gst && String(x.no).startsWith((x.sk || '#') + '/'));
  const gstInv = docs.find(x => x.type === 'invoice' && x.gst && String(x.no).startsWith((x.sk || '#') + '/'));
  if (bos) out.settings.prefixInv = bos.sk + '/';
  const gsk = gstInv ? gstInv.sk : (docs.find(x => x.type === 'invoice' && x.gst) || {}).sk;
  if (gsk) out.settings.prefixInvGst = gsk + '/';
  if (series('credit')) out.settings.prefixCn = series('credit');
  if (docs.some(x => x.type === 'quote' && /^QT-/.test(x.no))) out.settings.prefixQuo = 'QT-';
  (src.customers || []).forEach(c => out.customers.push({ id: c.id, name: c.name || 'Farmer', phone: c.mobile || '', village: c.village || '', address: c.address || '', gstin: c.gstin || '', state: 'Tamil Nadu', opening: 0, updatedAt: t }));
  const custIds = new Set(out.customers.map(c => c.id));
  const conv = x => {
    if (!custIds.has(x.cid) && x.cust) { out.customers.push({ id: x.cid, name: x.cust.name, phone: x.cust.mobile || '', village: x.cust.village || '', gstin: x.cust.gstin || '', state: 'Tamil Nadu', opening: 0, updatedAt: t }); custIds.add(x.cid); }
    const items = (x.items || []).map(i => ({ name: i.name, productId: i.pid || '', qty: num(i.qty), rate: num(i.rate), disc: num(i.disc), dt: i.dt === '%' ? '%' : '₹', gst: num(i.gst ?? 5), unit: i.unit || '', hsn: i.hsn || '' }));
    if (num(x.freight)) items.push({ name: 'Freight / Transport charges', productId: '', qty: 1, rate: num(x.freight), disc: 0, dt: '₹', gst: 5, unit: '', hsn: '' });
    if (num(x.install)) items.push({ name: 'Installation charges', productId: '', qty: 1, rate: num(x.install), disc: 0, dt: '₹', gst: 5, unit: '', hsn: '' });
    const gross = items.reduce((s, i) => s + lineAmt(i), 0);
    const od = x.od || {}; const discount = od.t === '%' ? gross * num(od.v) / 100 : num(od.v);
    const doc = { id: x.id, number: String(x.no || ''), date: x.date, customerId: x.cid, items, discount: r2(discount), showGst: !!x.gst, igst: !!x.igst, notes: x.notes || '', terms: '', createdAt: x.created || t, updatedAt: t };
    return doc;
  };
  docs.forEach(x => {
    const doc = conv(x);
    if (x.type === 'invoice') { doc.dueDate = x.valid || ''; doc.terms = S.terms || ''; if (x.fromQuote) doc.fromQuote = x.fromQuote; out.invoices.push(doc); }
    else if (x.type === 'quote') { doc.validTill = x.valid || ''; if (x.status === 'converted' && x.convertedTo) { doc.convertedTo = x.convertedTo; const tgt = docs.find(y => y.id === x.convertedTo); doc.convertedNumber = tgt ? String(tgt.no) : ''; } out.quotations.push(doc); }
    else if (x.type === 'credit') { doc.invoiceId = x.refId || ''; doc.reason = x.notes || ''; doc.notes = ''; doc.restock = (src.stockLog || []).some(s => s.type === 'return' && s.ref === x.id); out.credits.push(doc); }
  });
  (src.payments || []).forEach(p => {
    const al = (p.alloc || []).filter(a => num(a.amt) > 0);
    const base = { customerId: p.cid, date: p.date, mode: p.mode || 'Cash', note: (p.note || '').replace(/^Imported from Invoiceeo\s*/, '').trim(), updatedAt: t };
    if (!al.length) out.payments.push({ id: p.id, ...base, invoiceId: '', amount: num(p.amt) });
    else { al.forEach((a, k) => out.payments.push({ id: al.length > 1 ? p.id + '_' + k : p.id, ...base, invoiceId: a.docId, amount: num(a.amt) })); const rest = num(p.amt) - al.reduce((s, a) => s + num(a.amt), 0); if (rest > 0.009) out.payments.push({ id: p.id + '_r', ...base, invoiceId: '', amount: r2(rest) }); }
  });
  // stock: keep purchases and manual corrections as history; opening is set so current stock matches exactly
  (src.stockLog || []).filter(s => s.type === 'purchase' || s.type === 'adjust').forEach(s => out.stock.push({ id: s.id, productId: s.pid, qty: num(s.qty), date: s.date, type: s.type === 'purchase' ? 'in' : (num(s.qty) < 0 ? 'out' : 'in'), note: s.note || '', updatedAt: t }));
  (src.products || []).forEach(p => {
    let moves = 0, sold = 0, ret = 0;
    out.stock.forEach(m => { if (m.productId === p.id) moves += m.qty; });
    out.invoices.forEach(i => i.items.forEach(it => { if (it.productId === p.id) sold += it.qty; }));
    out.credits.forEach(c => { if (c.restock) c.items.forEach(it => { if (it.productId === p.id) ret += it.qty; }); });
    out.products.push({ id: p.id, name: p.name, category: p.cat || 'Other', unit: p.unit || 'Nos', hsn: p.hsn || '', gst: num(p.gst ?? 5), buy: num(p.cost), rate: num(p.price), opening: r2(num(p.stock) - moves + sold - ret), min: num(p.low), track: true, updatedAt: t });
  });
  return out;
}
function syncHelp() {
  modal('Set up free cloud sync', `<ol style="padding-left:18px;margin:0;line-height:1.6">
  <li>Go to <b>supabase.com</b> and sign up free with your Google account.</li>
  <li>Create a new project (any name, region: Mumbai). Wait 2 minutes.</li>
  <li>Open <b>SQL Editor</b>, paste the code below and press <b>Run</b>.</li>
  <li>Open <b>Authentication → Users → Add user</b>. Enter your email and a password, tick “Auto confirm”.</li>
  <li>Open <b>Project Settings → API</b>. Copy the <b>Project URL</b> and the <b>anon public key</b> into this app.</li>
  <li>Enter the same email and password here, then press “Save &amp; sync now”. Do the same on your phone and PC.</li></ol>
  <textarea readonly style="margin-top:12px;font-family:monospace;font-size:12px;min-height:150px" onclick="this.select()">create table if not exists pat_records (
  id text primary key,
  kind text not null,
  data jsonb not null,
  updated_at bigint not null
);
create index if not exists pat_records_upd on pat_records(updated_at);
alter table pat_records enable row level security;
create policy "owner only" on pat_records for all
  to authenticated using (true) with check (true);</textarea>
  <p class="small muted">The free plan is enough for many years of bills. Only users you add in step 4 can read your data. Supabase pauses free projects after 7 days of no use; just open the app weekly, or press “Restore project” in Supabase.</p>`, [{ label: 'Close', value: true }]);
}

// ---------- cloud sync (Supabase REST, no library) ----------
const syncState = { busy: false, msg: '', last: 0 };
let syncTimer;
function syncConfigured() { const y = DB.settings.sync; return y.url && y.key && y.email && y.password; }
function scheduleSync() { if (!syncConfigured() || !DB.settings.sync.auto) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(false), 2500); }
async function sbAuth() {
  const y = DB.settings.sync;
  if (DB.meta.token && DB.meta.tokenExp > now() + 60000) return DB.meta.token;
  const r = await fetch(`${y.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: y.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: y.email, password: y.password }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.msg || 'Login failed');
  DB.meta.token = j.access_token; DB.meta.tokenExp = now() + (j.expires_in || 3600) * 1000;
  return j.access_token;
}
async function syncNow(manual) {
  if (!syncConfigured()) { if (manual) toast('Enter Supabase details first'); return; }
  if (!navigator.onLine) { syncState.msg = 'Offline — changes will sync when internet is back.'; renderSyncBox(); return; }
  if (syncState.busy) return;
  syncState.busy = true; syncState.msg = 'Syncing…'; renderSyncBox();
  try {
    const y = DB.settings.sync, tok = await sbAuth();
    const H = { apikey: y.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
    // pull
    const since = DB.meta.lastPull || 0; let maxSeen = since, pulled = 0, offset = 0;
    while (true) {
      const r = await fetch(`${y.url}/rest/v1/pat_records?select=id,kind,data,updated_at&updated_at=gt.${since}&order=updated_at.asc&limit=1000&offset=${offset}`, { headers: H });
      if (!r.ok) throw new Error('Read failed (' + r.status + '). Did you run the setup SQL?');
      const rows = await r.json();
      rows.forEach(row => {
        maxSeen = Math.max(maxSeen, row.updated_at);
        const key = row.id; const [kind, id] = [row.kind, key.slice(row.kind.length + 1)];
        if (kind === 'settings') { if ((row.data.updatedAt || 0) > (DB.settings.updatedAt || 0)) { const keep = DB.settings.sync; DB.settings = { ...DEFAULT_SETTINGS, ...row.data, sync: keep }; delete DB.meta.dirty['settings:settings']; } return; }
        if (!DB[kind]) return;
        const i = DB[kind].findIndex(x => x.id === id);
        if (i < 0) DB[kind].push(row.data);
        else if ((DB[kind][i].updatedAt || 0) <= (row.data.updatedAt || 0)) { DB[kind][i] = row.data; delete DB.meta.dirty[key]; }
        pulled++;
      });
      if (rows.length < 1000) break; offset += 1000;
    }
    // push
    const keys = Object.keys(DB.meta.dirty);
    const payload = keys.map(k => {
      const [kind, ...rest] = k.split(':'); const id = rest.join(':');
      if (kind === 'settings') { const s = { ...DB.settings, sync: { url: '', key: '', email: '', password: '', auto: true } }; return { id: k, kind, data: s, updated_at: now() }; }
      const rec = DB[kind]?.find(x => x.id === id); if (!rec) return null;
      return { id: k, kind, data: rec, updated_at: now() };
    }).filter(Boolean);
    for (let i = 0; i < payload.length; i += 500) {
      const r = await fetch(`${y.url}/rest/v1/pat_records?on_conflict=id`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(payload.slice(i, i + 500)) });
      if (!r.ok) { const t = await r.text(); throw new Error('Upload failed: ' + t.slice(0, 120)); }
    }
    keys.forEach(k => delete DB.meta.dirty[k]);
    DB.meta.lastPull = Math.max(maxSeen, 0);
    syncState.last = now(); syncState.msg = `Synced ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · ↑${payload.length} ↓${pulled}`;
    try { if (idb.db) await idb.set('db', DB); } catch (e) { }
    if (manual) toast('Sync complete');
    if (pulled && route.view !== 'editor') render();
  } catch (e) {
    syncState.msg = 'Sync error: ' + e.message;
    if (manual) toast(syncState.msg);
  } finally { syncState.busy = false; renderSyncBox(); const s = $('#yStatus'); if (s) s.textContent = syncState.msg; }
}
function renderSyncBox() {
  const box = $('#syncBox'); if (!box) return;
  const pending = Object.keys(DB.meta.dirty || {}).length;
  if (!syncConfigured()) { box.innerHTML = `Saved on this device${storageOK ? '' : ' (temporary)'}<br><span style="opacity:.75">Cloud sync: off</span>`; return; }
  box.innerHTML = `${navigator.onLine ? 'Online' : 'Offline'} · ${pending ? pending + ' change(s) waiting' : 'All synced'}<br><span style="opacity:.75">${esc(syncState.msg)}</span><button id="sbSync">Sync now</button>`;
  $('#sbSync').onclick = () => syncNow(true);
}
function netStatus() { $('#netDot').classList.toggle('off', !navigator.onLine); $('#netDot').title = navigator.onLine ? 'Online' : 'Offline – working on device'; renderSyncBox(); }

// ---------- demo data ----------
function loadDemo() {
  const P = [
    ['Rivulis 16mm Inline Drip Lateral 40cm (400m roll)', 'Drip lateral / Inline', 'Roll', 3150, 2600, '39173990', 40, 5],
    ['Rivulis 16mm Plain Lateral (per mtr)', 'Drip lateral / Inline', 'Mtr', 9.5, 7.2, '39173990', 4000, 500],
    ['Rivulis Online Dripper 8 LPH', 'Online dripper', 'Nos', 4.2, 3.1, '84248200', 5000, 1000],
    ['Screen Filter 2" 25 m³/hr', 'Filter', 'Nos', 2950, 2350, '84212190', 6, 2],
    ['Disc Filter 2"', 'Filter', 'Nos', 4800, 3900, '84212190', 3, 2],
    ['Venturi Injector 1"', 'Venturi / Fertigation', 'Nos', 1250, 950, '84248200', 8, 2],
    ['PVC Pipe 63mm 4kg (6m)', 'Mainline / PVC pipe', 'Nos', 690, 560, '39172390', 60, 10],
    ['16mm Start Connector with Grommet', 'Fittings & accessories', 'Nos', 6, 4, '39174000', 900, 200],
    ['16mm End Cap', 'Fittings & accessories', 'Nos', 3, 2, '39174000', 800, 200],
    ['Ball Valve 63mm', 'Valves', 'Nos', 420, 330, '84818090', 15, 5],
  ];
  const pids = P.map(p => upsert('products', { id: uid(), name: p[0], category: p[1], unit: p[2], rate: p[3], buy: p[4], hsn: p[5], opening: p[6], min: p[7], gst: 5, track: true }).id);
  const C = [['Murugan K', '9876500001', 'Bodi', 'Banana, 3 acres'], ['Selvi R', '9876500002', 'Cumbum', 'Grapes, 2 acres'], ['Pandian S', '9876500003', 'Chinnamanur', 'Coconut, 5 acres'], ['Lakshmi M', '9876500004', 'Thevaram', 'Vegetables, 1 acre']];
  const cids = C.map(c => upsert('customers', { id: uid(), name: c[0], phone: c[1], village: c[2], crop: c[3], state: 'Tamil Nadu', opening: 0 }).id);
  const it = (i, q) => { const p = byId('products', pids[i]); return { name: p.name, productId: p.id, qty: q, rate: p.rate, disc: 0, gst: 5, unit: p.unit, hsn: p.hsn }; };
  const d1 = addDays(todayISO(), -12), d2 = addDays(todayISO(), -5), d3 = addDays(todayISO(), -1);
  const i1 = upsert('invoices', { id: uid(), number: nextNumber('invoices'), date: d1, customerId: cids[0], items: [it(0, 4), it(3, 1), it(7, 120), it(8, 120)], discount: 200, showGst: false, notes: '', terms: DB.settings.terms });
  upsert('payments', { id: uid(), customerId: cids[0], invoiceId: i1.id, amount: 10000, date: d1, mode: 'Cash', note: '' });
  const i2 = upsert('invoices', { id: uid(), number: nextNumber('invoices'), date: d2, customerId: cids[2], items: [it(1, 1500), it(2, 1500), it(6, 20), it(9, 2)], discount: 0, showGst: true, notes: '', terms: DB.settings.terms });
  upsert('payments', { id: uid(), customerId: cids[2], invoiceId: i2.id, amount: docTotal(i2), date: d3, mode: 'UPI', note: '' });
  upsert('invoices', { id: uid(), number: nextNumber('invoices'), date: d3, customerId: cids[3], items: [it(1, 400), it(5, 1), it(7, 40)], discount: 0, showGst: false, notes: '', terms: DB.settings.terms });
  upsert('quotations', { id: uid(), number: nextNumber('quotations'), date: d3, validTill: addDays(d3, 15), customerId: cids[1], items: [it(0, 6), it(4, 1), it(5, 1), it(6, 30)], discount: 500, showGst: false, notes: 'Grapes, 2 acres – full drip system', terms: DB.settings.quoteTerms });
  toast('Sample data loaded'); go('dashboard');
}

// ---------- boot ----------
(async function boot() {
  await loadDB();
  try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); } catch (e) { if (!idb.db) storageOK = false; }
  if (!idb.db) { try { localStorage.getItem('x'); } catch (e) { storageOK = false; } }
  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
  document.addEventListener('click', e => { const sb = $('#sidebar'); if (sb.classList.contains('open') && !sb.contains(e.target) && !e.target.closest('#menuBtn') && !e.target.closest('.bottom-nav')) sb.classList.remove('open'); });
  window.addEventListener('online', () => { netStatus(); syncNow(false); });
  window.addEventListener('offline', netStatus);
  netStatus();
  render();
  if (syncConfigured()) syncNow(false);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { } }
})();
