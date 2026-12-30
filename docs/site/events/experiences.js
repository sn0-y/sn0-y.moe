// Each project first lets the visitor meet the problem, then the tool that solves it (FR-20). Everyone here is made up.
const slug = location.pathname.split('/')[2], root = document.documentElement;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const make = markup => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild; };
const chip = (text, data = '') => `<button class="s-chip" type="button" ${data}>${text}</button>`;
const night = (name, mark = '', look = '') => `<svg class="xp-pic" viewBox="0 0 320 190" aria-hidden="true" style="${look}"><path fill="#10204a" d="M0 0h320v190H0z"/><circle cx="236" cy="46" r="19" fill="#f2e6bf"/><path fill="#26427c" d="M0 190v-66l62-50 46 38 58-60 62 72 40-30 52 44v52z"/><path fill="#0a1330" d="M0 190v-28l84-26 70 22 74-30 92 34v28z"/><path fill="#8be7f0" d="M150 158V92l12-20 12 20v66z"/>${mark}<text x="12" y="180" fill="#fff" font-size="13" font-weight="600" font-family="Geologica">${name}</text></svg>`;
const marks = { Amna: 'M20 30l14 14M90 60l14 14M210 90l14 14M280 120l14 14', Bilal: 'M34 30l-14 14M120 40l-14 14M200 100l-14 14M300 80l-14 14', Chen: 'M20 40h18M110 24h18M200 84h18M270 130h18', Dana: 'M30 24v18M76 86v18M196 60v18M284 104v18' };
const printed = (who, strength = 0.55) => `<path d="${marks[who]}" stroke="#8be7f0" stroke-width="3" opacity="${strength}"/>`;
const scam = look => `<svg class="xp-pic" viewBox="0 0 220 124" aria-label="A picture that promises free skins" role="img" style="${look}"><path fill="#5b2bd6" d="M0 0h220v124H0z"/><path fill="#ffcf3d" d="M22 26h176v72H22z"/><path fill="#5b2bd6" d="M22 52a10 10 0 010 20M198 52a10 10 0 000 20"/><text x="110" y="60" text-anchor="middle" font-family="Geologica" font-weight="800" font-size="24" fill="#241057">FREE SKINS</text><text x="110" y="82" text-anchor="middle" font-family="Geologica" font-size="13" fill="#241057">log in to claim</text></svg>`;

const all = {
  'leak-tracing': {
    task: ['A tester’s screenshot is on a public forum. The game prints the player’s name in the corner. Who leaked it?', 'The same leak. This time every tester who opened the picture was given a copy of their own.'],
    problem({ stage, say }) {
      stage.append(make(`<div><h3>Found on a forum</h3><p class="vh">A night scene from the game, with the name Bilal in its corner.</p>${night('Bilal')}</div>`), make(`<div class="s-chips" role="group" aria-label="Who leaked it?">${['Amna', 'Bilal', 'Chen', 'Dana'].map(n => chip(n, `data-name="${n}"`)).join('')}</div>`));
      stage.onclick = e => { const name = e.target.dataset.name; if (!name) return; if (name === 'Bilal') say('bad', 'You removed Bilal. The leaks go on.', 'Bilal took the screenshot and shared it with the other testers. Somebody else saved it and posted it. The name in the corner only says who was playing.'); else say('bad', `You can’t show that it was ${name}.`, 'The only name on the picture is Bilal’s. All you can do is turn attachments off for everyone.'); };
    },
    fix({ stage, say }) {
      stage.append(make(`<div><h3>Found on a forum</h3><p class="vh">The same picture, with the name Bilal in its corner.</p><div data-leak>${night('Bilal', printed('Dana'))}</div></div>`), make(`<div class="s-chips">${chip('Compare with the copies', 'data-go="clear"')}${chip('Crop and blur it first', 'data-go="crop"')}</div>`), make('<div class="xp-copies"></div>'));
      stage.onclick = e => {
        const go = e.target.dataset.go; if (!go) return; const crop = go === 'crop';
        stage.querySelector('[data-leak]').innerHTML = night(crop ? '' : 'Bilal', crop ? '' : printed('Dana'), crop ? 'filter:blur(4px);clip-path:inset(0 30% 30% 0)' : '');
        stage.querySelector('.xp-copies').innerHTML = Object.keys(marks).map(n => `<figure${!crop && n === 'Dana' ? ' data-is="match"' : ''}>${night('Bilal', printed(n, 1))}<figcaption><b>${n}’s copy</b><br>${crop ? 'Unclear' : n === 'Dana' ? 'Clear match' : 'No match'}</figcaption></figure>`).join('');
        crop ? say('', 'No clear match, so the bot names nobody.', 'Two copies can look close enough that picking the nearest would put the wrong tester under suspicion.') : say('good', 'It is the copy Dana was given.', 'Staff look at the two side by side before they confirm. The mark says whose copy it was. It can’t say who posted it. Now try cropping it.');
      };
    },
  },
  'playtest-access': {
    task: ['You are letting testers into a confidential playtest by hand. Give the role to everyone on the sheet, then open the channels.', 'The same people ask the bot. Choose the rule this event needs and let them in.'],
    people: [['Amna', 'amna.k', 1], ['Bilal', 'biIal_7', 0], ['Chen', 'chen.wav', 1], ['Dana', 'dana-r', 0], ['Bilal', 'bilal_7', 1], ['Emir', 'emir_ok', 0], ['Dana', 'dana_r', 1]],
    problem({ stage, say }) {
      stage.append(make(`<div class="xp-cols"><div><h3>Sign-up sheet</h3>${['amna.k', 'bilal_7', 'chen.wav', 'dana_r'].map(n => `<p class="xp-row xp-mono">${n}</p>`).join('')}</div><div><h3>Asking for access</h3>${this.people.map(([name, id], i) => `<div class="xp-row"><span>${name}<small class="xp-mono">${id}</small></span><button class="s-toggle" type="button" role="switch" aria-checked="false" aria-label="Give ${name}, ${id}, the role" data-i="${i}"></button></div>`).join('')}</div></div>`), make(`<div><button class="s-button label" type="button" data-open>Open the channels</button></div>`));
      stage.onclick = e => {
        const t = e.target; if (t.dataset.i) { t.setAttribute('aria-checked', String(t.getAttribute('aria-checked') !== 'true')); return; } if (!('open' in t.dataset)) return;
        const on = [...stage.querySelectorAll('[data-i]')].map(b => b.getAttribute('aria-checked') === 'true'), wrong = this.people.filter((p, i) => on[i] && !p[2]), missed = this.people.filter((p, i) => !on[i] && p[2]);
        if (wrong.length) say('bad', `You let in ${wrong.map(p => p[1]).join(' and ')}.`, `${wrong[0][1] === 'biIal_7' ? 'That one has a capital I where the l should be. ' : ''}They have now seen the build. One slip is enough.`);
        else if (missed.length) say('bad', `${missed.map(p => p[1]).join(' and ')} can’t get in.`, 'They are on the sheet, and they will ask you why.');
        else say('good', 'All correct. That was seven people.', 'Now do it for a whole event, with keys and accounts as well, and without one mistake.');
      };
    },
    fix({ stage, say }) {
      const rules = { list: ['Member list', p => p[2] ? 'Gets the role' : 'Not on the list'], pool: ['First come, first served', (p, i) => i < 4 ? `Gets account ${i + 1}` : 'None left'], match: ['Matched in advance', p => p[2] ? 'Collects their own key' : 'No key with that name'] };
      stage.append(make(`<div class="s-chips" role="group" aria-label="Rule">${Object.entries(rules).map(([k, [name]]) => chip(name, `data-rule="${k}"`)).join('')}</div>`), make('<div data-list></div>'));
      const list = stage.querySelector('[data-list]'), draw = rule => { list.innerHTML = this.people.map((p, i) => `<div class="xp-row"><span>${p[0]}<small class="xp-mono">${p[1]}</small></span>${rule ? `<em>${rule(p, i)}</em>` : ''}</div>`).join(''); };
      draw(); stage.onclick = e => { const k = e.target.dataset.rule; if (!k) return; stage.querySelectorAll('[data-rule]').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); draw(rules[k][1]); say('good', { list: 'The bot compares accounts, not names.', pool: 'Four accounts, four people.', match: 'Each key already belongs to one person.' }[k], { list: 'A lookalike isn’t on the list, however close the spelling.', pool: 'Each person who asks gets the next account. When none are left, it says so.', match: 'You can collect yours and nobody else’s.' }[k]); };
    },
  },
  honeypot: {
    task: ['Real members’ accounts have been taken over, and they are posting a scam. Block the picture before anyone logs in.', 'The same accounts, with both checks running. Let them post.'],
    looks: ['', 'filter:hue-rotate(70deg)', 'transform:scaleX(-1)', 'filter:brightness(1.25) contrast(.8);clip-path:inset(6% 4%)'],
    problem({ stage, say }) {
      const names = ['Farah', 'Emir', 'Amna', 'Chen']; let n = 0; const feed = make('<div class="xp-feed" role="log" aria-label="general"></div>'); stage.append(make('<h3># general</h3>'), feed);
      const post = () => { feed.innerHTML = `<div class="xp-msg"><small>${names[n % 4]}, a member for years</small>${scam(this.looks[n % 4])}</div><div class="s-chips">${chip('Block this picture', 'data-block')}</div>`; }; post();
      stage.onclick = e => { if (!('block' in e.target.dataset)) return; n++; post(); stage.querySelector('[data-block]').focus(); say('bad', n === 1 ? 'Blocked. Here it is again.' : `${n} pictures blocked. Here it is again.`, ['', 'New colours make it a new file, so your block doesn’t match.', 'This one is mirrored. Another new file, another trusted account.', 'Brighter and cropped. You could do this all night.'][n] ?? 'You are blocking files. They are changing files.'); };
    },
    fix({ stage, say }) {
      const names = ['Farah', 'Emir', 'Amna', 'Chen']; let n = 0; const feed = make('<div class="xp-feed" role="log" aria-label="Server"></div>');
      stage.append(make(`<div class="s-chips">${chip('Post it in general', 'data-at="general"')}${chip('Post it in the trap channel', 'data-at="trap"')}</div>`), feed);
      stage.onclick = e => {
        const at = e.target.dataset.at; if (!at) return; n++; const i = n % 4, name = names[i];
        feed.innerHTML = at === 'trap' ? `<h3># do-not-post-here</h3><div class="xp-msg" data-gone><small>${name}</small>Picture removed</div><div class="xp-msg" data-note><small>Report</small><b>${name} posted in the trap channel.</b><br>Nobody has a reason to post there, so it doesn’t matter what the picture shows.</div>` : `<h3># general</h3><div class="xp-msg" data-gone><small>${name}</small>Picture removed</div><div class="xp-msg" data-note><small>Report</small><b>Close to a known scam.</b><div class="xp-cols" style="margin-top:10px"><div>${scam('')}<small>Known</small></div><div>${scam(this.looks[i === 2 ? 1 : i])}<small>Posted</small></div></div></div>`;
        say('good', at === 'trap' ? 'Caught, whatever it posted.' : 'Caught by how it looks.', at === 'trap' ? 'The account gave itself away by posting at all.' : 'A small change to the picture makes only a small change to its hash. The report shows what matched, because a resemblance can be wrong.');
      };
    },
  },
  'floe-modmail': {
    task: ['You are on the staff team. A member has written to you in private. Answer them.', 'The same question, sent to the bot. Now it’s one ticket that the whole team can see.'],
    problem({ stage, say }) {
      stage.append(make(`<div class="xp-feed"><h3>Your direct messages</h3><p class="xp-msg"><small>Farah</small>Hi! I can’t join the event. It says I’m not on the list?</p></div>`), make(`<div class="s-chips" role="group" aria-label="Your answer">${chip('You’re on it, try again', 'data-a="0"')}${chip('Sign-ups are closed, sorry', 'data-a="1"')}</div>`));
      stage.onclick = e => { const a = e.target.dataset.a; if (a === undefined) return; stage.innerHTML = `<div class="xp-cols"><div class="xp-feed"><h3>Your direct messages</h3><p class="xp-msg"><small>Farah</small>I can’t join the event. It says I’m not on the list?</p><p class="xp-msg" data-mine>${a === '0' ? 'You’re on it, try again' : 'Sign-ups are closed, sorry'}</p><p class="xp-msg"><small>Farah</small>${a === '0' ? 'Bilal just told me sign-ups are closed…' : 'But Amna said she’d add me an hour ago?'}</p></div><div class="xp-feed"><h3 tabindex="-1">What you couldn’t see</h3><p class="xp-msg" data-note><small>Farah to Amna, an hour ago</small>“I’ll add you, give me a minute.”</p><p class="xp-msg" data-note><small>Farah to Bilal, ten minutes ago</small>“Sign-ups are closed.”</p></div></div>`; stage.querySelector('[tabindex]').focus({ preventScroll: true }); say('bad', 'Three staff, three answers.', 'Farah asked whoever was online. Each of you answered alone, and nobody knew what the others had said.'); };
    },
    fix({ stage, say }) {
      stage.append(make(`<div class="xp-cols"><div class="xp-feed" data-staff><h3 tabindex="-1">Ticket, staff only</h3><p class="xp-msg"><small>Farah</small>I can’t join the event. It says I’m not on the list?</p><p class="xp-msg" data-note><small>Note from Amna</small>I said I’d add her. Not done yet.</p></div><div class="xp-feed" data-member><h3>What Farah sees</h3><p class="xp-msg" data-mine>I can’t join the event. It says I’m not on the list?</p></div></div>`), make(`<div class="s-chips">${chip('Reply: you’re on the list now', 'data-do="reply"')}${chip('Add a note for the team', 'data-do="note"')}</div>`));
      stage.onclick = e => { const what = e.target.dataset.do; if (!what) return; e.target.disabled = true; stage.querySelector('[data-staff]').append(make(what === 'reply' ? '<p class="xp-msg" data-mine>You’re on the list now.</p>' : '<p class="xp-msg" data-note><small>Note from you</small>Added her. Check the list before Friday.</p>')); if (what === 'reply') stage.querySelector('[data-member]').append(make('<p class="xp-msg"><small>Staff</small>You’re on the list now.</p>')); (stage.querySelector('[data-do]:not([disabled])') ?? stage.querySelector('[tabindex]')).focus({ preventScroll: true }); what === 'reply' ? say('good', 'One answer, from the team.', 'You could read what Amna promised before you wrote. Farah didn’t need to know who was on duty.') : say('good', 'The note stays with staff.', 'Farah’s side hasn’t changed. Whoever opens the ticket next will see it.'); };
    },
  },
  'prize-draw': {
    task: ['Every day someone checks in is one ticket for the draw. The check-ins are screenshots in a chat. How many days did Chen check in?', 'The same chat, counted for you. Settle the order first, then watch the race.'],
    chat: [['Mon', 'Chen'], ['Mon', 'Amna'], ['Mon', 'Dana'], ['Tue', 'Bilal'], ['Tue', 'Chen'], ['Tue', 'Chen', 'oops, wrong one before'], ['Tue', 'Dana'], ['Wed', 'Amna'], ['Wed', 'Emir'], ['Wed', 'Dana'], ['Thu', 'Chen'], ['Thu', 'Bilal'], ['Thu', 'Dana'], ['Fri', 'Farah', 'nice one Chen'], ['Fri', 'Chen'], ['Fri', 'Dana'], ['Fri', 'Amna']],
    problem({ stage, say }) {
      stage.append(make(`<div class="xp-feed" tabindex="0" role="region" aria-label="Chat" style="height:300px;overflow-y:auto">${this.chat.map(([day, who, text]) => `<p class="xp-msg"><small>${day} · ${who}</small>${text ? `${text} ` : ''}[screenshot of today’s score]</p>`).join('')}</div>`), make(`<div class="s-chips" role="group" aria-label="Days">${[2, 3, 4, 5, 6].map(n => chip(n, `data-n="${n}"`)).join('')}</div>`));
      stage.onclick = e => { const n = +e.target.dataset.n; if (!n) return; n === 4 ? say('good', 'Four. That’s right.', 'Chen posted twice on Tuesday, and that counts once. Now do Amna, Bilal, Dana, Emir, Farah and everyone else, and be ready to prove it.') : say('bad', `Not ${n}.`, n === 5 ? 'Chen posted twice on Tuesday, and a day counts once. Chen would have had a ticket too many, and nobody would have known.' : 'Someone would now have the wrong chance of winning, and nobody would have known.'); };
    },
    fix({ stage, say }) {
      const names = ['Amna', 'Bilal', 'Chen', 'Dana', 'Emir', 'Farah'], days = names.map(n => new Set(this.chat.filter(m => m[1] === n).map(m => m[0])).size); let order;
      const below = n => { const limit = 2 ** 32 - (2 ** 32 % n); let r; do r = crypto.getRandomValues(new Uint32Array(1))[0]; while (r >= limit); return r % n; };
      // One ticket is drawn at a time, and a name leaves the bowl once it is on the shortlist.
      const shortlist = size => { const left = names.map((name, i) => ({ name, n: days[i] })), picked = []; while (picked.length < size) { let at = below(left.reduce((sum, p) => sum + p.n, 0)); picked.push(...left.splice(left.findIndex(p => (at -= p.n) < 0), 1)); } return picked.map(p => p.name); };
      stage.append(make(`<div>${names.map((n, i) => `<div class="xp-row"><span>${n}</span><em>${days[i]} ${days[i] === 1 ? 'ticket' : 'tickets'}</em></div>`).join('')}</div>`), make(`<div class="s-chips">${chip('Settle the order', 'data-do="settle"')}${chip('Start the race', 'data-do="race" disabled')}</div>`), make('<div data-out></div>'));
      const out = stage.querySelector('[data-out]'), race = stage.querySelector('[data-do=race]');
      stage.onclick = e => {
        const what = e.target.dataset.do; if (!what) return;
        if (what === 'settle') { order = shortlist(4); for (let i = order.length - 1; i > 0; i--) { const j = below(i + 1); [order[i], order[j]] = [order[j], order[i]]; } race.disabled = false; out.innerHTML = `<h3>Settled before anything moves</h3><p class="xp-in">${order.map((n, i) => `${i + 1}. ${n}`).join('&ensp;')}</p>`; say('', 'The result exists now.', 'Tickets decided who made the shortlist of four. In the race everyone has the same chance, and random numbers have already settled it.'); }
        else { const lanes = names.filter(n => order.includes(n)); out.innerHTML = `<h3>Settled: ${order.join(', ')}</h3>${lanes.map(n => `<div class="xp-lane"><span>${n}</span></div>`).join('')}`; const ends = lanes.map(n => 86 - order.indexOf(n) * 9); requestAnimationFrame(() => requestAnimationFrame(() => out.querySelectorAll('.xp-lane span').forEach((s, i) => { s.style.setProperty('--run', calm() ? '0s' : `${2 + (i * 7) % 4 * 0.25}s`); s.style.left = `${ends[i]}%`; }))); say('good', `${order[0]} wins, as settled.`, 'The race only shows the result. It never decides it.'); }
      };
    },
  },
  'map-assistant': {
    task: ['Your teammate types: “Go in on the left, wait by the crates, then we push.” Where do you go?', 'The same plan, drawn on the map.'],
    map: extra => `<svg class="xp-map" viewBox="0 0 640 400"><path class="wall" d="M320 350V210M130 210H510M130 210V100M510 210V100M320 210V80"/><rect class="room" x="250" y="310" width="140" height="70" rx="12"/><rect class="room" x="60" y="50" width="150" height="110" rx="12"/><rect class="room" x="430" y="50" width="150" height="110" rx="12"/><rect class="room" x="260" y="40" width="120" height="90" rx="12"/><text x="292" y="350">Start</text><text x="74" y="76">Crates</text><text x="444" y="76">Crates</text><text x="284" y="66">Goal</text>${extra}</svg>`,
    problem({ stage, say }) {
      const spots = { A: [135, 115], B: [505, 115], C: [320, 175] };
      // Only the drawing changes, so the button that was pressed keeps the focus.
      const draw = extra => stage.querySelector('.xp-map').replaceWith(make(this.map(extra)));
      stage.append(make(this.map('')), make(`<div class="s-chips" role="group" aria-label="Where do you go?">${Object.keys(spots).map(k => chip(k, `data-go="${k}"`)).join('')}</div>`));
      const buttons = Object.entries(spots).map(([k, [x, y]]) => `<g class="spot" data-go="${k}"><circle cx="${x}" cy="${y}" r="22"/><text x="${x}" y="${y + 5}">${k}</text></g>`).join(''); draw(buttons);
      stage.onclick = e => { const k = e.target.closest('[data-go]')?.dataset.go; if (!k) return; const them = k === 'B' ? [135, 115] : [505, 115]; draw(`<circle class="me" cx="${spots[k][0]}" cy="${spots[k][1]}" r="15"/><circle class="them" cx="${them[0]}" cy="${them[1]}" r="15"/><text x="${spots[k][0]}" y="${spots[k][1] + 36}" text-anchor="middle">You</text><text x="${them[0]}" y="${them[1] + 36}" text-anchor="middle">Teammate</text>`); say('bad', 'You are on your own.', k === 'C' ? 'There are no crates here.' : `Your teammate meant ${k === 'A' ? 'their left, looking back from the goal' : 'your left, looking at the goal'}. There are crates on both sides, and the words fit either.`); };
    },
    fix({ stage, say }) {
      stage.append(make(this.map('<path class="route" d="M308 345V210H130V120"/><path class="route" d="M332 345V210H510V120"/><circle class="me" cx="308" cy="345" r="14" data-m="M0 0V-135H-178V-225"/><circle class="them" cx="332" cy="345" r="14" data-m="M0 0V-135H178V-225"/><text x="70" y="190">You</text><text x="522" y="190">Teammate</text>')), make(`<div class="s-chips">${chip('Run the plan', 'data-run')}</div>`));
      stage.onclick = e => { if (!('run' in e.target.dataset)) return; for (const dot of stage.querySelectorAll('[data-m]')) { dot.style.offsetPath = `path("${dot.dataset.m}")`; dot.style.offsetRotate = '0deg'; dot.style.transformBox = 'view-box'; const side = dot.classList.contains('me') ? -178 : 178; dot.style.offsetPath = ''; dot.animate([{ transform: 'none' }, { transform: 'translate(0,-135px)', offset: 0.33 }, { transform: `translate(${side}px,-135px)`, offset: 0.76 }, { transform: `translate(${side}px,-225px)` }], { duration: calm() ? 0 : 2600, fill: 'forwards', easing: 'linear' }); } say('good', 'Both of you, in the right place.', 'A line over the map can’t be read from the wrong side. That is what the drawing layer is for.'); };
    },
  },
  'oo-moderation-center': {
    task: ['You have just come on shift. Chen writes: “Why am I timed out? I didn’t do anything.” What do you do?', 'The same moment, with a case file.'],
    problem({ stage, say }) {
      stage.append(make('<div class="xp-feed"><h3>What you can see</h3><p class="xp-msg"><small>Chen</small>Why am I timed out? I didn’t do anything.</p><p class="xp-msg" data-gone><small># art</small>Message deleted</p><p class="xp-msg" data-note><small>Server</small>Chen, timed out for a day. No reason given.</p></div>'), make(`<div class="s-chips" role="group" aria-label="What do you do?">${chip('Lift the timeout', 'data-a="lift"')}${chip('Keep it', 'data-a="keep"')}${chip('Look for the reason', 'data-a="look"')}</div>`));
      const answers = { lift: ['You undid a fair decision.', 'Chen had posted someone else’s drawing as their own. The proof was in the message that is gone.'], keep: ['You can’t tell Chen why.', 'You are defending a decision you know nothing about, and Chen has every reason to be upset.'], look: ['There is nothing to find.', 'The message is deleted, the timeout has no reason, and the moderator who set it is asleep.'] };
      stage.onclick = e => { const a = answers[e.target.dataset.a]; if (a) say('bad', ...a); };
    },
    fix({ stage, say }) {
      const notice = { English: ['en', 'Your post used another member’s drawing without credit. You are timed out for one day.'], 日本語: ['ja', '他のメンバーの絵をクレジットなしで投稿したため、1日間のタイムアウトになりました。'], 한국어: ['ko', '다른 멤버의 그림을 출처 없이 게시하여 하루 동안 타임아웃되었습니다.'], 繁體中文: ['zh-Hant', '你未註明出處便張貼其他成員的畫作，因此被禁言一天。'] };
      const steps = [
        ['Open the case', () => ['<p class="xp-msg"><small>Kept as evidence, # art</small>“Drew this today!” [picture]</p><p class="xp-msg" data-note><small>Report from Farah</small>That’s my drawing.</p><p class="xp-msg" data-note><small>Reason, by Bilal</small>Posted a drawing without credit. Second time.</p>', 'The message is gone. The evidence isn’t.', 'You know what happened, who reported it and why Bilal acted.']],
        ['Send it to senior staff', () => ['<p class="xp-msg" data-note><small>Senior review</small>Two cases side by side. Approve a ban, or a timeout?</p><p class="xp-msg" data-note><small>Dana, senior staff</small>Timeout, one day.</p>', 'Someone else checks the hard ones.', 'When another strike could mean a ban, senior staff read the earlier cases first. The record shows what they chose.']],
        ['Tell Chen why', () => [`<div><div class="s-chips" role="group" aria-label="Language">${Object.keys(notice).map((n, i) => chip(n, `data-l="${n}" aria-pressed="${!i}"`)).join('')}</div><p class="xp-msg" style="margin-top:12px" lang="en" data-notice><small>Private notice</small><span>${notice.English[1]}</span></p></div>`, 'Chen gets an explanation in private.', 'And you can see whether it arrived. Try another language.']],
      ]; let n = 0; const feed = make('<div class="xp-feed"><h3>Case file</h3></div>'), next = make(`<div class="s-chips">${chip(steps[0][0], 'data-next')}</div>`); stage.append(feed, next);
      stage.onclick = e => { if ('next' in e.target.dataset) { const [html, title, text] = steps[n++][1](); const t = document.createElement('template'); t.innerHTML = html; feed.append(t.content); say('good', title, text); if (steps[n]) e.target.textContent = steps[n][0]; else { next.remove(); feed.querySelector('[data-l]').focus(); } } const l = e.target.dataset.l; if (l) { feed.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); const p = feed.querySelector('[data-notice]'); p.lang = notice[l][0]; p.querySelector('span').textContent = notice[l][1]; } };
    },
  },
};

const it = all[slug];
if (it) {
  const box = make(`<section class="xp" aria-label="Try the problem"><div class="xp__side"><div class="xp__phase" role="group" aria-label="Before and after"><button type="button" data-phase="0">The problem</button><button type="button" data-phase="1">What I built</button></div><p class="xp__task"></p><div class="xp__say" role="status"></div><div class="s-chips"><button class="s-button label" type="button" data-on></button><button class="s-button s-button--quiet label" type="button" data-again>Start over</button></div></div><div class="xp__stage"></div></section>`);
  document.querySelector('.open__in').append(box);
  const say = (kind, title, text) => { const p = box.querySelector('.xp__say'); p.dataset.is = kind; p.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), text ?? ''); };
  let phase = 0;
  const show = next => {
    phase = next; const stage = document.createElement('div'); stage.className = 'xp__stage'; box.querySelector('.xp__stage').replaceWith(stage);
    box.querySelectorAll('[data-phase]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === phase)));
    box.querySelector('.xp__task').textContent = it.task[phase]; box.querySelector('[data-on]').textContent = phase ? 'Go to the full demo' : 'Now with what I built';
    say('', phase ? 'Your turn again.' : 'Your turn.', ''); it[phase ? 'fix' : 'problem']({ stage, say });
  };
  box.querySelector('.xp__phase').onclick = e => { if (e.target.dataset.phase) show(+e.target.dataset.phase); };
  box.querySelector('[data-again]').onclick = () => show(phase);
  box.querySelector('[data-on]').onclick = () => { if (!phase) { show(1); box.querySelector('[data-phase="1"]').focus({ preventScroll: true }); } else document.querySelector('.sheet > .s-spread .part').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); };
  show(0);
  // Going back to Frozen starts it over.
  new MutationObserver(() => { if (!root.dataset.theme.startsWith('live')) show(0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
}
