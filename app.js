import { firebaseConfig } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, onSnapshot, query, orderBy, limit, getDocs, disableNetwork, enableNetwork, FieldPath } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';

const DEFAULT_CATS = [
  ['Warzywa i owoce', 'marchew ziemniak cebul czosn pomidor ogor salat papryk jabl banan cytryn pietrusz seler por kapust brokul kalafior grusz winogr trusk pomarancz mandaryn awokado pieczark burak dyni koper szczypior rzodkiew natk owoc warzyw groszek fasolk cukini baklazan limonk imbir kiwi szpinak rukol'],
  ['Pieczywo', 'chleb bulk bagiet rogal pieczyw tortill grahamk chalk drozdzowk'],
  ['Nabiał i jajka', 'mleko jogurt ser maslo smietan twarog kefir jaj maslank mozzarell parmezan feta skyr margaryn'],
  ['Mięso i ryby', 'mies kurczak filet schab szynk kielbas parowk wolowin wieprz indyk ryb losos tunczyk boczek mielon salami kabanos wedlin pasztet krewet dorsz poledwic udk'],
  ['Spiżarnia', 'makaron ryz kasz mak cukier sol olej oliw ocet przypraw pieprz kaw herbat platki musli dzem miod ketchup majonez musztard konserw puszk fasol sos bulion kakao orzech erytrytol ksylitol slodzik drozdz soczewic ciecierzyc kukurydz'],
  ['Mrożonki', 'mrozon frytk lody'],
  ['Słodycze i przekąski', 'czekolad ciast chips baton cukierk paluszk herbatnik wafl zelk krakers'],
  ['Napoje', 'wod sok piw win col napoj lemoniad tonik'],
  ['Chemia i dom', 'papier recznik plyn proszek kapsulk work gabk mydl szampon past szczoteczk dezodorant chusteczk foli zmywark wc domestos pieluch odplamiacz zarowk bateri'],
  ['Dla zwierząt', 'karm zwirek'],
  ['Inne', '']
];
const COLORS = ['#1971c2', '#e64980', '#2f9e44', '#7048e8', '#e67700', '#0c8599'];
const OLD = { '#c2255c': '#e64980' };
const col = c => { c = OLD[String(c).toLowerCase()] || c; return /^#[0-9a-f]{6}$/i.test(c) ? c : null; };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
var presenceReady = false;
const KW = Object.fromEntries(DEFAULT_CATS);
const PRODUCTS = ('Marchewka,Ziemniaki,Cebula,Czosnek,Pomidory,Ogórki,Sałata,Papryka,Jabłka,Banany,Cytryny,Pietruszka,Seler,Por,Kapusta,Brokuły,Kalafior,Gruszki,Winogrona,Truskawki,Pomarańcze,Mandarynki,Awokado,Pieczarki,Buraki,Koperek,Szczypiorek,Rzodkiewka,Natka pietruszki,Cukinia,Bakłażan,Limonki,Imbir,Kiwi,Szpinak,Rukola,Pomidorki koktajlowe,Ogórki kiszone,' +
  'Chleb,Chleb żytni,Bułki,Bagietka,Rogaliki,Tortille,Grahamki,Chałka,Drożdżówki,Pieczywo tostowe,' +
  'Mleko,Mleko roślinne,Jogurt naturalny,Jogurt grecki,Ser żółty,Ser biały,Twaróg,Masło,Śmietana,Śmietanka 30%,Kefir,Maślanka,Jajka,Mozzarella,Parmezan,Feta,Skyr,Serek wiejski,Serek homogenizowany,Margaryna,Ser pleśniowy,' +
  'Kurczak,Filet z kurczaka,Udka z kurczaka,Schab,Szynka,Kiełbasa,Parówki,Wołowina,Mięso mielone,Indyk,Łosoś,Tuńczyk w puszce,Boczek,Salami,Kabanosy,Pasztet,Krewetki,Dorsz,Polędwica,Wędlina,' +
  'Makaron,Ryż,Kasza gryczana,Kasza jaglana,Mąka,Cukier,Sól,Olej,Oliwa,Ocet,Pieprz,Kawa,Herbata,Płatki owsiane,Musli,Dżem,Miód,Ketchup,Majonez,Musztarda,Koncentrat pomidorowy,Pomidory w puszce,Fasola w puszce,Kukurydza w puszce,Groszek konserwowy,Bulion,Kakao,Orzechy,Drożdże,Soczewica,Ciecierzyca,Proszek do pieczenia,Cukier puder,Erytrytol,Przyprawy,' +
  'Mrożonki,Frytki mrożone,Lody,Pizza mrożona,Warzywa mrożone,Pierogi,' +
  'Czekolada,Ciastka,Chipsy,Batony,Cukierki,Paluszki,Herbatniki,Wafle,Żelki,Krakersy,' +
  'Woda,Woda gazowana,Sok,Sok pomarańczowy,Piwo,Wino,Cola,Napój,Lemoniada,Tonik,' +
  'Papier toaletowy,Ręczniki papierowe,Płyn do naczyń,Proszek do prania,Kapsułki do prania,Płyn do płukania,Worki na śmieci,Gąbki,Mydło,Szampon,Pasta do zębów,Szczoteczka do zębów,Dezodorant,Chusteczki,Folia aluminiowa,Folia spożywcza,Tabletki do zmywarki,Płyn do WC,Domestos,Pieluchy,Odplamiacz,Żarówka,Baterie,Płyn do szyb,' +
  'Karma dla psa,Karma dla kota,Żwirek,Karma dla ryb').split(',');

let home = { name: '', cats: DEFAULT_CATS.map(c => c[0]), learned: {} }, homeLoaded = false;
const cats = () => { const c = (Array.isArray(home.cats) && home.cats.length ? home.cats : DEFAULT_CATS.map(x => x[0])).filter(x => typeof x === 'string' && x.trim()); return c.includes('Inne') ? c : [...c, 'Inne']; };
const catOf = it => cats().includes(it.cat) ? it.cat : 'Inne';
function guessCat(name) {
  const k = norm(name), cs = cats(), L = home.learned || {};
  if (L[k] && cs.includes(L[k])) return L[k];
  for (const lk in L) if (similar(lk, k) && cs.includes(L[lk])) return L[lk];
  const fw = k.split(' ')[0]; if (fw.length >= 4) for (const lk in L) if (wsim(lk.split(' ')[0], fw) && cs.includes(L[lk])) return L[lk];
  const w = k.split(' ');
  for (const c of cs) { const keys = KW[c]; if (!keys) continue; for (const kw of keys.split(' ')) if (w.some(x => x.startsWith(kw))) return c; }
  return 'Inne';
}
// podobne nazwy (odmiana): każde słowo musi się zgadzać co do rdzenia — „jogurty naturalne” ≈ „jogurt naturalny”, ale „witamina C” ≠ „witamina D”
const wsim = (x, y) => { if (x === y) return true; const n = Math.min(x.length, y.length) - 2; return n >= 3 && Math.abs(x.length - y.length) <= 2 && x.slice(0, n) === y.slice(0, n); };
const similar = (a, b) => { if (a === b) return true; const A = a.split(' '), B = b.split(' '); return A.length === B.length && A.every((w, i) => wsim(w, B[i])); };
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const ACTIVE_MS = 3 * 3600e3;

// --- lista: identyfikator w adresie (#l=...) — kto ma link, ma dostęp
// --- dom: każdy dom ma własny, losowy identyfikator w linku (#l=...) — inne domy go nie znają
function listIdFromUrl() { const m = location.hash.match(/l=([A-Za-z0-9]{16,40})/); return m ? m[1] : null; }
const newId = () => { const a = new Uint8Array(20); crypto.getRandomValues(a); return Array.from(a, b => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join(''); };
const urlList = listIdFromUrl(), storedList = ls.get('zakupy-list');
// tryb startu: 'create' (pierwsze uruchomienie bez zaproszenia), 'join' (otwarty link do innego domu), null (zwykłe otwarcie)
// lista domów na tym telefonie: [{ id, name }] — można należeć do kilku i przełączać się między nimi
let homes = []; try { homes = JSON.parse(ls.get('zakupy-homes') || '[]').filter(h => h && /^[A-Za-z0-9]{16,40}$/.test(h.id)); } catch (e) {}
if (storedList && !homes.some(h => h.id === storedList)) homes.push({ id: storedList, name: '' });
const saveHomes = () => ls.set('zakupy-homes', JSON.stringify(homes));
const known = id => homes.some(h => h.id === id);
saveHomes();
let mode = null, LIST = null;
const wantNew = location.hash === '#nowy';
if (wantNew) { mode = 'create'; LIST = newId(); }
else if (urlList && !known(urlList)) { mode = 'join'; LIST = urlList; }
// otwarte z ekranu początkowego → ostatnio używany dom (adres startowy to zawsze pierwsze zaproszenie); z linku w Safari → dom z linku
else if (urlList) LIST = navigator.standalone && storedList && known(storedList) ? storedList : urlList;
else if (storedList && known(storedList)) LIST = storedList;
else if (homes.length) LIST = homes[0].id;
else { mode = 'create'; LIST = newId(); }
if (!mode) { ls.set('zakupy-list', LIST); if (urlList !== LIST) history.replaceState(null, '', location.pathname + '#l=' + LIST); }
const goHome = id => { ls.set('zakupy-list', id); location.replace(location.pathname + '#l=' + id); setTimeout(() => location.reload(), 50); };
const appUrl = () => location.origin + location.pathname;
const shareUrl = () => appUrl() + '#l=' + LIST;

const diag = { auth: 'czekam', authErr: '', snap: 'brak', snapErr: '', lastServer: 0, started: Date.now() };
let me = { uid: null, name: ls.get('zakupy-name') || '', color: col(ls.get('zakupy-color')) || COLORS[0] };
function applyColor(c) { document.documentElement.style.setProperty('--hd', c); document.documentElement.style.setProperty('--or', c); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; }
applyColor(me.color);
let fs = null, items = [], presence = [], ready = false, lastBlocked = '', editing = null, undoFn = null, tt = null;
const seenAtLoad = +(ls.get('zakupy-seen-' + LIST) || 0) || Date.now();
const markSeen = () => ls.set('zakupy-seen-' + LIST, String(Date.now()));
let lastKick = 0;
// domownicy: imię i data ostatniego otwarcia (do statystyk autora apki) — zapis najwyżej co 30 min
let lastSeenWrite = 0;
function touchMember(force) {
  if (!fs || !me.uid || mode || !me.name) return;
  if (!force && Date.now() - lastSeenWrite < 30 * 60e3) return; lastSeenWrite = Date.now();
  setDoc(doc(fs, 'lists', LIST, 'members', me.uid), { name: me.name, color: me.color, lastSeen: Date.now(), app: navigator.standalone ? 'ekran' : 'przeglądarka', ver: String(window.APP_VERSION || '') }, { merge: true }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) touchMember(); });
async function kick() { if (!fs || Date.now() - lastKick < 3000) return; lastKick = Date.now(); try { await disableNetwork(fs); await enableNetwork(fs); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) markSeen(); else kick(); });
window.addEventListener('online', kick);
window.addEventListener('pageshow', e => { if (e.persisted) kick(); });

const CHECK = '<svg viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const first = n => String(n || '').split(' ')[0];
function whoChip(it) { const mine = it.by === me.uid; return `<span class="who" style="background:${esc(col(it.byColor) || '#888')}">${esc(mine ? 'Ty' : (first(it.byName) || 'Druga osoba'))}</span>`; }
function row(it) {
  const isNew = !it.done && it.by !== me.uid && (it.at || 0) > seenAtLoad;
  const meta = it.done ? `kupił(a): ${esc(it.doneBy === me.uid ? 'Ty' : (first(it.doneByName) || 'druga osoba'))}` : esc(it.qty || '');
  return `<div class="it${it.done ? ' done' : ''}" data-id="${esc(it.id)}"><button class="ck" type="button" aria-label="${it.done ? 'Odznacz' : 'Kupione'}: ${esc(it.name)}"><i>${CHECK}</i></button><button class="nm" type="button"><b>${esc(it.name)}</b>${meta ? `<small>${meta}</small>` : ''}</button>${isNew ? '<span class="new">nowe</span>' : ''}${it.done ? '' : whoChip(it)}</div>`;
}
function render() {
  const active = items.filter(i => !i.archived && !i.done), cart = items.filter(i => !i.archived && i.done);
  let h = '';
  const other = presence.find(p => p.id !== me.uid && p.active && Date.now() - (p.at || 0) < ACTIVE_MS);
  if (other) h += `<div class="banner"><b>${esc(first(other.name) || 'Druga osoba')}</b> jest teraz w sklepie${other.store ? ' (' + esc(other.store) + ')' : ''} — to, co odhaczy, zniknie Ci z listy.</div>`;
  const st = curStore(); if (st && imShopping()) h += `<div class="storebar">Kolejność działów: <b>${esc(st.name)}</b></div>`;
  if (!active.length && ready) h += `<div class="empty"><svg viewBox="0 0 120 96" aria-hidden="true"><path d="M14 30h92l-10 50a8 8 0 0 1-8 6H32a8 8 0 0 1-8-6z" fill="var(--or2)" stroke="var(--or)" stroke-width="3" stroke-linejoin="round"/><path d="M40 30l14-20M80 30L66 10" stroke="var(--or)" stroke-width="3" stroke-linecap="round"/><path d="M44 50v20M60 50v20M76 50v20" stroke="var(--or)" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg><b>Niczego nie brakuje</b>Wpisz na dole, czego zabrakło w domu.</div>`;
  for (const c of orderedCats()) {
    const g = active.filter(i => catOf(i) === c).sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    if (!g.length) continue;
    h += `<section class="aisle"><h2><span>${esc(c)}</span><span>${g.length}</span></h2><div class="box">${g.map(row).join('')}</div></section>`;
  }
  if (cart.length) {
    cart.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    h += `<details class="cart"${active.length ? '' : ' open'}><summary>✓ W koszyku (${cart.length})</summary><div class="box">${cart.map(row).join('')}</div><button class="buybtn" id="clear" type="button">✓ Kupione</button></details>`;
  }
  $('main').innerHTML = h;
  const n = active.length;
  $('sub').innerHTML = `<span class="live${ready ? '' : ' off'}"></span>${home.name ? esc(home.name) + ' · ' : ''}${ready ? (n ? `${n} do kupienia` : 'Lista pusta') : 'Łączenie…'}`;
  const mine = presence.find(p => p.id === me.uid); const on = !!(mine && mine.active && Date.now() - (mine.at || 0) < ACTIVE_MS);
  $('shop').classList.toggle('on', on); $('shop').setAttribute('aria-pressed', on); $('shop').textContent = on ? 'W sklepie ✓' : 'Jestem w sklepie';
  renderChips(); checkHint();
}
function renderChips() {
  const q = norm($('txt').value);
  if (q.length >= 2) { // podpowiedzi przy wpisywaniu: najpierw Wasza historia, potem słownik
    const act = new Set(items.filter(i => !i.archived).map(i => i.key));
    const hit = n => { const k = norm(n); return k !== q && !act.has(k) && (k.startsWith(q) || k.split(' ').some(w => w.startsWith(q))); };
    const seen = new Set(), out = [];
    for (const i of [...items].sort((a, b) => (b.count || 0) - (a.count || 0))) if (hit(i.name) && !seen.has(i.key)) { seen.add(i.key); out.push(i.name); }
    for (const p of PRODUCTS) if (out.length < 8 && hit(p) && !seen.has(norm(p))) { seen.add(norm(p)); out.push(p); }
    $('chips').innerHTML = out.slice(0, 8).map(n => `<button class="chip sug" type="button" data-sug="${esc(n)}">${esc(n)}</button>`).join('');
    return;
  }
  $('chips').innerHTML = '';
}
// „Najczęściej kupowane”: wszystkie znane produkty domu, od najczęściej kupowanych
function popularList() {
  const by = new Map();
  for (const i of items) { const p = by.get(i.key); if (!p || (i.count || 0) > (p.count || 0)) by.set(i.key, i); }
  return [...by.values()].sort((a, b) => (b.count || 0) - (a.count || 0) || (b.at || 0) - (a.at || 0) || a.name.localeCompare(b.name, 'pl'));
}
function renderPopular() {
  const list = popularList();
  $('poplist').innerHTML = list.map(i => { const on = !i.archived; return `<button type="button" class="poprow${on ? ' on' : ''}" data-id="${esc(i.id)}"><b>${esc(i.name)}</b><small>${on ? (i.done ? 'w koszyku' : 'na liście') : (i.count ? 'kupione ' + i.count + '×' : 'jeszcze nie kupione')}</small></button>`; }).join('')
    || '<p class="tip">Na razie pusto. Produkty pojawią się tu, gdy zaczniecie dodawać i kupować.</p>';
}
$('popbtn').addEventListener('click', () => { renderPopular(); $('popular').classList.add('show'); });
$('popclose').addEventListener('click', () => $('popular').classList.remove('show'));
$('poplist').addEventListener('click', e => {
  const b = e.target.closest('.poprow'); if (!b) return; const it = items.find(i => i.id === b.dataset.id); if (!it) return;
  // wpisz produkt do pola „Czego brakuje?” z ostatnio używaną ilością i jednostką
  $('popular').classList.remove('show');
  $('txt').value = it.name;
  const m = String(it.lastQty || it.qty || '').match(/^\s*(\d{1,2})\s*(szt|kg|op|l|kpl)\b/i);
  if (m && +m[1] >= 1 && +m[1] <= 24) { $('qn').value = String(+m[1]); $('qu').value = m[2].toLowerCase(); } else { $('qn').value = ''; $('qu').value = 'szt'; }
  lastBlocked = ''; $('txt').dispatchEvent(new Event('input'));
  $('chips').innerHTML = ''; $('popbtn').classList.remove('hide');
});
const findDup = text => { const k = norm(text); return k ? items.find(i => !i.archived && similar(i.key, k)) || null : null; };
function checkHint() {
  const t = $('txt').value.trim(); const d = t && findDup(t);
  if (d) {
    const who = d.by === me.uid ? 'Ty' : (first(d.byName) || 'druga osoba');
    $('hint').textContent = d.done ? `„${d.name}” jest już w koszyku.` : `„${d.name}” już jest na liście (dodał(a): ${who}).`;
    $('go').textContent = lastBlocked === norm(t) ? 'Dodaj mimo to' : 'Pokaż';
  } else { $('hint').textContent = ''; $('go').textContent = 'Dodaj'; }
}
function toast(msg, fn) { $('tmsg').textContent = msg; undoFn = fn || null; $('tbtn').style.display = fn ? '' : 'none'; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 4000); }
function flash(id) {
  if (!document.querySelector(`.it[data-id="${CSS.escape(id)}"]`)) { const d = document.querySelector('.cart'); if (d) d.open = true; }
  requestAnimationFrame(() => { const e = document.querySelector(`.it[data-id="${CSS.escape(id)}"]`); if (e) { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 1600); } });
}
const itemRef = id => doc(fs, 'lists', LIST, 'items', id);
// zapis nie jest await-owany: przy słabym zasięgu w sklepie Firestore trzyma go lokalnie i wysyła, gdy wróci sieć
function save(p) { p.catch(e => toast(e && e.code === 'permission-denied' ? 'Brak dostępu do listy' : 'Nie udało się zapisać')); }

// --- dźwięki (Web Audio, wyciszane przełącznikiem w telefonie)
let actx = null, soundOn = ls.get('zakupy-sound') !== '0';
function tone(freq, start, dur, vol = 0.18, type = 'sine', to) {
  const t = actx.currentTime + start, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SOUNDS = {
  click: () => tone(1800, 0, 0.03, 0.08, 'triangle'),
  add: () => { tone(660, 0, 0.09, 0.15); tone(990, 0.07, 0.12, 0.15); },
  done: () => { tone(1046, 0, 0.12, 0.16); tone(1568, 0.08, 0.22, 0.12); },
  undo: () => { tone(880, 0, 0.08, 0.14); tone(587, 0.07, 0.12, 0.14); },
  send: () => tone(400, 0, 0.18, 0.12, 'sine', 1400),
  rec: () => tone(1200, 0, 0.06, 0.12),
  warn: () => { tone(330, 0, 0.1, 0.14, 'square'); tone(330, 0.14, 0.1, 0.14, 'square'); },
};
function sfx(name) { if (!soundOn || !actx) return; try { if (actx.state === 'suspended') actx.resume(); SOUNDS[name](); } catch (e) {} }
document.addEventListener('pointerdown', e => {
  try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (err) { return; }
  const b = e.target.closest('button,.chip,.tgl');
  if (b && !b.matches('.ck,#go,#csend,#mic')) sfx('click');
}, { capture: true, passive: true });

// --- formularz
const qtyText = () => $('qn').value ? $('qn').value + ' ' + $('qu').value : '';
$('form').addEventListener('submit', e => { e.preventDefault(); addItem($('txt').value, qtyText()); });
function addItem(rawName, rawQty) {
  if (!fs) return toast('Jeszcze łączę…');
  const name = String(rawName).trim().replace(/\s+/g, ' '); const qty = String(rawQty || '').trim(); if (!name) return;
  const k = norm(name); const d = findDup(name);
  if (d && lastBlocked !== k) { lastBlocked = k; sfx('warn'); flash(d.id); checkHint(); return; }
  const old = items.find(i => i.archived && i.key === k);
  const base = { ...(qty ? { lastQty: qty } : {}), name: name.charAt(0).toUpperCase() + name.slice(1), key: k, qty, by: me.uid, byName: me.name, byColor: me.color, at: Date.now(), done: false, doneBy: null, doneByName: null, doneAt: null, archived: false };
  $('txt').value = ''; $('qn').value = ''; $('qu').value = 'szt'; lastBlocked = ''; checkHint(); sfx('add');
  if (old) save(updateDoc(itemRef(old.id), { ...base, cat: cats().includes(old.cat) ? old.cat : guessCat(name) }));
  else save(setDoc(doc(collection(fs, 'lists', LIST, 'items')), { ...base, cat: guessCat(name), count: 0 }));
  renderChips(); $('popbtn').classList.remove('hide');
}
$('txt').addEventListener('input', () => { if (lastBlocked && lastBlocked !== norm($('txt').value)) lastBlocked = ''; checkHint(); renderChips(); $('popbtn').classList.toggle('hide', norm($('txt').value).length >= 2); });
$('chips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  if (b.dataset.sug != null) { addItem(b.dataset.sug, qtyText()); return; }
  const it = items.find(i => i.id === b.dataset.id); if (!it) return;
  save(updateDoc(itemRef(it.id), { archived: false, done: false, doneBy: null, doneByName: null, doneAt: null, by: me.uid, byName: me.name, byColor: me.color, at: Date.now(), qty: '' }));
});
$('main').addEventListener('click', e => {
  if (e.target.closest('#clear')) { finishSession(); const c = items.filter(i => !i.archived && i.done); c.forEach(it => save(updateDoc(itemRef(it.id), { archived: true }))); toast(`Kupione: ${c.length} poz. — zostają w „Najczęściej kupowanych”`); return; }
  const r = e.target.closest('.it'); if (!r) return; const it = items.find(i => i.id === r.dataset.id); if (!it) return;
  if (e.target.closest('.ck')) {
    if (!it.done) {
      const prev = { done: false, doneBy: null, doneByName: null, doneAt: null, count: it.count || 0 };
      save(updateDoc(itemRef(it.id), { done: true, doneBy: me.uid, doneByName: me.name, doneAt: Date.now(), count: (it.count || 0) + 1 })); noteCheck(catOf(it));
      sfx('done'); toast(`W koszyku: ${it.name}`, () => { sfx('undo'); save(updateDoc(itemRef(it.id), prev)); });
    } else { sfx('undo'); save(updateDoc(itemRef(it.id), { done: false, doneBy: null, doneByName: null, doneAt: null, count: Math.max(0, (it.count || 1) - 1) })); }
    return;
  }
  if (e.target.closest('.nm')) { editing = it.id; $('en').value = it.name; $('eq').value = it.qty || ''; $('ec').innerHTML = cats().map(c => `<option>${esc(c)}</option>`).join(''); $('ec').value = catOf(it); $('promo').href = 'https://blix.pl/szukaj/?szukaj=' + encodeURIComponent(it.name); $('sheet').classList.add('show'); }
});
$('tbtn').addEventListener('click', () => { if (undoFn) undoFn(); undoFn = null; $('toast').classList.remove('show'); });
const closeSheet = () => { $('sheet').classList.remove('show'); editing = null; };
$('ecan').addEventListener('click', closeSheet);
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
$('esave').addEventListener('click', () => {
  const id = editing, n = $('en').value.trim(), it = items.find(i => i.id === id); if (!id || !n || !it) return; closeSheet();
  const cat = $('ec').value, key = norm(n);
  save(updateDoc(itemRef(id), { name: n, key, qty: $('eq').value.trim(), cat }));
  if (cat !== catOf(it)) save(updateDoc(homeRef(), new FieldPath('learned', key), cat)); // zapamiętaj dział dla tego produktu
});
$('edel').addEventListener('click', () => { const id = editing, it = items.find(i => i.id === id); closeSheet(); if (!it) return; save(updateDoc(itemRef(id), { archived: true })); toast(`Usunięto: ${it.name}`, () => save(updateDoc(itemRef(id), { archived: false }))); });
// --- sklepy: każdy sklep ma własną kolejność działów, uczoną z kolejności odhaczania
const stores = () => (home.stores && typeof home.stores === 'object') ? home.stores : {};
const curStore = () => { const sid = ls.get('zakupy-store-' + LIST); return sid && stores()[sid] ? { id: sid, ...stores()[sid] } : null; };
function imShopping() { const mine = presence.find(p => p.id === me.uid); return !!(mine && mine.active && Date.now() - (mine.at || 0) < ACTIVE_MS); }
function orderedCats() {
  const cs = cats(), st = imShopping() ? curStore() : null; if (!st || !st.rank) return cs;
  const def = c => cs.indexOf(c) / Math.max(1, cs.length - 1);
  return [...cs].sort((x, y) => (st.rank[x] ?? def(x)) - (st.rank[y] ?? def(y)));
}
const sessKey = () => 'zakupy-sess-' + LIST;
function noteCheck(cat) { const st = curStore(); if (!st || !imShopping()) return; let s; try { s = JSON.parse(ls.get(sessKey()) || 'null'); } catch (e) {} if (!s || s.sid !== st.id) s = { sid: st.id, seq: [] }; if (!s.seq.includes(cat)) s.seq.push(cat); ls.set(sessKey(), JSON.stringify(s)); }
function finishSession() {
  let s; try { s = JSON.parse(ls.get(sessKey()) || 'null'); } catch (e) {} ls.set(sessKey(), '');
  if (!s || !s.seq || s.seq.length < 2 || !stores()[s.sid] || !fs) return;
  const rank = { ...(stores()[s.sid].rank || {}) };
  s.seq.forEach((c, i) => { const pos = i / (s.seq.length - 1); rank[c] = rank[c] == null ? pos : rank[c] * 0.5 + pos * 0.5; });
  save(updateDoc(homeRef(), new FieldPath('stores', s.sid, 'rank'), rank));
}
function setShopping(on, st) {
  if (!fs || !me.uid) return;
  if (on) { ls.set('zakupy-store-' + LIST, st ? st.id : ''); ls.set(sessKey(), ''); } else { finishSession(); ls.set('zakupy-store-' + LIST, ''); }
  save(setDoc(doc(fs, 'lists', LIST, 'presence', me.uid), { active: on, at: Date.now(), name: me.name, store: on && st ? st.name : '' }));
}
$('shop').addEventListener('click', () => { if (imShopping()) setShopping(false); else openStores(); });
function openStores() {
  const list = Object.entries(stores()).sort((a, b) => (b[1].used || 0) - (a[1].used || 0));
  $('storelist').innerHTML = list.map(([id, s]) => `<div class="storerow"><button type="button" class="homerow" data-go="${esc(id)}"><b>${esc(s.name)}</b><small>${s.rank ? 'zna kolejność' : 'uczy się'}</small></button><button type="button" class="ord" data-ord="${esc(id)}" aria-label="Kolejność działów w ${esc(s.name)}">⇅</button></div>`).join('') || '<p class="tip">Dodaj sklep, w którym robicie zakupy — apka zapamięta, w jakiej kolejności chodzicie po działach.</p>';
  $('stores').classList.add('show');
}
$('storelist').addEventListener('click', e => {
  const g = e.target.closest('[data-go]'), o = e.target.closest('[data-ord]');
  if (g) { const id = g.dataset.go; save(updateDoc(homeRef(), new FieldPath('stores', id, 'used'), Date.now())); setShopping(true, { id, ...stores()[id] }); $('stores').classList.remove('show'); return; }
  if (o) openOrder(o.dataset.ord);
});
$('addstore').addEventListener('click', () => {
  const n = $('newstore').value.trim(); if (!n || !fs) return;
  const id = 's' + Date.now().toString(36); $('newstore').value = '';
  save(setDoc(homeRef(), { stores: { [id]: { name: n.slice(0, 40), used: Date.now() } } }, { merge: true }));
  setShopping(true, { id, name: n }); $('stores').classList.remove('show');
});
$('nostore').addEventListener('click', () => { setShopping(true, null); $('stores').classList.remove('show'); });
$('stclose').addEventListener('click', () => $('stores').classList.remove('show'));
let ordId = null, ordList = [];
function openOrder(id) {
  ordId = id; const s = stores()[id], cs = cats(); const def = c => cs.indexOf(c) / Math.max(1, cs.length - 1);
  ordList = [...cs].sort((x, y) => ((s.rank || {})[x] ?? def(x)) - ((s.rank || {})[y] ?? def(y)));
  $('oh').textContent = s.name; drawOrder(); $('order').classList.add('show');
}
function drawOrder() { $('ordlist').innerHTML = ordList.map((c, i) => `<div class="cat" data-i="${i}"><span class="cname">${i + 1}. ${esc(c)}</span><button type="button" data-a="up" ${i ? '' : 'disabled'} aria-label="W górę">↑</button><button type="button" data-a="down" ${i < ordList.length - 1 ? '' : 'disabled'} aria-label="W dół">↓</button></div>`).join(''); }
$('ordlist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.cat').dataset.i; if (b.dataset.a === 'up' && i) [ordList[i - 1], ordList[i]] = [ordList[i], ordList[i - 1]]; if (b.dataset.a === 'down' && i < ordList.length - 1) [ordList[i + 1], ordList[i]] = [ordList[i], ordList[i + 1]]; drawOrder(); });
$('osave').addEventListener('click', () => { const rank = {}; ordList.forEach((c, i) => rank[c] = i / Math.max(1, ordList.length - 1)); save(updateDoc(homeRef(), new FieldPath('stores', ordId, 'rank'), rank)); $('order').classList.remove('show'); openStores(); });
let confirmDelStore = false;
$('odel').addEventListener('click', () => {
  if (!confirmDelStore) { confirmDelStore = true; $('odel').textContent = 'Na pewno? Dotknij ponownie'; return; }
  confirmDelStore = false; $('odel').textContent = 'Usuń sklep';
  const st = { ...stores() }; delete st[ordId]; save(updateDoc(homeRef(), { stores: st }));
  if (ls.get('zakupy-store-' + LIST) === ordId) ls.set('zakupy-store-' + LIST, '');
  $('order').classList.remove('show'); $('stores').classList.remove('show');
});
$('ocancel').addEventListener('click', () => { $('order').classList.remove('show'); confirmDelStore = false; $('odel').textContent = 'Usuń sklep'; });

// --- ustawienia
const homeRef = () => doc(fs, 'lists', LIST);
const dots = (sel) => COLORS.map(c => `<button type="button" class="dot${c === sel ? ' sel' : ''}" data-c="${c}" style="background:${c}" aria-label="Kolor"></button>`).join('');
function drawQR(el, text) { el.innerHTML = ''; try { const q = qrcode(0, 'M'); q.addData(text); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) {} }
let editCats = [], confirmNew = false;
function renderCats() {
  $('catlist').innerHTML = editCats.map((c, i) => `<div class="cat" data-i="${i}"><input value="${esc(c.name)}" aria-label="Nazwa działu" ${c.name === 'Inne' && c.orig === 'Inne' ? 'readonly' : ''}><button type="button" data-a="up" aria-label="W górę" ${i ? '' : 'disabled'}>↑</button><button type="button" data-a="down" aria-label="W dół" ${i < editCats.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-a="del" aria-label="Usuń dział" ${c.orig === 'Inne' ? 'disabled' : ''}>✕</button></div>`).join('');
}
$('catlist').addEventListener('input', e => { const r = e.target.closest('.cat'); if (r) editCats[+r.dataset.i].name = e.target.value; });
$('catlist').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.cat').dataset.i;
  if (b.dataset.a === 'up' && i) [editCats[i - 1], editCats[i]] = [editCats[i], editCats[i - 1]];
  if (b.dataset.a === 'down' && i < editCats.length - 1) [editCats[i + 1], editCats[i]] = [editCats[i], editCats[i + 1]];
  if (b.dataset.a === 'del') editCats.splice(i, 1);
  renderCats();
});
$('addcat').addEventListener('click', () => { const n = $('newcat').value.trim(); if (!n) return; if (editCats.some(c => c.name.trim().toLowerCase() === n.toLowerCase())) return toast('Taki dział już jest'); const at = editCats.findIndex(c => c.orig === 'Inne'); editCats.splice(at < 0 ? editCats.length : at, 0, { name: n, orig: null }); $('newcat').value = ''; renderCats(); });
function openSetup() {
  $('myname').value = me.name; $('homename').value = home.name || ''; $('link').value = shareUrl(); $('snd').checked = soundOn;
  $('colors').innerHTML = dots(me.color); drawQR($('qr'), shareUrl());
  editCats = cats().map(c => ({ name: c, orig: c })); renderCats();
  confirmNew = false; $('newhome').textContent = 'Załóż nowy dom'; confirmLeave = false; $('leavehome').textContent = 'Opuść ten dom na tym telefonie';
  $('myhomes').innerHTML = homes.map(h => `<button type="button" class="homerow${h.id === LIST ? ' cur' : ''}" data-id="${esc(h.id)}"><b>${esc(h.name || 'Dom bez nazwy')}</b><small>${h.id === LIST ? 'otwarty teraz' : 'przełącz'}</small></button>`).join('');
  $('setup').classList.add('show');
}
$('colors').addEventListener('click', e => { const b = e.target.closest('.dot'); if (!b) return; me.color = b.dataset.c; applyColor(me.color); $('colors').querySelectorAll('.dot').forEach(x => x.classList.toggle('sel', x === b)); });
async function copyText(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { $('link').value = t; $('link').select(); toast('Zaznaczony — skopiuj ręcznie'); } }
$('copy').addEventListener('click', () => copyText(shareUrl(), 'Zaproszenie skopiowane — wyślij je domownikowi'));
$('fbopen').addEventListener('click', () => { $('setup').classList.remove('show'); $('fbtxt').value = ''; $('feedback').classList.add('show'); });
$('fbcancel').addEventListener('click', () => $('feedback').classList.remove('show'));
$('fbsend').addEventListener('click', () => {
  const t = $('fbtxt').value.trim(); if (!t || !fs) return $('fbtxt').focus();
  save(setDoc(doc(collection(fs, 'feedback')), { text: t.slice(0, 2000), from: me.name, home: home.name || '', ver: String(window.APP_VERSION || ''), at: Date.now(), status: 'nowe' }));
  $('feedback').classList.remove('show'); toast('Dzięki! Zgłoszenie wysłane'); sfx('send');
});
// --- instrukcja i „Co nowego”
const VER = String(window.APP_VERSION || '0');
async function loadText(f) { const r = await fetch(f + '?v=' + encodeURIComponent(VER), { cache: 'no-store' }); if (!r.ok) throw 0; return r.text(); }
async function openHelp() {
  ['setup', 'news', 'welcome'].forEach(id => $(id).classList.remove('show'));
  $('help').classList.add('show');
  if (!$('helpbody').dataset.ok) { try { $('helpbody').innerHTML = await loadText('help.html'); $('helpbody').dataset.ok = '1'; } catch (e) { $('helpbody').textContent = 'Nie udało się wczytać instrukcji — sprawdź internet.'; } }
}
let changelog = null;
async function openNews(onlyNew) {
  try { if (!changelog) changelog = JSON.parse(await loadText('changelog.json')); } catch (e) { if (onlyNew) return; changelog = []; }
  const seen = +(ls.get('zakupy-seenver') || 0);
  const list = onlyNew ? changelog.filter(c => +c.v > seen) : changelog;
  if (onlyNew && !list.length) return;
  const fmt = d => { try { return new Date(d).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }); } catch (e) { return d; } };
  $('newsbody').innerHTML = (list.length ? list : changelog).map(c => `<p class="ver">Wersja ${esc(c.v)}<small>${esc(fmt(c.date))}</small></p><ul>${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('') || '<p>Brak informacji.</p>';
  $('nh').textContent = onlyNew ? 'Co nowego w apce' : 'Historia zmian';
  $('setup').classList.remove('show'); $('news').classList.add('show'); if (onlyNew) ls.set('zakupy-seenver', VER);
}
$('helpopen').addEventListener('click', openHelp);
$('whelp').addEventListener('click', openHelp);
$('newshelp').addEventListener('click', openHelp);
$('helpclose').addEventListener('click', () => { $('help').classList.remove('show'); if (mode) openWelcome(); });
$('newsopen').addEventListener('click', () => openNews(false));
$('newsclose').addEventListener('click', () => { $('news').classList.remove('show'); ls.set('zakupy-seenver', VER); });
// po aktualizacji pokaż raz, co się zmieniło (nowym użytkownikom nie — dla nich jest instrukcja)
if (me.name && !mode) {
  if (!ls.get('zakupy-seenver')) ls.set('zakupy-seenver', '13'); // dotychczasowi użytkownicy: pokaż ostatnie nowości
  if (+ls.get('zakupy-seenver') < +VER) setTimeout(() => openNews(true), 800);
} else ls.set('zakupy-seenver', VER);

$('recommend').addEventListener('click', () => copyText(appUrl(), 'Link do apki skopiowany'));
$('newhome').addEventListener('click', () => {
  location.replace(appUrl() + '#nowy'); setTimeout(() => location.reload(), 50);
});
$('menu').addEventListener('click', openSetup);
$('myhomes').addEventListener('click', e => { const b = e.target.closest('.homerow'); if (b && b.dataset.id !== LIST) goHome(b.dataset.id); });
$('snd').addEventListener('change', () => { soundOn = $('snd').checked; ls.set('zakupy-sound', soundOn ? '1' : '0'); sfx('click'); });
$('ssave').addEventListener('click', () => {
  const n = $('myname').value.trim(); if (!n) { $('myname').focus(); return; }
  me.name = n; ls.set('zakupy-name', n); ls.set('zakupy-color', me.color); touchMember(true);
  if (fs) {
    const hn = $('homename').value.trim(); const upd = {};
    if (hn && hn !== home.name) upd.name = hn;
    const seen = new Set(), list = [];
    for (const c of editCats) { const nm = c.name.trim() || c.orig; if (nm && !seen.has(nm.toLowerCase())) { seen.add(nm.toLowerCase()); list.push(nm); } }
    if (!list.includes('Inne')) list.push('Inne');
    if (JSON.stringify(list) !== JSON.stringify(cats())) {
      upd.cats = list;
      // przemianowane działy: przenieś do nich produkty
      for (const c of editCats) { const nm = c.name.trim(); if (c.orig && nm && nm !== c.orig) items.filter(i => i.cat === c.orig).forEach(i => save(updateDoc(itemRef(i.id), { cat: nm }))); }
    }
    if (Object.keys(upd).length) save(setDoc(homeRef(), upd, { merge: true }));
  }
  $('setup').classList.remove('show'); render();
});

// --- przełączanie domów
function renderHomeBtn() { $('homebtn').style.display = homes.length > 1 ? '' : 'none'; }
async function openHomes() {
  const box = $('homelist');
  const draw = counts => { box.innerHTML = homes.map(h => `<button type="button" class="homerow${h.id === LIST ? ' cur' : ''}" data-id="${esc(h.id)}"><b>${esc(h.name || 'Dom bez nazwy')}</b><small>${h.id === LIST ? 'otwarty teraz' : (counts[h.id] == null ? '' : counts[h.id] ? counts[h.id] + ' do kupienia' : 'lista pusta')}</small></button>`).join(''); };
  draw({}); $('homes').classList.add('show');
  const counts = {}; counts[LIST] = items.filter(i => !i.archived && !i.done).length;
  for (const h of homes) if (h.id !== LIST && fs) { try { const s = await getDocs(collection(fs, 'lists', h.id, 'items')); counts[h.id] = s.docs.filter(d => { const x = d.data(); return x.name && !x.archived && !x.done; }).length; } catch (e) {} }
  draw(counts);
}
$('homebtn').addEventListener('click', openHomes);
$('homelist').addEventListener('click', e => { const b = e.target.closest('.homerow'); if (!b) return; if (b.dataset.id === LIST) return $('homes').classList.remove('show'); goHome(b.dataset.id); });
$('hclose').addEventListener('click', () => $('homes').classList.remove('show'));
$('hnew').addEventListener('click', () => { location.replace(appUrl() + '#nowy'); setTimeout(() => location.reload(), 50); });
let confirmLeave = false;
$('leavehome').addEventListener('click', () => {
  if (!confirmLeave) { confirmLeave = true; $('leavehome').textContent = 'Na pewno? Dotknij ponownie'; return; }
  homes = homes.filter(h => h.id !== LIST); saveHomes();
  if (homes.length) goHome(homes[0].id); else { ls.set('zakupy-list', ''); location.replace(appUrl()); setTimeout(() => location.reload(), 50); }
});
renderHomeBtn();

// --- powitanie: załóż dom albo dołącz z zaproszenia
let wColor = me.color;
function openWelcome() {
  if (!$('welcome').classList.contains('show')) { $('wname').value = me.name; $('wcolors').innerHTML = dots(wColor); }
  $('wstay').style.display = homes.length ? '' : 'none';
  const join = mode === 'join';
  $('whomebox').style.display = join ? 'none' : '';
  $('wh').textContent = join ? 'Zaproszenie' : 'Nasze Zakupy';
  $('wtxt').textContent = join ? (home.name ? `Dołączasz do domu „${home.name}”. Zobaczysz jego wspólną listę zakupów i czat.${homes.length ? ' Twój obecny dom zostaje — przełączysz się ikoną domku u góry.' : ''}` : 'Dołączasz do wspólnej listy zakupów domu, który Cię zaprosił.')
    : 'Wspólna lista zakupów dla domowników. Załóż swój dom, a potem zaproś do niego partnera lub rodzinę. Masz zaproszenie od domownika? Otwórz jego link.';
  $('wgo').textContent = join ? 'Dołącz' : 'Załóż dom';
  $('welcome').classList.add('show');
}
$('wstay').addEventListener('click', () => goHome(storedList && known(storedList) ? storedList : homes[0].id));
$('wcolors').addEventListener('click', e => { const b = e.target.closest('.dot'); if (!b) return; wColor = b.dataset.c; applyColor(wColor); $('wcolors').querySelectorAll('.dot').forEach(x => x.classList.toggle('sel', x === b)); });
$('wgo').addEventListener('click', () => {
  const n = $('wname').value.trim(); if (!n) return $('wname').focus();
  const hn = $('whome').value.trim(); if (mode === 'create' && !hn) return $('whome').focus();
  me.name = n; me.color = wColor; ls.set('zakupy-name', n); ls.set('zakupy-color', wColor); ls.set('zakupy-list', LIST);
  if (!known(LIST)) { homes.push({ id: LIST, name: mode === 'create' ? hn : (home.name || '') }); saveHomes(); renderHomeBtn(); }
  history.replaceState(null, '', appUrl() + '#l=' + LIST);
  if (mode === 'create') { pendingHome = hn; if (fs && me.uid) ensureHome(); }
  mode = null; $('welcome').classList.remove('show'); render(); touchMember(true);
});
let pendingHome = '';
function ensureHome() { if (!pendingHome) return; save(setDoc(homeRef(), { name: pendingHome, cats: DEFAULT_CATS.map(c => c[0]), learned: {}, created: Date.now() }, { merge: true })); pendingHome = ''; }
if (mode) openWelcome(); else if (!me.name) openSetup();

let presenceLoaded = false, msgsLoaded = false, msgs = [];

// --- czat
const chatOpen = () => $('chat').classList.contains('show');
const fmtTime = ms => { const d = new Date(ms), n = new Date(); const hm = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? hm : d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' }) + ' ' + hm; };
function renderChat() {
  const lastRead = +(ls.get('zakupy-read-' + LIST) || 0);
  const unread = msgs.filter(m => m.by !== me.uid && (m.at || 0) > lastRead).length;
  $('badge').textContent = unread > 9 ? '9+' : unread; $('badge').classList.toggle('on', unread > 0 && !chatOpen());
  if (!chatOpen()) return;
  const box = $('msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.innerHTML = msgs.length ? msgs.map(m => {
    const mine = m.by === me.uid;
    const body = m.audio && /^data:audio\/[a-z0-9.+-]+(;codecs=[a-z0-9.,]+)?;base64,/i.test(m.audio) ? `<audio controls preload="metadata" src="${esc(m.audio)}"></audio>` : `<p>${esc(m.text || '')}</p>`;
    return `<div class="msg${mine ? ' me' : ''}"><div class="mt"><b style="color:${esc(col(m.byColor) || 'inherit')}">${esc(mine ? 'Ty' : (first(m.byName) || 'Druga osoba'))}</b><span>${fmtTime(m.at || 0)}${m.dur ? ' · ' + m.dur + ' s' : ''}</span></div>${body}</div>`;
  }).join('') : '<div class="cempty">Napisz albo przytrzymaj mikrofon i nagraj wiadomość.</div>';
  if (atBottom || box.dataset.first !== '1') { box.scrollTop = box.scrollHeight; box.dataset.first = '1'; }
  ls.set('zakupy-read-' + LIST, String(Date.now()));
}
function openChat() { $('chat').classList.add('show'); $('msgs').dataset.first = ''; renderChat(); $('badge').classList.remove('on'); }
$('chatbtn').addEventListener('click', openChat);
$('cclose').addEventListener('click', () => { $('chat').classList.remove('show'); ls.set('zakupy-read-' + LIST, String(Date.now())); renderChat(); });
const ctxt = $('ctxt');
ctxt.addEventListener('input', () => { ctxt.style.height = 'auto'; ctxt.style.height = Math.min(ctxt.scrollHeight, 120) + 'px'; const has = !!ctxt.value.trim(); $('csend').style.display = has ? '' : 'none'; $('mic').style.display = has ? 'none' : ''; });
const sendMsg = data => { if (!fs || !me.uid) return toast('Jeszcze łączę…'); save(setDoc(doc(collection(fs, 'lists', LIST, 'messages')), { by: me.uid, byName: me.name, byColor: me.color, at: Date.now(), ...data })); sfx('send'); };
$('cform').addEventListener('submit', e => { e.preventDefault(); const t = ctxt.value.trim(); if (!t) return; sendMsg({ text: t.slice(0, 2000) }); ctxt.value = ''; ctxt.dispatchEvent(new Event('input')); });
ctxt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); $('cform').requestSubmit(); } });

// wiadomości głosowe: przytrzymaj mikrofon, puść = wyślij, zjedź palcem w bok = anuluj
const MAX_S = 45; let held = false, startX = 0, rec = null, chunks = [], recStart = 0, recTimer = null, cancelRec = false, stream = null;
function pickMime() { for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ''; }
async function startRec(e) {
  e.preventDefault(); if (rec) return; held = true; startX = e.clientX;
  try { mic.setPointerCapture(e.pointerId); } catch (err) {}
  if (!window.MediaRecorder || !navigator.mediaDevices) return toast('Ten telefon nie nagrywa w przeglądarce');
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (err) { return toast('Brak dostępu do mikrofonu'); }
  if (!held) { stream.getTracks().forEach(t => t.stop()); return toast('Mikrofon gotowy — przytrzymaj przycisk i mów'); }
  const mime = pickMime(); chunks = []; cancelRec = false;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }); } catch (err) { rec = new MediaRecorder(stream); }
  rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  rec.onstop = finishRec;
  sfx('rec'); rec.start(); recStart = Date.now(); $('mic').classList.add('rec');
  const tick = () => { const s = Math.floor((Date.now() - recStart) / 1000); $('recinfo').textContent = `Nagrywanie ${s} s / ${MAX_S} s — puść, aby wysłać; zjedź w bok, aby anulować`; if (s >= MAX_S) stopRec(); };
  tick(); recTimer = setInterval(tick, 250);
}
function stopRec(cancel) { if (!rec || rec.state === 'inactive') return; if (cancel) cancelRec = true; clearInterval(recTimer); try { rec.stop(); } catch (e) {} }
function finishRec() {
  const dur = Math.round((Date.now() - recStart) / 1000), type = rec.mimeType || chunks[0]?.type || 'audio/mp4';
  stream && stream.getTracks().forEach(t => t.stop()); rec = null; $('mic').classList.remove('rec'); $('recinfo').textContent = '';
  if (cancelRec) return toast('Anulowano nagranie');
  if (dur < 1) return toast('Przytrzymaj dłużej, żeby nagrać');
  const blob = new Blob(chunks, { type });
  if (blob.size > 700000) return toast('Nagranie za duże — nagraj krócej');
  const r = new FileReader(); r.onload = () => sendMsg({ audio: r.result, dur }); r.readAsDataURL(blob);
}
const mic = $('mic');
mic.addEventListener('pointerdown', startRec);
mic.addEventListener('pointerup', () => { held = false; stopRec(false); });
mic.addEventListener('pointercancel', () => { held = false; stopRec(true); });
mic.addEventListener('pointermove', e => { if (rec && Math.abs(e.clientX - startX) > 90) { held = false; stopRec(true); } });
mic.addEventListener('contextmenu', e => e.preventDefault());

// --- Firebase
render();
const timer = setTimeout(() => { if (!ready) $('sub').innerHTML = '<span class="live off"></span>Brak połączenia — dotknij, aby sprawdzić'; }, 10000);
try {
  const app = initializeApp(firebaseConfig);
  fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  const auth = getAuth(app);
  onAuthStateChanged(auth, u => {
    if (!u) return;
    diag.auth = 'OK (' + u.uid.slice(0, 6) + '…)';
    if (me.uid) return; me.uid = u.uid; touchMember(true);
    onSnapshot(collection(fs, 'lists', LIST, 'items'), { includeMetadataChanges: true }, s => {
      diag.snap = s.metadata.fromCache ? 'z pamięci telefonu' : 'z serwera'; if (!s.metadata.fromCache) diag.lastServer = Date.now();
      items = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(i => i.name);
      if (!s.metadata.fromCache) { ready = true; clearTimeout(timer); }
      render();
    }, e => { diag.snapErr = (e && (e.code || e.message)) || '?'; clearTimeout(timer); $('sub').innerHTML = '<span class="live off"></span>Błąd połączenia — dotknij, aby zobaczyć'; });
    onSnapshot(homeRef(), s => {
      if (s.exists()) { home = { name: '', learned: {}, ...s.data() }; const h = homes.find(x => x.id === LIST); if (h && h.name !== home.name) { h.name = home.name; saveHomes(); renderHomeBtn(); } }
      else if (!s.metadata.fromCache && !mode) { pendingHome = pendingHome || 'Nasz dom'; } // dom sprzed tej wersji — utwórz ustawienia
      homeLoaded = true; ensureHome();
      if (mode === 'join' && $('welcome').classList.contains('show')) openWelcome();
      render();
    }, () => {});
    onSnapshot(collection(fs, 'lists', LIST, 'presence'), s => {
      const wasOn = presenceReady && imShopping();
      presence = s.docs.map(d => ({ id: d.id, ...d.data() }));
      // zakupy zakończone na innym urządzeniu albo wygasłe → zapisz kolejność i wyczyść sklep
      if (wasOn && !imShopping() && ls.get('zakupy-store-' + LIST)) { finishSession(); ls.set('zakupy-store-' + LIST, ''); }
      presenceLoaded = true; presenceReady = true; render();
    }, () => {});
    onSnapshot(query(collection(fs, 'lists', LIST, 'messages'), orderBy('at', 'desc'), limit(100)), s => {
      msgs = s.docs.map(d => ({ id: d.id, ...d.data() })).reverse(); msgsLoaded = true; renderChat();
    }, () => {});
  });
  signInAnonymously(auth).catch(e => { diag.auth = 'błąd'; diag.authErr = (e && (e.code || e.message)) || '?'; $('sub').innerHTML = '<span class="live off"></span>Nie mogę się połączyć'; });
} catch (e) { diag.authErr = String(e && e.message || e); $('sub').innerHTML = '<span class="live off"></span>Błąd startu — dotknij, aby zobaczyć'; }

// --- diagnostyka: dotknij paska statusu
function showDiag() {
  const t = ms => ms ? new Date(ms).toLocaleTimeString('pl-PL') : '—';
  $('diagtxt').textContent = [
    'Wersja apki: ' + (window.APP_VERSION || '?'),
    'Internet (wg telefonu): ' + (navigator.onLine ? 'jest' : 'BRAK'),
    'Logowanie Firebase: ' + diag.auth + (diag.authErr ? ' — ' + diag.authErr : ''),
    'Dane listy: ' + diag.snap + (diag.snapErr ? ' — BŁĄD: ' + diag.snapErr : ''),
    'Ostatnia odpowiedź serwera: ' + t(diag.lastServer),
    'Start apki: ' + t(diag.started),
    'Dom: ' + (home.name || '?') + ' (' + LIST.slice(0, 4) + '…)',
    'Tryb: ' + (navigator.standalone ? 'ekran początkowy' : 'przeglądarka'),
  ].join('\n');
  $('diag').classList.add('show');
}
$('sub').addEventListener('click', showDiag);
$('dclose').addEventListener('click', () => $('diag').classList.remove('show'));
$('dreload').addEventListener('click', () => location.reload());
