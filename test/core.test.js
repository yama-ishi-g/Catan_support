import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { SHAPES, NUMS } from '../js/data.js';
import { geo, blank, gains, crowded, missing, numberable, cellsOf, empty, reshaped, boxed, around, addCell, removeCell } from '../js/core.js';

const game = (shape = 'base', ck = false) => ({...blank(shape), custom:[], ck, np:3});
const put = (st, i, t, n) => st.tiles[i] = {t, n};

test('盤面のタイル数と頂点数', () => {
  for (const [s, tiles, v] of [['base', 19, 54], ['big', 30, 80], ['free', 37, 96]]) {
    assert.equal(geo(cellsOf(s)).tiles.length, tiles);
    assert.equal(Object.keys(geo(cellsOf(s)).V).length, v);
    for (const p of Object.values(geo(cellsOf(s)).V)) assert.ok(p.a.size === 2 || p.a.size === 3);
  }
});
test('地形と数字の枚数が盤面と合う', () => {
  for (const s of ['base', 'big']) {
    const d = SHAPES[s], tiles = Object.values(d.t).reduce((a, b) => a + b);
    assert.equal(tiles, cellsOf(s).length);
    assert.equal(NUMS.reduce((a, n) => a + d.num(n), 0), tiles - d.t.desert);
  }
});
test('開拓地は1、都市は2', () => {
  const st = game(); put(st, 9, 'wood', 8);
  const v = geo(cellsOf('base')).tiles[9].v;
  st.b[v[0]] = {p:0, l:1}; st.b[v[2]] = {p:1, l:2}; st.b[v[4]] = {p:0, l:1};
  assert.deepEqual(gains(st, 8).out, [{wood:2}, {wood:2}, {}]);
  assert.deepEqual(gains(st, 6).out, [{}, {}, {}]);
});
test('盗賊のいるタイルだけ産出しない', () => {
  const st = game(); put(st, 0, 'ore', 5); put(st, 18, 'wheat', 5); st.robber = 0;
  st.b[geo(cellsOf('base')).tiles[0].v[0]] = {p:0, l:1}; st.b[geo(cellsOf('base')).tiles[18].v[3]] = {p:0, l:1};
  const r = gains(st, 5);
  assert.deepEqual(r.out[0], {wheat:1}); assert.equal(r.blocked, true);
});
test('都市と騎士：森・牧草・山の都市だけ商品が出る', () => {
  const want = {wood:{wood:1,paper:1}, sheep:{sheep:1,cloth:1}, ore:{ore:1,coin:1}, wheat:{wheat:2}, brick:{brick:2}};
  for (const t in want) {
    const st = game('base', true); put(st, 9, t, 4); const v = geo(cellsOf('base')).tiles[9].v;
    st.b[v[0]] = {p:0, l:2}; st.b[v[2]] = {p:1, l:1};
    assert.deepEqual(gains(st, 4).out.slice(0, 2), [want[t], {[t]:1}]);
  }
});
test('金タイルと、人数から外れたプレイヤー', () => {
  const st = game('free'); put(st, 18, 'gold', 9); const v = geo(cellsOf('free')).tiles[18].v;
  st.b[v[0]] = {p:1, l:2}; st.b[v[2]] = {p:4, l:1};
  assert.deepEqual(gains(st, 9).out, [{}, {any:2}, {}]);
});
test('カスタムのマス：標準の資源・独自の資源・産出なし', () => {
  const st = game('base', true), v = geo(cellsOf('base')).tiles[9].v;
  st.custom = [{id:'c1', n:'港町', r:'wood'}, {id:'c2', n:'火山', r:'own', rn:'溶岩'}, {id:'c3', n:'遺跡', r:''}];
  st.b[v[0]] = {p:0, l:1}; st.b[v[2]] = {p:1, l:2};
  for (const [t, want] of [['c1', [{wood:1}, {wood:2}, {}]], ['c2', [{c2:1}, {c2:2}, {}]], ['c3', [{}, {}, {}]]]) {
    put(st, 9, t, 6); assert.deepEqual(gains(st, 6).out, want);
  }
  assert.deepEqual(['c3', 'wood', 'desert', 'sea', null].map(k => numberable(st, k)), [true, true, false, false, false]);
  put(st, 9, 'c3', 0); put(st, 8, 'c2', 0); assert.equal(missing(st).n, 1);
});
test('マスを広げる：隣とつながり、既存の頂点IDは変わらない', () => {
  const st = game(), before = Object.keys(geo(st.cells).V);
  assert.equal(around(st.cells).length, 18); assert.equal(boxed(st), true);
  addCell(st, [6, 2]); put(st, 19, 'ore', 8); put(st, 11, 'wood', 8);
  const V = geo(st.cells).V, shared = Object.keys(V).filter(v => V[v].t.includes(11) && V[v].t.includes(19));
  assert.equal(shared.length, 2); assert.ok(before.every(v => V[v])); assert.equal(boxed(st), false);
  st.b[shared[0]] = {p:0, l:1};
  assert.deepEqual(gains(st, 8).out[0], {wood:1, ore:1});
});
test('マスを減らす：盗賊の位置と、孤立した建物', () => {
  const st = game(), g = geo(st.cells), only = g.tiles[0].v.find(v => g.V[v].t.length === 1), kept = g.tiles[18].v[3];
  st.b[only] = {p:0, l:1}; st.b[kept] = {p:1, l:1}; st.robber = 9;
  removeCell(st, 0);
  assert.deepEqual([st.cells.length, st.tiles.length, st.robber, Object.keys(st.b)], [18, 18, 8, [kept]]);
  removeCell(st, 8); assert.equal(st.robber, -1);
  addCell(st, [0, 2]); addCell(st, [-2, 0]); assert.equal(reshaped(st), false);
  Object.assign(st, empty(st.cells)); assert.equal(st.tiles.length, 19);
});
test('大きく広げても、頂点が重複したり欠けたりしない', () => {
  const st = game(); for (let k = 0; k < 4; k++) for (const c of around(st.cells)) addCell(st, c);
  const n = st.cells.length, g = geo(st.cells);   // 半径6の六角形：127マス、頂点は6×7²
  assert.equal(n, 127); assert.equal(Object.keys(g.V).length, 294);
  assert.ok(Object.values(g.V).every(p => p.a.size === 2 || p.a.size === 3));
});
test('隣接と未入力の判定', () => {
  const st = game(), v = geo(cellsOf('base')).tiles[9].v; st.b[v[0]] = {p:0, l:1};
  assert.equal(crowded(st, v[1]), true); assert.equal(crowded(st, v[2]), false);
  put(st, 0, 'wood', 0); put(st, 1, 'desert', 0);
  assert.deepEqual(missing(st), {t:17, n:1});
});
test('オフライン用の一覧に全ファイルが入っている', () => {
  const sw = readFileSync('sw.js', 'utf8');
  for (const d of ['js', 'icons']) for (const f of readdirSync(d)) assert.ok(sw.includes(`'${d}/${f}'`), f);
});
