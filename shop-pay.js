/* PBD Wallet — ฝั่งพนักงาน: สแกน QR ร้าน จ่ายด้วย PBD Coin + เลขคิว (โหลดต่อท้าย index.html) · 25 ธ.ค. 2569
 * ใช้ตัวแปร/ฟังก์ชันของ index.html: api, appState, esc, num, fetchUserData, $id
 * กันหักซ้ำ: 1 การกดจ่าย = 1 รหัสคำขอ (rid) · เน็ตหลุดหรือระบบช้า ส่งรหัสเดิมซ้ำ เซิร์ฟเวอร์ตอบผลเดิม ไม่หักเพิ่ม */
(function () {
  const PKEY = 'PBD_SHOP_PENDING', QKEY = 'PBD_SHOP_QUEUE', SURE = 7 * 60e3;   // เกิน 7 นาที คำขอเก่าทำงานต่อไม่ได้แล้ว (ขีดจำกัดของระบบหลังบ้าน 6 นาที)
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { } };
  const me = () => String(appState.empId || '').replace(/^'/, '');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const newRid = () => window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(12))).map(x => x.toString(16).padStart(2, '0')).join('');
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const loading = t => Swal.fire({ title: t, allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
  const RED = '#dc2626';
  let running = false;

  /** รหัสร้านจาก QR (แบบลิงก์ หรือรหัสล้วน) · PBDS1 = QR ติดหน้าร้าน (ใส่จำนวนเอง) · PBDB1 = QR ตามยอดที่ร้านกรอก */
  function codeOf(raw) { let s = String(raw || ''); try { s = decodeURIComponent(s); } catch (e) { } const m = s.match(/PBDS1\.[A-Za-z0-9_\-]+\.[0-9a-f]{16}|PBDB1\.[A-Za-z0-9_\-]+\.\d+\.\d+\.[0-9a-z]+\.[0-9a-f]{10}\.[0-9a-f]{16}/); return m ? m[0] : ''; }

  // ---------- จ่ายด้วย Coin ----------
  async function payShop(code) {
    if (running) return; running = true;
    try { await payFlow(code); } catch (e) { Swal.fire('เชื่อมต่อระบบไม่ได้', 'ตรวจอินเทอร์เน็ต แล้วสแกนใหม่', 'error'); } finally { running = false; }
  }
  async function payFlow(code) {
    const old = get(PKEY);
    if (old && old.emp === me()) { if (!await settle(old, true)) return; }
    loading('กำลังเปิดร้าน…');
    let j = await api({ wl: 'sh_shop', code: code });
    if (j.retry) { await wait(1500); j = await api({ wl: 'sh_shop', code: code }); }
    if (!j.ok) return Swal.fire('จ่ายที่ร้านนี้ไม่ได้', esc(/คำสั่งไม่ถูกต้อง/.test(j.error) ? 'ระบบยังไม่เปิดใช้การจ่ายด้วย Coin' : j.error), 'error');
    if (!j.on) return Swal.fire(esc(j.shop.name), 'ร้านนี้ยังไม่เปิดรับ PBD Coin', 'info');
    if (/^PBDB1/.test(code)) return payBill(code, j);
    const per = j.per, max = Math.floor(j.balance / per) * per;
    if (max < per) return Swal.fire('เหรียญไม่พอ', `มี ${num(j.balance)} Coin · จ่ายขั้นต่ำ ${num(per)} Coin (1 บาท)`, 'info');
    const coins = await pick(j, per, max); if (!coins) return;
    const sure = await Swal.fire({ title: 'ยืนยันจ่าย?', icon: 'question', showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'จ่าย ' + num(coins) + ' Coin', cancelButtonText: 'ยกเลิก',
      html: `<p style="font-size:15px">ให้ร้าน <b>${esc(j.shop.name)}</b></p><p style="font-size:30px;font-weight:800;color:${RED};line-height:1.3">${num(coins / per)} บาท</p><p style="font-size:13px;color:#6b7280">เหลือ ${num(j.balance - coins)} Coin</p>` });
    if (!sure.isConfirmed) return;
    await send({ rid: newRid(), code: code, coins: coins, per: per, shop: j.shop.name, emp: me(), at: Date.now() });
  }
  /** QR ตามยอด: ร้านกรอก Coin มาแล้ว → ดูร้าน ยอด แล้วกดยืนยันอย่างเดียว */
  async function payBill(code, j) {
    const b = j.bill; if (!b) return Swal.fire('ใช้ QR นี้ไม่ได้', 'ให้ร้านสร้าง QR ใหม่', 'error');
    if (j.balance < b.coins) return Swal.fire('เหรียญไม่พอ', `ร้าน ${esc(j.shop.name)} เรียกเก็บ ${num(b.coins)} Coin · คุณมี ${num(j.balance)} Coin`, 'info');
    const sure = await Swal.fire({ title: 'ยืนยันจ่าย?', showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'จ่าย ' + num(b.coins) + ' Coin', cancelButtonText: 'ยกเลิก', allowOutsideClick: false,
      html: `<p style="font-size:15px">ให้ร้าน <b>${esc(j.shop.name)}</b></p><p style="font-size:40px;font-weight:800;color:${RED};line-height:1.25;margin-top:6px">${num(b.coins)} Coin</p><p style="font-size:20px;font-weight:700">เท่ากับ ${num(b.baht)} บาท</p><p style="font-size:13px;color:#6b7280;margin-top:8px">มี ${num(j.balance)} Coin · จ่ายแล้วเหลือ ${num(j.balance - b.coins)} Coin</p>` });
    if (!sure.isConfirmed) return;
    await send({ rid: 'B' + b.id + '-' + newRid().replace(/[^a-z0-9]/g, '').slice(-20), code: code, coins: b.coins, per: j.per, shop: j.shop.name, emp: me(), at: Date.now() });
  }
  /** เลือกจำนวน Coin (เป็นบาทเต็ม) */
  async function pick(j, per, max) {
    const quick = [50, 100, 200].map(n => Math.ceil(n / per) * per).filter((n, i, a) => n <= max && a.indexOf(n) === i);
    const b = 'border:1px solid #d1d5db;border-radius:12px;background:#fff;font-weight:700;font-family:inherit;color:#111827;';
    const r = await Swal.fire({
      title: esc(j.shop.name), showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'ถัดไป', cancelButtonText: 'ยกเลิก',
      html: `<p style="font-size:13px;color:#6b7280">คุณมี <b style="color:#111827">${num(j.balance)}</b> Coin · ${num(per)} Coin = 1 บาท${j.waiting ? ` · รอคิวอยู่ ${num(j.waiting)} คิว` : ''}</p>
        <label for="spCoins" style="display:block;font-weight:700;margin:14px 0 6px">จ่ายกี่ Coin</label>
        <div style="display:flex;gap:8px;align-items:stretch"><button type="button" id="spM" aria-label="ลด" style="${b}width:52px;font-size:24px">−</button>
          <input id="spCoins" type="number" inputmode="numeric" min="${per}" max="${max}" step="${per}" placeholder="0" style="flex:1;min-width:0;text-align:center;font-size:28px;font-weight:800;border:2px solid ${RED};border-radius:12px;padding:8px;font-family:inherit">
          <button type="button" id="spP" aria-label="เพิ่ม" style="${b}width:52px;font-size:24px">+</button></div>
        <div style="display:flex;gap:6px;margin-top:8px">${quick.map(n => `<button type="button" class="spQ" data-n="${n}" style="${b}flex:1;padding:9px 0;font-size:14px">${num(n)}</button>`).join('')}<button type="button" class="spQ" data-n="${max}" style="${b}flex:1;padding:9px 0;font-size:14px">ทั้งหมด</button></div>
        <p id="spB" style="font-size:22px;font-weight:800;margin-top:14px;color:${RED};min-height:33px"></p>`,
      didOpen: () => {
        const i = $id('spCoins'), show = () => { const n = Number(i.value); $id('spB').textContent = n > 0 && n % per === 0 && n <= max ? 'ร้านได้รับ ' + num(n / per) + ' บาท' : ''; Swal.resetValidationMessage(); };
        const step = d => { const n = Number(i.value) || 0; i.value = Math.max(per, Math.min(max, d > 0 ? Math.floor(n / per) * per + per : Math.ceil(n / per) * per - per)); show(); };
        i.oninput = show; $id('spM').onclick = () => step(-1); $id('spP').onclick = () => step(1); document.querySelectorAll('.spQ').forEach(x => x.onclick = () => { i.value = x.dataset.n; show(); });
      },
      preConfirm: () => {
        const v = $id('spCoins').value, n = Number(v);
        if (!v || !(n > 0) || n !== Math.floor(n)) { Swal.showValidationMessage('ใส่จำนวน Coin'); return false; }
        if (n > j.balance) { Swal.showValidationMessage('มี ' + num(j.balance) + ' Coin'); return false; }
        if (n % per) { const lo = Math.floor(n / per) * per; Swal.showValidationMessage('จ่ายเป็นบาทเต็ม ครั้งละ ' + num(per) + ' Coin เช่น ' + [lo, lo + per].filter(x => x > 0 && x <= max).map(num).join(' หรือ ')); return false; }
        return n;
      }
    });
    return r.isConfirmed ? r.value : 0;
  }
  /** ส่งคำขอจ่าย: ไม่รู้ผล → ส่งรหัสเดิมซ้ำเอง 4 รอบ */
  async function send(p) {
    put(PKEY, p); loading('กำลังจ่าย…');
    let j = null;
    for (let i = 0; i < 4; i++) {
      try { j = await api({ wl: 'sh_pay', rid: p.rid, code: p.code, coins: p.coins, per: p.per, again: !!p.again }); } catch (e) { j = null; }
      if (j && !j.retry) break;
      const t = Swal.getTitle && Swal.getTitle(); if (t) t.textContent = 'ระบบช้า กำลังลองใหม่ (ไม่หักซ้ำ)…';
      await wait(1500 * (i + 1));
    }
    if (!j || j.retry) return unknown(p);
    if (j.ok) return paid(p, j);
    if (j.authFail || j.devFail) { await Swal.fire('ต้องเข้าสู่ระบบใหม่', 'เปิด Wallet ใหม่ ระบบจะบอกผลของรายการนี้ให้', 'warning'); return; }   // เก็บคำขอไว้ตรวจผลหลังล็อกอิน
    put(PKEY, null);   // ถูกปฏิเสธชัดเจน = ยังไม่หัก
    if (j.repeat) {
      const r = await Swal.fire({ title: 'จ่ายซ้ำอีกครั้ง?', icon: 'warning', text: j.error + ' ต้องการจ่ายเพิ่มอีก ' + num(p.coins) + ' Coin หรือไม่', showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'จ่ายเพิ่ม', cancelButtonText: 'ไม่จ่าย' });
      if (r.isConfirmed) return send(Object.assign({}, p, { rid: newRid(), again: true, at: Date.now() }));
      return;
    }
    await Swal.fire('ยังไม่ได้จ่าย', esc(j.error), 'error');
    if (j.rateChanged) { running = false; return payShop(p.code); }
  }
  async function unknown(p) {
    const r = await Swal.fire({ title: 'ยังไม่รู้ผลการจ่าย', icon: 'warning', showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'ลองอีกครั้ง', cancelButtonText: 'ไว้ก่อน',
      html: `<p style="font-size:14px">${num(p.coins)} Coin ให้ร้าน ${esc(p.shop)}<br>กดลองอีกครั้งได้เลย ระบบไม่หักซ้ำ</p>` });
    if (r.isConfirmed) return send(p);
  }
  function paid(p, j) {
    put(PKEY, null);
    try { navigator.vibrate && navigator.vibrate([80, 40, 80]); } catch (e) { }
    if (typeof j.balance === 'number') { appState.pbdCoins = j.balance; try { renderCouponsAndCatalog(); } catch (e) { } }
    stale = true;
    return openTicket(j.ticket, j.shopName);
  }
  /** คำขอที่ค้างจากรอบก่อน: ถามผลจริง → true = เคลียร์แล้ว ทำรายการใหม่ได้ */
  async function settle(p, loud) {
    if (loud) loading('กำลังตรวจรายการก่อนหน้า…');
    let j = null; try { j = await api({ wl: 'sh_stat', rid: p.rid }); } catch (e) { }
    if (j && j.ok && j.found) { put(PKEY, null); await paid(p, j); return false; }
    if (j && j.ok && Date.now() - p.at > SURE) { put(PKEY, null); if (!loud) toast('รายการ ' + num(p.coins) + ' Coin ที่ร้าน ' + p.shop + ' ไม่สำเร็จ และไม่ได้หัก Coin'); return true; }
    if (!loud) return false;
    const r = await Swal.fire({ title: 'มีรายการก่อนหน้าที่ยังไม่รู้ผล', icon: 'warning', showCancelButton: true, confirmButtonColor: RED, confirmButtonText: 'ส่งรายการเดิมอีกครั้ง', cancelButtonText: 'ปิด',
      html: `<p style="font-size:14px">${num(p.coins)} Coin ให้ร้าน ${esc(p.shop)}<br>ส่งซ้ำได้ ระบบไม่หักซ้ำ<br>ถ้าไม่ต้องการแล้ว รอไม่เกิน 7 นาที ระบบจะยืนยันว่าหักหรือไม่</p>` });
    if (r.isConfirmed) await send(p);
    return false;
  }
  function toast(t) {   // ข้อความลอยของตัวเอง ไม่ปิดหน้าต่างที่พนักงานเปิดค้างอยู่
    let e = $id('shopToast'); if (!e) { e = document.createElement('div'); e.id = 'shopToast'; e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:16px;right:16px;top:14px;max-width:416px;margin:0 auto;z-index:2000;background:#111827;color:#fff;border-radius:14px;padding:13px 16px;font-size:14px;font-weight:600;box-shadow:0 6px 24px rgba(0,0,0,.35)'; document.body.appendChild(e); }
    e.textContent = t; e.onclick = () => e.remove(); clearTimeout(toast.t); toast.t = setTimeout(() => e.remove(), 8000);
  }

  // ---------- เลขคิว ----------
  let poll = null, openT = null, stale = false;   // stale = ยอด Coin/คูปองเปลี่ยนแล้ว ดึงใหม่หลังปิดหน้าคิว (ไม่ให้ข้อความอื่นมาทับเลขคิว)
  const stopPoll = () => { if (poll) { clearInterval(poll); poll = null; } };
  const same = t => ({ id: t.id, mid: t.mid });
  function ticketHtml(t, shop) {
    const st = t.state, col = st === 'done' ? '#16a34a' : st === 'cancelled' ? '#6b7280' : RED;
    const sub = st === 'done' ? 'ถึงคิวของคุณแล้ว รับของได้เลย' : st === 'cancelled' ? 'รายการนี้ถูกยกเลิก' : t.ahead ? 'รออีก ' + num(t.ahead) + ' คิวก่อนถึงคุณ' : 'คิวต่อไปคือคุณ ร้านกำลังทำ';
    const what = t.type === 'Coin' ? `จ่ายแล้ว <b>${num(t.coins)} Coin</b> = ${num(t.baht)} บาท` : `<b>${esc(t.item)}</b>` + (t.val ? `<br>ยอดซื้อ ${num(t.amount)} บาท · คูปองจ่ายให้ ${num(t.cover)} บาท` : '');
    return `<p style="font-size:14px;color:#6b7280">${esc(shop || '')}</p>
      <div style="border-radius:20px;background:${col};color:#fff;padding:14px 10px 18px;margin:8px 0"><p style="font-size:14px">คิวของคุณ</p><p id="tkNo" style="font-size:76px;font-weight:800;line-height:1.05">${num(t.no)}</p><p id="tkSub" style="font-size:18px;font-weight:700">${sub}</p>${st === 'waiting' ? `<p style="font-size:13px;opacity:.9">ร้านมีคิวรอทั้งหมด ${num(t.waiting)} คิว</p>` : ''}</div>
      ${t.type !== 'Coin' && t.extra > 0 && st !== 'cancelled' ? `<div style="background:#fef3c7;border-radius:12px;padding:10px;font-size:17px;color:#92400e">จ่ายร้านเพิ่ม <b>${num(t.extra)} บาท</b></div>` : ''}
      <p style="font-size:14px;margin-top:10px;color:#374151">${what}</p><p style="font-size:12px;color:#6b7280;margin-top:4px">${esc(String(t.at).slice(11, 16))} น. · ${esc(String(t.id).slice(-6))}</p>`;
  }
  function openTicket(t, shop) {
    if (!t) return;
    openT = { t: t, shop: shop }; put(QKEY, { t: same(t), shop: shop, day: t.day, emp: me(), no: t.no }); pill(null);
    const p = Swal.fire({ html: `<div id="tkBox">${ticketHtml(t, shop)}</div>`, confirmButtonText: 'ปิด', confirmButtonColor: '#374151', allowOutsideClick: false, willClose: () => { openT = null; schedule(); refresh(); if (stale) { stale = false; fetchUserData(true).catch(() => { }); } } });
    schedule(); return p;
  }
  function schedule() { stopPoll(); if (get(QKEY)) poll = setInterval(refresh, openT ? 8000 : 20000); }
  let busyQ = false;
  async function refresh() {
    const k = get(QKEY); if (!k || document.hidden || busyQ) return;
    if (k.day !== today() || k.emp !== me()) { put(QKEY, null); pill(null); stopPoll(); return; }
    busyQ = true; let j = null; try { j = await api({ wl: 'sh_q', s: k.t.mid, id: k.t.id }); } catch (e) { } busyQ = false;
    if (!j || !j.ok) return;
    if (!j.found) return;
    const t = j.ticket, end = t.state !== 'waiting', box = $id('tkBox');
    if (openT && openT.t.id === t.id && box) { if (end && openT.t.state === 'waiting') called(t); openT.t = t; box.innerHTML = ticketHtml(t, j.shopName); }
    else if (end && !k.told) { called(t); toast(t.state === 'done' ? 'ถึงคิว ' + num(t.no) + ' ร้าน ' + j.shopName + ' แล้ว รับของได้เลย' : 'รายการคิว ' + num(t.no) + ' ถูกยกเลิก'); }
    if (end) { put(QKEY, null); pill(null); stopPoll(); } else if (!openT) pill(t, j.shopName);
  }
  /** ร้านกด "เสร็จแล้ว" = ถึงคิว → สั่น + เสียง sounds/queue.mp3 (แจ้งเตือนมือถือที่มาพร้อมกันใช้รหัสเดียวกัน ไม่ดังซ้ำ) */
  function called(t) { buzz(); if (t.state === 'done') try { PBD_SND.ring('queue', 'queue-' + t.mid + '-' + t.day + '-' + t.no); } catch (e) { } }
  function buzz() { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { } }
  /** ปุ่มลอย "คิว 12" หลังปิดหน้าคิว */
  function pill(t, shop) {
    let e = $id('shopPill'); if (!t) { if (e) e.remove(); return; }
    if (!e) { e = document.createElement('button'); e.id = 'shopPill'; e.type = 'button'; e.style.cssText = 'position:fixed;left:12px;bottom:104px;z-index:45;background:#dc2626;color:#fff;border:2px solid #fff;border-radius:999px;padding:9px 16px;font-weight:700;font-size:14px;font-family:inherit;box-shadow:0 4px 14px rgba(0,0,0,.3)'; document.body.appendChild(e); }
    e.textContent = 'คิว ' + num(t.no) + (t.ahead ? ' · รออีก ' + num(t.ahead) : ' · คิวต่อไป'); e.onclick = () => { openTicket(t, shop); refresh(); };
  }

  // ---------- จุดที่ index.html เรียก ----------
  /** ร้านสแกนคูปองแล้ว → เปิดเลขคิว · คืน false = ไม่มีคิว (ให้หน้าเดิมแสดงข้อความเดิม) */
  window.shopTicketByCoupon = async function (couponId, mid) {
    try {
      if (!mid) { const s = await api({ wl: 'cstat', couponId: couponId }); mid = s && s.usedAt; }
      if (!mid) return false;
      const j = await api({ wl: 'sh_q', s: mid, couponId: couponId });
      if (!j.ok || !j.found) return false;
      buzz(); stale = true; openTicket(j.ticket, j.shopName); return true;
    } catch (e) { return false; }
  };
  window.shopTicketButton = function (c) {   // ปุ่ม "ดูคิว" ในคูปองที่ใช้วันนี้
    return c && c.status === 'Used' && String(c.usedDate || '').slice(0, 10) === today() ? `<button type="button" onclick="shopTicketTap('${esc(c.couponId)}')" class="self-start mt-1 bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-bold">ดูคิว</button>` : '';
  };
  window.shopTicketTap = async function (id) { loading('กำลังดูคิว…'); if (!await window.shopTicketByCoupon(id)) Swal.fire('ไม่มีเลขคิว', 'คูปองนี้ใช้ก่อนมีระบบคิว', 'info'); };
  window.shopQueuePush = d => { if (get(QKEY)) refresh(); else toast((d.title || '') + ' ' + (d.body || '')); };   // แจ้งเตือน "ถึงคิว" เข้ามาขณะเปิดแอปอยู่
  /** กดแจ้งเตือน "ถึงคิว" เข้ามา (?open=queue&s=ร้าน&o=รายการ) */
  async function fromNotice(mid, id) { try { const j = await api({ wl: 'sh_q', s: mid, id: id }); if (j.ok && j.found) { const k = get(QKEY); if (j.ticket.state !== 'waiting' && k && k.t.id === id) put(QKEY, null); openTicket(j.ticket, j.shopName); if (j.ticket.state !== 'waiting') { put(QKEY, null); stopPoll(); } } } catch (e) { } }
  window.shopCodeOf = codeOf;
  window.shopPay = payShop;
  /** เรียกหลังล็อกอินและโหลดข้อมูลแล้ว: เปิดจาก QR (?sp=) · ตรวจรายการค้าง · คิวที่ยังรอ */
  window.shopStartup = function () {
    const qs = new URLSearchParams(location.search), c = codeOf(qs.get('sp') || '');
    if (qs.get('open') === 'queue') { const s = qs.get('s'), o = qs.get('o'); try { history.replaceState(null, '', location.pathname); } catch (e) { } if (s && o) return fromNotice(s, o); }
    if (c) { try { history.replaceState(null, '', location.pathname); } catch (e) { } setTimeout(() => payShop(c), 400); return schedule(); }
    const p = get(PKEY);
    if (p && p.emp === me()) setTimeout(() => { if (!running) settle(p, false); }, 1500);
    if (get(QKEY)) { schedule(); setTimeout(refresh, 1500); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && get(QKEY)) refresh(); });
})();
