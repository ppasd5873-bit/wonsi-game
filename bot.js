// 「AI가 하는 것 보기」의 두뇌: 사람과 똑같은 규칙으로 모으고, 만들고, 짓고, 꾸미고, 공룡을 길들인다.
// 진짜 클로드가 조종하는 것이 아니라 정해 둔 생각 순서로 움직인다. 기록은 저장하지 않는다.
import { RAW, isOre, ORE, BUILD, NAT, ANIMAL, MAT, TOOL, tMax, DISH, bareNo } from './data.js';

export function makeBot(G) {
  const B = { txt: '둘러보는 중' }, R = n => Math.random() * n | 0, pickR = l => l[R(l.length)], inv = () => G.S().inv;
  let wait = 1, jt = 0, bad = new Map(), H = null, steps = [], fails = 0, now = 0, dir = Math.random() * 6.28, bed = null, last = '';
  const set = t => { B.txt = t; }, dist = (x, y) => Math.hypot(x - G.S().x, y - G.S().y), isBad = k => (bad.get(k) || 0) > now;

  /* 재료 하나 구하기 */
  function roam(far) { const s = G.S(); set('새로운 곳을 둘러보는 중'); const o = s.st; if (far && Math.hypot(s.x - o[0], s.y - o[1]) < far) dir = Math.atan2(s.y - o[1] || 1, s.x - o[0] || 1) + Math.random() - .5; else if (Math.random() < .3) dir += Math.random() * 2 - 1; for (let i = 0; i < 12; i++) { const x = s.x + Math.cos(dir) * 9, y = s.y + Math.sin(dir) * 9; if (G.W.land(Math.floor(x), Math.floor(y)) > 1 && !G.solid(x, y)) { last = 'r'; return G.go({ x, y, r: 1 }); } dir += .7; } dir = Math.random() * 6.28; }
  function hunt(k) {
    const s = G.S(), lim = 25 + s.tool.spear * 45; let b = null, q = 24; for (const a of G.A) { const d = dist(a.x, a.y); if (!a.pet && !a.rid && a.d.give[k] && a.d.hp <= lim && !(a.d.mean && !s.tool.spear) && d < q && !isBad(a)) { q = d; b = a; } }
    if (!b || s.hp < 27) return roam(); set(`${b.d.n} 사냥하는 중`); last = b; G.act({ a: b, x: b.x, y: b.y });
  }
  function gather(k) {
    /* 원석은 바로 녹여 쓴다(작은 칸이라 화덕은 생략) */ if (RAW[k]) { const r = RAW[k]; if (inv()[r] > 0) { set(`${MAT[k]} 녹이는 중`); inv()[k] += inv()[r]; inv()[r] = 0; wait = 3; return; } k = r; }
    const s = G.S(), src = k === 'grain' ? ['grass'] : k === 'root' ? ['fern'] : Object.keys(NAT).filter(n => NAT[n][2][k] && !bareNo(n, s.tool)); if (k === 'egg' || !src.length || k === 'bone' && Math.random() < .5) return hunt(k === 'egg' ? 'meat' : k);
    let b = null, q = 1e9; for (let i = -17; i < 18; i++) for (let j = -17; j < 18; j++) { const x = Math.floor(s.x) + i, y = Math.floor(s.y) + j, n = G.W.nat(x, y); if (!n || !src.includes(n) || isBad(x + ',' + y)) continue; const d = Math.hypot(i, j) - Math.min(6, NAT[n][2][k] || 1); if (d < q) { q = d; b = { n, x, y }; } }
    if (!b && isOre(k)) { let c = null, q2 = 1e9; for (const p in s.or || {}) { const [x, y] = p.split(',').map(Number), n = G.W.nat(x, y), d = Math.hypot(x - s.x, y - s.y); if (src.includes(n) && d < q2 && !isBad(p)) { q2 = d; c = [x, y, p]; } } if (c && q2 > 3) { set(`${MAT[k]} 찾아가는 중`); last = c[2]; const v = Math.min(1, 12 / q2); return G.go({ x: s.x + (c[0] - s.x) * v, y: s.y + (c[1] + 1 - s.y) * v, r: 1.5 }); } return roam({ rcu: 35, rag: 85, rau: 155, obs: 235, riron: 325, sc: 280 }[k]); }
    if (!b) return NAT[src[0]] && ['hide', 'meat', 'bone'].includes(k) ? hunt(k) : roam(); set(`${NAT[b.n][0]}에서 ${MAT[k]} 모으는 중`); last = b.x + ',' + b.y; G.act(b);
  }
  const need = c => { for (const k in c) if (inv()[k] < c[k]) { gather(k); return false; } return true; };

  /* 할 일 만들기 */
  const tool = k => ({ run() { const l = G.S().tool[k], c = TOOL[k][2](l); if (l >= tMax(k)) return true; if (!need(c)) return false; set(`${TOOL[k][0]} 만드는 중`); G.make(k); wait = 1.2; return true; } });
  const build = (id, x, y) => ({ n: 0, run() {
    const b = BUILD[id], y1 = G.why(b, x, y); if (y1 && y1 !== '내가 서 있는 자리예요') return true; if (!need(b.need)) return false; set(`${b.n} ${b.k === 'kit' ? '짓는' : '놓는'} 중`);
    const cx = x + b.w / 2, cy = y + b.h + .9, set1 = () => { if (y1 && dist(cx, y + b.h / 2) < 1.4) { const s = G.S(); if (this.n++ > 2) return true; G.go({ x: s.x + (Math.random() - .5) * 5, y: s.y + 2, r: .5 }); return false; } G.put(b, x, y, true); if (b.tag === 'bed') bed = [x, y]; wait = b.k === 'w' || b.k === 'f' ? .3 : .9; return true; };
    if (dist(cx, cy) < 3.2 || this.n++ > 2) return set1(); last = 'b'; G.go({ x: cx, y: cy, r: 1.6 }); return false;
  } });
  const tame = () => ({ n: 0, run() {
    if (this.n++ > 60 || G.S().pets.length > 9) return true; const l = G.S().pets.filter(p => !p.yard), p = l[0]; if (p && !G.bed()) { if (l.length > 2) return true; } else if (p) { set(`${ANIMAL[p.k].n}에게 마당을 보여 주는 중`); G.settle(p); wait = 2; return true; }
    if (!need({ berry: 9 })) return false; let b = null, q = 30; if (!need({ fiber: 9 })) return false; for (const a of G.A) { const d = dist(a.x, a.y); if (!a.pet && a.d.tame === 'calm' && ['berry', 'fiber'].includes(a.d.food) && a.d.feed <= 14 && d < q && a.st !== 'mad' && !isBad(a)) { q = d; b = a; } } if (!b) { roam(); return false; } set(`${b.d.n} 길들이는 중`); last = b; G.go({ a: b, feed: 1, x: b.x, y: b.y, r: 1.4 }); return false;
  } });
  const cook = () => ({ run() { const k = Object.keys(DISH).find(k => G.has(DISH[k][0])); if (!k) return true; set(`${MAT[k]} 만드는 중`); G.cook(k); wait = 1.5; return true; } });

  /* 집터 고르기: 집, 마당, 밭이 함께 들어갈 자리 */
  function found() {
    const s = G.S(), X = Math.floor(s.x), Y = Math.floor(s.y), kit = pickR(['k_log', 'k_mud']), k = BUILD[kit];
    for (let r = 2; r < 26; r++) for (let t = 0; t < 14; t++) { const x = X + R(r * 2) - r, y = Y + R(r * 2) - r; let ok = 1; for (let i = -5; i < 20 && ok; i += 1) for (let j = -2; j < 14; j++) if (G.W.land(x + i, y + j) < 2) { ok = 0; break; } if (ok) { H = [x, y]; plan(kit, k.w, k.h); return true; } }
    return false;
  }
  function plan(kit, w, h) {
    const [x, y] = H, P = (id, i, j) => steps.push(build(id, x + i, y + j)), yx = w + 2; steps.push(tool('axe'), tool('pick')); P(kit, 0, 0); P('straw', 1, 1); P('fire', (w >> 1) + 2, h + 1); steps.push(tool('spear')); P('shelf', 3, 1); P('lampS', 4, 3); P('rug1', 2, 2);
    for (let j = 0; j < 4; j++) P('f_step', w >> 1, h + j); P('torch', (w >> 1) - 1, h); P('torch', (w >> 1) + 1, h); steps.push(tool('cloth'), tool('sickle'));
    P('dbed', yx + 1, 1); P('trough', yx + 5, 1); steps.push(tame()); P('dpost', yx + 8, 1); P('wtrough', yx + 5, 5); for (let i = 0; i < 10; i++) { P('n_stick', yx + i, 0); if (i !== 4) P('n_stick', yx + i, 7); else P('n_gate', yx + i, 7); } for (let j = 1; j < 7; j++) { P('n_stick', yx, j); P('n_stick', yx + 9, j); }
    for (let i = 0; i < 3; i++) P('field', -4 + i, 1); for (let i = 0; i < 3; i++) P('fgrain', -4 + i, 2); P('dsign', yx + 3, 8); P('totem', -1, h + 1); P('bench', w - 1, h + 3); for (let i = 0; i < 5; i++) P('p_flower', -1 + i * 2, h + 4); P('hayrack', yx + 2, 5); steps.push(cook()); P('dbed', yx + 1, 9); steps.push(tame());
  }
  // 다 지은 뒤: 둘레를 계속 꾸민다
  const DECO = ['p_flower', 'p_tree', 'p_fern', 'p_mush', 'potfl', 'vase', 'statue', 'glow', 'arch', 'pond', 'menhir', 'torch', 'stump', 'bench', 'drum', 'banner', 'skull', 'chime', 'basket', 'logs', 'pots', 'spears', 'brazier', 'dball', 'hayrack', 'field', 'fgrain', 'froot', 'feast', 'hammock', 'spring', 'dbed', 'stable', 'f_step', 'f_stone'];
  function more() { const [x, y] = H, r = Math.random(); if (r < .1) return steps.push(tame()); if (r < .2) return steps.push(tool(pickR(Object.keys(TOOL).filter(k => G.S().tool[k] < (G.S().tool.pick < 5 && k !== 'pick' && ['axe', 'spear', 'bow', 'sickle'].includes(k) ? G.S().tool.pick : tMax(k))).concat('pick')))); if (r < .28) return steps.push(cook()); steps.push(build(pickR(DECO), x + R(28) - 9, y + R(18) - 5)); }

  B.tick = dt => {
    now += dt; if ((wait -= dt) > 0 || G.busy()) return; const s = G.S(), me = G.me;
    if (me.job) { jt += dt; if (jt > 16) { bad.set(last, now + 90); me.job = null; me.path = []; jt = 0; } return; } jt = 0; wait = .15;
    if (!H && !found()) return roam();
    if (s.food < 45) { const k = ['plate', 'stew', 'roast', 'bread', 'steam', 'berry', 'root'].find(k => s.inv[k]); if (k) { set('밥 먹는 중'); G.eat(k); wait = .8; return; } if (s.food < 30) return gather('berry'); }
    if (bed && (s.clk > 1260 || s.clk < 290)) { set('자러 가는 중'); if (dist(bed[0] + 1.5, bed[1] + 1.5) < 2.2 || ++fails > 4) { fails = 0; set('자는 중'); G.sleep(); wait = 2; } else { last = 'z'; G.go({ x: bed[0] + 1.6, y: bed[1] + 1.5, r: .7 }); } return; }
    if (!steps.length) more(); if (steps.length && steps[0].run()) steps.shift();
  };
  B.left = () => steps.length; B.home = () => H; return B;
}
