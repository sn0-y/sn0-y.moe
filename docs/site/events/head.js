// Runs in the head, before anything is drawn: which event is on, and whether this page lies under the ice.
(() => {
  const root = document.documentElement, DAY = 864e5, ZONE = 4 * 36e5;
  const uae = { '1-1': 'new-year', '11-3': 'flag-day', '11-30': 'commemoration', '12-2': 'national-day', '12-3': 'national-day' };
  const own = { '4-26': 'star-rail', '5-23': 'wuthering-waves', '7-4': 'zenless', '8-25': 'birthday', '8-31': 'miku', '9-28': 'genshin', '11-22': 'strinova' };
  // Characters' days: their birthday or, without an official one, the day they were released. They give way to
  // everything above, so Ayaka shares the Genshin Impact anniversary and Rover the Wuthering Waves one.
  const cast = { '1-2': 'carlotta', '1-13': 'sandrone', '1-14': 'columbina', '1-20': 'citlali', '1-31': 'astra', '2-22': 'kokomi', '2-29': 'sparkle', '3-3': 'sparxie', '3-6': 'jinhsi', '3-14': 'remielle', '3-25': 'michele', '4-1': 'teto', '4-6': 'jianxin', '5-8': 'robin', '5-21': 'denia', '5-23': 'rover', '6-12': 'cartethyia', '6-19': 'miyabi', '6-21': 'yoimiya', '6-26': 'raiden', '8-16': 'navia', '8-30': 'alice', '9-3': 'cerydra', '9-28': 'ayaka', '10-13': 'furina', '12-22': 'anastasya', '12-27': 'rin-len' };
  const moon = { '10-1': 'eid-al-fitr', '10-2': 'eid-al-fitr', '10-3': 'eid-al-fitr', '12-9': 'arafah', '12-10': 'eid-al-adha', '12-11': 'eid-al-adha', '12-12': 'eid-al-adha', '1-1': 'hijri-new-year', '3-12': 'mawlid' };
  const born = new Set([...Object.values(cast), 'firefly']);
  /** Firefly has Miyabi's day in odd years, and Sparkle's leap day falls on 28 February in the others. */
  const character = (key, year) => (key === '6-19' && year % 2 ? 'firefly' : key === '2-28' && new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 2 ? 'sparkle' : cast[key]);
  // Dates the UAE has confirmed go here, as 'YYYY-MM-DD': 'event', and win over the calculated ones (ADR-005).
  // A holiday of several days needs all of them.
  const confirmed = {};
  /** Whether a confirmed date stands in for this calculated one: sightings move a holiday by a day or two. */
  const replaced = (id, day) => Object.entries(confirmed).some(([date, event]) => event === id && Math.abs(Date.parse(date) / DAY - day) < 6);
  const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', day: 'numeric', month: 'numeric' });
  /** The event on a day, counted in days since 1970 in the UAE. */
  function on(day) {
    const date = new Date(day * DAY), key = `${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
    const parts = Object.fromEntries(hijri.formatToParts(date).map(p => [p.type, p.value]));
    const ofYear = day - Date.UTC(date.getUTCFullYear(), 0, 0) / DAY;
    const moved = moon[`${+parts.month}-${+parts.day}`];
    return confirmed[date.toISOString().slice(0, 10)] ?? (moved && !replaced(moved, day) ? moved : undefined) ?? uae[key] ?? own[key] ?? (ofYear === 256 ? 'programmers' : character(key, date.getUTCFullYear()));
  }
  function preview() { try { return JSON.parse(sessionStorage.getItem('event-preview')); } catch { return null; } }
  /** { id } while an event is on, { next, at } in the week before one, or {}. */
  function state(now = Date.now()) {
    const chosen = preview();
    if (chosen?.count && chosen.at > now) return { next: chosen.id, at: chosen.at, preview: true };
    if (chosen) return { id: chosen.id, preview: true };
    const today = Math.floor((now + ZONE) / DAY), id = on(today);
    if (id) return { id };
    // A character's day is only counted down to when nothing bigger falls in the same week.
    let small = {};
    for (let day = today + 1; day <= today + 7; day++) {
      const next = on(day);
      if (!next) continue;
      if (!born.has(next)) return next === 'commemoration' ? {} : { next, at: day * DAY - ZONE };
      if (!small.next) small = { next, at: day * DAY - ZONE };
    }
    return small;
  }
  function paint() {
    const { id } = state();
    if (id) root.dataset.event = id; else delete root.dataset.event;
  }
  window.__events = { on, state, paint, preview };
  paint();
  if (location.pathname.startsWith('/work/')) root.dataset.under = '';

  // Falling through the ice: the old page breaks open where the visitor pressed.
  addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link) try { sessionStorage.setItem('fell-at', JSON.stringify([event.clientX || innerWidth / 2, event.clientY || innerHeight / 2])); } catch { /* Storage is blocked: it breaks in the middle. */ }
  }, true);
  let taps = [];
  // Six presses on the snowflake in the menu open the selector. On a project page the first one goes home, so the
  // count outlives the page, and it is kept here because a press can come before page.js has loaded.
  addEventListener('click', event => {
    if (!document.querySelector('.s-menu a')?.contains(event.target)) return;
    try { taps = JSON.parse(sessionStorage.getItem('taps')) ?? taps; } catch { /* Storage is blocked: count on this page. */ }
    taps = [...taps.filter(t => Date.now() - t < 4000), Date.now()];
    const open = taps.length >= 6;
    if (open) { taps = []; event.preventDefault(); }
    try { sessionStorage.setItem('taps', JSON.stringify(taps)); if (open) sessionStorage.setItem('selector-open', '1'); } catch { /* As above. */ }
    if (open) dispatchEvent(new Event('selector-asked'));
  });
  addEventListener('pagereveal', event => {
    const from = window.navigation?.activation?.from?.url;
    if (!event.viewTransition || !from || !root.dataset.theme?.startsWith('live') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const was = new URL(from).pathname.startsWith('/work/'), is = 'under' in root.dataset;
    if (was === is) return;
    root.classList.add(is ? 'v-dive' : 'v-rise');
    if (is) {
      let at = [innerWidth / 2, innerHeight / 2];
      try { at = JSON.parse(sessionStorage.getItem('fell-at')) ?? at; } catch { /* As above. */ }
      const reach = Math.hypot(innerWidth, innerHeight), points = Array.from({ length: 22 }, (_, i) => [(i / 22) * Math.PI * 2, i % 2 ? 0.62 + ((i * 7) % 5) * 0.05 : 1 + ((i * 3) % 4) * 0.12]);
      const hole = size => `polygon(${points.map(([a, r]) => `${Math.round(at[0] + Math.cos(a) * r * size)}px ${Math.round(at[1] + Math.sin(a) * r * size)}px`)})`;
      const style = document.createElement('style');
      style.textContent = `@keyframes v-hole{0%{clip-path:${hole(0)}}28%{clip-path:${hole(reach * 0.09)}}42%{clip-path:${hole(reach * 0.11)}}100%{clip-path:${hole(reach * 1.75)}}}`;
      document.head.append(style);
    }
    window.__fell = is;
    event.viewTransition.finished.finally(() => root.classList.remove('v-dive', 'v-rise'));
  });
})();
