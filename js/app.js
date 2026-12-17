import { T, R, SHAPES, PC, NUMS, ROLLS, ways, hot, G, ic, SET, CITY, house, ROB } from './data.js';
import { S, W, geo, blank, gains, crowded, missing } from './core.js';

const $ = s => document.querySelector(s);
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const nm = p => p.n || PC[p.c][0];   // 名前が未入力なら色で呼ぶ
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;

/* ---- 状態と保存 ---- */
const KEY = 'catan-support:v1', LIMIT = 100;
let st = {...blank('base'), ck:false, np:4, log:[], pl:Object.keys(PC).map(c => ({c, n:''}))};
let hist = [], view = 'set';   // 初回は設定から
let peek = null, moving = false, cur = 0, tool = {t:'wood'}, offline = false, tt;
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d && SHAPES[d.st.shape] && d.st.tiles.length === geo(d.st.shape).tiles.length) { st = d.st; hist = d.hist; view = 'play'; }
} catch { /* 読めないときは初期状態で始める */ }

function save(){
  try { localStorage.setItem(KEY, JSON.stringify({st, hist})); }
  catch { toast('端末に保存できませんでした。空き容量を確認してください'); }
}
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2500); };
/* 変更はすべてここを通す。mは取り消したときに表示する名前 */
const act = (m, f) => { hist.push({m, s:JSON.stringify(st)}); if (hist.length > LIMIT) hist.shift(); f(); save(); render(); };
function undo(){
  const h = hist.pop(); if (!h) return;
  const names = st.pl.map(p => p.n);
  st = JSON.parse(h.s); st.pl.forEach((p, i) => p.n = names[i]);   // 名前は取り消しの対象外
  moving = false; cur = Math.min(cur, st.np-1);
  save(); render(); toast(`${h.m}を取り消しました`);
}

/* ---- 描画 ---- */
const hex = (h, r) => Array.from({length:6}, (_, k) => `${(h.x+r*Math.sin(Math.PI/3*k)).toFixed(1)},${(h.y-r*Math.cos(Math.PI/3*k)).toFixed(1)}`).join(' ');
function token(h, n, lit){
  const f = hot(n) ? '#c8321f' : '#16262d', w = ways(n);
  const pips = Array.from({length:w}, (_, k) => `<circle cx="${(k-(w-1)/2)*4.6}" cy="${lit?14:12}" r="1.6" fill="${f}"/>`).join('');
  return `<g transform="translate(${h.x} ${h.y+10})"><g class="tok"><circle r="${lit?23:19}" fill="${lit?'#ffdf5e':'#fbf3dc'}" stroke="#16262d" stroke-width="${lit?2.5:1}"/><text y="${lit?6:5}" text-anchor="middle" font-size="${lit?27:22}" font-weight="700" fill="${f}" style="font-family:var(--round)">${n}</text>${pips}</g></g>`;
}
function board(){
  const g = geo(st.shape), n = view === 'play' ? peek ?? st.active : null, on = n && n !== 7;
  const edit = view === 'edit', build = view === 'build';
  const rows = SHAPES[st.shape].rows, bw = Math.max(...rows)*W + 16, bh = (rows.length*1.5+.5)*S + 16;
  let o = `<svg viewBox="${-bw/2} ${-S-8} ${bw} ${bh}">`, top = '';
  st.tiles.forEach((t, i) => { if (t.t && t.t !== 'sea') o += `<polygon points="${hex(g.tiles[i], S+5)}" fill="${on ? '#17475a' : '#e9d9ae'}"/>`; });
  st.tiles.forEach((t, i) => {
    const h = g.tiles[i]; if (!t.t && !edit) return;
    const lit = on && t.n === n && t.t;
    let s = `<g class="${lit ? 'lit' : on ? 'dim' : ''}">`;
    if (!t.t) s += `<polygon points="${hex(h, S-4)}" fill="#ffffff12" stroke="#9fc3cf" stroke-dasharray="5 5"/>`;
    else {
      s += `<polygon points="${hex(h, S-1.5)}" fill="${T[t.t].c}" ${lit ? 'stroke="#ffdf5e" stroke-width="7"' : ''}/>`;
      s += `<svg x="${h.x-13}" y="${h.y-(t.n?39:15)}" width="26" height="26" viewBox="0 0 24 24">${G[t.t]}</svg>`;
      if (t.n) s += token(h, t.n, lit);
    }
    if (i === st.robber) s += `<g transform="translate(${h.x+25} ${h.y+(t.n?-6:8)})">${ROB} fill="#16262d" stroke="#fff" stroke-width="2"/></g>`;
    s += '</g>';
    if (lit) top += s; else o += s;
  });
  o += top;
  const litV = new Set();
  if (on) st.tiles.forEach((t, i) => { if (t.t && t.n === n && i !== st.robber) g.tiles[i].v.forEach(v => litV.add(v)); });
  const usable = v => g.V[v].t.some(i => st.tiles[i].t && st.tiles[i].t !== 'sea');
  if (build) for (const v in g.V) if (!st.b[v] && usable(v)) o += `<circle cx="${g.V[v].x}" cy="${g.V[v].y}" r="7" fill="#fff" stroke="#16262d" stroke-width="1.5" opacity=".85"/>`;
  for (const v in st.b) {
    const b = st.b[v], p = g.V[v], d = b.l === 2 ? CITY : SET;
    if (b.p >= st.np) continue;
    o += `<g class="${on && !litV.has(v) ? 'dim' : ''}" transform="translate(${p.x} ${p.y})"><path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="${PC[st.pl[b.p].c][1]}" stroke="#16262d" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  }
  if (build) for (const v in g.V) if (usable(v)) o += `<circle class="hit" data-v="${v}" cx="${g.V[v].x}" cy="${g.V[v].y}" r="24"/>`;
  if (edit || moving) st.tiles.forEach((t, i) => { if (edit || (t.t && t.t !== 'sea')) o += `<polygon class="hit" data-i="${i}" points="${hex(g.tiles[i], S-3)}" ${moving ? 'style="stroke:#fff;stroke-width:3;stroke-dasharray:6 5"' : ''}/>`; });
  $('#board').innerHTML = o + '</svg>';
}
function status(){
  const n = peek ?? st.active, disc = x => `<span class="disc ${hot(x)?'hot':''}">${x}</span>`;
  let h;
  if (view === 'edit') h = '<div>盤面入力<small>下で選んで、マスを続けてタップ</small></div>';
  else if (view === 'build') h = '<div>建設<small>頂点をタップ：開拓地 → 都市 → なし</small></div>';
  else if (view === 'log') h = `<div>記録<small>${st.log.length}回振りました</small></div>`;
  else if (view === 'set') h = '<div>ゲーム設定</div>';
  else if (moving && peek === null) h = `${st.active === 7 ? disc(7) : ''}<div>盗賊の移動先をタップ<small>動かさないときは「やめる」</small></div>`;
  else if (!n && !st.tiles.some(t => t.n)) h = '<div>盤面がまだ入力されていません<small>下の「盤面」から入力してください</small></div>';
  else if (!n) h = '<div>出目をタップしてください<small>長押しすると、記録せずに確認</small></div>';
  else if (n === 7) h = disc(7) + `<div>7：産出なし${peek ? '（確認中）' : ''}</div>`;
  else {
    const r = gains(st, n), c = r.out.filter(x => Object.keys(x).length).length;
    const sub = r.blocked ? '盗賊のいるタイルは産出なし' : peek ? '記録されません' : '';
    h = disc(n) + `<div>${c ? c + '人が獲得' : '獲得なし'}${peek ? '（確認中）' : ''}${sub && `<small>${sub}</small>`}</div>`;
  }
  $('#status').innerHTML = h; $('#undo').disabled = !hist.length;
}
function cards(){
  const n = peek ?? st.active, r = n && n !== 7 ? gains(st, n).out : null;
  return st.pl.slice(0, st.np).map((p, i) => {
    const g = r ? Object.entries(r[i]) : [], own = Object.values(st.b).filter(b => b.p === i), c = own.filter(b => b.l === 2).length;
    const body = r ? g.map(([k, v]) => `<b>${ic(k)}${R[k]}${v}</b>`).join('') || 'なし' : `開拓地${own.length-c}　都市${c}`;
    return `<div class="pc ${r && !g.length ? 'none' : ''}"><div class="pn">${house(p.c)}<span>${esc(nm(p))}</span></div><div class="gain">${body}</div></div>`;
  }).join('');
}
const chip = (on, data, body) => `<button class="chip" aria-pressed="${!!on}" ${data}>${body}</button>`;
function chart(){
  const N = st.log.length, c = n => st.log.filter(x => x === n).length, ex = n => N*ways(n)/36;
  const m = Math.max(4, ...ROLLS.map(n => Math.max(c(n), ex(n)))), step = Math.ceil(m/4), max = step*Math.ceil(m/step);
  const y = v => 150 - v/max*130, x = n => 38 + (n-2)*29, pts = ROLLS.map(n => x(n)+','+y(ex(n))).join(' ');
  let o = '<svg viewBox="0 0 350 175" style="width:100%;max-width:620px;display:block;margin:auto" role="img" aria-label="出目の回数と期待回数">';
  for (let v = 0; v <= max; v += step) o += `<path d="M22 ${y(v)}H346" stroke="#dde4e3"/><text x="17" y="${y(v)+3.5}" text-anchor="end" font-size="10" fill="#566970">${v}</text>`;
  ROLLS.forEach(n => {
    const v = c(n);
    if (v) o += `<path d="M${x(n)-10} 150V${y(v)+4}q0-4 4-4h12q4 0 4 4V150z" fill="#2a78a8"><title>${n}：${v}回（期待 ${ex(n).toFixed(1)}回）</title></path>`;
    o += `<text x="${x(n)}" y="167" text-anchor="middle" font-size="12" font-weight="700" fill="#16262d">${n}</text>`;
  });
  o += `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="4"/><polyline points="${pts}" fill="none" stroke="#b5560d" stroke-width="2"/>`;
  ROLLS.forEach(n => o += `<circle cx="${x(n)}" cy="${y(ex(n))}" r="4" fill="#b5560d" stroke="#fff" stroke-width="1.5"/>`);
  const tr = n => { const d = c(n)-ex(n); return `<tr><td>${n}</td><td>${c(n)}回</td><td>${ex(n).toFixed(1)}回</td><td>${Math.abs(d) < .05 ? '±' : d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}</td></tr>`; };
  return `<div class="leg"><span><i></i>実際の回数</span><span><i class="l"></i>確率どおりの回数</span></div>${o}</svg><table><thead><tr><th>出目</th><th>実際</th><th>期待</th><th>差</th></tr></thead><tbody>${ROLLS.map(tr).join('')}</tbody></table>`;
}
const P = {
  play(){
    const nums = ROLLS.map(n => `<button class="num ${hot(n)?'hot':''}" data-n="${n}" aria-pressed="${st.active===n}">${n}<i aria-hidden="true">${'•'.repeat(ways(n))}</i></button>`).join('');
    return `<div class="cards" id="cards">${cards()}</div><div id="pad">${nums}<button class="num rob" data-rob>${moving ? 'やめる' : `<svg viewBox="-12 -16 24 33" aria-hidden="true">${ROB} fill="#fff"/></svg>盗賊`}</button></div>`;
  },
  build(){
    return `<div class="chips">${st.pl.slice(0, st.np).map((p, i) => chip(cur===i, `data-p="${i}"`, house(p.c)+esc(nm(p)))).join('')}</div><p>建てるプレイヤーを選んでから、盤面の白い点をタップします。</p>`;
  },
  edit(){
    const d = SHAPES[st.shape], left = (tot, used) => d.t ? `<em class="${tot<used?'over':''}">${tot-used}</em>` : '';
    const m = missing(st), rest = [m.t && `地形${m.t}`, m.n && `数字${m.n}`].filter(Boolean).join('・');
    const todo = (rest ? `未入力：${rest}` : st.tiles.some(t => t.n) ? '入力できました' : '') + (d.t ? '（小さい数字は残り枚数）' : '');
    const ts = Object.entries(T).filter(([k]) => !d.t || d.t[k]).map(([k, t]) => chip(tool.t===k, `data-t="${k}"`, ic(k)+t.n+left(d.t?.[k], st.tiles.filter(x => x.t===k).length))).join('');
    const ns = NUMS.map(n => chip(tool.n===n, `data-k="${n}"`, `<span class="big" ${hot(n)&&tool.n!==n?'style="color:var(--hot)"':''}>${n}</span>`+left(d.num?.(n), st.tiles.filter(x => x.n===n).length))).join('');
    return `<div class="pal">${ts}${chip(tool.t===null, 'data-t=""', '消す')}${chip(false, 'data-clear', '全消去')}</div><div class="pal n">${ns}${chip(tool.n===0, 'data-k="0"', '数字なし')}</div><p class="note">${todo}</p>`;
  },
  log(){
    return `<div class="box">${st.log.length ? chart() : '<p>まだ記録がありません。プレイ画面で出目をタップすると、ここに集計されます。</p>'}</div>${st.log.length ? `<h2>出た順（新しい順）</h2><div class="log">${[...st.log].reverse().map(n => `<span class="${hot(n)?'hot':''}">${n}</span>`).join('')}</div>` : ''}`;
  },
  set(){
    const pl = st.pl.slice(0, st.np).map((p, i) => `<div class="row"><button class="sw" data-col="${i}" aria-label="${esc(nm(p))}の色：${PC[p.c][0]}。タップで変更">${house(p.c)}</button><input data-name="${i}" value="${esc(p.n)}" placeholder="${PC[p.c][0]}" maxlength="10" autocomplete="off" enterkeyhint="done" aria-label="プレイヤー${i+1}の名前"></div>`).join('');
    return `<h2>人数</h2><div class="chips">${[2,3,4,5,6].map(n => chip(st.np===n, `data-np="${n}"`, n+'人')).join('')}</div>
    <h2>プレイヤー</h2><div class="box">${pl}<p>家の絵をタップすると色が変わります。</p></div>
    <h2>盤面の形</h2><div class="chips">${Object.entries(SHAPES).map(([k, s]) => chip(st.shape===k, `data-s="${k}"`, s.n)).join('')}</div><p>切り替えると盤面は空になります。海と金タイルは「自由」で使えます。</p>
    <h2>産出ルール</h2><div class="chips">${chip(!st.ck, 'data-ck="0"', '通常')}${chip(st.ck, 'data-ck="1"', '都市と騎士')}</div><p>「都市と騎士」では、森・牧草・山の都市から、資源1枚と商品（紙・布・貨幣）1枚が出ます。</p>
    <h2>新しいゲーム</h2><div class="chips">${chip(false, 'data-new="keep"', '同じ盤面で始める')}${chip(false, 'data-new="blank"', '盤面も空にする')}</div><p>建物と出目の記録を消します。人数・名前・設定は残ります。</p>
    ${standalone ? '' : '<h2>iPhoneで使うとき</h2><p>Safariの共有ボタンから「ホーム画面に追加」すると、アプリのように全画面で使えます。ホーム画面から開いたアプリの記録は、Safariの記録とは別に保存されます。</p>'}
    <p>${offline ? 'オフラインでも使えます。' : 'オフラインの準備はまだできていません。'}</p>`;
  }
};
const NAV = {
  play:['プレイ','<circle cx="12" cy="12" r="9"/><path d="M9 9v.1M15 9v.1M9 15v.1M15 15v.1"/>'],
  build:['建設','<path d="M4 20V11l8-7 8 7v9z"/>'],
  edit:['盤面','<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9z"/>'],
  log:['記録','<path d="M5 20v-7M12 20V5M19 20v-10"/>'],
  set:['設定','<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.500"/><circle cx="15" cy="17" r="2.500"/>']
};
function render(){
  $('#app').className = view === 'log' || view === 'set' ? 'full' : '';
  status(); board(); $('#panel').innerHTML = P[view]();
  $('nav').innerHTML = Object.entries(NAV).map(([k, [n, p]]) => `<button data-view="${k}" ${view===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}</button>`).join('');
}
const live = () => { status(); board(); const c = $('#cards'); if (c) c.innerHTML = cards(); };

/* ---- 操作 ---- */
let timer, held = false;
document.addEventListener('pointerdown', e => {
  held = false;
  const b = e.target.closest('[data-n]'); if (!b) return;
  clearTimeout(timer);
  timer = setTimeout(() => { held = true; peek = +b.dataset.n; live(); }, 350);
});
const release = () => { clearTimeout(timer); if (peek !== null) { peek = null; live(); } };
['pointerup','pointercancel','blur'].forEach(t => addEventListener(t, release));
document.addEventListener('contextmenu', e => { if (e.target.closest('#pad,#board')) e.preventDefault(); });

document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-v],[data-i]'); if (!b) return;
  const d = b.dataset;
  if (d.n) { if (held) { held = false; return; } return act(`出目${d.n}の記録`, () => { const n = +d.n; st.log.push(n); st.active = n; moving = n === 7; }); }
  if (b.id === 'undo') { undo(); return; }
  if (d.view) { view = d.view; moving = false; render(); $('#panel').scrollTop = 0; return; }
  if ('rob' in d) { moving = !moving; return render(); }
  if (d.p) { cur = +d.p; return render(); }
  if ('t' in d) { tool = {t:d.t || null}; return render(); }
  if (d.k) { tool = {n:+d.k}; return render(); }
  if ('clear' in d) { act('全消去', () => Object.assign(st, blank(st.shape))); return toast('盤面を空にしました。「取り消し」で戻せます'); }
  if (d.np) return act('人数の変更', () => { st.np = +d.np; cur = Math.min(cur, st.np-1); });
  if (d.s) { if (d.s !== st.shape) { act('盤面の形の変更', () => Object.assign(st, blank(d.s))); toast('盤面を空にしました。「取り消し」で戻せます'); } return; }
  if (d.new) {
    act('新しいゲーム', () => {
      if (d.new === 'blank') Object.assign(st, blank(st.shape));
      st.b = {}; st.log = []; st.active = null; st.robber = st.tiles.findIndex(t => t.t === 'desert');
      view = d.new === 'blank' ? 'edit' : 'build';
    });
    $('#panel').scrollTop = 0;
    return toast('新しいゲームを始めました。「取り消し」で戻せます');
  }
  if (d.ck) return act('産出ルールの変更', () => st.ck = d.ck === '1');
  if (d.col) return act('色の変更', () => { const i = +d.col, ks = Object.keys(PC), nx = ks[(ks.indexOf(st.pl[i].c)+1)%6], o = st.pl.find(p => p.c === nx); o.c = st.pl[i].c; st.pl[i].c = nx; });
  if (d.v) {
    const x = st.b[d.v], mine = x && x.p === cur;
    if (x && x.p < st.np && !mine) return toast(`${nm(st.pl[x.p])}の建物です`);
    const near = !mine && crowded(st, d.v);
    act('建設', () => { st.active = null; if (!mine) st.b[d.v] = {p:cur, l:1}; else if (x.l === 1) st.b[d.v].l = 2; else delete st.b[d.v]; });
    if (near) toast('隣に建物があります。置き間違いがないか確認してください');
    return;
  }
  if (d.i) {
    const i = +d.i, t = st.tiles[i];
    if (moving) return act('盗賊の移動', () => { st.robber = i; st.active = null; moving = false; });
    if ('n' in tool) {
      if (tool.n && (!t.t || !T[t.t].r)) return toast('数字は資源の出るタイルに置けます');
      return act('数字の入力', () => { t.n = tool.n; st.active = null; });
    }
    act('地形の入力', () => {
      t.t = tool.t; st.active = null;
      if (!t.t || !T[t.t].r) t.n = 0;
      if ((!t.t || t.t === 'sea') && st.robber === i) st.robber = -1;
      if (t.t === 'desert' && st.robber < 0) st.robber = i;
    });
  }
});
document.addEventListener('input', e => { if (e.target.dataset.name) st.pl[+e.target.dataset.name].n = e.target.value.trim(); save(); });
render();

/* ---- オフライン対応 ---- */
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  let updating = false;
  sw.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  sw.ready.then(() => { offline = true; if (view === 'set' && !document.activeElement.matches('input')) render(); });
  sw.register('sw.js').then(reg => {
    const show = () => { if (reg.waiting && sw.controller) $('#update').hidden = false; };
    show();
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', show); });
    $('#update button').addEventListener('click', () => { updating = true; reg.waiting?.postMessage('skip'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
