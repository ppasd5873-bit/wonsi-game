// 클로드 없이 같이 하기: 방 번호로 두 기기를 바로 잇는다(WebRTC). 처음 서로를 찾을 때만 무료 공개 연결 서버(PeerJS)를 거친다.
// 방장이 가운데서 나머지 사람의 상태를 나눠 준다. 클로드 링크의 room과 같은 모양(presence, onPeers)이라 net.js가 그대로 쓴다.
const HOST = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PRE = 'wonsi-land-', ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }], AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 6;
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(v => AB[v % AB.length]).join(''), okCode = c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 && [...c].every(q => AB.includes(q)) ? c : ''; };
const rnd = () => Math.random().toString(36).slice(2, 12);
/* host면 방을 열고, 아니면 들어간다. st(상태 글, 다 됐는지, 끝났는지) */
export function openLink(code, host, st) {
  const my = host ? PRE + code : PRE + 'g-' + rnd() + rnd(), C = new Map(), mine = {}; let ws = null, dead = false, hb = 0, tm = 0, onP = null, retry = 0, others = [];
  const send = (type, dst, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
  const fire = () => { if (onP) onP({ peers: host ? [...C.values()].filter(c => c.s).map(c => ({ peer: c.id, presence: c.s })) : [...others] }); };
  const put = (c, o) => { if (c.dc?.readyState === 'open' && c.dc.bufferedAmount < 2e5) try { c.dc.send(JSON.stringify(o)); } catch { } };
  const drop = c => { if (C.get(c.id) !== c) return; C.delete(c.id); clearTimeout(c.t); try { c.pc.close(); } catch { } if (!host) end('방장과 연결이 끊겼어요'); else fire(); };
  function end(why) { if (dead) return; dead = true; clearInterval(hb); clearTimeout(tm); for (const c of C.values()) { clearTimeout(c.t); try { c.pc.close(); } catch { } } C.clear(); others = []; fire(); try { ws?.close(); } catch { } st(why || '', 0, 1); }
  function wire(c, dc) {
    c.dc = dc; dc.onopen = () => { clearTimeout(c.t); c.on = 1; if (!host) { st('', 1); clearTimeout(tm); } if (Object.keys(mine).length) put(c, { s: mine }); };
    dc.onclose = () => drop(c); dc.onmessage = e => {
      if (typeof e.data !== 'string' || e.data.length > 30000) return; let o; try { o = JSON.parse(e.data); } catch { return; } if (!o || typeof o !== 'object') return;
      if (host) { if (!o.s || typeof o.s !== 'object' || typeof o.s.id !== 'string' || o.s.id === mine.id || (c.me ||= o.s.id) !== o.s.id || [...C.values()].some(q => q !== c && q.me === c.me)) return; c.s = o.s; fire(); for (const q of C.values()) if (q !== c) put(q, { p: c.id, s: o.s }); }
      else if (o.x) { others = others.filter(p => p.peer !== o.x); fire(); } else if (o.s && typeof o.s === 'object') { const k = typeof o.p === 'string' ? o.p : 'host', p = others.find(p => p.peer === k); if (p) { p.presence = o.s; p.at = Date.now(); } else if (others.length < MAX) others.push({ peer: k, presence: o.s, at: Date.now() }); fire(); }
    };
  }
  function conn(id, k9) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), c = { id, pc, q: [], k: k9 || 'dc_' + rnd() }; C.set(id, c); pc.onicecandidate = e => { if (e.candidate) send('CANDIDATE', id, { candidate: e.candidate.toJSON(), type: 'data', connectionId: c.k }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { if (!host && !c.on) end('서로 이어지지 않았어요. 둘 중 한 사람이라도 와이파이를 쓰면 대부분 돼요'); else drop(c); } }; c.t = setTimeout(() => { if (!c.on) host ? drop(c) : end('서로 이어지지 않았어요. 둘 중 한 사람이라도 와이파이를 쓰면 대부분 돼요'); }, 25000); return c;
  }
  const ice = async c => { for (const v of c.q.splice(0)) try { await c.pc.addIceCandidate(v); } catch { } };
  async function got(m) {
    if (m.type === 'OPEN') { retry = 0; if (host) st('', 1); else if (!C.size) { const c = conn(PRE + code); wire(c, c.pc.createDataChannel('g', { ordered: false, maxRetransmits: 1 })); await c.pc.setLocalDescription(await c.pc.createOffer()); send('OFFER', c.id, { sdp: { type: 'offer', sdp: c.pc.localDescription.sdp }, type: 'data', connectionId: c.k, label: c.k, reliable: false, serialization: 'json' }); } }
    else if (m.type === 'ID-TAKEN') end('방 번호가 겹쳤어요. 다시 만들어 주세요'); else if (m.type === 'EXPIRE' && !host && !C.get(PRE + code)?.on) end('그 번호의 방이 없어요. 번호가 맞는지, 방을 만든 친구가 게임을 켜 두었는지 봐 주세요');
    else if (m.type === 'OFFER' && host && typeof m.src === 'string' && m.src.startsWith(PRE + 'g-') && m.payload?.sdp?.type === 'offer') { if (C.has(m.src) || C.size >= MAX - 1) return; const c = conn(m.src, String(m.payload.connectionId || '')); c.pc.ondatachannel = e => { if (!c.dc) wire(c, e.channel); }; await c.pc.setRemoteDescription({ type: 'offer', sdp: String(m.payload.sdp.sdp) }); c.rd = 1; await c.pc.setLocalDescription(await c.pc.createAnswer()); send('ANSWER', c.id, { sdp: { type: 'answer', sdp: c.pc.localDescription.sdp }, type: 'data', connectionId: c.k }); await ice(c); }
    else if (m.type === 'ANSWER' && !host) { const c = C.get(m.src); if (c && !c.rd && m.payload?.sdp) { await c.pc.setRemoteDescription({ type: 'answer', sdp: String(m.payload.sdp.sdp) }); c.rd = 1; await ice(c); } }
    else if (m.type === 'CANDIDATE') { const c = C.get(m.src), v = m.payload?.candidate; if (c && v) { c.q.push(v); if (c.rd) await ice(c); } }
  }
  function dial() {
    if (dead) return; const w = ws = new WebSocket(HOST + '&id=' + my + '&token=' + rnd()); w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } got(m).catch(() => { }); };
    w.onclose = () => { if (dead || w !== ws) return; if (!host && [...C.values()].some(c => c.on)) return; /* 이미 이어진 손님은 서버가 없어도 된다. 방장은 새 손님을 받으려고 다시 붙는다 */ if (++retry > 6) { if (!C.size) end('연결 서버에 닿지 않아요. 인터넷을 확인하고 잠시 뒤에 다시 해 주세요'); return; } setTimeout(dial, 1500 * retry); };
  }
  hb = setInterval(() => { if (ws?.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); if (!host) { const n = others.length; others = others.filter(p => Date.now() - p.at < 15000); if (others.length !== n) fire(); } }, 5000); tm = setTimeout(() => { if (!host) end('방에 들어가지 못했어요. 다시 해 주세요'); }, 32000); dial();
  return { presence(o) { for (const k in o) if (o[k] === null || o[k] === undefined) delete mine[k]; else mine[k] = o[k]; if (dead) return; if (host) for (const c of C.values()) put(c, { p: 'host', s: mine }); else { const c = C.get(PRE + code); if (c) put(c, { s: mine }); } }, onPeers(f) { onP = f; fire(); }, close() { end(''); }, get size() { return C.size; } };
}
