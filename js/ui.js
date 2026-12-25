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
    people: 'M12 3A4 4 0 1 1 12 11A4 4 0 1 1 12 3ZM4 21V17L8 13H16L20 17V21Z',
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
    home: 'M12 2L23 12H19V22H14V15H10V22H5V12H1Z',
    prev: 'M16 3L19 6L13 12L19 18L16 21L7 12Z',
    arrow: 'M4 3L21 12L4 21L8 12Z',
    goal: 'M4 1H7V3H20L16 8L20 13H7V23H4Z',
    find: 'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z',
    crimson: 'M14.5 20.4L14.3 17.2L17.7 16.1L17.7 19.7ZM14.5 20.4L17.1 19L18.7 21.7L15.8 23ZM18.4 17.8L16.4 15.2L18.7 12.4L20.6 15.5ZM18.4 17.8L19.7 15.2L22.6 16.6L20.8 19.3ZM20.2 13.5L17.1 12.4L17.5 8.8L20.8 10.3ZM20.2 13.5L19.9 10.6L23.1 10.2L23 13.4ZM19.3 8.9L16.2 9.6L14.5 6.4L18.1 5.9ZM19.3 8.9L17.5 6.6L20 4.5L21.7 7.2ZM16.1 5.5L13.9 7.8L10.7 6L13.5 3.6ZM16.1 5.5L13.4 4.6L14.3 1.5L17.2 2.8ZM9.5 20.4L6.3 19.7L6.3 16.1L9.7 17.2ZM9.5 20.4L8.2 23L5.3 21.7L6.9 19ZM5.6 17.8L3.4 15.5L5.3 12.4L7.6 15.2ZM5.6 17.8L3.2 19.3L1.4 16.6L4.3 15.2ZM3.8 13.5L3.2 10.3L6.5 8.8L6.9 12.4ZM3.8 13.5L1 13.4L0.9 10.2L4.1 10.6ZM4.7 8.9L5.9 5.9L9.5 6.4L7.8 9.6ZM4.7 8.9L2.3 7.2L4 4.5L6.5 6.6ZM7.9 5.5L10.5 3.6L13.3 6L10.1 7.8ZM7.9 5.5L6.8 2.8L9.7 1.5L10.6 4.6ZM8.5 20.5L12 19L15.5 20.5V23L12 21.5L8.5 23Z',
    jade: 'M12 2L15.5 8L14 16H10L8.5 8ZM6.5 5L8 9L9 16L5.5 14L4 9ZM17.5 5L20 9L18.5 14L15 16L16 9ZM1 9.5L4 12L7.5 17H4.5L1.5 14ZM23 9.5L22.5 14L19.5 17H16.5L20 12ZM5 18.5H19L16 22H8Z',
    gold: 'M12 5.5L16.6 7.4L18.5 12L16.6 16.6L12 18.5L7.4 16.6L5.5 12L7.4 7.4ZM10.6 1H13.4L13 4H11ZM10.6 23H13.4L13 20H11ZM1 10.6V13.4L4 13V11ZM23 10.6V13.4L20 13V11ZM3.2 5.2L5.2 3.2L7 5.6L5.6 7ZM20.8 5.2L18.8 3.2L17 5.6L18.4 7ZM3.2 18.8L5.2 20.8L7 18.4L5.6 17ZM20.8 18.8L18.8 20.8L17 18.4L18.4 17Z',
    azure: 'M11 1H13V3H21L19 8L21 14H13V16H23L19.5 22H5L1 15H11V14H4L6.5 8L4 3H11Z',
    persia: 'M12 1L14.9 5L19.8 4.2L19 9.1L23 12L19 14.9L19.8 19.8L14.9 19L12 23L9.1 19L4.2 19.8L5 14.9L1 12L5 9.1L4.2 4.2L9.1 5ZM12 7.5L16.5 12L12 16.5L7.5 12Z',
    mongol: '<g transform="scale(.375)" fill="currentColor" stroke="none"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" d="M20 4Q24 12 34 14Q50 20 46 32Q50 44 34 50Q24 52 20 60"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M20 5V59"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" d="M8 32H52"/><path d="M62 32L50 25V39ZM4 25H12L17 32L12 39H4L9 32Z"/></g>',
    inca: '<g transform="scale(.375)" fill="currentColor" stroke="none"><path fill-rule="evenodd" d="M24 6H40V15H49V24H58V40H49V49H40V58H24V49H15V40H6V24H15V15H24ZM24 24V40H40V24Z"/></g>',
    aztec: 'M4 15L8 12H16L20 15V17H4ZM1 19H23V21.5H1ZM11 1L13 4V11H11ZM6 4L8.5 6V11H7ZM18 4L15.5 6V11H17Z',
    ottoman: 'M12 1L14.5 6L19 3L18.5 10L14 15H13V23H11V15H10L5.5 10L5 3L9.5 6ZM10 22L4 19L3 13L8 16ZM14 22L20 19L21 13L16 16Z',
    han: '<g transform="scale(.375)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(32 27) rotate(45)" stroke-width="4.5"><path d="M-17 -12H17V-2H-17ZM-17 2H17V12H-17ZM-12 -17H-2V17H-12ZM2 -17H12V17H2Z"/></g><path stroke-width="3.5" d="M32 48V63M29 53L26 63M35 53L38 63"/></g>',
    aksum: 'M8.5 20V5L10 1.5H14L15.5 5V20ZM11 5H13V7.5H11ZM11 9.5H13V12H11ZM11 14H13V18H11ZM4 21H20V23H4Z',
    egypt: '<g transform="scale(.375)" fill="currentColor" stroke="none"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" d="M30 62Q30 36 36 14"/><path transform="translate(36 34) rotate(10.3)" d="M0 0Q15 -16.0 0 -32Q-15 -16.0 0 0Z"/><path transform="translate(30 56) rotate(-43.0)" d="M0 0Q7 -15.0 0 -30Q-7 -15.0 0 0Z"/><path transform="translate(30 58) rotate(48.7)" d="M0 0Q7 -15.0 0 -30Q-7 -15.0 0 0Z"/><path transform="translate(30 46) rotate(-28.6)" d="M0 0Q7 -12.0 0 -24Q-7 -12.0 0 0Z"/></g>',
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
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${(I[n] || I.building)[0] === '<' ? I[n] : `<path fill-rule="evenodd" d="${I[n] || I.building}"/>`}</svg>`;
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
    if (b.closest('#panel,#scene') && performance.now() < armed) return;
    if (tooSoon(b)) return;
    const [name, ...args] = b.dataset.act.split(':');
    if (name === 'more') { const on = b.parentNode.classList.toggle('open'); b.setAttribute('aria-expanded', on); return; }
    onAct(name, args, b);
  });

  // A button that commits you must have been there, saying the same thing, for 0.6 s before it listens.
  // Tapping while it waits starts the wait again, up to a limit, so a flurry of taps never commits.
  const WAIT = 600, COMMIT = /^(war|offer|reply|dobuy|buy|buybest|stake|settle|answer|begin|choose|ambition|salvage|attack|endnow)(:|$)/, since = new Map();
  const commits = b => b.hasAttribute('data-commit') || COMMIT.test(b.dataset.act), sign = b => b.dataset.act + '|' + b.textContent;
  function watch() {
    const now = performance.now(), here = new Set();
    for (const b of document.querySelectorAll('[data-act]')) if (commits(b) && b.getClientRects().length) { const k = sign(b); here.add(k); if (!since.has(k)) { const q = { t: now, first: now, shown: false }, on = () => { if (!q.shown) { q.shown = true; q.t = q.first = performance.now(); } }; since.set(k, q); requestAnimationFrame(() => requestAnimationFrame(on)); setTimeout(on, 1500); } }
    for (const k of since.keys()) if (!here.has(k)) since.delete(k);
  }
  function tooSoon(b) {
    if (!commits(b)) return false; watch(); const q = since.get(sign(b)), now = performance.now(); if (!q || (q.shown && now - q.t >= WAIT)) return false;
    if (q.shown && now - q.first < 2000) q.t = now; return true;
  }
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-act'] });

  // ---- Panels
  // A sheet that has just opened ignores taps for half a second, so a tap meant for the map can't choose anything.
  let armed = 0;
  function guard() { armed = performance.now() + 500; for (const e of [$('panel'), $('scene')]) { e.classList.remove('fresh'); void e.offsetWidth; e.classList.add('fresh'); } }
  let closer = null, lastFocus = null;
  function panel({ title, body, foot, icon, close = true, onClose, veil = true }) {
    const p = $('panel');
    const was = p.hidden ? '' : p.dataset.title;
    if (p.hidden) lastFocus = document.activeElement;
    if (was !== title) guard();
    p.dataset.title = title;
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
      if (!b) { b = { el: document.createElement('button') }; b.el.dataset.act = 'city:' + t.id; $('labels').appendChild(b.el); banners.set(t.id, b); }
      b.i = t.i;
      const html = `<span class="e">${ic(t.people)}</span><span class="nm${t.name.length > 13 && t.name.includes(' ') ? ' long' : ''}">${esc(t.name)}</span><span class="pp">${ic('people')}${t.pop}</span>` +
        (t.mine ? `<span class="mk">${t.making ? ic(t.making) + (t.turns ? `<span>${t.turns}<small> ${+t.turns === 1 ? 'turn' : 'turns'}</small></span>` : '') : ic('work')}</span>` : '') + (t.hurt < 1 ? `<span class="hurt"><i style="width:${t.hurt * 100}%"></i></span>` : '');
      if (b.html !== html) { b.el.innerHTML = b.html = html; b.w = 0; }
      b.el.setAttribute('aria-label', `Open ${t.name}. ${t.pop} people${t.making && t.turns ? `. Finishes in ${t.turns} turns` : ''}`);
      b.el.style.setProperty('--p', COLOR[t.people]);
      b.base = `city${LIGHT[t.people] ? ' dark' : ''}${t.mine && !t.making ? ' idle' : ''}`;
      b.cls = '';
    }
    for (const [id, b] of banners) if (!keep.has(id)) { b.el.remove(); banners.delete(id); }
    follow();
  }
  // Boxes the city names must keep clear of: the small map and its neighbours, and the notes.
  let blocks = [], blocksAt = -1e9;
  function clearOf(x, y, w, hgt) {
    const now = performance.now(); if (now - blocksAt > 200) { blocksAt = now; blocks = [...$('side').children, ...$('notes').children].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height); }
    const hit = yy => blocks.find(r => x < r.right + 4 && x + w > r.left - 4 && yy < r.bottom + 4 && yy + hgt > r.top - 4);
    const r = hit(y); if (!r) return y;
    // Slip above or below if it is a short way; otherwise the name fades out.
    const up = Math.floor(r.top - hgt - 5), down = Math.ceil(r.bottom + 5), go = [up, down].filter(v => Math.abs(v - y) <= 34 && !hit(v)).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
    return go == null ? null : go;
  }
  function follow() {
    if (!banners.size || !root.View || !View.project) return;
    for (const b of banners.values()) {
      const p = View.project(b.i);
      if (!p || !p.on) { if (b.vis !== 0) { b.el.style.display = 'none'; b.vis = 0; } continue; }
      if (b.vis !== 1) { b.el.style.display = ''; b.vis = 1; b.w = 0; }
      const cls = b.base + (p.scale < UI.farScale ? ' far' : '');
      if (cls !== b.cls) { b.el.className = b.cls = cls; b.w = 0; }
      if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
      const x = Math.round(p.x - b.w / 2), y0 = Math.round(p.y + 14 + 12 * Math.min(1.6, p.scale / UI.farScale)), y1 = clearOf(x, y0, b.w, b.h), y = y1 == null ? y0 : y1, out = y1 == null;
      if (out !== b.out) { b.out = out; b.el.style.opacity = out ? 0 : ''; b.el.style.pointerEvents = out ? 'none' : ''; }
      if (x !== b.x || y !== b.y) { b.el.style.transform = `translate(${x}px,${y}px)`; b.x = x; b.y = y; }
    }
  }

  // ---- Gestures on the world
  function gestures(els, h) { const st = gestureState(); els.forEach(el => bindGestures(el, h, st)); }
  const gestureState = () => ({ pts: new Map(), lastTap: { t: 0, x: 0, y: 0 } });
  function bindGestures(el, h, G) {
    const pts = G.pts;
    let { moved = false, t0 = 0, vx = 0, vy = 0, lastT = 0, pinch = 0, cx = 0, cy = 0, lastTap } = G;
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
    ends.forEach(e => { const p = players[e.n]; s += `<g transform="translate(${W - R + 7},${e.y - 9}) scale(.75)" fill="#10343a" color="#10343a">${I[p.people][0] === '<' ? I[p.people] : `<path fill-rule="evenodd" d="${I[p.people]}"/>`}</g><text x="${W - R + 30}" y="${e.y + 5}">${Math.round(last[e.n])}</text>`; });
    return s + `<text x="${L}" y="${H - 6}">Turn ${t0}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">Turn ${t1}</text></svg>`;
  }

  // ---- The map in small: land, sea, borders, cities, units and the water that goes next.
  const LAND = { meadow: '#93b257', scrub: '#bdb56c', dune: '#e6d29a', wood: '#5f8c48', crag: '#cbc6b8', mud: '#8d7762', kelpbed: '#7d9a4a', saltpan: '#f1ecdf', reef: '#dd9c86', silt: '#ae9e76' };
  function known(S, asp) {
    let x0 = 99, x1 = 0, y0 = 99, y1 = 0; const seen = S.players[S.you].seen;
    for (let i = 0; i < seen.length; i++) if (seen[i]) { const x = i % S.W, y = i / S.W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // A column is wider than a row is tall by 2/sqrt(3).
    const r = asp / 1.155; let h = Math.max(y1 - y0 + 3, 10, (x1 - x0 + 3) / r), w = h * r; if (w > S.W + 0.5) { w = S.W + 0.5; h = w / r; }
    const cl = (v, m) => m < 0 ? m / 2 : Math.max(0, Math.min(m, v));
    return { x: cl((x0 + x1 + 1.5 - w) / 2, S.W + 0.5 - w), y: cl((y0 + y1 + 1 - h) / 2, S.H - h), w, h };
  }
  function drawMap(cv, S, o) {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(3, root.devicePixelRatio || 1); if (!w || !h) return;
    if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
    const f = o.big ? { x: 0, y: 0, w: S.W + 0.5, h: S.H } : known(S, w / h);
    const g = cv.getContext('2d'), a = w / f.w, b = h / f.h, C = root.Core; g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = o.own ? '#4db7b2' : '#c9d6d3'; g.fillRect(0, 0, w, h);
    const X = i => (i % S.W + 0.5 * ((i / S.W | 0) & 1) - f.x) * a, Y = i => ((i / S.W | 0) - f.y) * b, seen = S.players[S.you].seen;
    for (let i = 0; i < S.tiles.length; i++) {
      if (!seen[i] && !o.own) continue; const t = S.tiles[i], sea = o.own ? o.own[i] === -2 : t.elev < S.sea;
      g.fillStyle = sea ? (t.elev === S.sea - 1 ? '#4db7b2' : '#17717d') : LAND[t.ground] || '#a9a070'; g.fillRect(X(i), Y(i), a + 0.6, b + 0.6);
      if (o.own) { const p = o.own[i]; if (p >= 0) { g.globalAlpha = o.hot && o.hot.has(i) ? 1 : 0.8; g.fillStyle = COLOR[S.players[p].people]; g.fillRect(X(i), Y(i), a + 0.6, b + 0.6); g.globalAlpha = 1; } continue; }
      if (t.owner >= 0) { g.globalAlpha = sea ? 0.35 : 0.5; g.fillStyle = COLOR[S.players[t.owner].people]; g.fillRect(X(i), Y(i), a + 0.6, b + 0.6); g.globalAlpha = 1; }
      if (sea && o.fall && C.willBare(S, i) === o.fall) { g.fillStyle = '#fff3c4'; const q = Math.max(1.4, a * 0.4); g.fillRect(X(i) + (a - q) / 2, Y(i) + (b - q) / 2, q, q); }
    }
    const R = Math.max(1.8, a * 0.42);
    for (const n of o.own ? [] : S.units) if (seen[n.i] === 2 || n.owner === S.you) { g.beginPath(); g.arc(X(n.i) + a / 2, Y(n.i) + b / 2, R, 0, 7); g.fillStyle = COLOR[S.players[n.owner].people]; g.fill(); g.lineWidth = o.big ? 1.5 : 1; g.strokeStyle = n.owner === S.you ? '#fff' : '#10343a'; g.stroke(); }
    for (const t of o.own ? [] : S.towns) if (seen[t.i]) { const q = Math.max(6, a * 1.15), x = X(t.i) + a / 2, y = Y(t.i) + b / 2; g.fillStyle = '#10343a'; g.fillRect(x - q / 2 - 1.5, y - q / 2 - 1.5, q + 3, q + 3); g.fillStyle = t.owner === S.you ? '#fff' : COLOR[S.players[t.owner].people]; g.fillRect(x - q / 2, y - q / 2, q, q); g.fillStyle = COLOR[S.players[t.owner].people]; g.fillRect(x - q / 4, y - q / 4, q / 2, q / 2);
      if (o.big) { g.font = '700 15px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#f8fbf5'; const m = g.measureText(t.name).width / 2, tx = Math.max(m + 3, Math.min(w - m - 3, x)), ty = y - q / 2 - 5 < 14 ? y + q / 2 + 15 : y - q / 2 - 5; g.strokeText(t.name, tx, ty); g.fillStyle = '#10343a'; g.fillText(t.name, tx, ty); } }
    if (o.cam) { const c = o.cam, x = (c.x / Math.sqrt(3) + 0.5 - f.x) * a, y = (c.z / 1.5 + 0.5 - f.y) * b, vw = c.w / Math.sqrt(3) * a, vh = c.h / 1.5 * b; g.strokeStyle = '#10343a'; g.lineWidth = 3.5; g.strokeRect(x - vw / 2, y - vh / 2, vw, vh); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.strokeRect(x - vw / 2, y - vh / 2, vw, vh); }
  }
  function mapTile(cv, S, px, py) { const r = cv.getBoundingClientRect(), y = Math.max(0, Math.min(S.H - 1, Math.floor((py - r.top) / r.height * S.H))), x = Math.max(0, Math.min(S.W - 1, Math.floor((px - r.left) / r.width * (S.W + 0.5) - 0.5 * (y & 1)))); return y * S.W + x; }

  // ---- Markers at the edge of the view for things that are out of sight.
  const marks = new Map(); let wanted = [];
  function edges(list) {
    wanted = list; const keep = new Set(list.map(m => m.key));
    for (const [k, m] of marks) if (!keep.has(k)) { m.el.remove(); marks.delete(k); }
    for (const m of list) { let e = marks.get(m.key); if (!e) { e = { el: document.createElement('button') }; e.el.className = 'edge'; $('edges').appendChild(e.el); marks.set(m.key, e); } e.i = m.i; const html = `<i class="pt">${ic('arrow')}</i><span class="in">${ic(m.icon)}</span>`; if (e.html !== html) e.el.innerHTML = e.html = html; e.el.className = 'edge ' + (m.cls || ''); e.el.dataset.act = m.act; e.el.setAttribute('aria-label', m.label); e.x = null; }
    placeEdges();
  }
  let view = () => ({ l: 0, t: 60, r: innerWidth, b: innerHeight - 90, mini: null });
  function placeEdges() {
    if (!wanted.length || !root.View || !View.project) return;
    const v = view(), cx = (v.l + v.r) / 2, cy = (v.t + v.b) / 2, put = [];
    for (const m of wanted) {
      const e = marks.get(m.key), p = View.project(m.i); if (!e) continue;
      const inside = p.x > v.l + 6 && p.x < v.r - 6 && p.y > v.t && p.y < v.b;
      if (inside) { if (e.vis !== 0) { e.el.style.display = 'none'; e.vis = 0; } continue; }
      const dx = p.x - cx, dy = p.y - cy, hw = (v.r - v.l) / 2 - 27, hh = (v.b - v.t) / 2 - 27, k = Math.min(hw / Math.max(1e-3, Math.abs(dx)), hh / Math.max(1e-3, Math.abs(dy)));
      let x = cx + dx * k, y = cy + dy * k; const side = Math.abs(Math.abs(x - cx) - hw) < 1;
      if (v.mini && x > v.mini.left - 27 && x < v.mini.right + 27 && y > v.mini.top - 27 && y < v.mini.bottom + 27) y = v.mini.top > innerHeight / 2 ? v.mini.top - 27 : v.mini.bottom + 27;
      if (v.notes && x < v.notes.right + 27 && y < v.notes.bottom + 27) y = v.notes.bottom + 27;
      for (let n = 0; n < 6; n++) { const q = put.find(o => Math.hypot(o[0] - x, o[1] - y) < 48); if (!q) break; if (side) y = q[1] + 49 > v.b - 24 ? q[1] - 49 : q[1] + 49; else x = q[0] + 49 > v.r - 24 ? q[0] - 49 : q[0] + 49; }
      put.push([x, y]); if (e.vis !== 1) { e.el.style.display = ''; e.vis = 1; }
      const X = Math.round(x - 24), Y = Math.round(y - 24), A = Math.round(Math.atan2(dy, dx) * 57.3);
      if (e.x !== X || e.y !== Y || e.a !== A) { e.el.style.transform = `translate(${X}px,${Y}px)`; e.el.firstChild.style.transform = `rotate(${A}deg)`; e.x = X; e.y = Y; e.a = A; }
    }
  }
  function floatText(i, text, cls) { const p = View.project(i); if (!p) return; const d = document.createElement('div'); d.className = 'dmg ' + (cls || ''); d.textContent = text; d.style.left = p.x + 'px'; d.style.top = p.y - 26 + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1500); }

  const UI = root.UI = { guard, drawMap, mapTile, edges, placeEdges, floatText, set view(f) { view = f; }, LIGHT, $, ic, I, esc, COLOR, yields, plate, hp, btn, gauge, panel, closePanel, panelOpen, sheet, say, labels, follow, gestures, chart, farScale: 0.66, set onAct(f) { onAct = f; } };
})(window);
