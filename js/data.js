/* ---- 定義データ（拡張はここに足す） ---- */
export const T = {
  wood:{n:'森',c:'#2f6f40',r:'wood',k:'paper'}, sheep:{n:'牧草',c:'#9bc552',r:'sheep',k:'cloth'},
  wheat:{n:'畑',c:'#eabb3c',r:'wheat'}, brick:{n:'丘',c:'#c2633c',r:'brick'},
  ore:{n:'山',c:'#8a93a8',r:'ore',k:'coin'}, desert:{n:'砂漠',c:'#dccb9e'},
  sea:{n:'海',c:'#2f7f9e'}, gold:{n:'金',c:'#f7e07a',r:'any'}
};
export const R = {wood:'木',sheep:'羊',wheat:'麦',brick:'土',ore:'鉄',paper:'紙',cloth:'布',coin:'貨幣',any:'好きな資源'};
export const SHAPES = {
  base:{n:'基本（19タイル）',rows:[3,4,5,4,3],t:{wood:4,sheep:4,wheat:4,brick:3,ore:3,desert:1},num:n=>n===2||n===12?1:2},
  big:{n:'5〜6人用（30タイル）',rows:[3,4,5,6,5,4,3],t:{wood:6,sheep:6,wheat:6,brick:5,ore:5,desert:2},num:n=>n===2||n===12?2:3},
  free:{n:'自由（37マス）',rows:[4,5,6,7,6,5,4]}
};
export const PC = {red:['赤','#d23a33'],blue:['青','#2c60cc'],white:['白','#ffffff'],orange:['橙','#f08c1e'],green:['緑','#2fa058'],brown:['茶','#75472a']};
/* カスタムのマスに使える色（標準の地形と見分けやすいもの） */
export const CUSTOM_COLORS = [['紫','#8756b3'],['桃','#e07aa8'],['青緑','#1fa394'],['赤','#a82c2c'],['濃茶','#5c4231'],['水色','#a6dcec'],['濃灰','#46515a'],['黄緑','#d3e04a']];
export const NUMS = [2,3,4,5,6,8,9,10,11,12], ROLLS = [2,3,4,5,6,7,8,9,10,11,12];
export const ways = n => 6 - Math.abs(7 - n), hot = n => n === 6 || n === 8;

/* 24x24の図柄 */
export const G = {
  wood:'<path fill="#1f5130" stroke="#fff" d="M12 2 5 11h3l-4 6h16l-4-6h3z"/><path fill="#6b4423" d="M10.5 17h3v5h-3z"/>',
  sheep:'<path stroke="#44543a" stroke-width="2" d="M8 17v4M15 17v4"/><path fill="#fff" stroke="#44543a" d="M7 17a4 4 0 0 1-2-7 4 4 0 0 1 6-3 4 4 0 0 1 6 2 4 4 0 0 1 0 8z"/><ellipse cx="18.5" cy="10.5" rx="3" ry="3.6" fill="#44543a"/>',
  wheat:'<path stroke="#7a5205" stroke-width="1.6" d="M12 22V7"/><g fill="#ffe9a0" stroke="#7a5205"><ellipse cx="12" cy="4.5" rx="2" ry="3"/><ellipse cx="8.5" cy="9" rx="1.8" ry="3" transform="rotate(-35 8.5 9)"/><ellipse cx="15.5" cy="9" rx="1.8" ry="3" transform="rotate(35 15.5 9)"/><ellipse cx="8.5" cy="14" rx="1.8" ry="3" transform="rotate(-35 8.5 14)"/><ellipse cx="15.5" cy="14" rx="1.8" ry="3" transform="rotate(35 15.5 14)"/></g>',
  brick:'<path fill="#a5432a" stroke="#fff" d="M7.5 5h9v5h-9zM2.5 10.5h9v5h-9zM12.5 10.5h9v5h-9zM7.5 16h9v5h-9z"/>',
  ore:'<path fill="#566078" stroke="#fff" d="M2 20 9 5l4 7 2-3 7 11z"/><path fill="#fff" d="m9 5-2.6 5.5 2.6-1 2.3 1z"/>',
  desert:'<path fill="none" stroke="#927a42" stroke-width="2" stroke-linecap="round" d="M12 21V4M12 14H7V9M12 12h5V7"/>',
  sea:'<path fill="none" stroke="#bfe3ee" stroke-width="2" stroke-linecap="round" d="M3 9q3-4 6 0t6 0 6 0M3 16q3-4 6 0t6 0 6 0"/>',
  any:'<path fill="#f0b400" stroke="#6d4e00" d="M7 5h10l4 5-9 11L3 10z"/><path fill="none" stroke="#6d4e00" d="M3 10h18M9 10l3 11 3-11"/>',
  paper:'<path fill="#fff" stroke="#16262d" stroke-width="1.5" d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/>',
  cloth:'<path fill="#8d5bb5" stroke="#16262d" stroke-width="1.5" d="M4 6h13v12H4z"/><ellipse cx="17" cy="12" rx="3.5" ry="6" fill="#c8a6e2" stroke="#16262d" stroke-width="1.5"/>',
  coin:'<circle cx="12" cy="12" r="9" fill="#e6b422" stroke="#16262d" stroke-width="1.5"/><circle cx="12" cy="12" r="5" fill="none" stroke="#16262d" stroke-width="1.5"/>'
};
G.gold = G.any;
export const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${G[k]}</svg>`;
export const SET = 'M-9 8V-2L0-10 9-2V8z', CITY = 'M-14 10V-6L-6-14 2-6V-2H14V10z';
export const house = c => `<svg class="house" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${SET}" fill="${PC[c][1]}" stroke="#16262d" stroke-width="2"/></svg>`;
export const ROB = '<path d="M-9 15q0-13 5-16a7 7 0 1 1 8 0q5 3 5 16z"';
