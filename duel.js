// Purrdex duels: battle a friend with 3 of your own animals.
// Rules live in the database (../supabase/duels.sql), so picks stay hidden until both of you have moved.
// This file adds the Duels screens to the app through window.PD_EXT. app.js shares what it needs as window.PD.
{
const P = window.PD;
if (P && typeof DUEL_STATS !== 'undefined') {
const { S, sb, esc, sv, I, doodle, render, push, pop, replaceTop, topScreen, toast, thumb, fp, nameOf, profOf, avatarHtml,
  species, mineList, listOf, isFriend, holdRenders, haptic, loadProfiles, low, cardStyle, cardCls } = P;

const D = { list: [], loaded: false, moves: {}, squad: [], pick: null, allin: false, sheet: null, busy: false, chan: null, anim: null, err: '' };
const STAT = { str: 'Strength', spd: 'Speed', smt: 'Smarts' };
const BEATS = { str: 'smt', smt: 'spd', spd: 'str' };
const BONUS = { rare: 2, uncommon: 1, common: 0 };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const A = (el, kf, o) => el ? el.animate(kf, Object.assign({ duration: 500, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)' }, o)).finished.catch(() => {}) : Promise.resolve();
const $ = s => document.querySelector(s);

// ---------- stats from the real animal ----------
function baseStats(s) {
  const r = DUEL_STATS[low(s.match)] || DUEL_STATS[low(s.name)] || DUEL_CAT_STATS[s.cat] || DUEL_CAT_STATS.other;
  return { sta: r[0], str: r[1], spd: r[2], smt: r[3], sig: { name: r[4], type: r[5], says: r[6] } };
}
function shownStats(s) { const b = baseStats(s), x = BONUS[s.rarity] || 0; return { ...b, str: b.str + x, spd: b.spd + x, smt: b.smt + x }; }
const sendCard = s => { const b = baseStats(s); return { sid: s.id, sta: b.sta, str: b.str, spd: b.spd, smt: b.smt, sig: b.sig }; };
// a friend's best 3 (only used when that friend is a demo friend, who can't pick for themselves)
function bestThree(uid) {
  const sum = s => { const t = shownStats(s); return t.str + t.spd + t.smt + t.sta; };
  return species(listOf(uid)).sort((a, b) => sum(b) - sum(a)).slice(0, 3);
}

// ---------- duel helpers ----------
const side = d => d.a === S.uid ? 'a' : 'b';
const oside = d => d.a === S.uid ? 'b' : 'a';
const other = d => d.a === S.uid ? d.b : d.a;
const squadOf = (d, x) => (x === 'a' ? d.a_squad : d.b_squad) || [];
const myTurn = d => (d.status === 'invited' && d.b === S.uid) || (d.status === 'active' && !d[side(d) + '_ready']);
const open = d => d.status === 'invited' || d.status === 'active';
const seenRound = id => { try { return +localStorage.getItem('pd-duel-' + id) || 0; } catch { return 0; } };
const markSeen = (id, r) => { try { localStorage.setItem('pd-duel-' + id, String(r)); } catch {} };
const shownEnd = id => { try { return !!localStorage.getItem('pd-duel-end-' + id); } catch { return false; } };
const markEnd = id => { try { localStorage.setItem('pd-duel-end-' + id, '1'); } catch {} };
const findDuel = id => D.list.find(x => x.id === id);
function totals() {
  let pts = 0, w = 0, l = 0;
  for (const d of D.list) if (d.status === 'done') { pts += d[side(d) + '_points'] || 0; if (d.winner === S.uid) w++; else if (d.winner) l++; }
  return { pts, w, l };
}
function record(uid) {
  let w = 0, l = 0;
  for (const d of D.list) if (d.status === 'done' && other(d) === uid) { if (d.winner === S.uid) w++; else if (d.winner) l++; }
  return { w, l };
}
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ---------- loading ----------
async function load() {
  if (!S.uid) return;
  const { data, error } = await sb.from('duels').select('*').or(`a.eq.${S.uid},b.eq.${S.uid}`).order('updated_at', { ascending: false }).limit(200);
  if (error) { D.loaded = true; D.err = 'Duels need a quick database update. See the README.'; render(); return; }
  D.list = data || []; D.loaded = true; D.err = '';
  await loadProfiles(D.list.map(other));
  const act = D.list.filter(d => d.status === 'active').map(d => d.id);
  if (act.length) {
    const { data: mv } = await sb.from('duel_moves').select('duel_id, round, move').in('duel_id', act);
    D.moves = {};
    for (const m of mv || []) { const d = findDuel(m.duel_id); if (d && d.round === m.round) D.moves[d.id] = m.move; }
  }
  render();
}
function upsert(row) {
  const i = D.list.findIndex(x => x.id === row.id);
  const before = i >= 0 ? D.list[i] : null;
  if (i >= 0) D.list[i] = row; else D.list.unshift(row);
  if (before && before.round !== row.round) delete D.moves[row.id];
  return before;
}
function listen() {
  if (D.chan) sb.removeChannel(D.chan);
  const on = async p => {
    const row = p.new; if (!row || !row.id) return;
    const before = upsert(row);
    await loadProfiles([other(row)]);
    const t = topScreen(), here = t && t.type === 'duel' && t.id === row.id;
    if (!here) {
      if (!before && row.b === S.uid && row.status === 'invited') toast(`${nameOf(row.a)} challenged you to a duel`);
      else if (before && row.status === 'done' && before.status !== 'done') toast(`Your duel with ${nameOf(other(row))} is over`);
      else if (before && row.round > before.round) toast(`Round ${before.round} played against ${nameOf(other(row))}. Your move.`);
      else if (before && before.status === 'invited' && row.status === 'active') toast(`${nameOf(other(row))} accepted your duel`);
    }
    if (!D.anim) render();
  };
  D.chan = sb.channel('pd-duels-' + S.uid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'duels', filter: 'a=eq.' + S.uid }, on)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'duels', filter: 'b=eq.' + S.uid }, on)
    .subscribe();
}
const ping = (id, ev) => sb.functions.invoke('notify', { body: { kind: 'duel', id, ev } }).catch(() => {});
const errText = e => {
  const m = String((e && (e.message || e.details)) || e || '');
  if (/not_friends/.test(m)) return 'You can only duel friends.';
  if (/already_moved/.test(m)) return "You've already moved this round.";
  if (/not_charged/.test(m)) return 'Your signature move needs a full charge.';
  if (/squad_needs_3|same_animal/.test(m)) return 'Pick 3 different animals.';
  if (/function|does not exist|schema cache/.test(m)) return 'Duels need a quick database update first. See the README.';
  return "That didn't go through. Check your connection and try again.";
};

// ---------- screens ----------
function back(title, right = '') {
  return `<header class="top dhead"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>${title}</h1>${right}</header>`;
}
function rowFor(d) {
  const o = other(d), me = side(d), ko = d.state && d.state.ko ? d.state.ko : { a: 0, b: 0 };
  let line = '', right = '';
  if (d.status === 'invited') { line = d.b === S.uid ? 'Challenged you' : 'Waiting for them to accept'; right = d.b === S.uid ? '<span class="dgo">Play</span>' : ''; }
  else if (d.status === 'active') { line = `Round ${d.round} · ${ko[me]} to ${ko[oside(d)]}`; right = myTurn(d) ? '<span class="dgo">Play</span>' : '<span class="dwait">Their move</span>'; }
  else if (d.status === 'declined') line = d.ended === 'cancelled' ? 'Cancelled' : 'Declined';
  else {
    const mine = d[me + '_points'] || 0;
    line = d.ended === 'draw' ? `Draw, ${ko[me]} to ${ko[oside(d)]}` : d.ended === 'gave_up' ? (d.winner === S.uid ? `${nameOf(o)} gave up` : 'You gave up')
      : d.winner === S.uid ? `You won ${ko[me]} to ${ko[oside(d)]}` : `You lost ${ko[me]} to ${ko[oside(d)]}`;
    right = `<span class="dpts">+${mine}</span>`;
  }
  return `<button class="drow" data-act="duelOpen" data-id="${esc(d.id)}">${avatarHtml(profOf(o), 48)}<span class="dt"><b>${esc(nameOf(o))}</b><span>${esc(line)}</span></span>${right}</button>`;
}
function vDuels() {
  const t = totals();
  const mine = D.list.filter(d => open(d) && myTurn(d)), theirs = D.list.filter(d => open(d) && !myTurn(d)), done = D.list.filter(d => !open(d)).slice(0, 12);
  const sec = (h, list) => list.length ? `<h2 class="dsec">${h}</h2>${list.map(rowFor).join('')}` : '';
  return `${back('Duels', `<button class="ib" data-act="duelHow" aria-label="How to play">${sv('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.2"/>', 24)}</button>`)}
  <main class="duels">
    <div class="dpoints"><div><span class="k">Your points</span><b>${t.pts}</b></div><div class="rec"><b>${t.w}</b> ${t.w === 1 ? 'win' : 'wins'}<br><b>${t.l}</b> ${t.l === 1 ? 'loss' : 'losses'}</div></div>
    ${D.err ? `<p class="err">${esc(D.err)}</p>` : ''}
    ${!D.loaded ? '<p class="empty"><span class="dots">Loading</span></p>' : D.list.length ? sec('Your move', mine) + sec('Waiting', theirs) + sec('Done', done)
      : `<div class="empty"><div>${doodle('lizard', 64)}</div><p>Pick 3 of your animals and challenge a friend. You take turns whenever you like.</p></div>`}
  </main>
  <div class="dfoot"><button class="btn dark wide" data-act="duelNew">New duel</button></div>`;
}

function vSquad(t) {
  const uid = t.uid, d = t.id ? findDuel(t.id) : null, mineSp = species(mineList());
  if (mineSp.length < 3) return `${back('Pick your squad')}<main><div class="empty"><div>${doodle('koala', 64)}</div><p>You need 3 different animals to duel. You've found ${mineSp.length} so far.</p><button class="btn brown" data-act="camera">Add an animal</button></div></main>`;
  D.squad = D.squad.filter(id => mineSp.some(s => s.id === id));
  const sel = D.squad;
  const tiles = mineSp.map(s => { const st = shownStats(s), on = sel.includes(s.id);
    return `<button class="sqt${on ? ' on' : ''}${s.rarity !== 'common' ? ' r-' + s.rarity : ''}" data-act="squadToggle" data-id="${esc(s.id)}" aria-pressed="${on}" aria-label="${esc(s.name)}, strength ${st.str}, speed ${st.spd}, smarts ${st.smt}">
      <span class="im${cardCls(S.uid)}" style="${cardStyle(S.uid)}"><img src="${esc(thumb(s.path))}" alt="" loading="lazy"${fp(s)}>${on ? `<i class="ck">${sv(I.check, 16, 2.8, '#F4F0E4')}</i>` : ''}</span>
      <b>${esc(s.name)}</b><small>${st.str} · ${st.spd} · ${st.smt}</small></button>`; }).join('');
  const picked = sel.map(id => mineSp.find(s => s.id === id)).filter(Boolean);
  const label = d ? 'Accept and play' : `Challenge ${nameOf(uid)}`;
  return `${back('Pick your squad', d ? `<button class="dlink" data-act="duelDecline" data-id="${esc(d.id)}">Decline</button>` : '')}
  <main class="squad">
    <p class="lead">${d ? `${esc(nameOf(uid))} challenged you. Pick 3 to play.` : `Pick 3 for your duel with <b>${esc(nameOf(uid))}</b>.`}</p>
    <p class="key">Strength · speed · smarts</p>
    <div class="sqgrid">${tiles}</div>
  </main>
  <div class="dfoot sqfoot"><div class="slots">${[0, 1, 2].map(i => picked[i] ? `<img src="${esc(thumb(picked[i].path))}" alt=""${fp(picked[i])}>` : '<i></i>').join('')}<span>${sel.length} of 3</span></div>
    <button class="btn dark wide" data-act="squadSend" ${sel.length === 3 && !D.busy ? '' : 'disabled'}>${D.busy ? '<span class="dots">Sending</span>' : esc(label)}</button></div>`;
}

// what the battle shows: the real state, or the state just before the last round while it plays out
function viewState(d, before) {
  const st = d.state, me = side(d), op = oside(d);
  const v = { hp: { a: [...st.hp.a], b: [...st.hp.b] }, front: { ...st.front }, charge: { ...st.charge }, ko: { ...st.ko } };
  if (before && d.last) {
    const L = d.last;
    v.front = { a: L.fa, b: L.fb };
    v.hp.a[L.fa] = Math.min(squadOf(d, 'a')[L.fa].sta, st.hp.a[L.fa] + L.db - L.ha);
    v.hp.b[L.fb] = Math.min(squadOf(d, 'b')[L.fb].sta, st.hp.b[L.fb] + L.da - L.hb);
    if (L.koa) v.ko.b--; if (L.kob) v.ko.a--;
    v.hp.a[L.fa] = Math.max(1, v.hp.a[L.fa]); v.hp.b[L.fb] = Math.max(1, v.hp.b[L.fb]);
  }
  return { v, me, op };
}
const pct = (hp, max) => Math.max(0, Math.min(100, Math.round(hp / max * 100)));
const dots = (hp, front) => `<span class="sqdots" aria-hidden="true">${hp.map((h, i) => `<i class="${h <= 0 ? 'out' : ''}${i === front ? ' on' : ''}"></i>`).join('')}</span>`;
const pips = n => `<span class="pips" aria-label="Charge ${n} of 3">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

function vBattle(d, before) {
  const o = other(d), { v, me, op } = viewState(d, before);
  const mySq = squadOf(d, me), opSq = squadOf(d, op), mc = mySq[v.front[me]], oc = opSq[v.front[op]];
  const ready = d[op + '_ready'], locked = !!d[me + '_ready'];
  const pill = locked ? `Waiting on ${esc(nameOf(o))}` : ready ? `${esc(nameOf(o))} is ready` : 'Your move';
  const charge = v.charge[me], sigOk = charge >= 3;
  const pk = D.pick && D.pick.duel === d.id ? D.pick : null;
  const chosen = D.moves[d.id];
  const lockLabel = !pk ? 'Pick a move' : pk.kind === 'sig' ? `Use ${mc.sig.name}` : pk.kind === 'swap' ? `Swap to ${mySq[pk.to].name}` : `Lock in ${STAT[pk.stat].toLowerCase()}${D.allin ? ', all in' : ''}`;
  const moveWords = m => !m ? '' : m.kind === 'sig' ? mc.sig.name : m.kind === 'swap' ? `swap to ${mySq[m.to] ? mySq[m.to].name : 'your next animal'}` : `${STAT[m.stat].toLowerCase()}${m.allin ? ', all in' : ''}`;
  const controls = before ? '<div class="dctl"></div>' : locked ? `<div class="dlocked"><b>You picked ${esc(moveWords(chosen) || 'your move')}.</b><span>${ready ? '' : `${esc(nameOf(o))} hasn't moved yet. We'll let you know.`}</span><button class="dlink" data-act="duelGiveUpAsk">Give up</button></div>`
    : `<div class="dctl">
      <button class="dsig${sigOk ? ' ok' : ''}${pk && pk.kind === 'sig' ? ' pick' : ''}" data-act="duelSig" ${sigOk ? '' : 'aria-disabled="true"'}><span><b>${esc(mc.sig.name)}</b><small>${sigOk ? esc(DUEL_SIG_WORDS[mc.sig.type]) : 'Charges every round, faster when you get hit'}</small></span>${pips(charge)}</button>
      <div class="dmoves">${['str', 'spd', 'smt'].map(k => `<button class="mv${pk && pk.kind === 'stat' && pk.stat === k ? ' pick' : ''}" data-act="duelStat" data-k="${k}"><b>${mc[k]}</b><span>${STAT[k].toUpperCase()}</span></button>`).join('')}</div>
      <div class="drow2"><button class="allin${D.allin ? ' on' : ''}" data-act="duelAllin" role="switch" aria-checked="${D.allin}"><i></i>All in</button><button class="dswap" data-act="duelSwapOpen" ${v.hp[me].filter(h => h > 0).length > 1 ? '' : 'disabled'}>Swap</button></div>
      <button class="btn dark wide" data-act="duelLock" ${pk && !D.busy ? '' : 'disabled'}>${D.busy ? '<span class="dots">Locking in</span>' : esc(lockLabel)}</button>
    </div>`;
  return `<header class="top dhead"><button class="ib" data-act="pop" aria-label="Back">${sv(I.back, 24, 2)}</button><h1>Vs ${esc(nameOf(o))}</h1><span class="dpill${locked ? '' : ' go'}">${pill}</span></header>
  <main class="battle">
    <div class="dopp${cardCls(o)}" id="dopp" style="${cardStyle(o)}"><span class="art"><img src="${esc(thumb(oc.path))}" alt=""${fp(oc)}></span>
      <span class="ob"><b>${esc(oc.name)}</b><span class="bar"><i id="dobar" style="width:${pct(v.hp[op][v.front[op]], oc.sta)}%"></i></span></span>${dots(v.hp[op], v.front[op])}<span class="dchip" id="dochip"></span></div>
    <div class="dme${cardCls(S.uid)}" id="dme" style="${cardStyle(S.uid)}">
      <div class="photo" id="dphoto"><img src="${esc(thumb(mc.path))}" alt=""${fp(mc)}></div>
      <div class="nm"><b>${esc(mc.name)}</b>${dots(v.hp[me], v.front[me])}</div>
      <span class="bar"><i id="dmbar" style="width:${pct(v.hp[me][v.front[me]], mc.sta)}%"></i></span><span class="dchip mine" id="dmchip"></span>
    </div>
    ${controls}
  </main>`;
}

function vResult(d) {
  const o = other(d), me = side(d), ko = d.state.ko, mySq = squadOf(d, me), hp = d.state.hp[me];
  const won = d.winner === S.uid, draw = d.ended === 'draw';
  const title = draw ? 'Draw' : won ? 'You won' : `${esc(nameOf(o))} won`;
  const sub = d.ended === 'gave_up' ? (won ? `${esc(nameOf(o))} gave up` : 'You gave up') : `${ko[me]} to ${ko[oside(d)]} against ${esc(nameOf(o))}`;
  const r = record(o);
  return `${back('')}<main class="result">
    <div class="rhero"><h1 id="rtitle">${title}</h1><p>${sub}</p></div>
    <div class="rsq">${mySq.map((c, i) => `<span class="rc${hp[i] <= 0 ? ' out' : ''}${cardCls(S.uid)}" style="${cardStyle(S.uid)}"><img src="${esc(thumb(c.path))}" alt=""${fp(c)}><b>${esc(c.name)}</b></span>`).join('')}</div>
    <div class="rrec"><div><span class="k">You and ${esc(nameOf(o))}</span><b>${plural(r.w, 'win', 'wins')}, ${plural(r.l, 'loss', 'losses')}</b></div><div class="rp"><span class="k">Points</span><b>+${d[me + '_points'] || 0}</b></div></div>
    <p class="rnote">3 for a win and 1 for each animal you knock out.</p>
  </main>
  <div class="dfoot row2"><button class="btn line" data-act="pop">Done</button><button class="btn dark" data-act="duelWith" data-uid="${esc(o)}">Rematch</button></div>`;
}

function vInvited(d) {
  const o = other(d);
  return `${back('Duel')}<main><div class="empty"><div>${avatarHtml(profOf(o), 76)}</div><p>Waiting for ${esc(nameOf(o))} to pick their squad. We'll let you know when they accept.</p>
    <div class="rsq small">${squadOf(d, 'a').map(c => `<span class="rc${cardCls(S.uid)}" style="${cardStyle(S.uid)}"><img src="${esc(thumb(c.path))}" alt=""${fp(c)}><b>${esc(c.name)}</b></span>`).join('')}</div>
    <button class="dlink" data-act="duelGiveUp">Cancel duel</button></div></main>`;
}

function vDuel(t) {
  const d = findDuel(t.id);
  if (!d) return `${back('Duel')}<main><p class="empty"><span class="dots">Loading</span></p></main>`;
  if (d.status === 'invited') return d.b === S.uid ? vSquad({ uid: d.a, id: d.id }) : vInvited(d);
  if (d.status === 'declined') return `${back('Duel')}<main><div class="empty"><p>${d.ended === 'cancelled' ? 'This duel was cancelled.' : `${esc(nameOf(other(d)))} said not now to this duel.`}</p></div></main>`;
  const pending = d.last && d.last.round > seenRound(d.id);
  if (pending || D.anim === d.id) { if (!D.anim) setTimeout(() => reveal(d.id), 30); return vBattle(d, true); }
  if (d.status === 'done') return vResult(d);
  return vBattle(d, false);
}

// ---------- sheets ----------
function sheet() {
  if (S.sheet !== 'pdx' || !D.sheet) return '';
  const wrap = (label, inner) => `<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="${label}">${inner}</div></div>`;
  if (D.sheet === 'friends') {
    const fr = S.friends.filter(isFriend);
    return wrap('Pick a friend', `<h2>Who do you want to duel?</h2>${fr.length ? `<div class="dfr">${fr.map(f => `<button data-act="duelPickFriend" data-uid="${esc(f)}">${avatarHtml(profOf(f), 40)}<b>${esc(nameOf(f))}</b></button>`).join('')}</div>` : '<p class="empty">Add a friend first.</p>'}`);
  }
  const t = topScreen(), d = t && t.type === 'duel' ? findDuel(t.id) : null;
  if (D.sheet === 'swap' && d) {
    const me = side(d), sq = squadOf(d, me), hp = d.state.hp[me], f = d.state.front[me];
    return wrap('Swap animal', `<h2>Swap to</h2><p class="muted" style="margin:0">Swapping uses your turn, and your new animal takes the hit.</p>
      <div class="dfr">${sq.map((c, i) => i === f || hp[i] <= 0 ? '' : `<button data-act="duelSwapTo" data-i="${i}"><img src="${esc(thumb(c.path))}" alt=""${fp(c)}><b>${esc(c.name)}</b><small>${hp[i]} stamina</small></button>`).join('')}</div>`);
  }
  if (D.sheet === 'giveup') return wrap('Give up', `<h2 style="text-align:center">Give up this duel?</h2><p style="margin:0;text-align:center">${d ? esc(nameOf(other(d))) : 'They'} win${d ? 's' : ''} and gets the points.</p>
      <button class="btn wide burnnow" data-act="duelGiveUp">Give up</button><button class="btn wide muted" data-act="closeSheet">Keep playing</button>`);
  if (D.sheet === 'how') return wrap('How to play', `<h2>How to play</h2><div class="dhow">
      <p><b>Pick 3 animals.</b> Their stats come from the real animal, and rare cards get a bonus.</p>
      <p><b>Each round, pick in secret.</b> Strength beats smarts, smarts beats speed, speed beats strength. The winner hits for its number.</p>
      <p><b>Go all in</b> to double whatever happens that round.</p>
      <p><b>Signature moves</b> charge up every round, faster when you get hit. Use one to turn things around.</p>
      <p><b>Knock out 2 animals to win.</b> You get 3 points for a win and 1 for each knockout.</p></div>
      <button class="btn dark wide" data-act="closeSheet">Got it</button>`);
  return '';
}
const openSheet = k => { D.sheet = k; S.sheet = 'pdx'; render(); };
const closeSheet = () => { D.sheet = null; S.sheet = null; };

// ---------- actions ----------
function duelWith(uid) {
  const d = D.list.find(x => open(x) && other(x) === uid);
  if (d) return push({ type: 'duel', id: d.id });
  const last = D.list.find(x => x.status === 'done' && other(x) === uid);
  D.squad = last ? squadOf(last, side(last)).map(c => c.sid) : [];
  const t = topScreen();
  if (t && t.type === 'duel') replaceTop({ type: 'duelSquad', uid }); else push({ type: 'duelSquad', uid });
}
async function sendSquad() {
  const t = topScreen(); if (!t || D.busy) return;
  const mineSp = species(mineList()), cards = D.squad.map(id => mineSp.find(s => s.id === id)).filter(Boolean).map(sendCard);
  if (cards.length !== 3) return;
  D.busy = true; render();
  try {
    if (t.id) {
      const { data, error } = await sb.rpc('answer_duel', { did: t.id, squad: cards });
      if (error) throw error;
      upsert(data); ping(t.id, 'accept'); markSeen(t.id, 0);
      D.busy = false; replaceTop({ type: 'duel', id: t.id });
    } else {
      const opp = bestThree(t.uid);
      const { data: id, error } = await sb.rpc('create_duel', { opponent: t.uid, squad: cards, opp_squad: opp.length === 3 ? opp.map(sendCard) : null });
      if (error) throw error;
      await load(); ping(id, 'invite');
      D.busy = false; replaceTop({ type: 'duel', id });
    }
  } catch (e) { D.busy = false; toast(errText(e)); render(); }
}
async function lockIn() {
  const t = topScreen(), d = t && findDuel(t.id); if (!d || !D.pick || D.busy) return;
  const pk = D.pick, move = pk.kind === 'stat' ? { kind: 'stat', stat: pk.stat, allin: D.allin } : pk.kind === 'sig' ? { kind: 'sig' } : { kind: 'swap', to: pk.to };
  D.busy = true; render();
  const { data, error } = await sb.rpc('submit_move', { did: d.id, move });
  D.busy = false;
  if (error) { toast(errText(error)); render(); return; }
  D.pick = null; D.allin = false;
  const prevRound = d.round;
  upsert(data);
  if (data.round === prevRound && data.status === 'active') D.moves[d.id] = move;
  haptic();
  ping(d.id, data.status === 'done' ? 'done' : data.round > prevRound ? 'round' : 'ready');
  render(true);
}
async function giveUp() {
  const t = topScreen(), d = t && findDuel(t.id); closeSheet(); if (!d) { render(); return; }
  const { data, error } = await sb.rpc('give_up_duel', { did: d.id });
  if (error) { toast(errText(error)); render(); return; }
  upsert(data); markEnd(d.id); if (d.last) markSeen(d.id, d.last.round);
  if (data.status === 'done') ping(d.id, 'done');
  if (data.status === 'declined') pop(); else render(true);
}
async function decline(id) {
  const { data, error } = await sb.rpc('answer_duel', { did: id, squad: null });
  if (error) { toast(errText(error)); return; }
  upsert(data); toast('Duel declined'); pop();
}

// ---------- the round playing out ----------
function roundWords(d) {
  const L = d.last, me = side(d), op = oside(d), mm = L[me], tm = L[op];
  const mySq = squadOf(d, me), opSq = squadOf(d, op);
  const mc = mySq[L['pf' + me]], oc = opSq[L['pf' + op]];
  const mt = L['t' + me], tt = L['t' + op];
  const isSig = x => ['strike', 'shield', 'drain'].includes(x);
  const dealt = L['d' + me], took = L['d' + op], healed = L['h' + me], theyHealed = L['h' + op];
  const myNow = mySq[L['f' + me]], theirNow = opSq[L['f' + op]];
  let big = '', small = '';
  if (isSig(mt) && isSig(tt)) big = `${mc.sig.name} vs ${oc.sig.name}`;
  else if (isSig(mt)) big = `${mc.sig.name}!`;
  else if (isSig(tt)) big = `${nameOf(other(d))} used ${oc.sig.name}`;
  else if (mm.kind === 'swap' && tm.kind === 'swap') big = 'You both swapped';
  else if (mm.kind === 'swap') big = `You swapped to ${myNow.name}`;
  else if (tm.kind === 'swap') big = `${nameOf(other(d))} swapped to ${theirNow.name}`;
  else if (mm.stat === tm.stat) big = L.win ? `Both picked ${STAT[mm.stat].toLowerCase()}. ${L.win === me ? 'Yours' : 'Theirs'} was higher` : `Both picked ${STAT[mm.stat].toLowerCase()}. Even`;
  else { const w = L.win === me ? mm.stat : tm.stat; big = `${STAT[w]} beats ${STAT[BEATS[w]].toLowerCase()}`; }
  const bits = [];
  if (dealt) bits.push(`${theirNow.name} lost ${dealt}`);
  if (took) bits.push(`your ${myNow.name} lost ${took}`);
  if (healed) bits.push(`your ${myNow.name} got ${healed} back`);
  if (theyHealed) bits.push(`${theirNow.name} got ${theyHealed} back`);
  if (!bits.length) bits.push('Nobody got hit');
  small = bits.join(', ');
  small = small.charAt(0).toUpperCase() + small.slice(1) + (L.mult === 2 ? '. All in, so it doubled' : '');
  return { big, small };
}
const chipText = (d, x) => {
  const m = d.last[x], c = squadOf(d, x)[d.last['pf' + x]];
  return m.kind === 'sig' ? c.sig.name : m.kind === 'swap' ? 'Swap' : (m.allin ? 'All in · ' : '') + STAT[m.stat];
};

async function reveal(id) {
  const d = findDuel(id); if (!d || !d.last || D.anim) return;
  D.anim = id; holdRenders(6000);
  const L = d.last, me = side(d), op = oside(d);
  const done = () => { markSeen(id, L.round); D.anim = null; holdRenders(0); };
  if (calm()) { done(); if (d.status === 'done' && d.winner === S.uid && !shownEnd(id)) markEnd(id); render(true); return; }
  try {
    await wait(250);
    const mchip = $('#dmchip'), ochip = $('#dochip');
    if (mchip) mchip.textContent = chipText(d, me);
    if (ochip) ochip.textContent = chipText(d, op);
    const pop1 = [{ opacity: 0, transform: 'translateY(8px) scale(.6)' }, { opacity: 1, transform: 'none' }];
    A(mchip, pop1, { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    await A(ochip, pop1, { duration: 320, delay: 140, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    const w = roundWords(d);
    const ban = document.createElement('div'); ban.className = 'dban'; ban.innerHTML = `<b>${esc(w.big)}</b><small>${esc(w.small)}</small>`;
    document.body.appendChild(ban);
    const me1 = $('#dme'); if (me1) { const r = me1.getBoundingClientRect(), room = innerHeight - r.bottom; ban.style.top = (room > 150 ? r.bottom + Math.min(room / 2, 110) : r.top + r.height * 0.4) + 'px'; }
    await A(ban, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    await wait(500);
    // hits
    const st = d.state, hits = [];
    const hit = (cardSel, barSel, newHp, max, dmg, heal) => {
      const card = $(cardSel), bar = $(barSel); if (!card) return;
      if (dmg) { haptic(); hits.push(A(card, [{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 420, fill: 'none', easing: 'linear' })); }
      const n = dmg - heal; if (n) { const f = document.createElement('span'); f.className = 'dnum' + (n < 0 ? ' up' : ''); f.textContent = n > 0 ? '−' + n : '+' + (-n); card.appendChild(f);
        hits.push(A(f, [{ opacity: 0, transform: 'translate(-50%,0) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-18px) scale(1.2)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-46px) scale(1)' }], { duration: 1100 }).then(() => f.remove())); }
      if (bar) hits.push(A(bar, [{ width: bar.style.width }, { width: pct(newHp, max) + '%' }], { duration: 650, easing: 'ease-in' }));
    };
    hit('#dopp', '#dobar', st.hp[op][L['f' + op]], squadOf(d, op)[L['f' + op]].sta, L['d' + me], L['h' + op]);
    hit('#dme', '#dmbar', st.hp[me][L['f' + me]], squadOf(d, me)[L['f' + me]].sta, L['d' + op], L['h' + me]);
    await Promise.all(hits);
    const theyOut = L['ko' + op], meOut = L['ko' + me];
    if (theyOut || meOut) {
      ban.innerHTML = `<b>${esc(theyOut && meOut ? 'Both knocked out' : theyOut ? `${squadOf(d, op)[L['f' + op]].name} is out` : `Your ${squadOf(d, me)[L['f' + me]].name} is out`)}</b>`;
      await wait(250);
      const fall = [{ transform: 'none', opacity: 1 }, { transform: 'translateY(40px) rotate(-7deg)', opacity: 0 }];
      if (theyOut) A($('#dopp'), fall, { duration: 520, easing: 'cubic-bezier(.5,0,.8,.4)' });
      if (meOut) A($('#dme'), fall, { duration: 520, easing: 'cubic-bezier(.5,0,.8,.4)' });
      await wait(900);
    } else await wait(700);
    await A(ban, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
    ban.remove();
    if (d.status === 'done' && !shownEnd(id)) {
      markEnd(id);
      if (d.winner === S.uid) { await spectacle(d); done(); render(true); popTitle(); return; }
    }
  } catch { /* if anything goes wrong, just show where the duel stands */ }
  done(); render(true);
  if (d.status === 'done') popTitle();
}
function popTitle() { const t = $('#rtitle'); A(t, [{ opacity: 0, transform: 'scale(2.2)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }

// the winning animal climbs out of its card, shouts, and flies off the screen
async function spectacle(d) {
  const me = side(d), sq = squadOf(d, me), hp = d.state.hp[me];
  const i = hp[d.state.front[me]] > 0 ? d.state.front[me] : Math.max(0, hp.findIndex(h => h > 0));
  const c = sq[i];
  const real = $('#dme'); if (!real) return;
  const made = [], add = (tag, cls, html, parent) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; (parent || document.body).appendChild(e); made.push(e); return e; };
  document.body.classList.add('pdshow');
  const dark = add('div', 'pddark'), rays = add('div', 'pdrays');
  // a copy of your card on top of everything, so the screen's scrolling area can't cut it off
  const r0 = real.getBoundingClientRect(), stage = add('div', 'pdstage'), card = real.cloneNode(true);
  card.removeAttribute('id'); card.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  Object.assign(card.style, { position: 'absolute', left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', margin: 0 });
  stage.appendChild(card); real.style.visibility = 'hidden';
  const photoBox = card.querySelector('.photo');
  A(dark, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
  A(rays, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 300 });
  rays.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 26000, iterations: Infinity });
  const dy = innerHeight * 0.52 - (r0.top + r0.height / 2);
  await A(card, [{ transform: 'none' }, { transform: `translateY(${dy}px) scale(1.02)` }], { duration: 700 });
  // a round cut-out of the animal, centred on where it is in the photo
  const pr = photoBox.getBoundingClientRect(), size = Math.min(pr.width * 0.62, pr.height * 0.92);
  const fx = c.fx != null ? c.fx : 50, fy = c.fy != null ? c.fy : 45;
  const f = add('div', 'pdfly', `<img src="${esc(thumb(c.path))}" alt="" style="object-position:${+fx}% ${+fy}%">`);
  Object.assign(f.style, { left: (pr.left + pr.width / 2 - size / 2) + 'px', top: (pr.top + pr.height / 2 - size / 2) + 'px', width: size + 'px', height: size + 'px' });
  const hole = add('div', 'pdhole'); Object.assign(hole.style, { left: f.style.left, top: f.style.top, width: f.style.width, height: f.style.height });
  const tilt = `translateY(${dy + 70}px) rotateX(58deg) scale(.96)`;
  A(card, [{ transform: `translateY(${dy}px) scale(1.02)` }, { transform: tilt }], { duration: 800, easing: 'cubic-bezier(.3,0,.2,1)' });
  A(hole, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 900 });
  A(photoBox.querySelector('img'), [{ filter: 'none' }, { filter: 'grayscale(1) brightness(.55)' }], { duration: 700 });
  const up = -size * 0.75;
  await A(f, [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${up * 0.6}px) scale(1.15,.95)`, offset: .45 }, { transform: `translateY(${up}px) scale(1.3)` }], { duration: 900, easing: 'cubic-bezier(.3,1.3,.5,1)' });
  const base = `translateY(${up}px) scale(1.3)`, hop = `translateY(${up - 56}px) scale(1.24,1.4)`, squash = `translateY(${up + 6}px) scale(1.45,1.1)`;
  shout(f, c.sig && c.sig.says ? c.sig.says : 'YES!', add);
  await A(f, [{ transform: base }, { transform: squash, offset: .15 }, { transform: hop, offset: .4 }, { transform: base, offset: .62 }, { transform: squash, offset: .72 }, { transform: `translateY(${up - 44}px) scale(1.27,1.36) rotate(-6deg)`, offset: .86 }, { transform: base }], { duration: 1300, easing: 'ease-in-out' });
  await A(f, [{ transform: base }, { transform: `translateY(${up + 14}px) scale(1.5,1)` }], { duration: 220, easing: 'ease-out' });
  const fr = f.getBoundingClientRect(); burst(fr.left + fr.width / 2, fr.top + fr.height * 0.6, add); haptic();
  await A(f, [{ transform: `translateY(${up + 14}px) scale(1.5,1)`, filter: 'blur(0)', opacity: 1 }, { transform: `translate(40px,${up - 200}px) scale(3.4) rotate(-10deg)`, filter: 'blur(1px)', opacity: 1, offset: .55 }, { transform: `translate(140px,${up - 900}px) scale(10) rotate(-22deg)`, filter: 'blur(8px)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.55,0,.75,.4)' });
  const flash = add('div', 'pdflash');
  await A(flash, [{ opacity: 0 }, { opacity: .85 }, { opacity: 0 }], { duration: 420 });
  document.body.classList.remove('pdshow');
  made.forEach(e => e.remove());
}
function shout(f, says, add) {
  const r = f.getBoundingClientRect();
  const words = String(says).split(/\s+/).filter(Boolean).slice(0, 3);
  words.forEach((t, i) => {
    const s = add('span', 'pdha'); s.textContent = t;
    const n = words.length, px = n === 1 ? r.left + r.width / 2 : [r.left + r.width * 0.08, r.left + r.width * 0.5, r.right - r.width * 0.08][n === 2 ? i * 2 : i];
    const py = n === 1 ? r.top - r.height * 0.12 : [r.top + r.height * 0.12, r.top - r.height * 0.12, r.top + r.height * 0.02][n === 2 ? i * 2 : i];
    Object.assign(s.style, { left: Math.min(Math.max(px, 44), innerWidth - 44) + 'px', top: Math.max(py, 64) + 'px' });
    s.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-10px) scale(1.15)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-26px) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-50px) scale(1)' }], { duration: 1100, delay: 150 + i * 260, fill: 'forwards', easing: 'ease-out' });
  });
}
function burst(x, y, add) {
  const cols = ['#CFCB98', '#A7BFD9', '#F4F0E4', '#A69F4E', '#E9E2D0'];
  for (let i = 0; i < 46; i++) {
    const b = add('i', 'pdbit'), s = 10 + Math.random() * 16;
    Object.assign(b.style, { left: x + 'px', top: y + 'px', width: s + 'px', height: (i % 3 ? s : s * .45) + 'px', background: cols[i % cols.length] });
    const a = Math.random() * Math.PI * 2, dd = 120 + Math.random() * 260;
    b.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * dd}px),calc(-50% + ${Math.sin(a) * dd + 60}px)) rotate(${Math.random() * 540}deg) scale(1)`, opacity: 0 }], { duration: 900 + Math.random() * 500, fill: 'forwards', easing: 'cubic-bezier(.1,.7,.3,1)' });
  }
}

// ---------- hooks for app.js ----------
window.PD_EXT = {
  views: { duels: vDuels, duelSquad: vSquad, duel: vDuel },
  sheet,
  acts: {
    duels: () => { push({ type: 'duels' }); load(); },
    duelNew: () => openSheet('friends'),
    duelPickFriend: dd => { closeSheet(); duelWith(dd.uid); },
    duelWith: dd => duelWith(dd.uid),
    duelOpen: dd => { D.pick = null; D.allin = false; push({ type: 'duel', id: dd.id }); },
    duelHow: () => openSheet('how'),
    squadToggle: dd => { const l = D.squad, i = l.indexOf(dd.id); if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(dd.id); else toast('Three is the limit. Tap one to drop it.'); render(); },
    squadSend: () => sendSquad(),
    duelDecline: dd => decline(dd.id),
    duelStat: dd => { const t = topScreen(); D.pick = { duel: t.id, kind: 'stat', stat: dd.k }; render(); },
    duelSig: () => { const t = topScreen(), d = findDuel(t.id); if (!d || d.state.charge[side(d)] < 3) { toast('It charges every round, and faster when you get hit.'); return; } D.pick = { duel: t.id, kind: 'sig' }; D.allin = false; render(); },
    duelAllin: () => { D.allin = !D.allin; if (D.allin && D.pick && D.pick.kind !== 'stat') D.pick = null; render(); },
    duelSwapOpen: () => openSheet('swap'),
    duelSwapTo: dd => { const t = topScreen(); closeSheet(); D.pick = { duel: t.id, kind: 'swap', to: +dd.i }; D.allin = false; render(); },
    duelLock: () => lockIn(),
    duelGiveUpAsk: () => openSheet('giveup'),
    duelGiveUp: () => giveUp()
  },
  open: id => { load().then(() => push({ type: 'duel', id })); },
  start: () => { load(); listen(); },
  stop: () => { if (D.chan) sb.removeChannel(D.chan); D.chan = null; Object.assign(D, { list: [], loaded: false, moves: {}, squad: [], pick: null, sheet: null }); },
  refresh: () => load(),
  waiting: () => D.list.filter(d => open(d) && myTurn(d)).length,
  friendsBar: () => {
    if (!S.friends.length) return '';
    const n = window.PD_EXT.waiting();
    return `<button class="duelbar" data-act="duels"><span class="dbt"><b>Duels</b><small>${n ? `${plural(n, 'duel', 'duels')} waiting on you` : 'Battle friends with your animals'}</small></span>${n ? '<i class="ddot" aria-hidden="true"></i>' : ''}<span class="dchev">${sv(I.back, 20, 2)}</span></button>`;
  },
  profileBtn: uid => `<button class="btn line sm duelbtn" data-act="duelWith" data-uid="${esc(uid)}">Duel</button>`
};
if (S.uid && S.profile) window.PD_EXT.start();
}
}
