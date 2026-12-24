// Interface for Pangaea Rising: icons, gestures, banners, sheets and panels. app.js owns state and flow.
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);

  // ---- Icons. One hand: solid cut shapes on a 24 grid, straight chisel edges, evenodd cuts.
  const I = {
    food: 'M11 22V13L5 10V5L11 8V2H13V8L19 5V10L13 13V22ZM5 12L10 14.5V18L5 15.5ZM19 12L14 14.5V18L19 15.5Z',
    work: 'M3 4H15L20 8V11H14V9H12V22H8V11H3Z',
    salt: 'M8 2H16L22 8V16L16 22H8L2 16V8ZM9 5L5 9V15L9 19H15L19 15V9L15 5ZM12 7L17 12L12 17L7 12Z',
    lore: 'M2 5L11 7V21L2 18ZM22 5L13 7V21L22 18ZM7 2L12 4L17 2V4L12 6L7 4Z',
    balanced: 'M11 2H13V5L21 7L23 14H15L18 8L13 7V19H18V22H6V19H11V7L6 8L9 14H1L3 7L11 5Z',
    pop: 'M12 2L16 6V9L12 13L8 9V6ZM3 22V17L8 14L12 17L16 14L21 17V22Z',
    study: 'M8 2H16V4H15V9L21 19L19 22H5L3 19L9 9V4H8ZM11 4V10L8 15H16L13 10V4Z',
    rivals: 'M4 2H6V3H14L12 6L14 9H6V22H4ZM16 8H18V22H16V16H9L11 13L9 11H16Z',
    power: 'M2 22V14H7V22ZM9 22V4H15V22ZM17 22V10H22V22Z',
    menu: 'M3 4H21V8H3ZM3 10H21V14H3ZM3 16H21V20H3Z',
    close: 'M5 2L12 9L19 2L22 5L15 12L22 19L19 22L12 15L5 22L2 19L9 12L2 5Z',
    next: 'M8 3L17 12L8 21L5 18L11 12L5 6Z',
    undo: 'M10 2V7H16L21 12V17L16 22H7V18H14L17 15V14L14 11H10V16L2 9Z',
    sound: 'M2 8H7L13 3V21L7 16H2ZM16 7L19 9V15L16 17ZM20 4L23 7V17L20 20Z',
    mute: 'M2 8H7L13 3V21L7 16H2ZM15 8L17 6L19 9L21 6L23 8L21 12L23 16L21 18L19 15L17 18L15 16L17 12Z',
    move: 'M12 1L17 7H14V10H17V7L23 12L17 17V14H14V17H17L12 23L7 17H10V14H7V17L1 12L7 7V10H10V7H7Z',
    sword: 'M18 2H22V6L11 17L7 13ZM6 10L14 18L12 20L4 12ZM7 15L9 17L5 22L2 19Z',
    shield: 'M12 1L21 5V12L17 19L12 23L7 19L3 12V5ZM11 5L6 7V12L9 17L11 19Z',
    sleep: 'M3 3H14V6L8 13H14V16H3V13L9 6H3ZM15 12H22V14L18 19H22V22H15V20L19 15H15Z',
    skip: 'M2 4L10 12L2 20ZM10 4L18 12L10 20ZM18 4H22V20H18Z',
    salvage: 'M2 9L9 2L12 5L8 9L15 16L19 12L22 15L15 22L12 19L5 12ZM15 3L21 9L18 12L12 6Z',
    city: 'M2 22V11H4V9H6V11H8V9H9V4L12 1L15 4V9H16V11H18V9H20V11H22V22H14V17L12 15L10 17V22Z',
    buy: 'M4 7H20L22 22H2ZM8 7V4L10 2H14L16 4V7H14V4H10V7ZM12 10L8 14L12 19L16 14Z',
    lock: 'M6 10V6L9 2H15L18 6V10H20V22H4V10ZM9 10H15V7L13.5 5H10.5L9 7ZM11 14V18H13V14Z',
    check: 'M2 13L5 10L9 14L19 4L22 7L9 20Z',
    tide: 'M1 9L5 6L9 9L13 6L17 9L21 6L23 8V11L21 10L17 13L13 10L9 13L5 10L1 13ZM10 14H14V17H17L12 23L7 17H10Z',
    coast: 'M1 18L5 15L9 18L13 15L17 18L21 15L23 17V21L21 19L17 22L13 19L9 22L5 19L1 22ZM11 1H15L20 7L15 13V9H4V5H11Z',
    inland: 'M1 22L8 9L11 13L15 5L23 22ZM8 14L5 20H10ZM15 11L13 16L17 20H19Z',
    canal: 'M2 2H8V22H2ZM16 2H22V22H16ZM9.5 4L12 6L14.5 4V8L12 10L9.5 8ZM9.5 11L12 13L14.5 11V15L12 17L9.5 15ZM9.5 18L12 20L14.5 18V22H9.5Z',
    warn: 'M12 1L23 21H1ZM10.5 8L11 15H13L13.5 8ZM10.5 16.5V19H13.5V16.5Z',
    deal: 'M7 2L12 7H9V13H5V7H2ZM17 22L12 17H15V11H19V17H22Z',
    gift: 'M3 8H21V12H3ZM4 13H11V22H4ZM13 13H20V22H13ZM12 8L7 6L6 3L9 2L12 5L15 2L18 3L17 6Z',
    truce: 'M4 1H7V3L20 5L16 9L20 14L7 13V23H4Z',
    borders: 'M2 8L4 5L6 8V22H2ZM18 8L20 5L22 8V22H18ZM7 11H10V14H7ZM14 11H17V14H14ZM7 17H10V20H7ZM14 17H17V20H14ZM11 10L13 8V21L11 22Z',
    find: 'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z',
    crimson: 'M14.5 20.4L14.3 17.2L17.7 16.1L17.7 19.7ZM14.5 20.4L17.1 19L18.7 21.7L15.8 23ZM18.4 17.8L16.4 15.2L18.7 12.4L20.6 15.5ZM18.4 17.8L19.7 15.2L22.6 16.6L20.8 19.3ZM20.2 13.5L17.1 12.4L17.5 8.8L20.8 10.3ZM20.2 13.5L19.9 10.6L23.1 10.2L23 13.4ZM19.3 8.9L16.2 9.6L14.5 6.4L18.1 5.9ZM19.3 8.9L17.5 6.6L20 4.5L21.7 7.2ZM16.1 5.5L13.9 7.8L10.7 6L13.5 3.6ZM16.1 5.5L13.4 4.6L14.3 1.5L17.2 2.8ZM9.5 20.4L6.3 19.7L6.3 16.1L9.7 17.2ZM9.5 20.4L8.2 23L5.3 21.7L6.9 19ZM5.6 17.8L3.4 15.5L5.3 12.4L7.6 15.2ZM5.6 17.8L3.2 19.3L1.4 16.6L4.3 15.2ZM3.8 13.5L3.2 10.3L6.5 8.8L6.9 12.4ZM3.8 13.5L1 13.4L0.9 10.2L4.1 10.6ZM4.7 8.9L5.9 5.9L9.5 6.4L7.8 9.6ZM4.7 8.9L2.3 7.2L4 4.5L6.5 6.6ZM7.9 5.5L10.5 3.6L13.3 6L10.1 7.8ZM7.9 5.5L6.8 2.8L9.7 1.5L10.6 4.6ZM8.5 20.5L12 19L15.5 20.5V23L12 21.5L8.5 23Z',
    jade: 'M12 2L15.5 8L14 16H10L8.5 8ZM6.5 5L8 9L9 16L5.5 14L4 9ZM17.5 5L20 9L18.5 14L15 16L16 9ZM1 9.5L4 12L7.5 17H4.5L1.5 14ZM23 9.5L22.5 14L19.5 17H16.5L20 12ZM5 18.5H19L16 22H8Z',
    gold: 'M12 5.5L16.6 7.4L18.5 12L16.6 16.6L12 18.5L7.4 16.6L5.5 12L7.4 7.4ZM10.6 1H13.4L13 4H11ZM10.6 23H13.4L13 20H11ZM1 10.6V13.4L4 13V11ZM23 10.6V13.4L20 13V11ZM3.2 5.2L5.2 3.2L7 5.6L5.6 7ZM20.8 5.2L18.8 3.2L17 5.6L18.4 7ZM3.2 18.8L5.2 20.8L7 18.4L5.6 17ZM20.8 18.8L18.8 20.8L17 18.4L18.4 17Z',
    azure: 'M11 1H13V3H21L19 8L21 14H13V16H23L19.5 22H5L1 15H11V14H4L6.5 8L4 3H11Z',
    persia: 'M12 1L14.9 5L19.8 4.2L19 9.1L23 12L19 14.9L19.8 19.8L14.9 19L12 23L9.1 19L4.2 19.8L5 14.9L1 12L5 9.1L4.2 4.2L9.1 5ZM12 7.5L16.5 12L12 16.5L7.5 12Z',
    mongol: 'M6 1H9L10 4C20 7 20 17 10 20L9 23H6L7 18C15 16 15 8 7 6ZM4 5H5.6V19H4ZM7 11H13V13H7ZM19 8L23.5 12L19 16Z',
    inca: 'M2 21V16H6V11H10V5H14V11H18V16H22V21ZM10 14H14V18H10Z',
    aztec: 'M4 15L8 12H16L20 15V17H4ZM1 19H23V21.5H1ZM11 1L13 4V11H11ZM6 4L8.5 6V11H7ZM18 4L15.5 6V11H17Z',
    ottoman: 'M12 1L14.5 6L19 3L18.5 10L14 15H13V23H11V15H10L5.5 10L5 3L9.5 6ZM10 22L4 19L3 13L8 16ZM14 22L20 19L21 13L16 16Z',
    han: 'M12 1L20.5 9.5L12 18L3.5 9.5ZM12 4.6L7.1 9.5L12 14.4L16.9 9.5ZM12 6.6L14.9 9.5L12 12.4L9.1 9.5ZM11 18.5H13V23H11ZM7.5 17L9.5 18L7.5 23H5.5ZM16.5 17L14.5 18L16.5 23H18.5Z',
    aksum: 'M8.5 20V5L10 1.5H14L15.5 5V20ZM11 5H13V7.5H11ZM11 9.5H13V12H11ZM11 14H13V18H11ZM4 21H20V23H4Z',
    egypt: 'M12 11L1.5 6.5L4.5 2.5L8 4.5L12 1L16 4.5L19.5 2.5L22.5 6.5ZM11 12H13V23H11ZM10 22L4 14L7 13L10 17ZM14 22L20 14L17 13L14 17Z',
    dice: 'M4 2H20L22 4V20L20 22H4L2 20V4ZM6 6V9H9V6ZM15 6V9H18V6ZM10.5 10.5V13.5H13.5V10.5ZM6 15V18H9V15ZM15 15V18H18V15Z',
    star: 'M12 1L15 8.5L23 9L17 14L19 22L12 17.5L5 22L7 14L1 9L9 8.5Z',
    fort: 'M2 22V7H6V10H9V7H15V10H18V7H22V22H14V16H10V22Z',
    sig_crimson: 'M3 3L9 2L15 3V20L9 22L3 20ZM9 8L12 12L9 16L6 12ZM5 5V6.8H13V5ZM5 17.2V19H13V17.2ZM18 3L20 2L22 3V14H23V16H21V20H19V16H17V14H18Z',
    sig_jade: 'M1 9L4 11L6 14H18L20 11L23 9L21 17L18 19H6L3 17ZM8 4H10V12H8ZM14 4H16V12H14ZM7 20H10V23H7ZM14 20H17V23H14Z',
    sig_gold: 'M5 1C15 4 15 20 5 23L4 21C11 17 11 7 4 3ZM2.5 5H4V19H2.5ZM18 7L23 12L18 17L13 12ZM18 10L16 12L18 14L20 12Z',
    sig_azure: 'M11 1L14 4V13H17V15H13V18H10V15H6V13H9V4ZM1 19L5 17L9 19L13 17L17 19L23 17V21L17 23L13 21L9 23L5 21L1 23Z',
    sig_persia: 'M3 3H15V22H3ZM5 5V8H8V5ZM10 5V8H13V5ZM5 10V13H8V10ZM10 10V13H13V10ZM5 15V18H8V15ZM10 15V18H13V15ZM19 1L22 6L20 8V23H18V8L16 6Z',
    sig_mongol: 'M9 2L14 5L15 10L11 10L10 14L13 22H2L4 14L3 9L5 4ZM17 3C23 6 23 18 17 21L16 19.5C20 16 20 8 16 4.5Z',
    sig_inca: 'M14 1H18V5H14ZM9 6H16L21 10L20 12L15 10L13 14L18 17L17 23H14.5V18.5L9 16L4 20L2 18L8 13L10 9L6 11L4 9Z',
    sig_aztec: 'M10 1H14V16H10ZM6 3H9V6H6ZM6 8H9V11H6ZM6 13H9V16H6ZM15 3H18V6H15ZM15 8H18V11H15ZM15 13H18V16H15ZM11 17H13V23H11Z',
    sig_ottoman: 'M2 7L17 3L20 4L21 10L19 12L6 15L2 13ZM9 16A2.5 2.5 0 1 0 9.1 16ZM1 21.5H20V23.5H1Z',
    sig_han: 'M11 3H13V22H11ZM2 9L6 4H10V6.5L5 10L3 12ZM22 9L18 4H14V6.5L19 10L21 12ZM3 13H10V14.5H3ZM14 13H21V14.5H14ZM8 17H10V21H8Z',
    sig_aksum: 'M9 7A7.5 7.5 0 1 0 9.1 7ZM9 12A2.5 2.5 0 1 0 9.1 12ZM20 1L23 6L21 8V23H19V8L17 6Z',
    sig_egypt: 'M9 1C17 1 20 8 14 14L11 17L13 19L11 21L9.5 19.5L6 23L3 20L7 16.5L5.5 15L7.5 13L9 14.5L11.5 12C15 8 13 5 8 4Z',
    // units
    skiff: 'M11 1L19 13H11ZM9 5V13H4ZM1 15H23L19 21H5Z',
    wader: 'M10 1H14V5H10ZM8 6H15L20 10L18 12L15 10V14L18 22H15L12 16L9 22H6L9 14V10L6 13L4 11Z',
    barge: 'M1 15H23L20 22H4ZM4 13V8L9 4L14 8V13ZM16 13V2L22 5L18 7V13Z',
    spear: 'M18 1L22 2V6L18 8L5 22L2 21V19L15 5ZM6 4L12 6L9 12L4 14L2 7Z',
    slinger: 'M5 1C16 3 21 9 21 21L18 20C17 12 13 7 4 5ZM3 21L12 12L10 10H15V15L13 13L5 23ZM5 5L18 19L17 20L4 7Z',
    strider: 'M15 2L20 5L21 9L17 9L16 13L19 22H16L13 16H8L5 22H2L5 15L3 11L5 8L12 9Z',
    raft: 'M1 14H6V11H10V14H23L19 21H5ZM10 2L20 11H12V13H10ZM2 9H8V7H2Z',
    crab: 'M4 13H18V15H4ZM14 1L17 3L11 13H8ZM15 1H20L22 6L18 5ZM7 16A3 3 0 1 0 7.1 16ZM16 16A3 3 0 1 0 16.1 16Z',
    tender: 'M4 3H20V21H4ZM10 6V10H6V14H10V18H14V14H18V10H14V6Z',
    building: 'M12 2L22 8V10H2V8ZM4 11H7V18H4ZM10.5 11H13.5V18H10.5ZM17 11H20V18H17ZM2 19H22V22H2Z',
    harbour: 'M12 1L15 4L13 7V9H17V12H13V18L18 15L16 13H22V18L12 23L2 18V13H8L6 15L11 18V12H7V9H11V7L9 4Z',
    great: 'M12 1L14 5V9H18V13H21V18H23V22H1V18H3V13H6V9H10V5ZM10 22H14V17L12 15L10 17Z'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${I[n] || I.building}"/></svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Colours come from the rules' roster. Ink or white on them is whichever contrasts more.
  const COLOR = {}, LIGHT = {}, PEOPLE = root.Core.DATA.peoples;
  const lum = h => [1, 3, 5].map(k => parseInt(h.substr(k, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((a, v, k) => a + v * [0.2126, 0.7152, 0.0722][k], 0);
  const INK = lum('#10343a');
  for (const k in PEOPLE) { COLOR[k] = PEOPLE[k].colour; const l = lum(COLOR[k]); LIGHT[k] = (l + 0.05) / (INK + 0.05) > 1.05 / (l + 0.05); }
  const GOODS = [['food', 'food'], ['work', 'industry'], ['salt', 'gold'], ['lore', 'knowledge']];
  const yields = (y, plus) => `<span class="ylds">` + GOODS.filter(g => y && y[g[0]]).map(g => `<span class="y-${g[0]}">${ic(g[0])}${plus && y[g[0]] > 0 ? '+' : ''}${Math.round(y[g[0]] * 10) / 10}<span class="sr"> ${g[1]}</span></span>`).join('') + '</span>';
  const plate = (icon, people, sm) => `<span class="plate${sm ? ' sm' : ''}${LIGHT[people] ? ' dark' : ''}"${people ? ` style="--p:${COLOR[people]}"` : ''}>${ic(icon)}</span>`;
  const hp = (v, max, lose) => { let s = ''; for (let i = 0; i < max; i++) s += `<i class="${i >= v ? 'off' : i >= v - (lose || 0) ? 'hit' : ''}"></i>`; return `<span class="hp" role="img" aria-label="${v} of ${max} health">${s}</span>`; };
  const btn = (label, act, cls, icon, attrs) => `<button class="btn ${cls || ''}" data-act="${act}" ${attrs || ''}>${icon ? ic(icon) : ''}<span>${label}</span></button>`;

  // A carved well with fifteen steps; the water drops one step a turn.
  function gauge(left, of) {
    const h = 28 * Math.max(0, Math.min(1, left / of)), y = 32 - h;
    return `<svg class="gauge" viewBox="0 0 26 36" aria-hidden="true"><path fill="#07383c" d="M3 0H23L26 3V33L23 36H3L0 33V3Z"/><path fill="#e2e9e1" d="M4 32V26H7V21H10V16H13V11H16V6H19V3H23V32Z" opacity=".95"/><path fill="#4cc3c4" fill-opacity=".86" d="M3 ${y + 1.5}L8 ${y}L13 ${y + 1.5}L18 ${y}L23 ${y + 1.5}V33H3Z"/></svg>`;
  }

  // ---- One delegated click handler for the whole interface.
  let onAct = () => {};
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const [name, ...args] = b.dataset.act.split(':');
    onAct(name, args, b);
  });

  // ---- Panels
  let closer = null, lastFocus = null;
  function panel({ title, body, foot, icon, close = true, onClose, veil = true }) {
    const p = $('panel');
    if (p.hidden) lastFocus = document.activeElement;
    p.innerHTML = `<div class="top">${icon || ''}<h2 id="ptitle">${title}</h2>${close ? `<button class="x" data-act="close" aria-label="Close">${ic('close')}</button>` : ''}</div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
    p.hidden = false; $('veil').hidden = !veil; closer = close ? (onClose || (() => {})) : null;
    p.dataset.close = close ? '1' : '';
    p.focus({ preventScroll: true });
  }
  function closePanel(force) {
    const p = $('panel');
    if (p.hidden || (!force && !p.dataset.close)) return false;
    const c = closer; closer = null;
    p.hidden = true; $('veil').hidden = true;
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    if (c && !force) c();
    return true;
  }
  const panelOpen = () => !$('panel').hidden;

  let sheetKey = '';
  function sheet(html, key) {
    const s = $('sheet');
    if (!html) { s.hidden = true; sheetKey = ''; s.innerHTML = ''; return; }
    if (key !== sheetKey) { s.hidden = true; void s.offsetWidth; s.scrollTop = 0; sheetKey = key; }
    if (s.innerHTML !== html) s.innerHTML = html;
    s.hidden = false;
  }

  let sayTimer = 0;
  function say(text, ms) {
    $('say').textContent = text; $('say').hidden = false;
    clearTimeout(sayTimer); sayTimer = setTimeout(() => { $('say').hidden = true; }, ms || Math.max(2200, text.length * 55));
  }

  // ---- City banners, following the camera
  const banners = new Map();
  function labels(list) {
    const keep = new Set();
    for (const t of list) {
      keep.add(t.id);
      let b = banners.get(t.id);
      if (!b) { b = { el: document.createElement('div') }; $('labels').appendChild(b.el); banners.set(t.id, b); }
      b.i = t.i;
      const html = `<span class="e">${ic(t.people)}</span><span class="nm${t.name.length > 13 && t.name.includes(' ') ? ' long' : ''}">${esc(t.name)}</span><span class="pp">${t.pop}</span>` +
        (t.mine ? `<span class="mk">${t.making ? ic(t.making) + t.turns : ic('work')}</span>` : '') + (t.hurt < 1 ? `<span class="hurt"><i style="width:${t.hurt * 100}%"></i></span>` : '');
      if (b.html !== html) { b.el.innerHTML = b.html = html; b.w = 0; }
      b.el.style.setProperty('--p', COLOR[t.people]);
      b.base = `city${LIGHT[t.people] ? ' dark' : ''}${t.mine && !t.making ? ' idle' : ''}`;
      b.cls = '';
    }
    for (const [id, b] of banners) if (!keep.has(id)) { b.el.remove(); banners.delete(id); }
    follow();
  }
  function follow() {
    if (!banners.size || !root.View || !View.project) return;
    for (const b of banners.values()) {
      const p = View.project(b.i);
      if (!p || !p.on) { if (b.vis !== 0) { b.el.style.display = 'none'; b.vis = 0; } continue; }
      if (b.vis !== 1) { b.el.style.display = ''; b.vis = 1; b.w = 0; }
      const cls = b.base + (p.scale < UI.farScale ? ' far' : '');
      if (cls !== b.cls) { b.el.className = b.cls = cls; b.w = 0; }
      if (!b.w) b.w = b.el.offsetWidth;
      const x = Math.round(p.x - b.w / 2), y = Math.round(p.y + 14 + 12 * Math.min(1.6, p.scale / UI.farScale));
      if (x !== b.x || y !== b.y) { b.el.style.transform = `translate(${x}px,${y}px)`; b.x = x; b.y = y; }
    }
  }

  // ---- Gestures on the world
  function gestures(el, h) {
    const pts = new Map();
    let moved = false, t0 = 0, vx = 0, vy = 0, lastT = 0, pinch = 0, cx = 0, cy = 0, lastTap = { t: 0, x: 0, y: 0 };
    const mid = () => { const a = [...pts.values()]; return [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y)]; };
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
      if (pts.size === 1) { moved = false; t0 = e.timeStamp; vx = vy = 0; lastT = t0; h.down(); }
      if (pts.size === 2) { moved = true;[cx, cy, pinch] = mid(); }
    });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (pts.size === 1) {
        if (!moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 9) return;
        moved = true; p.x = e.clientX; p.y = e.clientY;
        h.pan(dx, dy);
        const dt = Math.max(1, e.timeStamp - lastT); lastT = e.timeStamp;
        const k = Math.min(1, dt / 40); vx += (dx / dt - vx) * k; vy += (dy / dt - vy) * k;
      } else if (pts.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const [nx, ny, d] = mid();
        h.pan(nx - cx, ny - cy); if (pinch > 0 && d > 0) h.zoom(d / pinch, nx, ny);
        cx = nx; cy = ny; pinch = d;
      }
    });
    const up = e => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size) { vx = vy = 0; return; }
      if (e.type === 'pointercancel') return;
      if (!moved && e.timeStamp - t0 < 700) {
        const dbl = e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 26;
        lastTap = { t: dbl ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
        h.tap(e.clientX, e.clientY, dbl);
      } else if (moved && e.timeStamp - lastT < 70 && Math.hypot(vx, vy) > 0.15) h.fling(vx, vy);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); h.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY); }, { passive: false });
    ['gesturestart', 'contextmenu', 'dblclick'].forEach(n => document.addEventListener(n, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }));
  }

  // Four lines over the turns, named at their ends, with the Sea Falls marked.
  function chart(hist, players, falls, colorOf) {
    const W = 340, H = 190, L = 6, R = 76, T = 24, B = 26;
    if (hist.length < 2) return '';
    const max = Math.max(1, ...hist.flatMap(h => h.v)), t0 = hist[0].t, t1 = hist[hist.length - 1].t;
    const X = t => L + (t - t0) / Math.max(1, t1 - t0) * (W - L - R), Y = v => H - B - v / max * (H - T - B);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Power of each side over ${t1} turns"><path d="M${L} ${H - B}H${W - R}" stroke="#94a69e" stroke-width="2"/>`;
    falls.filter(f => f > t0 && f < t1).forEach((f, n) => { s += `<path d="M${X(f)} ${T}V${H - B}" stroke="#94a69e" stroke-width="1.5" stroke-dasharray="3 4"/>${n ? '' : `<text x="${X(f)}" y="15" text-anchor="middle">Sea Fall</text>`}`; });
    const last = hist[hist.length - 1].v, ends = players.map((p, n) => ({ n, y: Y(last[n]) })).sort((a, b) => a.y - b.y);
    for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + 21);
    const over = Math.max(0, ends[ends.length - 1].y - (H - B)); ends.forEach(e => { e.y -= over; });
    players.forEach((p, n) => { const c = colorOf[p.people]; const w = n === 0 ? 4 : 2.5, d = 'M' + hist.map(h => `${X(h.t).toFixed(1)} ${Y(h.v[n]).toFixed(1)}`).join('L'); s += `<path fill="none" stroke="#10343a" stroke-width="${w + 1.8}" stroke-linejoin="round" d="${d}"/><path fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`; });
    ends.forEach(e => { const p = players[e.n]; s += `<g transform="translate(${W - R + 7},${e.y - 9}) scale(.75)" fill="#10343a"><path fill-rule="evenodd" d="${I[p.people]}"/></g><text x="${W - R + 30}" y="${e.y + 5}">${Math.round(last[e.n])}</text>`; });
    return s + `<text x="${L}" y="${H - 6}">Turn ${t0}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">Turn ${t1}</text></svg>`;
  }

  const UI = root.UI = { $, ic, I, esc, COLOR, yields, plate, hp, btn, gauge, panel, closePanel, panelOpen, sheet, say, labels, follow, gestures, chart, farScale: 0.66, set onAct(f) { onAct = f; } };
})(window);
