// Floe Modmail. One conversation seen from both sides, with staff notes the member never sees.
import { kit } from '../kit.js';

export default function floe(el, live = true) {
  const { add, on, stop } = kit(el);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = [
    { who: 'Amna', log: [['them', 'My event role disappeared after I changed my name.']], answers: ["It's back. Thank you!", 'All good now.'], open: true },
    { who: 'Bilal', log: [['them', 'Hi, how do I report someone?'], ['them', 'They keep posting spam in #general.']], answers: ['Here is the screenshot.', 'Thanks for the quick help.'], open: true },
    { who: 'Chen', log: [['them', 'When does the next event start?']], answers: ['Perfect, see you there.'], open: true }
  ];
  const snips = [['Role fixed', "I've put your role back. Can you check?"], ['Send proof', 'Could you send me a screenshot?'], ['Event time', 'It starts on Friday at 18:00 UTC.']];
  let cur = 0, mode = 'reply', anon = false, typing = false;
  if (!live) T[0].log.push(['staff', "I've put your role back. Can you check?", 'Sara'], ['note', 'Third role problem today. Worth looking into.', 'Sara'], ['them', "It's back. Thank you!"]);
  el.innerHTML = '<div class="fl"><div class="fl__m"><p class="q">Member, in Discord</p><div class="fl__log" data-l="m" role="log" aria-label="Member view"></div>' + (live ? '<form class="fl__send" data-f="m"><input class="s-input" type="text" aria-label="Write as the member" placeholder="Write as the member" autocomplete="off" maxlength="200"><button class="s-button s-button--quiet label">Send</button></form>' : '') + '</div><div class="fl__s"><div class="fl__tabs"></div><div class="fl__log" data-l="s" role="log" aria-label="Staff view"></div>'
    + (live ? '<div class="s-chips fl__snips">' + snips.map((s, i) => '<button type="button" class="s-chip" data-snip="' + i + '">' + s[0] + '</button>').join('') + '</div><form class="fl__send" data-f="s"><input class="s-input" type="text" aria-label="Write as staff" autocomplete="off" maxlength="200"><button class="s-button s-button--run label"></button></form><div class="s-chips fl__opts"><button type="button" class="s-chip" data-o="note">Staff note</button><button type="button" class="s-chip" data-o="anon">Anonymous</button><button type="button" class="s-chip" data-o="close"></button></div>' : '') + '</div></div>';
  const q = (s) => el.querySelector(s), si = q('[data-f=s] input');
  let timer; add(() => clearTimeout(timer));
  function draw() {
    const t = T[cur];
    q('.fl__tabs').innerHTML = live ? T.map((x, i) => '<button type="button" data-t="' + i + '" aria-pressed="' + (i === cur) + '">' + x.who + (x.open ? (x.log[x.log.length - 1][0] === 'them' ? '<i aria-label="waiting"></i>' : '') : '<em>closed</em>') + '</button>').join('') : '<p class="q">Staff, in a Discord ticket</p>';
    const bubble = (m, side) => m[0] === 'sys' ? '<p class="fl__sys">' + m[1] + '</p>' : '<div class="fl__b" data-k="' + m[0] + '" data-mine="' + ((side === 'm') === (m[0] === 'them') ? 'yes' : 'no') + '">' + (m[0] === 'note' ? '<small>Staff only, not sent</small>' : m[0] === 'staff' ? '<small>' + (side === 'm' && m[3] ? 'Staff' : m[2] + (m[3] ? ', sent anonymously' : '')) + '</small>' : '') + '<span>' + esc(m[1]) + '</span></div>';
    q('[data-l=m]').innerHTML = t.log.filter((m) => m[0] !== 'note').map((m) => bubble(m, 'm')).join('');
    q('[data-l=s]').innerHTML = t.log.map((m) => bubble(m, 's')).join('') + (typing ? '<div class="fl__b fl__dots" data-k="them" data-mine="no"><span><i></i><i></i><i></i></span></div>' : '');
    el.querySelectorAll('.fl__log').forEach((l) => { l.scrollTop = l.scrollHeight; });
    if (!live) return;
    q('[data-f=s] button').textContent = mode === 'note' ? 'Save note' : 'Reply';
    si.placeholder = !t.open ? 'This thread is closed' : mode === 'note' ? 'Only staff will see this' : 'Reply to ' + t.who;
    el.querySelectorAll('.fl__send input,.fl__send button,.fl__snips button').forEach((n) => { n.disabled = !t.open; });
    q('[data-o=note]').setAttribute('aria-pressed', String(mode === 'note')); q('[data-o=anon]').setAttribute('aria-pressed', String(anon)); q('[data-o=close]').textContent = t.open ? 'Close thread' : 'Open again';
  }
  function staff(text) {
    const t = T[cur]; if (!text.trim() || !t.open) return;
    if (mode === 'note') { t.log.push(['note', text, 'Snowy']); draw(); return; }
    t.log.push(['staff', text, 'Snowy', anon]);
    const back = t.answers.shift(); if (back) { typing = true; clearTimeout(timer); const at = cur; timer = setTimeout(() => { typing = false; T[at].log.push(['them', back]); draw(); }, 1400); }
    draw();
  }
  on(el, 'submit', (e) => { e.preventDefault(); const f = e.target.closest('form'), i = f.querySelector('input'), s = i.value; i.value = ''; if (f.dataset.f === 's') staff(s); else if (s.trim()) { T[cur].log.push(['them', s]); draw(); } i.focus({ preventScroll: true }); });
  on(el, 'click', (e) => { const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.t) { cur = +x.dataset.t; typing = false; clearTimeout(timer); draw(); q('[data-t="' + cur + '"]').focus({ preventScroll: true }); }
    if (x.dataset.snip) { si.value = snips[+x.dataset.snip][1]; si.focus({ preventScroll: true }); }
    if (x.dataset.o === 'note') { mode = mode === 'note' ? 'reply' : 'note'; draw(); } if (x.dataset.o === 'anon') { anon = !anon; draw(); }
    if (x.dataset.o === 'close') { const t = T[cur]; t.open = !t.open; typing = false; clearTimeout(timer); t.log.push(['sys', t.open ? 'Thread opened again' : 'Thread closed. The conversation is saved for staff.']); draw(); } });
  draw();
  return stop;
}
