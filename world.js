// 「원시 맨땅」 끝없는 땅: 자리 번호만으로 땅 종류와 자라는 것을 정하고, 바꾼 것만 기록(S.m)에 남긴다
import { LAND, NAT, BUILD, OID, oreT } from './data.js';
const OP = [.13, .075, .06, .05, .04, .03];
/* 지도 번호(시드, 사용자가 정함): 캐릭터마다 다른 땅. 0은 예전 캐릭터의 지도라 바꾸지 않는다 */
let SD = 0; const setSd = n => { n = n | 0; if (setSd.n === n) return false; setSd.n = n; SD = Math.imul(n, 0x9E3779B1) | 0; return true; }; setSd.n = 0;

export const T = 32, CH = 16;                                               // 땅 한 칸(점), 한 묶음(칸)
export const K = (x, y) => x + ',' + y;
export const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) + SD | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t), vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const fbm = (x, y, s) => ((vn(x, y, s) * .55 + vn(x * 2.1 + 9, y * 2.1, s + 7) * .3 + vn(x * 4.3, y * 4.3 + 5, s + 13) * .15) - .5) * 1.9 + .5;

// 멀리(170칸 밖) 나가면 새 땅이 섞인다. 가까운 곳은 이미 지은 집이 있어 바꾸지 않는다
// 340칸 밖은 먼 땅(14번부터)이 섞인다
// 440칸 밖은 더 먼 땅(20번부터)
// 동굴: 유적 칸(i, j)마다 64x64칸짜리 방 하나. 세로 CY부터라 바깥 땅과 만나지 않는다
export const CY = 40000, IN = y => y > 20000, cvAt = (i, j) => [i * 64 + 32, CY + j * 64 + 32];
function cave(x, y) { const i = Math.floor(x / 64), j = Math.floor((y - CY) / 64), u = x - i * 64 - 32, v = y - CY - j * 64 - 32; if (Math.abs(u) > 29 || Math.abs(v) > 25) return 27; if (v < -7) { if (v > -20 && Math.abs(u + Math.sin(v * .7) * .8) < 2.4) return 26; } const f = (u / 27) ** 2 + (v / 19) ** 2 + (fbm(x / 8, y / 8, 61) - .5) * 1.25; if ((f > .72 || v < -15) && (u / 13) ** 2 + ((v + 1) / 9) ** 2 > 1) return 27; return fbm(x / 10 + 30, y / 10, 63) > .8 ? 1 : 26; }
/* 지역(2026-12-25 사용자: 지역마다 개성과 사는 공룡이 다르게): 170칸 밖은 150칸짜리 큰 조각 하나가 한 지역이다. 가까운 곳부터 4종, 먼 땅 6종, 더 먼 땅 6종. 이웃한 조각은 늘 다른 지역이고 물은 예전 자리 그대로 */
const RC = 150, RZ = [[10, 12, 6, 13, 11, 8, 7, 9, 5], [14, 17, 15, 18, 16, 19], [20, 24, 21, 25, 22, 14, 23, 17, 15, 18, 16, 19]], sites = new Map();
function site(i, j) { const k = i + ',' + j + ',' + SD; let s = sites.get(k); if (!s) { if (sites.size > 3000) sites.clear(); const x = (i + .5 + (h2(i, j, 71) - .5) * .5) * RC, y = (j + .5 + (h2(i, j, 72) - .5) * .5) * RC, d = Math.hypot(x, y), l = RZ[d < 380 ? 0 : d < 560 ? 1 : 2], n = l.length; sites.set(k, s = { x, y, l: l[(((i * 2 + j * 5 + (h2(0, 0, 73) * n | 0)) % n) + n) % n] }); } return s; }
function region(x, y) { const u = x + (fbm(x / 34, y / 34, 81) - .5) * 34, v = y + (fbm(x / 34, y / 34, 83) - .5) * 34, a = Math.floor(u / RC), b = Math.floor(v / RC); let m = 1e9, r = 3; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const s = site(a + i, b + j), d = (s.x - u) ** 2 + (s.y - v) ** 2; if (d < m) { m = d; r = s.l; } } return r; }
export const isFar = (x, y) => x * x + y * y >= 28900;
export function gen(x, y) {
  if (y > 20000) return cave(x, y); const r = gen0(x, y); if (r < 2 || !isFar(x, y)) return r; const t = region(x, y); if (r === 2) return [7, 8, 10, 16, 17, 18, 21, 24, 25].includes(t) ? t : 2;
  /* 지역마다 다른 물: 늪은 웅덩이투성이, 물뿌리 숲은 물길, 얼음 벌판은 넓은 못, 온천은 작은 샘, 사막은 드문 오아시스 */
  if (t === 11) return fbm(x / 9, y / 9, 85) > .7 ? 1 : t; if (t === 19) return Math.abs(fbm(x / 17, y / 17, 85) - .5) < .055 ? 1 : t; if (t === 17) return fbm(x / 24, y / 24, 85) > .78 ? 1 : t; if (t === 6) return fbm(x / 26, y / 26, 85) > .92 ? 1 : t; if (t === 18) { const [d] = ring(x, y, 17); return d < 1.7 ? 1 : t; } return t;
}
/* 고리 무늬: n칸짜리 바둑판마다 가운데 하나. [가운데까지 거리, 그 칸의 난수] */
function ring(x, y, n) { const i = Math.floor(x / n), j = Math.floor(y / n); return [Math.hypot(x - (i + .5 + (h2(i, j, 87) - .5) * .4) * n, y - (j + .5 + (h2(i, j, 88) - .5) * .4) * n), h2(i, j, 89)]; }
/* 지역마다 다른 생김새: 자라는 것이 놓이는 모양. 없으면 LAND의 확률대로 흩어진다 */
const G0 = [], SHAPE = {
  5: (x, y) => fbm(x / 13, y / 13, 91) > .56 ? [['grass', .42], ['twig', .01]] : 0,                                          // 키 큰 풀밭과 맨땅
  6: (x, y) => { const v = fbm(x / 26, y / 26, 85); return v > .84 ? [['palm', .22], ['grass', .2], ['bush', .06]] : [['cactus', .02], ['rock', .008], ['flint', .008], ['bones', .012], ['amber', .002]]; }, // 텅 빈 모래와 오아시스
  7: (x, y) => fbm(x / 12, y / 12, 91) > .6 ? [['pine', .26], ['twig', .02]] : [['rock', .015], ['flint', .012], ['bones', .008], ['dead', .006]], // 소나무 무리와 빈 눈밭
  8: (x, y) => { const [d] = ring(x, y, 24); return d > 5 && d < 6.6 ? [['rock', .5], ['flint', .16]] : d < 5 ? [['flint', .1], ['amber', .05]] : [['dead', .03], ['bones', .008], ['flint', .012]]; }, // 둥근 분화구
  9: (x, y) => Math.abs(fbm(x / 20, y / 20, 91) - .5) < .05 ? [['fern', .1]] : [['jungle', .14], ['palm', .05], ['fern', .2], ['bush', .03], ['mush', .02], ['clay', .006]], // 빽빽한 숲과 좁은 길
  10: (x, y) => Math.abs(fbm(x / 26, y / 26, 91) - .5) < .035 ? [['rock', .62]] : [['amber', .008], ['clay', .012], ['dead', .008], ['cactus', .008], ['flint', .012], ['bones', .008]], // 구불구불한 바위 벽
  11: (x, y) => fbm(x / 9, y / 9, 85) > .6 ? [['reed', .45], ['clay', .03]] : [['dead', .07], ['fern', .06], ['mush', .03], ['bones', .006]], // 웅덩이와 부들
  12: (x, y) => { const [d] = ring(x, y, 13); return d > 3.2 && d < 4.4 ? [['mush', .85]] : d < 3.2 ? G0 : [['jungle', .035], ['fern', .06], ['mush', .03], ['amber', .004]]; }, // 버섯 고리
  13: (x, y) => { const v = Math.sin((x * .5 + y + (fbm(x / 20, y / 20, 91) - .5) * 14) * .7); return v > .35 ? [['flower', .8]] : v < -.6 ? [['grass', .12], ['bush', .03]] : G0; }, // 줄지어 핀 꽃밭
  14: (x, y) => fbm(x / 16, y / 16, 91) > .42 ? [['redwood', .13], ['fern', .22], ['horset', .04], ['twig', .03]] : [['fern', .05], ['horset', .04], ['rock', .01]], // 거인나무와 빈터
  15: (x, y) => x % 5 === 0 && y % 5 === 0 ? [['ginkgo', .85]] : [['grass', .03], ['bluebush', .015], ['twig', .012], ['flint', .004]], // 줄 맞춰 선 은행나무
  16: (x, y) => Math.abs(fbm(x / 15, y / 15, 91) - .5) < .025 ? [['salt', .5]] : [['bones', .008], ['stone', .006]],               // 갈라진 금을 따라 솟은 소금
  17: (x, y) => { const v = fbm(x / 24, y / 24, 85); return v > .68 ? [['ice', .36]] : [['ice', .012], ['bones', .01], ['drift', .005], ['flint', .01], ['rock', .006]]; }, // 언 못을 두른 얼음 기둥
  18: (x, y) => { const [d] = ring(x, y, 17); return d < 3 ? G0 : d < 4.2 ? [['vent', .4], ['clay', .2]] : [['horset', .07], ['bluebush', .025], ['rock', .012], ['amber', .005]]; }, // 샘과 둘레의 유황 구멍
  19: (x, y) => Math.abs(fbm(x / 17, y / 17, 85) - .5) < .13 ? [['mangrove', .24], ['reed', .22]] : [['drift', .03], ['fern', .06], ['clay', .02], ['mangrove', .03]], // 물길을 따라 선 나무
  20: (x, y) => fbm(x / 11, y / 11, 91) > .5 ? [['maple', .24], ['mush', .06], ['twig', .05]] : [['bush', .03], ['grass', .05], ['rock', .006]], // 단풍 무리
  21: (x, y) => { const [d] = ring(x, y, 15); return d < 3.4 ? [['crystal', .55 - d * .1]] : [['stone', .015], ['flint', .015], ['amber', .004]]; }, // 뭉쳐 솟은 수정
  22: (x, y) => Math.abs(fbm(x / 18, y / 18, 91) - .5) < .055 ? [['bshoot', .05]] : [['bamboo', .19], ['bshoot', .05], ['fern', .05]], // 대숲과 오솔길
  23: (x, y) => { const [d] = ring(x, y, 15); return d < .8 ? [['bignest', .9]] : d < 2.2 ? G0 : d < 3.6 ? [['twig', .4], ['bones', .12]] : [['grass', .06], ['horset', .03], ['bush', .015]]; }, // 둥지마다 두른 가지
  24: (x, y) => ((x + y * 2) % 9 + 9) % 9 < 2 ? [['basalt', .5]] : [['obsid', .02], ['stone', .012], ['flint', .01]],               // 비스듬히 늘어선 돌기둥
  25: (x, y) => ((y + Math.round(Math.sin(x / 9) * 3)) % 9 + 9) % 9 < 1 ? [['chalk', .6]] : [['ammon', .022], ['bones', .02], ['stone', .01], ['bluebush', .01]], // 층층이 놓인 하얀 돌
}, STRUCT = { 8: 1, 10: 1, 21: 1, 24: 1 };
export function gen0(x, y) {
  const d = Math.hypot(x, y), k = sm(Math.max(0, Math.min(1, 1 - (d - 12) / 26))), px = (x - (SD ? Math.round(Math.cos(SD) * 12) : 10)) / 4.6, py = (y + (SD ? Math.round(Math.sin(SD) * 11) : 7)) / 3.2, pond = px * px + py * py;
  if (pond < .5) return 0; if (pond < 1) return 1; if (pond < 1.5) return 2;
  let e = fbm(x / 40, y / 40, 1), t = fbm(x / 105, y / 105, 2), m = fbm(x / 62, y / 62, 3); e += (.55 - e) * k; t += (.5 - t) * k; m += (.45 - m) * k;
  if (e < .2) return 0; if (e < .27) return 1; if (e < .315) return 2; if (e > .84 && t > .42) return 8;
  if (t < .26) return 7; if (t > .7) return m < .5 ? 6 : m > .58 ? 9 : 5; if (m > .74 && t > .52) return 9; if (m > .57) return 4; return m < .3 ? 5 : 3;
}

export function makeWorld(getS) {
  const types = new Map(), tiles = new Map(); const M = () => getS().m;
  const sync = () => { if (setSd(getS().sd)) { types.clear(); tiles.clear(); jobs.clear(); ver.clear(); } };
  const base = (x, y) => { if ((getS().sd | 0) !== setSd.n) sync(); const cx = Math.floor(x / CH), cy = Math.floor(y / CH), k = K(cx, cy); let a = types.get(k); if (!a) { if (types.size > 4000) types.clear(); a = new Uint8Array(CH * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) a[j * CH + i] = gen(cx * CH + i, cy * CH + j); types.set(k, a); } return a[(y - cy * CH) * CH + x - cx * CH]; };
  const land = (x, y) => M()[K(x, y)]?.g ?? base(x, y);
  // 그 칸에 저절로 자란 것. 없으면 ''
  // 광석: 바위 자리 가운데 일부가 광석이 된다. 멀리 갈수록 단단한 것이 나온다
  function ore(k, x, y) { if (k !== 'rock' && k !== 'basalt' && k !== 'crystal') return k; const cv = y > 20000 && getS().cv, o = getS().st || [0, 0], d = cv ? Math.hypot(cv[0] - o[0], cv[1] - o[1]) : Math.hypot(x - Math.floor(o[0]), y - Math.floor(o[1])), t = oreT(d), q = h2(x, y, 97); let s = 0;
    /* 그 거리에서 가장 좋은 광석이 가장 많고, 앞 단계 광석은 멀리 갈수록 드물다 */
    for (let i = cv ? Math.max(0, t) : t; i >= 0; i--) { s += OP[i] * (i === t ? 1.7 : i === t - 1 ? 1 : .45) * (cv ? 2.8 : 1); if (q < s) return 'n_' + OID[i]; } return k; }
  function nat(x, y) {
    const m = M()[K(x, y)]; if (m && (m.f || m.w || m.o || m.p || m.g != null || m.n && m.n > getS().sec)) return ''; if (x * x + y * y < 10 || y > 20000 && ((y - CY) % 64 + 64) % 64 < 27) return ''; /* 동굴 들머리는 비워 둔다 */ const r = h2(x, y, 11); let s = 0;
    const t = base(x, y), far = isFar(x, y) && y < 20000, sh = far && SHAPE[t]?.(x, y); for (const [k, p] of sh || LAND[t][2]) { s += p; if (r < s) { if (NAT[k][4] > .3 && k !== 'bush' && nearBig(x, y)) return ''; /* 벽처럼 늘어선 바위에서 광석이 쏟아지지 않게 */ return sh && STRUCT[t] && h2(x, y, 98) > .3 ? k : ore(k, x, y); } } return '';
  }
  const nearBig = (x, y) => { for (const [i, j] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]) { const m = M()[K(x + i, y + j)]; if (m && (m.w || m.o)) return true; } return false; };

  /* ── 땅 그림: 두 점씩 칠하고 경계는 울퉁불퉁하게 ── */
  const NZ = 128, nz = new Float32Array(NZ * NZ), rnz = new Float32Array(NZ * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NZ; i++) { let v = 0; for (const [f, a] of [[8, .5], [16, .3], [32, .2]]) { const x = i / NZ * f, y = j / NZ * f, a0 = Math.floor(x), b0 = Math.floor(y), u = sm(x - a0), w = sm(y - b0), g = (p, q) => h2(p % f, q % f, 50 + f); v += a * ((g(a0, b0) * (1 - u) + g(a0 + 1, b0) * u) * (1 - w) + (g(a0, b0 + 1) * (1 - u) + g(a0 + 1, b0 + 1) * u) * w); } nz[j * NZ + i] = v; rnz[j * NZ + i] = h2(i, j, 77); }
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], COL = LAND.map(l => l[1].map(rgb)), PR = [0, 1, 2, 7, 8, 4, 3, 9, 5, 6, 4.5, 2.5, 8.5, 7.5, 8.2, 7.2, 3.5, 9.2, 5.5, 2.7, 8.3, 6.3, 8.6, 4.3, 2.2, 5.2, 4, 12], H = T / 2, N = CH * H, tmp = document.createElement('canvas'); tmp.width = tmp.height = N;
  /* 한 번에 다 그리면 한 장면이 튀므로 조금씩 나눠 그린다(yield마다 쉴 수 있다) */
  function* paint(cx, cy) {
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { base((cx + i) * CH, (cy + j) * CH); yield; }
    const P = 3, W = N + P * 2, ty = new Uint8Array(W * W), X0 = cx * N, Y0 = cy * N, loc = new Uint8Array((CH + 4) ** 2), w4 = CH + 4; for (let j = 0; j < w4; j++) for (let i = 0; i < w4; i++) loc[j * w4 + i] = land(cx * CH + i - 2, cy * CH + j - 2);
    for (let j = 0; j < W; j++) { if (!(j & 15)) yield; for (let i = 0; i < W; i++) { const gx = X0 + i - P, gy = Y0 + j - P, q = (gy & 127) * NZ + (gx & 127), r = ((gy + 61) & 127) * NZ + ((gx + 37) & 127), tx = Math.floor((gx + (nz[q] - .5) * 17) / H) - cx * CH + 2, tz = Math.floor((gy + (nz[r] - .5) * 17) / H) - cy * CH + 2; ty[j * W + i] = loc[Math.max(0, Math.min(w4 - 1, tz)) * w4 + Math.max(0, Math.min(w4 - 1, tx))]; } }
    const g = tmp.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    for (let j = 0; j < N; j++) { if (!(j & 15)) yield; for (let i = 0; i < N; i++) {
      const a = (j + P) * W + i + P, t = ty[a], gx = X0 + i, gy = Y0 + j, n = nz[((gy * 3) & 127) * NZ + ((gx * 3) & 127)], r = rnz[(gy & 127) * NZ + (gx & 127)], big = nz[(gy >> 1 & 127) * NZ + (gx >> 1 & 127)]; let s = big * .75 + n * .35 + (r - .5) * .16; /* 지역마다 다른 땅 결 */ switch (t) { case 6: s += .13 * Math.sin((gy + 7 * Math.sin(gx / 19)) / 3.2); break; case 10: s += .15 * Math.sin(gy / 5 + big * 9); break; case 16: case 17: if (Math.abs(big - .5) < .013 || Math.abs(n - .5) < .012) s = .2; break; case 18: s += .13 * Math.sin(big * 46); break; case 21: s += ((gx + gy >> 4) + (gx - gy >> 4) & 1) * .16 - .08; break; case 24: s += ((gx >> 3) + (gy >> 3) & 1) * .2 - .1; break; case 25: s += .14 * Math.sin(gy / 4 + big * 6); break; case 5: s += .08 * Math.sin((gx - gy) / 6 + big * 8); break; case 13: s += .1 * Math.sin((gx * .5 + gy) / 14 + big * 5); break; } let c = COL[t][s < .42 ? 0 : s < .55 ? 1 : s < .7 ? 2 : 3], f = 1, o = (j * N + i) * 4;
      const up = ty[a - W], u2 = ty[a - W * 2], u3 = ty[a - W * 3], dn = ty[a + W], l = ty[a - 1], q = ty[a + 1];
      if (t < 2 && (up > 1 || u2 > 1 || u3 > 1)) { c = up > 1 ? [92, 66, 38] : u2 > 1 ? [122, 90, 52] : [96, 72, 48]; if (up === 7 || u2 === 7 || up === 17) c = up === 7 ? [150, 172, 196] : [176, 198, 218]; } else if (t < 2 && (dn > 1 || l > 1 || q > 1)) c = [206, 236, 240]; else if (t === 0 && (up === 1 || dn === 1 || l === 1 || q === 1)) f = 1.12;
      else if (t > 1) { const p = PR[t]; if (dn > 1 && PR[dn] < p) f = .74; else if (l > 1 && PR[l] < p || q > 1 && PR[q] < p) f = .86; else if (up > 1 && PR[up] < p) f = 1.1; }
      d[o] = Math.min(255, c[0] * f); d[o + 1] = Math.min(255, c[1] * f); d[o + 2] = Math.min(255, c[2] * f); d[o + 3] = 255;
    } }
    yield;
    // 풀잎, 자갈, 눈결 같은 작은 무늬
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) { const t = loc[(y + 2) * w4 + x + 2], C = COL[t], X = cx * CH + x, Y = cy * CH + y; for (let q = 0; q < 3; q++) { if (h2(X, Y, 90 + q) > [.1, .16, .3, .8, .85, .4, .3, .22, .4, .85, .35, .6, .8, .9, .4, .6, .2, .2, .35, .35, .7, .3, .85, .4, .3, .2][t]) continue; const px = x * H + (h2(X, Y, 93 + q) * 13 | 0), py = y * H + 2 + (h2(X, Y, 96 + q) * 11 | 0), put = (a, b, c, f = 1) => { a += px; b += py; if (a < 0 || b < 0 || a >= N || b >= N || ty[(b + P) * W + a + P] !== t) return; const o = (b * N + a) * 4; d[o] = Math.min(255, c[0] * f); d[o + 1] = Math.min(255, c[1] * f); d[o + 2] = Math.min(255, c[2] * f); }; if (t < 2) { for (let i = 0; i < 4; i++) put(i, 0, C[3], 1.1); } else if ([3, 4, 9, 11, 12, 13, 14, 15, 19, 20, 22, 23].includes(t)) { put(0, 0, C[0], .86); put(0, -1, C[3]); put(2, 0, C[0], .86); put(2, -2, C[3], 1.08); put(2, -1, C[2]); put(4, 0, C[0], .86); put(4, -1, C[3]); } else if (t === 5) { put(0, 0, C[0], .84); put(1, -1, C[0], .84); put(3, 0, C[0], .84); } else { put(0, 0, C[0], .86); put(1, 0, C[0], .86); put(0, -1, C[3], 1.05); } } }
    g.putImageData(im, 0, 0); const c = document.createElement('canvas'); c.width = c.height = N * 2; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(tmp, 0, 0, N * 2, N * 2); return c;
  }
  /* 땅 조각: 화면 밖 둘레는 ahead가 미리 조금씩 그려 두고, 바뀐 조각은 새 그림이 다 될 때까지 옛 그림을 보여 준다 */
  let made = 0, cap = 36; const jobs = new Map(), ver = new Map(), COARSE = matchMedia('(pointer:coarse)').matches, tick = () => { made = 0; };
  function work(k, cx, cy, ms) { let q = jobs.get(k); if (!q) { if (jobs.size > 12) jobs.clear(); jobs.set(k, q = { it: paint(cx, cy), v: ver.get(k) || 0 }); } const t = performance.now(); for (;;) { const r = q.it.next(); if (r.done) { jobs.delete(k); const c = { c: r.value, u: t, v: q.v }; if (!tiles.has(k) && tiles.size >= Math.max(cap, COARSE ? 36 : 70)) { let o = null, ok = ''; for (const [q, v] of tiles) if (!o || v.u < o.u) { o = v; ok = q; } tiles.delete(ok); } tiles.set(k, c); return c; } if (performance.now() - t > ms) return null; } }
  function ahead(x0, x1, y0, y1, ms) { cap = (x1 - x0 + 1) * (y1 - y0 + 1) + 4; const t = performance.now(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y), c = tiles.get(k); if (c) { c.u = t; continue; } if (!work(k, x, y, ms - (performance.now() - t)) || performance.now() - t > ms) return; } }
  function chunk(cx, cy, must) { const k = K(cx, cy); let c = tiles.get(k); if (c) { c.u = performance.now(); if (c.v !== (ver.get(k) || 0) && made < 2) { made++; c = work(k, cx, cy, 4) || c; } return c.c; } if (made > 1 && !must) return null; made++; return work(k, cx, cy, 1e9).c; }
  const dirty = (x, y) => { for (const i of [-1, 1]) for (const j of [-1, 1]) { const k = K(Math.floor((x + i) / CH), Math.floor((y + j) / CH)); if (tiles.has(k) || jobs.has(k)) ver.set(k, (ver.get(k) || 0) + 1); } };

  /* ── 벽으로 둘러싸인 방 찾기: 200칸까지 ── */
  let rooms = new Map(), roofs = new Map(), list = [], lights = [], fires = [];
  const wallAt = (x, y) => { const w = M()[K(x, y)]?.w; return w && !BUILD[w].low ? w : ''; };
  let rev = 0; function index() { rev++;
    rooms = new Map(); roofs = new Map(); list = []; lights = []; fires = []; const m = M(), bad = new Set();
    for (const k in m) { const q = m[k]; if (!q.o && !q.w) continue; const c0 = k.indexOf(','), x = +k.slice(0, c0), y = +k.slice(c0 + 1); if (q.o) { const b = BUILD[q.o]; if (b.light) lights.push({ x: x + b.w / 2, y: y + .4, r: b.light }); if (b.tag === 'fire' || q.o === 'torch' || q.o === 'ilamp') fires.push({ x: x + b.w / 2, y: y + .5, warm: b.tag === 'fire' }); } if (!q.w || BUILD[q.w].low) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = K(x + i, y + j); if (rooms.has(s) || bad.has(s) || wallAt(x + i, y + j)) continue; const seen = new Set([s]), st = [[x + i, y + j]]; let ok = true; while (st.length) { const [a, b] = st.pop(); for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = K(a + c, b + d); if (seen.has(n) || wallAt(a + c, b + d)) continue; if (seen.size > 200 || bad.has(n)) { ok = false; st.length = 0; break; } seen.add(n); st.push([a + c, b + d]); } } if (ok) { const r = { id: list.length + 1, t: seen, roof: new Map() }; list.push(r); for (const n of seen) rooms.set(n, r); } else for (const n of seen) bad.add(n); } }
    for (const r of list) { const all = new Set(r.t); for (const k of r.t) { const [x, y] = k.split(',').map(Number); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (wallAt(x + i, y + j)) all.add(K(x + i, y + j)); } let cur = new Set(all), d = 0; while (cur.size) { const nx = new Set(); for (const k of cur) { const [x, y] = k.split(',').map(Number); let edge = false; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cur.has(K(x + i, y + j))) edge = true; if (edge) r.roof.set(k, d); else nx.add(k); } cur = nx; d++; } r.l = [...r.t].map(k => k.split(',').map(Number)); for (const k of r.roof.keys()) { const l = roofs.get(k); l ? l.push(r) : roofs.set(k, [r]); } r.door = [...all].some(k => M()[k]?.w && BUILD[M()[k].w].door); }
  }
  return { base, land, nat, chunk, dirty, tick, index, wallAt, room: (x, y) => rooms.get(K(Math.floor(x), Math.floor(y))), roofAt: (x, y, no) => { const l = roofs.get(K(x, y)); return l && (l[0] !== no ? l[0] : l[1]); }, ahead, get rev() { return rev; }, get rooms() { return list; }, get lights() { return lights; }, get fires() { return fires; }, sync, clear() { tiles.clear(); jobs.clear(); ver.clear(); } };
}

/* ── 벽, 울타리, 바닥, 지붕 무늬: 코드로 찍는 도트 ── */
const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), p = (x, y, a, b, q) => { g.fillStyle = q; g.fillRect(x, y, a, b); }; f(p, g); return c; }, cache = new Map(), once = (k, f) => { let c = cache.get(k); if (!c) cache.set(k, c = f()); return c; };
const shade = (h, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
export const WH = 30, INK = '#3b2114', WC = { w_log: '#b9783c', w_win: '#b9783c', w_mud: '#c08e5c', w_reed: '#d3b25c', w_stone: '#a39d92', w_hide: '#a9703f', w_bone: '#e6d9b8', w_flint: '#b58a62', w_cu: '#d9762f', w_ag: '#e3ebf2', w_au: '#f5bf1c', w_obs: '#3d4150', w_iron: '#9fb0c4', d_reed: '#d3b25c', d_hide: '#a9703f' };
// 벽 앞면 (폭 32, 높이 h), 벽 윗면 (32x32)
export const front = (id, h = WH) => once('f' + id + h, () => mk(T, h, p => {
  const c = WC[id], D = shade(c, .62), d = shade(c, .82), l = shade(c, 1.18); p(0, 0, T, h, c);
  if (id === 'w_log' || id === 'w_win') { for (let y = 0; y < h; y += 7) { p(0, y, T, 2, l); p(0, y + 5, T, 1, d); p(0, y + 6, T, 1, INK); for (let i = 0; i < 4; i++) p(h2(i, y, 3) * 26 | 0, y + 3, 5, 1, d); } if (id === 'w_win' && h > 20) { p(8, 6, 16, 14, INK); p(10, 8, 12, 10, '#6b3f22'); p(10, 8, 12, 3, '#40230f'); p(15, 8, 2, 10, INK); } }
  if (id === 'w_mud') { for (let i = 0; i < 26; i++) p(h2(i, 1, 4) * 30 | 0, h2(i, 2, 4) * h | 0, 3, 1, i % 2 ? d : l); p(0, h - 4, T, 4, d); }
  if (id === 'w_reed') { for (let x = 0; x < T; x += 4) { p(x, 0, 1, h, D); p(x + 1, 0, 1, h, l); } p(0, 6, T, 3, '#8a5a2c'); p(0, h - 9, T, 3, '#8a5a2c'); }
  if (id === 'w_stone') for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = r % 2 ? -8 : 0; x < T; x += 16) { p(x, y, 16, 8, INK); p(x + 1, y, 14, 7, [c, d, l][(x + y * 3 + 24) / 8 % 3 | 0]); p(x + 2, y + 1, 9, 1, l); p(x + 1, y + 6, 14, 1, D); }
  if (id === 'w_hide') { for (let i = 0; i < 18; i++) p(h2(i, 5, 4) * 30 | 0, h2(i, 6, 4) * h | 0, 2, 2, i % 2 ? d : l); for (const x of [0, 28]) p(x, 0, 4, h, '#7a4a24'); for (let y = 3; y < h; y += 7) { p(4, y, 3, 1, '#efe0b8'); p(25, y + 2, 3, 1, '#efe0b8'); } }
  if (id === 'w_flint') for (let y = 3, r = 0; y < h - 6; y += 9, r++) for (let x = r % 2 ? 2 : 10; x < T - 6; x += 16) { p(x + 1, y, 5, 7, INK); p(x, y + 2, 7, 4, INK); p(x + 2, y + 1, 3, 5, '#8d95a0'); p(x + 1, y + 3, 5, 2, '#6d7480'); p(x + 2, y + 1, 2, 2, '#c3cad2'); }
  if (id === 'w_cu' || id === 'w_iron' || id === 'w_ag' || id === 'w_au') for (let y = 0, r = 0; y < h; y += 10, r++) for (let x = r % 2 ? -8 : 0; x < T; x += 16) { p(x, y, 16, 10, INK); p(x + 1, y, 14, 9, c); p(x + 1, y, 14, 1, l); p(x + 1, y + 8, 14, 1, D); p(x + 3, y + 3, 2, 2, l); p(x + 11, y + 3, 2, 2, l); p(x + 6, y + 5, 4, 1, d); }
  if (id === 'w_obs') for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = r % 2 ? -5 : 0; x < T; x += 11) { p(x, y, 11, 8, INK); p(x + 1, y, 9, 7, c); p(x + 1, y + 4, 9, 3, d); p(x + 2, y + 1, 4, 1, '#aab4c8'); p(x + 3, y + 2, 2, 1, l); p(x + 7, y + 3, 2, 2, l); }
  if (id === 'w_bone') for (let x = 0; x < T; x += 8) { p(x, 0, 8, h, INK); p(x + 1, 2, 6, h - 3, c); p(x + 1, 2, 2, h - 3, l); p(x, 0, 3, 4, c); p(x + 5, 0, 3, 4, c); p(x + 5, 4, 2, h - 6, d); }
  if (id[0] === 'd') { p(0, 0, T, h, '#7a4a24'); p(4, 5, 24, h - 5, '#1c0f08'); if (id === 'd_reed') for (let x = 5; x < 27; x += 3) { p(x, 6, 2, h - 9, x % 2 ? c : l); } else { p(5, 6, 22, h - 9, c); p(5, 6, 22, 2, l); p(14, 6, 1, h - 9, D); for (let y = 10; y < h - 6; y += 6) p(10, y, 3, 1, '#efe0b8'); } p(4, 14, 24, 2, '#6b3f22'); }
  p(0, h - 1, T, 1, INK);
}));
export const top = (id, m) => once('t' + id + m, () => mk(T, T, p => { const c = shade(WC[id] || '#b9783c', 1.1), d = shade(c, .84), l = shade(c, 1.14); p(0, 0, T, T, c); for (let i = 0; i < 16; i++) p(h2(i, m, 5) * 28 | 0, h2(i, m, 6) * 31 | 0, 4, 1, i % 2 ? d : l); if (!(m & 1)) p(0, 0, T, 2, INK); if (!(m & 2)) p(T - 2, 0, 2, T, INK); if (!(m & 4)) { p(0, T - 3, T, 2, l); p(0, T - 1, T, 1, INK); } if (!(m & 8)) p(0, 0, 2, T, INK); }));
export const doorOpen = h => once('do' + h, () => mk(T, h, p => { p(0, 0, T, h, '#7a4a24'); p(4, 5, 24, h - 5, '#2a170c'); p(4, 5, 24, 4, '#a9703f'); p(4, 9, 3, h - 10, '#a9703f'); p(25, 9, 3, h - 10, '#a9703f'); p(0, 0, 2, h, INK); p(30, 0, 2, h, INK); }));
export const roof = (d, v) => once('r' + d + v, () => mk(T, T + 9, p => { const c = shade('#c99b45', .86 + Math.min(d, 4) * .07), D = shade(c, .74), l = shade(c, 1.16); p(0, 0, T, T + 9, c); for (let y = 0; y < T + 9; y += 8) { p(0, y, T, 1, D); for (let i = 0; i < 9; i++) { const x = h2(i, y + v * 7, 8) * 31 | 0; p(x, y + 1, 1, 4 + (h2(i, y, 9 + v) * 3 | 0), i % 2 ? D : l); } } }));
// 울타리: 이웃 방향 m (1 위, 2 오른쪽, 4 아래, 8 왼쪽)
export const fence = (id, m) => once('n' + id + m, () => mk(T, T + 16, p => {
  const c = { n_stick: '#a56a34', n_spike: '#b9783c', n_stone: '#a39d92', n_bone: '#e6d9b8', n_gate: '#a56a34', n_open: '#a56a34' }[id], d = shade(c, .72), l = shade(c, 1.2), B = T + 8, post = (x, h = 20, w = 6) => { p(x - w / 2 - 1, B - h - 1, w + 2, h + 2, INK); p(x - w / 2, B - h, w, h, c); p(x - w / 2, B - h, 2, h, l); p(x + w / 2 - 2, B - h + 2, 2, h - 2, d); }, rail = (x0, x1, y) => { p(x0, B - y - 1, x1 - x0, 6, INK); p(x0, B - y, x1 - x0, 4, c); p(x0, B - y, x1 - x0, 1, l); };
  if (id === 'n_stone') { const st = (x0, x1) => { p(x0, B - 15, x1 - x0, 16, INK); for (let y = 0; y < 14; y += 7) for (let x = x0 + (y ? 0 : 0); x < x1; x += 8) { p(x + 1, B - 14 + y, 6, 6, [c, d, l][(x + y) / 7 % 3 | 0]); p(x + 1, B - 14 + y, 5, 1, l); } }; if (m & 1) { p(9, 0, 14, B - 12, INK); p(10, 0, 12, B - 12, l); for (let y = 2; y < B - 14; y += 7) p(10, y, 12, 1, d); } st(m & 8 ? 0 : 6, m & 2 ? T : 26); if (m & 4) { p(9, B - 14, 14, 24, INK); p(10, B - 14, 12, 24, l); for (let y = B - 10; y < T + 16; y += 7) p(10, y, 12, 1, d); } return; }
  if (m & 1) { p(13, 0, 6, B - 6, INK); p(14, 0, 4, B - 6, c); p(14, 0, 1, B - 6, l); }
  if (id === 'n_gate') { rail(m & 8 ? 0 : 4, m & 2 ? T : 28, 16); rail(4, 28, 7); post(4, 22); post(28, 22); post(16, 17, 4); return; } if (id === 'n_open') { post(4, 22); post(28, 22); return; }
  if (m & 8) { rail(0, 16, 15); rail(0, 16, 7); } if (m & 2) { rail(16, T, 15); rail(16, T, 7); }
  if (id === 'n_spike') { const a = m & 8 ? 0 : 6, b = m & 2 ? T : 26; for (let x = a + 4; x < b; x += 8) { post(x, 22, 6); p(x - 3, B - 25, 6, 3, INK); p(x - 1, B - 27, 2, 3, INK); p(x - 2, B - 24, 4, 3, '#e8c78c'); p(x - 1, B - 26, 2, 2, '#e8c78c'); } } else if (id === 'n_bone') { post(16, 22); p(11, B - 25, 4, 5, INK); p(17, B - 25, 4, 5, INK); p(12, B - 24, 3, 3, l); p(17, B - 24, 3, 3, l); } else post(16, 20);
  if (m & 4) { p(13, B - 4, 6, 14, INK); p(14, B - 4, 4, 14, c); p(14, B - 4, 1, 14, l); }
}));
export const floor = (id, m, v) => once('g' + id + m + v, () => mk(T, T, p => {
  const c = { f_dirt: '#c39a5f', f_hay: '#dcbd68', f_log: '#b98048', f_stone: '#aaa498', f_red: '#b5663f', f_pelt: '#8a5a34', f_flint: '#8b8f96', f_cu: '#d9853f', f_ag: '#dbe3ea', f_au: '#efb92a', f_obs: '#3d4150', f_bone: '#d8c79c', f_egg: '#efe3c4', f_foss: '#b7a481', f_step: '', f_bridge: '#a87040', field: '#80512e' }[id], d = c && shade(c, .8), l = c && shade(c, 1.14), R = (i, s) => h2(i, v, s);
  if (id === 'f_step') { for (const [x, y, w, h] of [[3, 4, 14, 11], [18, 9, 11, 10], [7, 18, 13, 10]]) { p(x, y, w, h, INK); p(x + 1, y + 1, w - 2, h - 2, '#b8b2a6'); p(x + 1, y + 1, w - 3, 2, '#d3cec2'); p(x + 2, y + h - 3, w - 3, 2, '#918b80'); } return; }
  p(0, 0, T, T, c); if (id === 'f_dirt' || id === 'f_red') for (let i = 0; i < 16; i++) p(R(i, 1) * 30 | 0, R(i, 2) * 30 | 0, 2, 1 + (i % 2), i % 3 ? d : l); if (id === 'f_hay') for (let i = 0; i < 34; i++) i % 2 ? p(R(i, 1) * 26 | 0, R(i, 2) * 31 | 0, 6, 1, i % 4 > 1 ? d : l) : p(R(i, 1) * 31 | 0, R(i, 2) * 27 | 0, 1, 5, i % 4 ? d : l);
  if (id === 'f_log' || id === 'f_bridge') for (let y = 0; y < T; y += 8) { p(0, y, T, 1, l); p(0, y + 7, T, 1, INK); p(R(y, 1) * 26 | 0, y + 3, 6, 1, d); p(R(y, 2) * 26 | 0, y + 5, 5, 1, d); if (id === 'f_bridge') { p(3, y + 3, 2, 2, INK); p(27, y + 3, 2, 2, INK); } } if (id === 'f_stone') for (const [x, y, w, h] of [[0, 0, 15, 11], [16, 0, 16, 14], [0, 12, 10, 19], [11, 12, 20, 9], [11, 22, 12, 10], [24, 22, 8, 10]]) { p(x, y, w + 1, h + 1, '#6d665b'); p(x, y, w - 1, h - 1, R(x, 3) > .5 ? c : l); p(x, y, w - 1, 1, shade(c, 1.25)); } if (id === 'f_flint') for (let y = 1; y < T; y += 6) for (let x = (y % 4) * 2; x < T; x += 7) { const a = R(x + y * 9, 3); p(x, y, 6, 5, '#5d616a'); p(x, y, 5, 4, a > .6 ? l : a > .3 ? c : '#7b8089'); p(x + 1, y, 2, 1, '#b9bec6'); }
  if (['f_cu', 'f_ag', 'f_au', 'f_obs'].includes(id)) for (let y = 0; y < T; y += 16) for (let x = 0; x < T; x += 16) { p(x, y, 16, 16, d); p(x, y, 15, 15, (x + y) % 32 ? c : l); if (id !== 'f_obs') { p(x + 1, y + 1, 13, 1, shade(c, 1.25)); p(x + 2, y + 12, 2, 2, d); p(x + 11, y + 12, 2, 2, d); } else for (let i = 0; i < 5; i++) p(x + 3 + i, y + 9 - i, 2, 1, '#7c86a3'); }
  if (id === 'f_bone') for (let i = 0; i < 9; i++) { const x = (i % 3) * 11 + (R(i, 1) * 3 | 0), y = (i / 3 | 0) * 11 + (R(i, 2) * 4 | 0); if (i % 2) { p(x, y + 1, 9, 4, d); p(x + 1, y + 2, 7, 1, l); p(x, y, 2, 5, l); p(x + 7, y, 2, 5, l); } else { p(x + 2, y, 4, 9, d); p(x + 3, y + 1, 1, 7, l); p(x + 1, y, 5, 2, l); p(x + 1, y + 7, 5, 2, l); } }
  if (id === 'f_egg') for (let i = 0; i < 30; i++) { const x = (i % 6) * 5 + (R(i, 1) * 3 | 0), y = (i / 6 | 0) * 6 + (R(i, 2) * 3 | 0), k = ['#f7efd8', '#cfe0c8', '#e9c9a8', '#bcd3de'][R(i, 3) * 4 | 0]; p(x, y, 4, 4, d); p(x, y, 3, 3, k); }
  if (id === 'f_foss') { p(0, 0, T, 1, l); p(0, 0, 1, T, l); p(T - 1, 0, 1, T, d); p(0, T - 1, T, 1, d); if ((R(1, 5) * 10 | 0) % 2) { for (const [x, y, w, h] of [[10, 8, 11, 2], [8, 10, 2, 11], [10, 21, 11, 2], [21, 12, 2, 9], [13, 12, 7, 2], [12, 14, 2, 5], [14, 18, 5, 2], [17, 15, 2, 3]]) p(x, y, w, h, '#7d6a48'); } else for (let i = 0; i < 6; i++) { p(6 + i * 4, 9 + (i % 2), 2, 13 - i, '#7d6a48'); p(5, 15, 22, 2, '#7d6a48'); } }
 if (id === 'f_pelt') for (let i = 0; i < 40; i++) p(R(i, 1) * 31 | 0, R(i, 2) * 29 | 0, 1, 3, i % 2 ? d : l);
  if (id === 'field') for (let y = 3; y < T; y += 10) { p(0, y, T, 5, '#94613a'); p(0, y, T, 1, '#ab7749'); p(0, y + 6, T, 2, '#5f3a1f'); }
  const e = id === 'f_bridge' ? INK : shade(c, .55); if (!(m & 1)) p(0, 0, T, 2, e); if (!(m & 2)) p(T - 2, 0, 2, T, e); if (!(m & 4)) p(0, T - 2, T, 2, e); if (!(m & 8)) p(0, 0, 2, T, e);
}));
