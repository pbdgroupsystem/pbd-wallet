/* PBD Wallet — เสียงแจ้งเตือนแยกตามเรื่อง (เพิ่ม 25 ธ.ค. 2569)
 * ไฟล์เสียงอยู่ในโฟลเดอร์ sounds บน GitHub ชื่อไฟล์ตายตัวตาม FILES ด้านล่าง (.mp3 หรือ .m4a · มีทั้งคู่ใช้ .mp3)
 *   ไม่มีไฟล์ = เรื่องนั้นเงียบเหมือนเดิม · เปลี่ยนเสียง = อัปโหลดทับชื่อเดิม ไม่ต้องแก้ sw.js (แอปถามไฟล์ใหม่เองทุกครั้งที่เปิด)
 * ใช้ใน index.html · leave.html · admin-sound.html (ดูว่าไฟล์ขึ้นครบไหม + ฟัง) · sw.js (รู้ว่าแจ้งเตือนเป็นเรื่องไหน ตอนกดเข้ามา)
 * เล่นได้เฉพาะตอนแอปเปิดอยู่บนจอ หรือตอนกดแจ้งเตือนเข้ามา — แอปปิดอยู่ โทรศัพท์ใช้เสียงแจ้งเตือนของเครื่องเอง (เว็บแอปกำหนดไม่ได้) */
(function (g) {
  'use strict';
  const ORDER = ['queue', 'checkin', 'checkinadmin', 'memo', 'request', 'leave', 'task', 'demofail', 'demonew', 'news', 'coupon'];   // มาพร้อมกันหลายเรื่อง เล่นตามลำดับนี้
  const FILES = { memo: 'memo', request: 'request', leave: 'leave', task: 'task', news: 'news', demonew: 'demo-new', demofail: 'demo-fail', coupon: 'coupon',
    checkin: 'checkin', checkinadmin: 'checkin-admin', queue: 'queue' }, EXT = ['.mp3', '.m4a'];
  const MAX_AT_ONCE = 3, MAX_MS = 15e3, WAIT_TAP_MS = 60e3, MUTE_MS = 600e3, CHECK_MS = 600e3, STORE = 'pbd-sounds';

  /** ข้อมูลแจ้งเตือน (data ที่ Line-log ส่ง) → เรื่องไหน · '' = ไม่มีเสียงเฉพาะ */
  function catOf(d) {
    d = d || {}; const t = String(d.title || ''), id = String(d.id || ''), u = String(d.url || '');
    switch (d.kind) {
      case 'leave': return 'leave';
      case 'news': return 'news';
      case 'task': return t.indexOf('งานใหม่') >= 0 && /^\S+\s*งานใหม่:/.test(t) ? 'task' : '';   // ความคืบหน้างาน ไม่ใช่รายการใหม่
      case 'reward': return /^ได้รับคูปองใหม่/.test(t) ? 'coupon' : '';
      case 'notice':
        if (/^queue-/.test(id)) return 'queue';   // ถึงคิวที่ร้านค้า (29 ธ.ค. 2569)
        if (/^memo-/.test(id)) return 'memo';
        if (/^demowait-/.test(id)) return 'demonew';
        if (/^demo-/.test(id)) return 'demofail';
        if (/^req-/.test(id) || /open=requests/.test(u)) return 'request';
    }
    return '';
  }
  /** เติม ?snd=เรื่อง ให้ลิงก์ในแอปนี้ (กดแจ้งเตือนเข้ามาแล้วได้ยินเสียง) · ลิงก์ไประบบอื่นไม่แตะ */
  function linkOf(d, url) {
    const c = catOf(d); url = String(url || './');
    if (!c || /^[a-z]+:|^\/\//i.test(url)) return url;
    const p = url.split('#'), h = p.length > 1 ? '#' + p.slice(1).join('#') : '';
    return p[0] + (p[0].indexOf('?') >= 0 ? '&' : '?') + 'snd=' + c + h;
  }
  const API = g.PBD_SND = { catOf: catOf, linkOf: linkOf, ORDER: ORDER, FILES: FILES, EXT: EXT };
  if (typeof document === 'undefined') return;   // อยู่ใน service worker

  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const urls = {}, asked = {}, mute = {}, loading = {};   // urls = เสียงที่พร้อมเล่น · asked = ถาม GitHub Pages ครั้งล่าสุดเมื่อไร

  // ---------- ไฟล์เสียง ----------
  // เก็บสำเนาในเครื่องด้วยชื่ออื่น (snd-store/...) ไม่ใช่ sounds/... service worker จะได้ไม่หยิบของเก่ามาตอบแทนไฟล์ใหม่
  const keyOf = c => new URL('snd-store/' + c, location.href).href;
  const box = async () => { try { return await caches.open(STORE); } catch (e) { return null; } };
  const use = (c, blob) => { if (urls[c]) { const old = urls[c]; setTimeout(() => URL.revokeObjectURL(old), 60e3); } urls[c] = blob ? URL.createObjectURL(blob) : ''; return urls[c]; };
  /** ถามไฟล์ล่าสุด (no-cache = เบราว์เซอร์ถามว่าไฟล์เปลี่ยนไหม ไม่เปลี่ยนไม่โหลดซ้ำ) → null ถ้าไม่มีไฟล์ · โยน error ถ้าเน็ตมีปัญหา */
  API.fetchSound = async c => {
    for (const x of EXT) {
      const r = await fetch('sounds/' + FILES[c] + x, { cache: 'no-cache' });
      if (r.ok) { const b = await r.blob(); if (b.size) return { name: FILES[c] + x, blob: new Blob([b], { type: x === '.mp3' ? 'audio/mpeg' : 'audio/mp4' }) }; }
      else if (r.status !== 404) throw new Error('HTTP ' + r.status);
    }
    return null;
  };
  function check(c) {
    if (loading[c]) return loading[c];
    return loading[c] = (async () => {
      try {
        const f = await API.fetchSound(c), b = await box(); asked[c] = Date.now();
        if (b) { try { if (f) await b.put(keyOf(c), new Response(f.blob, { headers: { 'Content-Type': f.blob.type } })); else await b.delete(keyOf(c)); } catch (e) { } }
        return use(c, f && f.blob);
      } catch (e) { return urls[c] || ''; } finally { delete loading[c]; }   // เน็ตไม่ดี → ใช้เสียงเดิมต่อ
    })();
  }
  /** เสียงที่เล่นได้ทันที: ในหน้านี้ → ที่เก็บในเครื่อง → ถาม GitHub Pages */
  async function urlOf(c) {
    if (urls[c]) return urls[c];
    if (asked[c]) return Date.now() - asked[c] < CHECK_MS ? '' : check(c);
    try { const b = await box(), r = b && await b.match(keyOf(c)); if (r && !urls[c]) return use(c, await r.blob()); } catch (e) { }
    return urls[c] || check(c);
  }
  /** ถามไฟล์ใหม่ทุกเรื่อง ไม่ถี่กว่า 10 นาที */
  async function sync() { for (const c of ORDER) if (!asked[c] || Date.now() - asked[c] >= CHECK_MS) await check(c); }

  // ---------- เล่นเสียง ----------
  const el = new Audio(); el.preload = 'auto';
  const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
  let open = false, busy = false, line = [], held = null;   // held = เสียงที่มือถือยังไม่ให้เล่น รอแตะจอครั้งแรก
  function start(u) {   // ต้องเรียก el.play() ทันที (iPhone นับเฉพาะตอนแตะจอ)
    el.muted = false; if (el.src !== u) el.src = u; else { try { el.currentTime = 0; } catch (e) { } }
    return el.play();
  }
  const ended = () => new Promise(r => { const t = setTimeout(() => { el.pause(); done(); }, MAX_MS); function done() { clearTimeout(t); el.onended = el.onerror = null; r(); } el.onended = el.onerror = done; });
  async function pump() {
    if (busy) return; busy = true;
    try { while (line.length) { const u = line.shift();
      try { const p = start(u), e = ended(); await p; open = true; await e; }
      catch (e) { if (e && e.name === 'NotAllowedError') { held = { at: Date.now(), list: [u].concat(line) }; line = []; } } } } finally { busy = false; }
  }
  async function play(cats) {
    const list = [];
    for (const c of ORDER.filter(c => cats.indexOf(c) >= 0)) { const u = list.length < MAX_AT_ONCE && await urlOf(c); if (u) list.push(u); }
    if (!list.length) return; line = line.concat(list); pump();
  }
  function tap() {
    if (held) { const h = held; held = null; if (Date.now() - h.at < WAIT_TAP_MS) { line = h.list.concat(line); pump(); return; } }
    if (open || busy || !ORDER.some(c => urls[c])) return;
    try { el.muted = true; el.src = SILENT; el.play().then(() => { open = true; }).catch(() => { }); } catch (e) { }
  }
  ['touchend', 'click', 'keydown'].forEach(n => document.addEventListener(n, tap, { capture: true, passive: true }));

  // ---------- มีเรื่องใหม่ ----------
  /** แจ้งเตือนเข้ามาขณะเปิดแอปอยู่ */
  API.onPush = d => { const c = catOf(d); if (!c) return; if (c === 'queue') return API.ring(c, d.id); mute[c] = Date.now() + MUTE_MS; play([c]); };   // mute = กันเล่นซ้ำตอนข้อมูลรีเฟรชตามมา

  // ---------- เสียงที่หน้าเว็บสั่งเอง: ลงทะเบียนสำเร็จ (พนักงาน / ผู้จัด) · ถึงคิว ----------
  const rung = {};
  /** key เดียวกันภายใน 90 วินาที ดังครั้งเดียว (หน้าเว็บถามระบบเอง กับแจ้งเตือนมือถือ มาพร้อมกันได้) */
  API.ring = (c, key) => { if (mute[c] > Date.now()) return; const k = c + ':' + (key || ''); if (key && Date.now() - (rung[k] || 0) < 90e3) return; rung[k] = Date.now(); play([c]); };
  API.hush = (c, ms) => { mute[c] = Math.max(mute[c] || 0, Date.now() + ms); };
  /** เรียกตอนแตะปุ่ม: ปลดล็อกเสียงของเครื่องไว้ก่อน เสียงที่มาทีหลังจะดังได้โดยไม่ต้องแตะ · โหลดไฟล์รอไว้ด้วย */
  API.arm = c => { if (!open && !busy) { try { el.muted = true; el.src = SILENT; el.play().then(() => { open = true; }).catch(() => { }); } catch (e) { } } if (c) return urlOf(c); };

  /** รายการที่นับเป็น "ใหม่" จากข้อมูลหน้าหลัก → [{ c: เรื่อง, k: รหัสรายการ }] */
  function itemsOf(S) {
    const out = [], add = (c, k) => out.push({ c: c, k: c + ':' + k });
    (S.memoNotices || []).forEach(m => add('memo', m.key));
    (S.demoNotices || []).forEach(d => add('demofail', d.key));
    (S.demoReview || []).forEach(d => add('demonew', d.key));
    (S.apprNotices || []).forEach(a => add(a.kind === 'leave' ? 'leave' : 'request', a.key));
    (S.coupons || []).filter(c => c.status === 'Available').forEach(c => add('coupon', c.couponId));
    (S.tasksOpen || []).forEach(t => add('task', t && t.id || t));
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), md = S.mode === 'mgmt' ? 'mgmt' : S.mode === 'staff' ? 'staff' : 'sales', br = String(S.branch || '').toUpperCase();
    (S.news || []).filter(n => n && n.id && (!n.from || n.from <= day) && (!n.to || day <= n.to) && (!n.for || n.for === 'all' || String(n.for).split(/[ ,|]+/).indexOf(md) >= 0)
      && (!n.branches || !n.branches.length || n.branches.map(x => String(x).toUpperCase()).indexOf(br) >= 0)).forEach(n => add('news', n.id));
    return out;
  }
  /** ข้อมูลหน้าหลักโหลดเสร็จ: รายการที่เครื่องนี้ยังไม่เคยเห็น → เล่นเสียง (ใช้ใน LINE ที่ไม่มีแจ้งเตือนเด้ง และตอนเปิดแอป) · ครั้งแรกจำไว้เฉย ๆ */
  API.onData = S => {
    if (!S || !S.empId || S.empId === '–') return;
    const K = 'PBD_SND_HEARD_' + S.empId, old = get(K, null), all = itemsOf(S), seen = {}; (old || []).forEach(k => seen[k] = 1);
    const fresh = all.filter(i => !seen[i.k]);
    if (fresh.length || !old) set(K, (old || []).concat(fresh.map(i => i.k)).slice(-600));
    const cats = !old ? [] : fresh.map(i => i.c).filter((c, i, a) => a.indexOf(c) === i && !(mute[c] > Date.now()));
    play(cats).then(() => setTimeout(sync, 3000));   // หน้าหลักขึ้นก่อน แล้วค่อยถามไฟล์เสียง
  };

  // ---------- กดแจ้งเตือนเข้ามา (?snd=เรื่อง) ----------
  try {
    const q = new URLSearchParams(location.search), c = q.get('snd');
    if (c !== null) {
      q.delete('snd'); const s = q.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
      if (ORDER.indexOf(c) >= 0) { mute[c] = Date.now() + (c === 'queue' ? 30e3 : MUTE_MS); play([c]); }
    }
  } catch (e) { }
})(self);
