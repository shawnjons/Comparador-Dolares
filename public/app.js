// Opciones de actualización automática, en segundos (0 = no actualizar)
const OPT = {
  rates: [[0, 'No actualizar'], [600, '10 minutos'], [300, '5 minutos'], [120, '2 minutos'], [60, '1 minuto']],
  p2p: [[0, 'No actualizar'], [60, '1 minuto'], [30, '30 segundos'], [10, '10 segundos'], [5, '5 segundos']]
};
const $ = s => document.querySelector(s);
const money = n => n == null ? '—' : '$' + n.toLocaleString('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const S = {sub: {buy: 'oficial', sell: 'oficial'}, hidden: new Set(LS.get('hidden', [])), exOff: new Set(LS.get('exOff', [])), ver: !!LS.get('ver', false),
  rates: null, p2p: {buy: null, sell: null}, at: {}, err: {}, busy: {}, sig: '', gen: 0, fw: LS.get('fw', null), amt: LS.get('amt', null) || {kind: 'usd', v: LS.get('usd', 1000) || 1000}, fee: LS.get('fee', {w: 0.5, p: 0.07}), sel: {buy: null, sell: null, buyp: null}, lastArs: null,
  ev: {rates: LS.get('evRates', 300), p2p: LS.get('evP2P', 30)}};
const fav = d => `https://www.google.com/s2/favicons?domain=${d}&sz=64`;
const EX = [{id: 'binance', name: 'Binance', logo: fav('binance.com')}, {id: 'okx', name: 'OKX', logo: fav('okx.com')}, {id: 'bybit', name: 'Bybit', logo: fav('bybit.com')}];
const EXM = Object.fromEntries(EX.map(e => [e.id, e]));
const icon = (src, name) => src
  ? `<img class="ico" src="${esc(src)}" alt="" data-n="${esc(name)}" loading="lazy" referrerpolicy="no-referrer">`
  : `<span class="ico ph">${esc(String(name || '?')[0])}</span>`;
// si un logo no carga, se reemplaza por la inicial
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName === 'IMG' && t.classList.contains('ico')) { const s = document.createElement('span'); s.className = 'ico ph'; s.textContent = (t.dataset.n || '?')[0]; t.replaceWith(s); }
}, true);
const VB = '<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="Comerciante verificado"><title>Comerciante verificado</title><circle cx="12" cy="12" r="11" fill="#f0b90b"/><path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="#1a1a1a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fl = n => n == null ? '—' : '$' + n.toLocaleString('es-AR', {maximumFractionDigits: 0});
// Medios de pago: se busca el logo por nombre; si no se reconoce, se muestra un ícono genérico de banco
const BANK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/></svg>';
const PAY = [[/mercado ?pago/i, 'mercadopago.com.ar'], [/ual[aá]/i, 'uala.com.ar'], [/lemon/i, 'lemoncash.io'], [/belo/i, 'belo.app'],
  [/brubank/i, 'brubank.com'], [/galicia/i, 'bancogalicia.com.ar'], [/naranja/i, 'naranjax.com'], [/personal ?pay/i, 'personalpay.com.ar'],
  [/santander/i, 'santander.com.ar'], [/bbva|franc[eé]s/i, 'bbva.com.ar'], [/macro/i, 'macro.com.ar'], [/naci[oó]n|\bbna\b/i, 'bna.com.ar'],
  [/provincia/i, 'bancoprovincia.com.ar'], [/ciudad/i, 'bancociudad.com.ar'], [/icbc/i, 'icbc.com.ar'], [/hsbc/i, 'hsbc.com.ar'],
  [/prex/i, 'prexcard.com'], [/fiwind/i, 'fiwind.io'], [/cocos/i, 'cocos.capital'], [/astropay/i, 'astropay.com'], [/reba/i, 'reba.com.ar'],
  [/paypal/i, 'paypal.com'], [/wise/i, 'wise.com'], [/skrill/i, 'skrill.com'], [/payoneer/i, 'payoneer.com'], [/takenos/i, 'takenos.com'],
  [/supervielle/i, 'supervielle.com.ar'], [/hipotecario/i, 'hipotecario.com.ar'], [/credicoop/i, 'bancocredicoop.coop'], [/patagonia/i, 'bancopatagonia.com.ar']];
const payIcon = n => { const d = PAY.find(([r]) => r.test(n));
  return d ? `<img class="pi" src="${fav(d[1])}" alt="" title="${esc(n)}" loading="lazy" referrerpolicy="no-referrer">` : `<span class="pi ph" title="${esc(n)}">${BANK}</span>`; };
const payRow = list => { const u = [...new Set(list)]; if (!u.length) return '';
  return `<div class="pay">${u.slice(0, 6).map(payIcon).join('')}${u.length > 6 ? `<span class="more">+${u.length - 6}</span>` : ''}</div>`; };
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName === 'IMG' && t.classList.contains('pi')) { const x = document.createElement('span'); x.className = 'pi ph'; x.title = t.title; x.innerHTML = BANK; t.replaceWith(x); }
}, true);
const sysDark = matchMedia('(prefers-color-scheme: dark)').matches;
const isDark = () => sysDark || document.documentElement.dataset.theme === 'retro';
const TIER = {bronze: ['#b87333', 'Bronce'], silver: ['#aab4be', 'Plata'], gold: ['#f0b90b', 'Oro']};
const tierSvg = t => `<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="Comerciante ${TIER[t][1]}"><title>Comerciante nivel ${TIER[t][1]}</title><circle cx="12" cy="12" r="11" fill="${TIER[t][0]}"/><path d="M12 5.5l1.9 4.2 4.6.5-3.4 3.1 1 4.5-4.1-2.3-4.1 2.3 1-4.5-3.4-3.1 4.6-.5z" fill="#fff" fill-opacity=".92"/></svg>`;
// Verificado con nivel/insignia: solo la insignia. Verificado sin nivel: el tilde amarillo. No verificado: nada.
const badgeHtml = a => a.badges?.length
  ? a.badges.slice(0, 2).map(b => `<img class="bdg" src="${esc((isDark() && b.urlDark) || b.url)}" alt="" title="${esc(b.title || 'Comerciante verificado')}" loading="lazy" referrerpolicy="no-referrer">`).join('')
  : a.tier && TIER[a.tier] ? tierSvg(a.tier) : (a.verified ? VB : '');
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName === 'IMG' && t.classList.contains('bdg')) { const x = document.createElement('span'); x.innerHTML = VB; t.replaceWith(x.firstChild); }
}, true);
const wants = src => S.sub.buy === src || S.sub.sell === src;

function ago(t) {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  return s < 60 ? `hace ${s} s` : s < 3600 ? `hace ${Math.round(s / 60)} min` : `hace ${Math.round(s / 3600)} h`;
}
const manualAgo = t => { const x = Date.parse(t); return isNaN(x) ? '' : ago(x); };
const selKey = c => c === 'buy' && S.sub.buy === 'p2p' ? 'buyp' : c; // qué selección usa cada columna
const msg = t => `<div class="msg">${t}</div>`;
const fmtN = n => n.toLocaleString('es-AR', {maximumFractionDigits: 2});

function renderCol(c) {
  const box = $('#b-' + c);
  if (S.sub[c] === 'oficial') {
    const d = S.rates;
    if (!d) return box.innerHTML = msg(S.err.rates ? 'No se pudo cargar: ' + esc(S.err.rates) : 'Cargando…');
    const list = d.providers.filter(p => !S.hidden.has(p.id));
    const by = (a, b) => c === 'buy' ? a.buy - b.buy : b.sell - a.sell;
    const priced = list.filter(p => p[c] != null);
    const rows = priced.filter(p => !p.stale).sort(by).concat(priced.filter(p => p.stale).sort(by)); // los desactualizados van al final
    const all = rows.concat(list.filter(p => p[c] == null));
    if (!all.length) return box.innerHTML = msg('No hay proveedores seleccionados. Elegí alguno en Filtros.');
    box.innerHTML = `<table><thead><tr><th class="ic"></th><th>Proveedor</th><th class="n">${c === 'buy' ? 'Comprás a' : 'Vendés a'}</th></tr></thead><tbody>` +
      all.map((p, i) => { const pk = c === 'buy' && p.buy != null;
      return `<tr class="${i === 0 && p[c] != null && !p.stale ? 'best' : ''}${pk ? ' pick' : ''}${pk && S.sel.buy === p.id ? ' sel' : ''}"${pk ? ` data-k="${esc(p.id)}" tabindex="0" title="Usar en Arbitraje"` : ''}>
        <td class="ic">${icon(p.logo, p.name)}</td><td>${esc(p.name)}${p.h24 ? '<span class="chip">24/7</span>' : ''}${p.manual ? '<span class="chip">Carga manual</span>' : ''}${p.stale ? '<span class="chip">Desactualizado</span>' : ''}
          ${p.manual ? `<div class="sub">${p.updatedAt ? 'Cargado ' + manualAgo(p.updatedAt) : 'Sin cotización cargada'}</div>` : ''}${p.conditions ? `<div class="sub">${esc(p.conditions)}</div>` : ''}${p.stale && p.updatedAt ? `<div class="sub">Último dato ${manualAgo(p.updatedAt)}</div>` : ''}</td>
        <td class="n price">${money(p[c])}</td></tr>`; }).join('') + '</tbody></table>';
  } else {
    const d = S.p2p[c];
    if (!d) return box.innerHTML = msg(S.err[c] ? 'No se pudo cargar: ' + esc(S.err[c]) : 'Cargando…');
    if (d.none) return box.innerHTML = msg('No hay exchanges seleccionados. Elegí alguno en Filtros.');
    const errs = Object.entries(d.errors || {}).map(([k, v]) => `${EXM[k]?.name || k} (${v})`);
    const warn = errs.length ? `<div class="warn">No se pudo leer: ${esc(errs.join(' · '))}</div>` : '';
    if (!d.ads.length) return box.innerHTML = warn + msg('Sin anuncios con estos filtros.');
    const first = d.ads.findIndex(a => !a.noQuota); // el mejor precio es el primero que sí tiene cupo
    box.innerHTML = warn + `<table><thead><tr><th class="ic"></th><th>Anunciante</th><th class="n">Precio</th><th class="n">Disponible · límites</th></tr></thead><tbody>` +
      d.ads.map((a, i) => { const nq = !!a.noQuota, pk = !nq, k = a.ex + '|' + a.nick;
      return `<tr class="${i === first ? 'best' : ''}${nq ? ' nq' : ''}${pk ? ' pick' : ''}${pk && S.sel[selKey(c)] === k ? ' sel' : ''}"${pk ? ` data-k="${esc(k)}" tabindex="0" title="Usar en Arbitraje"` : ''}${nq ? ' title="Sin cupo ahora: el anunciante no tiene USDT disponibles para operar dentro de sus límites"' : ''}>
        <td class="ic">${icon(EXM[a.ex]?.logo, EXM[a.ex]?.name)}</td>
        <td>${esc(a.nick)}${badgeHtml(a)}${nq ? '<span class="chip">Sin cupo</span>' : ''}
          <div class="sub">${[a.orders != null ? a.orders + ' órdenes/mes' : '', a.rate != null ? a.rate.toFixed(0) + '%' : ''].filter(Boolean).join(' · ')}</div></td>
        <td class="n price">${money(a.price)}</td>
        <td class="n">${a.available != null ? fmtN(a.available) + ' USDT' : '—'}<div class="sub nw">Mín ${fl(a.min)}</div><div class="sub nw">Máx ${fl(a.max)}</div>${payRow(a.methods)}</td></tr>`; }).join('') + '</tbody></table>';
  }
}
const renderAll = () => { renderCol('buy'); renderCol('sell'); renderArb(); };
if (S.fw?.v && S.fw.v < 10) S.fw.v *= 1000; // versiones anteriores guardaban la tasa por 1 USD (0,9416): ahora es por 1.000 USD
const fmt2 = n => n.toLocaleString('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
// Acepta 941.62, 941,62 y también 850.000 / 1.234,56 (el punto como separador de miles)
const pn = v => { const t = String(v).trim(); return parseFloat(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')); };
const rate4 = n => n.toLocaleString('es-AR', {minimumFractionDigits: 4, maximumFractionDigits: 4});
const plain = n => n == null || !Number.isFinite(n) ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
const setV = (id, t) => { const el = $('#' + id); if (el !== document.activeElement) el.value = t; }; // no pisa lo que se está escribiendo
const put = (id, h) => { $('#' + id).innerHTML = h; };
const sg = x => x >= 0 ? '+' : '−';
function renderArb() {
  const provs = (S.rates?.providers || []).filter(p => !S.hidden.has(p.id) && p.buy != null);
  const ads = (S.p2p.sell?.ads || []).filter(a => !a.noQuota); // los anuncios sin cupo no se usan en el arbitraje
  const bestB = provs.filter(p => !p.stale).sort((a, b) => a.buy - b.buy)[0];
  const bestS = ads[0]; // la lista de venta está ordenada: el primero es el precio más alto
  const selB = S.sel.buy && provs.find(p => p.id === S.sel.buy), selS = S.sel.sell && ads.find(a => a.ex + '|' + a.nick === S.sel.sell);
  // Compra: dólar oficial o, si la columna Compra está en USDT P2P, un anuncio P2P (el más barato con cupo si no se elige otro)
  const p2pMode = S.sub.buy === 'p2p';
  const buyAds = (S.p2p.buy?.ads || []).filter(a => !a.noQuota);
  const selBA = S.sel.buyp && buyAds.find(a => a.ex + '|' + a.nick === S.sel.buyp);
  const ba = selBA || buyAds[0], bo = selB || bestB;
  const buy = p2pMode ? (ba ? {price: ba.price, name: `${ba.nick} · ${EXM[ba.ex]?.name || ba.ex}`} : null)
                      : (bo ? {price: bo.buy, name: bo.name, stale: bo.stale} : null);
  const selBuy = p2pMode ? !!selBA : !!selB, top = selS || bestS;
  const lost = ((p2pMode ? S.sel.buyp && !selBA : S.sel.buy && !selB) && 'compra') || (S.sel.sell && !selS && 'venta');
  // Patas: oficial → pagás el dólar oficial y cobrás el anuncio de Venta. P2P (publicando tus avisos) → pagás al precio de la pestaña Venta
  // (tu aviso de compra) y cobrás al de la pestaña Compra (tu aviso de venta): el cálculo va al revés
  const topL = top ? {price: top.price, name: `${top.nick} · ${EXM[top.ex]?.name || top.ex}`} : null;
  const inLeg = p2pMode ? topL : buy, outLeg = p2pMode ? buy : topL;
  const inSel = p2pMode ? !!selS : selBuy, outSel = p2pMode ? selBuy : !!selS;
  const fW = S.fee.w || 0, fP = S.fee.p || 0;
  const auto = S.rates?.fiwind?.rate ? S.rates.fiwind.rate * 1000 : null, manual = S.fw?.v || null, p1k = manual || auto;

  // Compra / venta elegidas
  put('c-buylbl', p2pMode ? 'Compra ARS/USDT <span class="sub">(pestaña Venta)</span>' : 'Compra ARS/USD');
  put('c-selllbl', p2pMode ? 'Venta ARS/USDT <span class="sub">(pestaña Compra)</span>' : 'Venta ARS/USDT');
  put('usd-lbl', p2pMode ? 'Total USDT' : 'Total USD');
  $('#usd').setAttribute('aria-label', p2pMode ? 'Total en USDT' : 'Total en dólares');
  document.querySelectorAll('#calc .r-off').forEach(r => r.hidden = p2pMode); // en P2P no hay conversión a USDT ni fee de retiro
  put('c-tagb', inLeg ? (inSel ? 'elegido' : 'mejor precio') : ''); put('c-buy', inLeg ? money(inLeg.price) : '—');
  put('c-buyname', inLeg ? esc(inLeg.name) + (inLeg.stale ? ' <span class="chip">Desactualizado</span>' : '') : '');
  put('c-tags', outLeg ? (outSel ? 'elegido' : 'mejor precio') : ''); put('c-sell', outLeg ? money(outLeg.price) : '—');
  put('c-sellname', outLeg ? esc(outLeg.name) : '');
  put('c-spread', inLeg && outLeg ? `${sg(outLeg.price / inLeg.price - 1)}${fmt2(Math.abs(outLeg.price / inLeg.price - 1) * 100)}%` : '');

  // Total ARS <-> Total USD: el que se escribe a mano manda, el otro se calcula con el precio elegido
  const A = S.amt; let usd = null, ars = null;
  if (A.kind === 'ars') { ars = A.v; usd = inLeg && A.v ? A.v / inLeg.price : null; } else { usd = A.v; ars = inLeg && A.v ? A.v * inLeg.price : null; } // usd = USD, o USDT en modo P2P
  if (ars > 0) S.lastArs = ars;
  setV('usd', plain(usd)); setV('ars', plain(ars));

  // Conversión a USDT (por 1.000 USD): automática (gris) o manual
  const fwEl = $('#fw'); fwEl.classList.toggle('auto', !manual);
  setV('fw', plain(p1k));
  put('fw-tag', manual ? '<button type="button" id="fw-auto" title="Volver a la tasa automática">↺ auto</button>' : (auto ? 'aut.' : 'sin dato'));
  put('c-ratio', p1k ? (1000 / p1k).toLocaleString('es-AR', {minimumFractionDigits: 4, maximumFractionDigits: 4}) : '');
  setV('fee-w', plain(S.fee.w)); setV('fee-p', plain(S.fee.p));
  const fa = S.rates?.fiwind?.at ? Date.parse(S.rates.fiwind.at) : null, mt = S.fw?.at;
  const sh = t => ago(t).replace('hace ', '').replace(' ', ''); // "39min", "2h"
  const note = manual ? (mt && Date.now() - mt > 600000 ? `cargada: ${sh(mt)}. Chequear tasa` : '')
    : (fa && Date.now() - fa > 1800000 ? `ult. act: ${sh(fa)}. Chequear tasa` : '');
  put('fw-note', esc(note)); $('#fw-note').hidden = !note;

  // Resultado
  // Oficial: USD → USDT (conversión) − fee retiro − fee P2P · P2P: ya se compran USDT directo, solo queda el fee P2P
  const ok = inLeg && outLeg && usd > 0 && (p2pMode || p1k);
  const usdt = ok ? (p2pMode ? usd : usd * p1k / 1000) : null, net = ok ? usdt - (p2pMode ? 0 : fW) - fP : null;
  const sale = ok ? net * outLeg.price : null, cost = ok ? usd * inLeg.price : null, gain = ok ? sale - cost : null;
  put('c-fee', ok && !p2pMode ? fmt2((1 - p1k / 1000) * 100) + '%' : '—');
  put('c-usdt', ok ? fmt2(usdt) : '—'); put('c-net', ok ? fmt2(net) : '—');
  put('c-sale', ok ? money(sale) : '—');
  put('c-gain', ok ? `<span class="${gain >= 0 ? 'pos' : 'neg'}">${sg(gain)}${money(Math.abs(gain))}</span>` : '—');
  put('c-pct', ok ? `<span class="${gain >= 0 ? 'pos' : 'neg'}">${sg(gain)}${fmt2(Math.abs(gain / cost) * 100)}%</span>` : '');

  const hint = S.sel.buy || S.sel.sell || S.sel.buyp ? '<button class="lnk" id="arb-reset">Volver a los mejores precios</button>' : 'Tocá una fila de Compra (dólar oficial o USDT P2P) y una de Venta (USDT P2P) para elegirlas.';
  const how = p2pMode ? '<div class="sub">Publicando tus avisos: comprás al precio de la pestaña Venta y vendés al de la pestaña Compra.</div>' : '';
  const msgV = 'Mostrá "USDT P2P" en la columna Venta para calcular.', msgC = p2pMode ? 'Esperando precios de USDT en Compra…' : 'Esperando precios del dólar oficial…';
  const wait = p2pMode ? (!top ? msgV : !buy ? msgC : '') : (!buy ? msgC : !top ? msgV : '');
  put('arb-msg', wait
    || (lost ? `<span class="neg">Tu selección de ${lost} ya no figura en la lista: se usa el mejor precio.</span><br>` : '') + hint + how);
}

function renderStatus() {
  const bits = [], errs = [];
  if (wants('oficial')) S.err.rates ? errs.push('dólar oficial: ' + S.err.rates) : bits.push('Dólar oficial ' + (S.at.rates ? ago(S.at.rates) : 'cargando…') + (S.ev.rates ? '' : ' (manual)'));
  for (const c of ['buy', 'sell']) if (S.sub[c] === 'p2p')
    S.err[c] ? errs.push('USDT ' + (c === 'buy' ? 'compra' : 'venta') + ': ' + S.err[c]) : bits.push('USDT ' + (c === 'buy' ? 'compra' : 'venta') + ' ' + (S.at[c] ? ago(S.at[c]) : 'cargando…') + (S.ev.p2p ? '' : ' (manual)'));
  $('#status').innerHTML = `<span class="dot ${errs.length ? 'err' : ''}"></span><span>${errs.length ? 'No se pudo actualizar (' + esc(errs.join(' · ')) + ')' : esc(bits.join(' · '))}</span>`;
}

async function get(url) {
  const r = await fetch(url), j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'Error ' + r.status);
  return j;
}
async function loadRates() {
  if (document.hidden || !wants('oficial') || S.busy.rates) return;
  S.busy.rates = true;
  try { S.rates = await get('/api/rates'); S.at.rates = Date.now(); S.err.rates = null; buildList(); }
  catch (e) { S.err.rates = e.message; }
  S.busy.rates = false; renderAll(); renderStatus();
}
async function loadP2P(c) {
  if (document.hidden || S.sub[c] !== 'p2p' || S.busy[c]) return;
  S.busy[c] = true;
  const on = EX.filter(e => !S.exOff.has(e.id)).map(e => e.id);
  if (!on.length) { S.p2p[c] = {ads: [], errors: {}, none: true}; S.err[c] = null; S.busy[c] = false; renderCol(c); return; }
  const q = '?type=' + (c === 'buy' ? 'BUY' : 'SELL') + '&ex=' + on.join(',') + (S.ver ? '&merchant=1' : '');
  const g = S.gen;
  let res, er = null;
  try { res = await get('/api/p2p' + q); } catch (e) { er = e.message; }
  S.busy[c] = false;
  if (g !== S.gen) return loadP2P(c); // los filtros cambiaron mientras tanto: se descarta y se vuelve a pedir
  if (er) S.err[c] = er; else { S.p2p[c] = res; S.at[c] = Date.now(); S.err[c] = null; }
  renderCol(c); renderArb(); renderStatus();
}
const loadNow = () => { loadRates(); loadP2P('buy'); loadP2P('sell'); };
const ensure = () => { if (!S.rates) loadRates(); ['buy', 'sell'].forEach(c => { if (!S.p2p[c]) loadP2P(c); }); };

// Pestañas Dólar oficial / USDT Binance de cada columna
document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const c = seg.dataset.c, prev = S.sub[c]; S.sub[c] = b.dataset.s;
  if (c === 'buy' && prev !== S.sub.buy && S.lastArs) { S.amt = {kind: 'ars', v: S.lastArs}; LS.set('amt', S.amt); } // el monto en pesos queda fijo; los USD/USDT se recalculan
  seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  renderCol(c); renderArb(); renderStatus(); ensure();
}));

// Elegir fila para el arbitraje (Compra: dólar oficial o USDT P2P · Venta: USDT P2P)
for (const c of ['buy', 'sell']) {
  const box = $('#b-' + c);
  const pick = e => { const tr = e.target.closest('tr.pick'); if (!tr) return;
    const k = tr.dataset.k, sk = selKey(c); S.sel[sk] = S.sel[sk] === k ? null : k; renderCol(c); renderArb(); };
  box.addEventListener('click', pick);
  box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.pick')) { e.preventDefault(); pick(e); } });
}
$('#arb-msg').addEventListener('click', e => { if (e.target.id === 'arb-reset') { S.sel = {buy: null, sell: null, buyp: null}; renderAll(); } });

// Panel de filtros
function buildList() {
  const ps = S.rates.providers, sig = ps.map(p => p.id).join('|');
  if (sig === S.sig) return; S.sig = sig;
  $('#plist').innerHTML = ps.map(p => `<label class="chk"><input type="checkbox" data-id="${esc(p.id)}" ${S.hidden.has(p.id) ? '' : 'checked'}> ${icon(p.logo, p.name)} ${esc(p.name)}${p.manual ? '<span class="chip">Manual</span>' : ''}</label>`).join('');
}
$('#plist').addEventListener('change', e => {
  const id = e.target.dataset.id; if (!id) return;
  e.target.checked ? S.hidden.delete(id) : S.hidden.add(id);
  LS.set('hidden', [...S.hidden]); renderAll();
});
const setAll = on => {
  S.hidden = on ? new Set() : new Set((S.rates?.providers || []).map(p => p.id));
  LS.set('hidden', [...S.hidden]); S.sig = ''; if (S.rates) buildList(); renderAll();
};
$('#all').onclick = () => setAll(true);
$('#none').onclick = () => setAll(false);
$('#exlist').innerHTML = EX.map(e => `<label class="chk"><input type="checkbox" data-ex="${e.id}" ${S.exOff.has(e.id) ? '' : 'checked'}> ${icon(e.logo, e.name)} ${e.name}</label>`).join('');
$('#exlist').addEventListener('change', e => {
  const id = e.target.dataset.ex; if (!id) return;
  e.target.checked ? S.exOff.delete(id) : S.exOff.add(id);
  LS.set('exOff', [...S.exOff]); S.gen++; S.p2p = {buy: null, sell: null}; renderAll(); loadP2P('buy'); loadP2P('sell');
});
$('#ver').checked = S.ver;
$('#fw').addEventListener('input', e => {
  let v = pn(e.target.value); if (v > 0 && v < 10) v *= 1000; // si escriben 0,9416 se interpreta como tasa por 1 USD
  S.fw = v > 0 ? {v, at: Date.now()} : null; LS.set('fw', S.fw); renderArb();
});
$('#usd').addEventListener('input', e => { const v = pn(e.target.value); S.amt = {kind: 'usd', v: v > 0 ? v : null}; LS.set('amt', S.amt); renderArb(); });
$('#ars').addEventListener('input', e => { const v = pn(e.target.value); S.amt = {kind: 'ars', v: v > 0 ? v : null}; LS.set('amt', S.amt); renderArb(); });
for (const [id, k] of [['#fee-w', 'w'], ['#fee-p', 'p']])
  $(id).addEventListener('input', e => { const v = pn(e.target.value); S.fee[k] = v >= 0 ? v : 0; LS.set('fee', S.fee); renderArb(); });
for (const id of ['#usd', '#ars', '#fw', '#fee-w', '#fee-p']) {
  const el = $(id); let fresh = false;
  el.addEventListener('blur', renderArb); // si queda vacío, vuelve el valor automático
  el.addEventListener('focus', () => { fresh = true; setTimeout(() => el.select(), 0); });
  el.addEventListener('mouseup', e => { if (fresh) { e.preventDefault(); fresh = false; } }); // evita que el clic deseleccione
}
$('#calc').addEventListener('click', e => { if (e.target.id === 'fw-auto') { S.fw = null; LS.set('fw', null); renderArb(); } });
$('#ver').addEventListener('change', e => {
  S.ver = e.target.checked; LS.set('ver', S.ver); S.gen++; S.p2p = {buy: null, sell: null}; renderAll(); loadP2P('buy'); loadP2P('sell');
});
const togglePanel = open => { $('#panel').hidden = !open; $('#fbtn').setAttribute('aria-expanded', open); if (open) $('#fclose').focus(); else $('#fbtn').focus(); };
$('#fbtn').onclick = () => togglePanel($('#panel').hidden);
$('#fclose').onclick = () => togglePanel(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#panel').hidden) togglePanel(false); });
document.addEventListener('click', e => { if (!$('#panel').hidden && !e.target.closest('#panel,#fbtn')) { $('#panel').hidden = true; $('#fbtn').setAttribute('aria-expanded', false); } });

const T = {};
function schedule() {
  clearInterval(T.r); clearInterval(T.p);
  if (S.ev.rates) T.r = setInterval(loadRates, S.ev.rates * 1000);
  if (S.ev.p2p) T.p = setInterval(() => { loadP2P('buy'); loadP2P('sell'); }, S.ev.p2p * 1000);
}
for (const [key, id, ls] of [['rates', '#ev-rates', 'evRates'], ['p2p', '#ev-p2p', 'evP2P']]) {
  const sel = $(id);
  sel.innerHTML = OPT[key].map(([v, t]) => `<option value="${v}" ${v === S.ev[key] ? 'selected' : ''}>${t}</option>`).join('');
  sel.addEventListener('change', () => { S.ev[key] = +sel.value; LS.set(ls, S.ev[key]); schedule(); renderStatus(); });
}
// Al volver a la pestaña, actualiza solo lo que tiene actualización automática activada
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (S.ev.rates) loadRates();
  if (S.ev.p2p) { loadP2P('buy'); loadP2P('sell'); }
});
// Estilo retro: interruptor y ajustes de brillo / scanlines (se recuerdan en localStorage)
const root = document.documentElement;
const FX0 = {glow: 60, scan: 50, rain: false};
const FX = {...FX0, ...LS.get('fx', {})};
const isRetro = () => root.dataset.theme === 'retro';
function applyFx() {
  root.style.setProperty('--glow', FX.glow / 100); root.style.setProperty('--scan', FX.scan / 100);
  $('#fx-glow').value = FX.glow; $('#fx-scan').value = FX.scan;
  $('#fx-rain').checked = !!FX.rain;
  rainSync();
}


// Lluvia Matrix (opcional, apagada por defecto). Solo dibuja en las franjas laterales, a ~20 fps,
// se pausa con la pestaña oculta y no corre en móvil, con prefers-reduced-motion ni fuera del estilo retro.
const rain = {run: false, cols: [], size: 16, last: 0, raf: 0, timer: 0, c: {bg: '3,9,5', ink: '98,245,168', hi: '210,255,230'}};
// Los colores de la lluvia siguen al color de fósforo elegido (se leen de las variables CSS)
function rainColors() {
  const cs = getComputedStyle(root), v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
  rain.c = {bg: v('--bg-rgb', '3,9,5'), ink: v('--ink-rgb', '98,245,168'), hi: v('--hi-rgb', '210,255,230')};
}
const RAIN_CH = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789$';
const rainWanted = () => isRetro() && FX.rain && innerWidth >= 900 && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden;
function rainSetup() {
  rainColors();
  const cv = $('#rain'), w = innerWidth, h = innerHeight;
  cv.width = w; cv.height = h;
  const r = $('main').getBoundingClientRect(), gap = 26, n = Math.ceil(h / rain.size);
  rain.cols = [];
  for (let x = 0; x < w; x += rain.size) {
    if (x + rain.size > r.left - gap && x < r.right + gap) continue; // columnas bajo el cuadro principal: no se dibujan
    for (let k = 0; k < 2; k++) rain.cols.push({x, row: Math.random() * n * (k ? 1 : .5) - n * .2, v: .3 + Math.random() * .7}); // dos "gotas" por columna
  }
  const g = cv.getContext('2d'); g.fillStyle = `rgb(${rain.c.bg})`; g.fillRect(0, 0, w, h);
}
function rainFrame(t) {
  rain.raf = requestAnimationFrame(rainFrame);
  if (t - rain.last < 50) return; rain.last = t;
  const cv = $('#rain'), g = cv.getContext('2d'), h = cv.height, n = Math.ceil(h / rain.size);
  g.fillStyle = `rgba(${rain.c.bg},.09)`; g.fillRect(0, 0, cv.width, h);
  g.font = (rain.size - 2) + 'px "Share Tech Mono",monospace'; g.textBaseline = 'top';
  for (const c of rain.cols) {
    const prev = Math.floor(c.row); c.row += c.v;
    if (Math.floor(c.row) !== prev && c.row > 0) {
      g.fillStyle = Math.random() < .12 ? `rgba(${rain.c.hi},.95)` : `rgba(${rain.c.ink},.8)`;
      g.fillText(RAIN_CH[Math.random() * RAIN_CH.length | 0], c.x, Math.floor(c.row) * rain.size);
    }
    if (c.row > n && Math.random() > .94) { c.row = -Math.random() * 10; c.v = .3 + Math.random() * .7; }
  }
}
function rainSync() {
  const want = rainWanted();
  root.toggleAttribute('data-rain', isRetro() && FX.rain);
  if (want && !rain.run) { rain.run = true; rainSetup(); rain.raf = requestAnimationFrame(rainFrame); }
  else if (!want && rain.run) { rain.run = false; cancelAnimationFrame(rain.raf); }
}
addEventListener('resize', () => { clearTimeout(rain.timer); rain.timer = setTimeout(() => { if (rain.run) rainSetup(); rainSync(); }, 200); });
document.addEventListener('visibilitychange', rainSync);
function syncTheme() { $('#tbtn').setAttribute('aria-pressed', isRetro()); $('#retro-opts').hidden = !isRetro(); $('#fx-snd').checked = SND.on; applyFx(); }

// Color del fósforo: verde (por defecto), ámbar o cian. Se recuerda en localStorage.
const PHOS = ['green', 'amber', 'cyan'];
let PH = PHOS.includes(LS.get('phosphor', 'green')) ? LS.get('phosphor', 'green') : 'green';
function setPhosphor(p) {
  PH = PHOS.includes(p) ? p : 'green'; LS.set('phosphor', PH);
  if (PH === 'green') root.removeAttribute('data-phosphor'); else root.dataset.phosphor = PH;
  document.querySelectorAll('.ph-pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ph === PH));
  if (rain.run) rainSetup(); // la lluvia toma los colores nuevos
}
document.querySelectorAll('.ph-pick button').forEach(b => b.onclick = () => setPhosphor(b.dataset.ph));

// Sonidos opcionales: sintetizados con Web Audio (sin archivos). Solo suenan con el estilo retro y si están activados.
const SND = {on: !!LS.get('snd', false), ctx: null};
function beep(f = 1000, d = .04, o = {}) {
  if (!SND.on || !(o.force || isRetro())) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = SND.ctx ||= new AC(); if (c.state === 'suspended') c.resume();
    const t = c.currentTime, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'square'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.to), t + d); // o.to: multiplicador de frecuencia final
    g.gain.setValueAtTime(o.vol || .03, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    osc.connect(g); g.connect(c.destination); osc.start(t); osc.stop(t + d + .02);
  } catch {}
}
function setSound(on) {
  SND.on = !!on; LS.set('snd', SND.on); $('#fx-snd').checked = SND.on;
  if (SND.on) { beep(880, .05); setTimeout(() => beep(1320, .07), 70); }
}
$('#fx-snd').addEventListener('change', e => setSound(e.target.checked));
document.addEventListener('click', e => { if (e.target.closest('button, summary, tr.pick') && !e.target.closest('#tbtn')) beep(1500, .025); }, true);

// Secuencia de arranque al activar el estilo retro (se salta con un clic o una tecla; no se muestra con prefers-reduced-motion)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BOOT = ['DÓLAR HOY // TERMINAL DE FÓSFORO v1.0', 'MEMORIA ................ OK', 'MÓDULO DÓLAR OFICIAL ... OK', 'MÓDULO USDT P2P ........ OK', 'CALIBRANDO FÓSFORO ..... OK', 'LISTO.'];
let booting = false;
async function bootSeq() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  booting = true;
  const el = document.createElement('div'), pre = document.createElement('pre');
  el.id = 'boot'; el.setAttribute('aria-hidden', 'true'); el.append(pre); document.body.append(el);
  let skip = false; const stop = () => { skip = true; };
  el.addEventListener('click', stop); addEventListener('keydown', stop, {capture: true, once: true});
  for (let i = 0; i < BOOT.length && !skip; i++) { pre.textContent += BOOT[i] + '\n'; beep(500 + i * 110, .05, {vol: .025}); await sleep(i ? 130 : 220); }
  if (!skip) { beep(400, .25, {to: 3, type: 'sawtooth', vol: .02}); await sleep(300); }
  el.classList.add('out'); await sleep(230); el.remove();
  removeEventListener('keydown', stop, {capture: true}); booting = false;
}
async function setRetro(on) {
  if (on === isRetro() || booting) return;
  if (!on) beep(700, .12, {to: .4, force: true});
  if (on) root.dataset.theme = 'retro'; else root.removeAttribute('data-theme');
  LS.set('theme', on ? 'retro' : 'classic');
  syncTheme(); renderAll(); // renderAll: las insignias de comerciantes cambian de variante
  if (on) { await bootSeq(); const m = $('main'); m.classList.remove('boot'); void m.offsetWidth; m.classList.add('boot'); }
}
$('#tbtn').onclick = () => setRetro(!isRetro());

// Atajos de teclado (ver la ayuda con "?" o el botón del encabezado)
let helpFrom = null;
function openHelp() { helpFrom = document.activeElement; $('#help').hidden = false; $('#help-x').focus(); }
function closeHelp() { $('#help').hidden = true; helpFrom?.focus?.(); }
$('#hbtn').onclick = () => $('#help').hidden ? openHelp() : closeHelp();
$('#help-x').onclick = closeHelp;
$('#help').addEventListener('click', e => { if (e.target.id === 'help') closeHelp(); });
const flipTab = c => [...document.querySelectorAll(`.seg[data-c=${c}] button`)].find(b => b.getAttribute('aria-pressed') !== 'true')?.click();
const KEYS = {
  t: () => $('#tbtn').click(), f: () => $('#fbtn').click(),
  c: () => flipTab('buy'), v: () => flipTab('sell'),
  a: () => $('#arb-reset')?.click(), r: () => loadNow(),
  p: () => isRetro() && setPhosphor(PHOS[(PHOS.indexOf(PH) + 1) % PHOS.length]),
  m: () => isRetro() && setSound(!SND.on),
  h: openHelp, '?': openHelp
};
const typing = el => el && (el.isContentEditable || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|range)$/.test(el.type)));
document.addEventListener('keydown', e => {
  if (booting || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!$('#help').hidden) { if (k === 'Escape' || k === '?' || k === 'h') closeHelp(); else if (k === 'Tab') { e.preventDefault(); $('#help-x').focus(); } return; }
  if (typing(e.target) || !KEYS[k]) return;
  e.preventDefault(); beep(1100, .03); KEYS[k]();
});
for (const [id, k] of [['#fx-glow', 'glow'], ['#fx-scan', 'scan']])
  $(id).addEventListener('input', e => { FX[k] = +e.target.value; LS.set('fx', FX); applyFx(); });
for (const [id, k] of [['#fx-rain', 'rain']])
  $(id).addEventListener('change', e => { FX[k] = e.target.checked; LS.set('fx', FX); applyFx(); if (k === 'rain') setTimeout(() => rain.run && rainSetup(), 0); });
$('#fx-reset').onclick = () => { Object.assign(FX, FX0); LS.set('fx', FX); applyFx(); };

setInterval(renderStatus, 1000);
setPhosphor(PH); syncTheme(); schedule(); renderAll(); renderStatus(); loadNow(); // siempre se actualiza una vez al abrir o recargar
