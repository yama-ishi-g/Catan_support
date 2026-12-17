/* 盤面の座標と産出の計算（画面には依存しない） */
import { T, SHAPES } from './data.js';

export const S = 50, W = Math.sqrt(3) * S;
const cache = {};
export function geo(shape){
  if (cache[shape]) return cache[shape];
  const tiles = [], V = {};
  SHAPES[shape].rows.forEach((n, r) => { for (let c = 0; c < n; c++) tiles.push({x:W*(c-(n-1)/2), y:1.5*S*r, v:[]}); });
  tiles.forEach((t, i) => {
    for (let k = 0; k < 6; k++) {
      const a = Math.PI/3*k, x = t.x + S*Math.sin(a), y = t.y - S*Math.cos(a), id = Math.round(x/5) + '_' + Math.round(y/5);
      (V[id] ??= {x, y, t:[], a:new Set()}).t.push(i); t.v.push(id);
    }
    t.v.forEach((id, k) => { V[id].a.add(t.v[(k+1)%6]); V[id].a.add(t.v[(k+5)%6]); });
  });
  return cache[shape] = {tiles, V};
}

/* 何も置かれていない盤面 */
export function blank(shape){
  return {shape, tiles:geo(shape).tiles.map(() => ({t:null, n:0})), b:{}, robber:-1, active:null};
}

/* 出目nで、各プレイヤーが得る資源 */
export function gains(st, n){
  const g = geo(st.shape), out = Array.from({length:st.np}, () => ({}));
  let blocked = false;
  st.tiles.forEach((t, i) => {
    if (!t.t || t.n !== n || !T[t.t].r) return;
    if (i === st.robber) { blocked = true; return; }
    g.tiles[i].v.forEach(v => {
      const b = st.b[v]; if (!b || b.p >= st.np) return;
      const add = (k, c) => out[b.p][k] = (out[b.p][k] || 0) + c, d = T[t.t];
      if (b.l === 2 && st.ck && d.k) { add(d.r, 1); add(d.k, 1); } else add(d.r, b.l);
    });
  });
  return {out, blocked};
}

/* 隣の頂点に建物があるか */
export const crowded = (st, v) => [...geo(st.shape).V[v].a].some(a => st.b[a] && st.b[a].p < st.np);

/* まだ入力されていないタイルの数 */
export function missing(st){
  return {
    t: SHAPES[st.shape].t ? st.tiles.filter(t => !t.t).length : 0,
    n: st.tiles.filter(t => t.t && T[t.t].r && !t.n).length
  };
}
