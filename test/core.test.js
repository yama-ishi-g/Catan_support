import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { SHAPES, NUMS } from '../js/data.js';
import { geo, blank, gains, crowded, missing } from '../js/core.js';

const game = (shape = 'base', ck = false) => ({...blank(shape), ck, np:3});
const put = (st, i, t, n) => st.tiles[i] = {t, n};

test('盤面のタイル数と頂点数', () => {
  for (const [s, tiles, v] of [['base', 19, 54], ['big', 30, 80], ['free', 37, 96]]) {
    assert.equal(geo(s).tiles.length, tiles);
    assert.equal(Object.keys(geo(s).V).length, v);
    for (const p of Object.values(geo(s).V)) assert.ok(p.a.size === 2 || p.a.size === 3);
  }
});
test('地形と数字の枚数が盤面と合う', () => {
  for (const s of ['base', 'big']) {
    const d = SHAPES[s], tiles = Object.values(d.t).reduce((a, b) => a + b);
    assert.equal(tiles, geo(s).tiles.length);
    assert.equal(NUMS.reduce((a, n) => a + d.num(n), 0), tiles - d.t.desert);
  }
});
test('開拓地は1、都市は2', () => {
  const st = game(); put(st, 9, 'wood', 8);
  const v = geo('base').tiles[9].v;
  st.b[v[0]] = {p:0, l:1}; st.b[v[2]] = {p:1, l:2}; st.b[v[4]] = {p:0, l:1};
  assert.deepEqual(gains(st, 8).out, [{wood:2}, {wood:2}, {}]);
  assert.deepEqual(gains(st, 6).out, [{}, {}, {}]);
});
test('盗賊のいるタイルだけ産出しない', () => {
  const st = game(); put(st, 0, 'ore', 5); put(st, 18, 'wheat', 5); st.robber = 0;
  st.b[geo('base').tiles[0].v[0]] = {p:0, l:1}; st.b[geo('base').tiles[18].v[3]] = {p:0, l:1};
  const r = gains(st, 5);
  assert.deepEqual(r.out[0], {wheat:1}); assert.equal(r.blocked, true);
});
test('都市と騎士：森・牧草・山の都市だけ商品が出る', () => {
  const want = {wood:{wood:1,paper:1}, sheep:{sheep:1,cloth:1}, ore:{ore:1,coin:1}, wheat:{wheat:2}, brick:{brick:2}};
  for (const t in want) {
    const st = game('base', true); put(st, 9, t, 4); const v = geo('base').tiles[9].v;
    st.b[v[0]] = {p:0, l:2}; st.b[v[2]] = {p:1, l:1};
    assert.deepEqual(gains(st, 4).out.slice(0, 2), [want[t], {[t]:1}]);
  }
});
test('金タイルと、人数から外れたプレイヤー', () => {
  const st = game('free'); put(st, 18, 'gold', 9); const v = geo('free').tiles[18].v;
  st.b[v[0]] = {p:1, l:2}; st.b[v[2]] = {p:4, l:1};
  assert.deepEqual(gains(st, 9).out, [{}, {any:2}, {}]);
});
test('隣接と未入力の判定', () => {
  const st = game(), v = geo('base').tiles[9].v; st.b[v[0]] = {p:0, l:1};
  assert.equal(crowded(st, v[1]), true); assert.equal(crowded(st, v[2]), false);
  put(st, 0, 'wood', 0); put(st, 1, 'desert', 0);
  assert.deepEqual(missing(st), {t:17, n:1});
});
test('オフライン用の一覧に全ファイルが入っている', () => {
  const sw = readFileSync('sw.js', 'utf8');
  for (const d of ['js', 'icons']) for (const f of readdirSync(d)) assert.ok(sw.includes(`'${d}/${f}'`), f);
});
