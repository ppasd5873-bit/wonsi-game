// 배경음악: 파일 없이 연주한다. 땅, 유적, 집 안, 밤, 싸움마다 곡이 다르고 마디가 바뀔 때 부드럽게 넘어간다
const hz = n => 440 * 2 ** ((n - 69) / 12), PENT = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 4, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HIR = [0, 2, 3, 7, 8];
// [빠르기, 으뜸음, 음계, 가락 소리, 큰북, 작은북(x 치기 . 쉬기), 가락 촘촘함, 방울 촘촘함, 씨앗]
const SONG = {
  2: [84, 50, LYD, 'sine', 'x.......x.......', '....x.......x..x', .5, .35, 3], 3: [92, 50, PENT, 'triangle', 'x.........x.....', '......x.........', .55, .32, 5], 4: [80, 45, DOR, 'triangle', 'x.....x.........', '..........x...x.', .5, .4, 8],
  5: [100, 48, PENT, 'sawtooth', 'x..x....x..x....', '....x.......x.x.', .5, .15, 13], 6: [88, 50, PHR, 'triangle', 'x.....x...x.....', '...x....x....x.x', .65, .1, 21], 7: [66, 52, HIR, 'sine', 'x...............', '................', .4, .55, 34],
  8: [76, 41, PHR, 'sawtooth', 'x...x.....x.x...', '................', .35, .05, 55], 9: [108, 45, MIN, 'triangle', 'x..x..x...x..x..', '..x..x..x..x..xx', .5, .35, 89], 10: [96, 43, DOR, 'sawtooth', 'x.....x.x.......', '....x.......x...', .5, .15, 144],
  11: [62, 40, HIR, 'sine', 'x.........x.....', '.......x........', .35, .25, 233], 12: [72, 53, LYD, 'sine', 'x.......x.......', '.....x.......x..', .35, .6, 377], 13: [104, 55, PENT, 'triangle', 'x...x...x...x...', '..x...x...x...x.', .65, .45, 610],
  14: [70, 43, DOR, 'triangle', 'x.........x.....', '......x.......x.', .5, .35, 2584], 15: [90, 52, LYD, 'triangle', 'x.....x...x.....', '...x....x....x..', .55, .5, 4181], 16: [64, 47, HIR, 'sine', 'x...............', '......x.........', .35, .5, 6765], 17: [60, 50, MIN, 'sine', 'x.........x.....', '................', .4, .6, 10946], 18: [94, 42, PHR, 'triangle', 'x..x....x..x....', '....x.......x...', .5, .2, 17711], 19: [82, 45, DOR, 'sine', 'x....x....x.....', '..x....x....x..x', .5, .4, 28657],
  20: [86, 48, MIN, 'triangle', 'x.....x.........', '....x.....x...x.', .5, .4, 46368], 21: [58, 54, LYD, 'sine', 'x...............', '................', .35, .7, 75025], 22: [98, 50, PENT, 'sine', 'x...x.....x.....', '..x...x...x.x...', .6, .3, 121393], 23: [90, 45, DOR, 'sawtooth', 'x.x.....x.x.....', '....x.......x...', .45, .2, 196418], 24: [68, 40, PHR, 'triangle', 'x.....x...x.....', '...............x', .4, .3, 317811], 25: [74, 49, HIR, 'triangle', 'x.......x.......', '....x......x....', .45, .4, 514229],
  ruin: [58, 38, HIR, 'triangle', 'x...............', '........x.......', .4, .45, 987], home: [78, 53, PENT, 'sine', '................', 'x.......x.......', .5, .4, 1597] };
SONG[26] = [56, 38, HIR, 'sine', 'x...............', '..........x.....', .3, .5, 987]; // 동굴 속
SONG[0] = SONG[1] = SONG[2];
export function makeMusic(wake, now) {
  let a = null, out, wet, at = 0, n = 0, on = false, cur = null, night = false, mo = []; const R = Math.random;
  const motif = (seed, len) => { let s = seed * 7919 + 17; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; let i = 3; return Array.from({ length: 16 }, () => { i = Math.max(0, Math.min(len + 2, i + Math.round(r() * 4 - 2))); return [i, r()]; }); };
  const note = (t, f, len, v, type, atk, f0 = f, ec) => { const o = a.createOscillator(), g = a.createGain(); let e = o; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + len); if (type === 'sawtooth') { e = a.createBiquadFilter(); e.type = 'lowpass'; e.frequency.value = 900; o.connect(e); } e.connect(g); g.connect(out); if (ec) g.connect(wet); o.start(t); o.stop(t + len + .02); };
  setInterval(() => {
    const q = now(), want = q.on && !document.hidden && !!(navigator.userActivation?.hasBeenActive ?? window.acted); if (!a) { if (!want || !(a = wake())) return; out = a.createGain(); out.gain.value = 0; out.connect(a.destination); wet = a.createDelay(1); wet.delayTime.value = .34; const f = a.createGain(); f.gain.value = .35; wet.connect(f).connect(wet); f.connect(out); }
    if (want !== on) { on = want; out.gain.setTargetAtTime(on ? .6 : 0, a.currentTime, on ? .8 : .15); } if (!on) return; if (at < a.currentTime) at = a.currentTime + .05;
    while (at < a.currentTime + .35) {
      const s = n % 16, want2 = SONG[q.place] ? q.place : 3; if (!s && (cur !== want2 || night !== (q.time === 'night'))) { if (cur !== null && cur !== want2) SONG[want2][2].slice(0, 4).forEach((k, i) => note(at + i * .13, hz(SONG[want2][1] + 24 + k), .9, .03, 'sine', .005, undefined, 1)); if (cur !== want2) { cur = want2; mo = motif(SONG[cur][8], SONG[cur][2].length); n = 0; } night = q.time === 'night'; }
      if (cur === null) { n++; continue; } const [bpm, root, sc, ty, kick, tap, pl, pb] = SONG[cur], slow = night ? .74 : q.time === 'eve' ? .86 : 1, d = 15 / (q.danger ? q.danger > 1 ? 152 : 132 : bpm * slow), bar = n >> 4, part = (bar >> 2) % 4, dr = (f, v) => note(at, f, .3, v, 'sine', .004, f * 1.7), pit = i => root + 12 + sc[i % sc.length] + 12 * (i / sc.length | 0);
      if (q.danger) { if (s % 4 === 0) dr(62, .2); if ([2, 7, 10, 15].includes(s)) dr(98, .1); if (q.danger > 1 && s % 8 < 2) note(at, hz(root - 12 + (s % 8 ? 1 : 0)), .32, .06, 'sawtooth', .02); }
      else {
        if (!night || part % 2) { if (kick[s] === 'x') dr(64, .12); if (tap[s] === 'x') dr(cur === 9 || cur === 13 ? 150 : 96, .06); }
        if (!s) for (const k of [0, part === 2 ? sc[2] : 7]) note(at, hz(root + k), d * 17, .02, 'sine', d * 6);
        if (part !== 1 && s % 2 === 0 && R() < pb) note(at, hz(pit(R() * sc.length | 0) + 12), .55, .024, 'sine', .004, undefined, 1);
        if (part && s % 2 === 0) { const [i, r] = mo[(s >> 1) + (bar % 2) * 8]; if (r < pl * (s % 4 ? .6 : 1.3)) { const f = hz(pit(part === 3 ? Math.min(i + 2, sc.length + 2) : i)); note(at, f, d * (r < .2 ? 7 : 4), ty === 'sawtooth' ? .03 : .04, ty, .05, f * .985, 1); } }
      } n++; at += d;
    }
  }, 90);
  return { get cur() { return cur; } };
}
