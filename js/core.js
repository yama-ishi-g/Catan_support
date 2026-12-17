/* 盤面の座標と産出の計算（画面には依存しない） */
import { T, SHAPES } from './data.js';

export const S = 50, W = Math.sqrt(3) * S;
const cache = new WeakMap();   // st.cellsは書き換えず、変えるときは新しい配列にする
/* マスの位置は [a, r]。rは段、aは横位置で、隣のマスは (a±2, r) と (a±1, r±1) */
export const cellsOf = shape => SHAPES[shape].rows.flatMap((n, r) => Array.from({length:n}, (_, c) => [2*c-(n-1), r]));
export function geo(cells){
  if (cache.has(cells)) return cache.get(cells);
  const tiles = cells.map(([a, r]) => ({x:a*W/2, y:1.5*S*r, v:[]})), V = {};
  tiles.forEach((t, i) => {
    for (let k = 0; k < 6; k++) {
      const a = Math.PI/3*k, x = t.x + S*Math.sin(a), y = t.y - S*Math.cos(a), id = Math.round(x/5) + '_' + Math.round(y/5);
      (V[id] ??= {x, y, t:[], a:new Set()}).t.push(i); t.v.push(id);
    }
    t.v.forEach((id, k) => { V[id].a.add(t.v[(k+1)%6]); V[id].a.add(t.v[(k+5)%6]); });
  });
  const g = {tiles, V};
  cache.set(cells, g);
  return g;
}

/* 地形の定義。標準の地形か、ゲームごとに作ったカスタムのマス
   カスタム：{id, n:名前, c:色, r:産出（''=なし、'own'=独自の資源）, rn:独自の資源の名前} */
export const tdef = (st, k) => T[k] || st.custom.find(c => c.id === k);
/* 数字を置けるマスか（カスタムは、産出がなくても置ける） */
export const numberable = (st, k) => !!k && (!T[k] || !!T[k].r);

/* 何も置かれていない盤面 */
export function blank(shape){
  const cells = cellsOf(shape);
  return {shape, cells, ...empty(cells)};
}
/* マスの形は残し、置いたものだけを消す */
export const empty = cells => ({tiles:cells.map(() => ({t:null, n:0})), b:{}, robber:-1, active:null});

/* 最初の形から、マスを増やしたり減らしたりしているか */
export const reshaped = st => [...st.cells].sort().join(' ') !== cellsOf(st.shape).sort().join(' ');
/* 箱のタイル枚数どおりの盤面か（残り枚数を数えられる） */
export const boxed = st => !!SHAPES[st.shape].t && !reshaped(st);

/* 盤面の周りで、マスを足せる位置 */
export function around(cells){
  const have = new Set(cells.map(String)), add = new Map();
  for (const [a, r] of cells) for (const [x, y] of [[2,0],[-2,0],[1,1],[-1,1],[1,-1],[-1,-1]]) {
    const p = [a+x, r+y]; if (!have.has(String(p))) add.set(String(p), p);
  }
  return [...add.values()];
}
export function addCell(st, cell){
  st.cells = [...st.cells, cell]; st.tiles.push({t:null, n:0});
}
export function removeCell(st, i){
  st.cells = st.cells.filter((_, k) => k !== i); st.tiles.splice(i, 1);
  st.robber = st.robber === i ? -1 : st.robber - (st.robber > i);
  const { V } = geo(st.cells);
  for (const v in st.b) if (!V[v]) delete st.b[v];   // どのマスにも接しなくなった建物
}

/* 出目nで、各プレイヤーが得る資源 */
export function gains(st, n){
  const g = geo(st.cells), out = Array.from({length:st.np}, () => ({}));
  let blocked = false;
  st.tiles.forEach((t, i) => {
    if (!t.t || t.n !== n) return;
    const d = tdef(st, t.t), res = d.r === 'own' ? d.id : d.r;
    if (!res) return;
    if (i === st.robber) { blocked = true; return; }
    g.tiles[i].v.forEach(v => {
      const b = st.b[v]; if (!b || b.p >= st.np) return;
      const add = (k, c) => out[b.p][k] = (out[b.p][k] || 0) + c;
      if (b.l === 2 && st.ck && d.k) { add(res, 1); add(d.k, 1); } else add(res, b.l);
    });
  });
  return {out, blocked};
}

/* 隣の頂点に建物があるか */
export const crowded = (st, v) => [...geo(st.cells).V[v].a].some(a => st.b[a] && st.b[a].p < st.np);

/* まだ入力されていないタイルの数 */
export function missing(st){
  return {
    t: boxed(st) ? st.tiles.filter(t => !t.t).length : 0,
    n: st.tiles.filter(t => t.t && tdef(st, t.t).r && !t.n).length
  };
}
