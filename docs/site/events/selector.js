// The hidden selector (FR-24). Loaded only once the code is entered.
export function open({ events, setup, welcome, find }, focus) {
  if (document.querySelector('.sel')) { document.querySelector('.sel select').focus(); return; }
  const save = value => { try { value ? sessionStorage.setItem('event-preview', JSON.stringify(value)) : sessionStorage.removeItem('event-preview'); sessionStorage.setItem('selector-open', '1'); } catch { /* Storage is blocked. */ } };
  const now = window.__events.preview(), before = document.activeElement;
  const list = kind => events.filter(e => e.kind === kind).map(e => `<option value="${e.id}">${e.title} · ${e.when}</option>`).join('');
  const box = document.createElement('section');
  box.className = 'sel'; box.setAttribute('aria-label', 'Event selector');
  const pages = [['/', 'Home'], ['/work/leak-tracing/', 'Leak tracing'], ['/work/playtest-access/', 'Playtest access'], ['/work/honeypot/', 'Honeypot'], ['/work/floe-modmail/', 'Floe Modmail'], ['/work/prize-draw/', 'Prize draw'], ['/work/map-assistant/', 'Map Assistant'], ['/work/oo-moderation-center/', 'OO Moderation Center']];
  box.innerHTML = `<div class="sel__top"><h2 class="heading">Events</h2><button class="s-link s-link--block" type="button" data-close>Close</button></div>
  <label>Event<select data-event><option value="">Today, as visitors see it</option><optgroup label="UAE holidays">${list('uae')}</optgroup><optgroup label="Personal events">${list('personal')}</optgroup><optgroup label="Characters">${list('cast')}</optgroup></select></label>
  <div class="s-chips" role="group" aria-label="When"><button class="s-chip" type="button" data-when="on">On the day</button><button class="s-chip" type="button" data-when="count">The week before</button></div>
  <label data-range>Time left<input type="range" min="0" max="168" step="1" aria-label="Hours left"><output></output></label>
  <label>Page<select data-page>${pages.map(([url, name]) => `<option value="${url}"${url === location.pathname ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
  <p class="sel__art"></p>`;
  document.body.append(box);
  const pick = box.querySelector('[data-event]'), range = box.querySelector('input'), out = box.querySelector('output');
  let id = now?.id ?? '', count = !!now?.count, hours = now?.count ? Math.max(0, Math.round((now.at - Date.now()) / 36e5)) : 44;
  const show = () => {
    pick.value = id; range.value = hours;
    const quiet = find(id)?.quiet;
    if (quiet) count = false;
    for (const chip of box.querySelectorAll('[data-when]')) { chip.disabled = !id || (quiet && chip.dataset.when === 'count'); chip.setAttribute('aria-pressed', String(!!id && (chip.dataset.when === 'count') === count)); }
    box.querySelector('[data-range]').hidden = !id || !count;
    out.textContent = hours ? [[Math.floor(hours / 24), 'day'], [hours % 24, 'hour']].filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`).join(' ') : '10 seconds, then the event starts';
    const art = find(id)?.art;
    box.querySelector('.sel__art').textContent = quiet ? 'No countdown for this one, and nothing moves.' : art ? `Artwork still needed: ${art.join(', ')}.` : '';
  };
  const apply = () => {
    if (find(id)?.quiet) count = false;
    save(id && (count ? { id, count, at: Date.now() + (hours ? hours * 36e5 : 1e4) } : { id }));
    if (id) try { sessionStorage.removeItem(`welcomed-${id}`); } catch { /* Storage is blocked. */ }
    show(); setup();
  };
  pick.onchange = () => { id = pick.value; apply(); };
  for (const chip of box.querySelectorAll('[data-when]')) chip.onclick = () => { count = chip.dataset.when === 'count'; apply(); };
  range.oninput = () => { hours = +range.value; show(); };
  range.onchange = apply;
  box.querySelector('[data-page]').onchange = e => { location.href = e.target.value; };
  box.querySelector('[data-close]').onclick = () => { box.remove(); try { sessionStorage.removeItem('selector-open'); } catch { /* Storage is blocked. */ } before?.focus?.(); };
  // A countdown that runs out in the preview becomes its event.
  window.__events.arrived = done => { if (window.__events.preview()) { save({ id: done }); id = done; count = false; show(); } };
  save(now); show();
  if (focus) pick.focus();
}
