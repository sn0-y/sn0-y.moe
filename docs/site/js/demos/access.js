// Playtest access. The rules of a real sign-up flow on made-up people: selected testers only, one key each, staff told when keys run out.
import { kit } from '../kit.js';

export default function access(el, live = true) {
  const { on, stop } = kit(el);
  const people = [['Amna', 1], ['Bilal', 0], ['Chen', 1], ['Dana', 1], ['Emir', 0]].map((p) => ({ name: p[0], sel: !!p[1], acc: null }));
  let me = 0, pool = 2, reply = null, log = [];
  const code = () => { const s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map((x) => s[x % 32]).join('').replace(/(.{4})/, '$1-'); };
  const say = (title, text, secret) => { reply = { title, text, secret }; };
  const act = {
    pick: (i) => { me = i; reply = null; },
    sel: (i) => { const p = people[i]; p.sel = !p.sel; log.unshift(p.sel ? p.name + ' was selected and got the Tester role' : p.name + ' lost the Tester role'); if (!p.sel && p.acc) { p.acc = null; log.unshift(p.name + "'s key was revoked"); } if (i === me) reply = null; },
    status: () => { const p = people[me]; p.sel ? say('You are in!', 'You were selected and your tester role is active.') : say('No spot yet', 'You are not on the selected list. Watch the announcements channel.'); },
    claim: () => { const p = people[me];
      if (!p.sel) say('Not available', 'Only selected testers can claim a key.');
      else if (p.acc) { say('Your key, again', 'One key each, so this is the same one.', p.acc); log.unshift(p.name + ' looked at their key again'); }
      else if (!pool) { say('No keys left', 'There are no free keys right now. Staff have been told.'); log.unshift(p.name + ' needs help: no free keys'); }
      else { p.acc = code(); pool--; say('Your key', 'For this test only. Do not share it.', p.acc); log.unshift(p.name + ' claimed a key'); } },
    stock: () => { pool += 2; log.unshift('Staff added 2 keys'); }
  };
  if (!live) { people[0].acc = 'K7QF-2MXD'; pool = 1; say('Your key', 'For this test only. Do not share it.', 'K7QF-2MXD'); log = ['Amna claimed a key', 'Import finished: 3 testers, 0 problems']; }
  el.innerHTML = '<div class="ac"><div class="ac__list"></div><div class="ac__bot"></div></div>';
  const list = el.querySelector('.ac__list'), bot = el.querySelector('.ac__bot');
  function draw(focus) {
    const p = people[me];
    list.innerHTML = '<p class="q">Sign-up sheet</p><ul>' + people.map((x, i) => '<li data-on="' + (i === me ? 'yes' : 'no') + '">' + (live ? '<button type="button" class="ac__name" data-do="pick" data-i="' + i + '" aria-pressed="' + (i === me) + '">' + x.name + '</button><button type="button" class="s-toggle" role="switch" aria-checked="' + x.sel + '" aria-label="' + x.name + ' is selected" data-do="sel" data-i="' + i + '"></button>' : '<span class="ac__name">' + x.name + '</span>') + '<span class="ac__role">' + (x.sel ? 'Tester' : '') + '</span></li>').join('') + '</ul>';
    bot.innerHTML = '<p class="q">' + (live ? 'You are ' + p.name + ', in Discord' : 'What Amna sees in Discord') + '</p><div class="ac__msg"><strong>Playtest</strong><p>Check your spot, then collect your key. Only you can see the answer.</p>'
      + (live ? '<div class="s-chips"><button type="button" class="s-button s-button--run label" data-do="claim">Get my key</button><button type="button" class="s-chip" data-do="status">Am I in?</button></div>' : '')
      + '</div><div class="ac__reply" role="status">' + (reply ? '<strong>' + reply.title + '</strong><p>' + reply.text + '</p>' + (reply.secret ? '<code>' + reply.secret + '</code>' : '') : '') + '</div>'
      + '<div class="ac__log"><p class="q">Staff log <span>' + pool + (pool === 1 ? ' key left' : ' keys left') + '</span>' + (live && !pool ? '<button type="button" class="s-chip" data-do="stock">Add keys</button>' : '') + '</p><ul>' + (log.length ? log.slice(0, 3).map((l) => '<li>' + l + '</li>').join('') : '<li>Nothing yet</li>') + '</ul></div>';
    if (focus) { const f = el.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
  }
  on(el, 'click', (e) => { const x = e.target.closest('[data-do]'); if (!x) return; act[x.dataset.do](+x.dataset.i); draw('[data-do="' + x.dataset.do + '"]' + (x.dataset.i ? '[data-i="' + x.dataset.i + '"]' : '')); });
  draw();
  return stop;
}
