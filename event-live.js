/* PBD Wallet — กิจกรรม: คูปอง / PBD Coin ที่ได้ตอนลงทะเบียน + จอลงทะเบียนสดของผู้จัด (โหลดต่อท้าย index.html) · 29 ธ.ค. 2569
 * ผู้จัดเลือกคูปองและใส่ Coin ต่อกิจกรรม (แท็บ Event_Gifts) → พนักงานสแกน QR ลงทะเบียนแล้วคูปองเข้า "คูปองของฉัน" เอง Coin เข้ายอดเหรียญเอง คนละ 1 ครั้งต่อกิจกรรม (ตรวจที่ระบบหลังบ้าน)
 * เสียง: พนักงาน = sounds/checkin.mp3 · ผู้จัด = sounds/checkin-admin.mp3 (ดังเมื่อเปิดหน้า QR ลงทะเบียน หรือหน้าผู้เข้าร่วมกิจกรรมค้างไว้)
 * ใช้ของ index.html: api, esc, num, $id, Swal */
(function () {
  const call = async q => { const d = await api(q); if (!d || !d.ok) throw new Error(d && /คำสั่งไม่ถูกต้อง/.test(d.error || '') ? 'ระบบหลังบ้านยังไม่อัปเดต' : (d && d.error) || 'เชื่อมต่อระบบไม่ได้'); return d; };
  const qtyTxt = x => esc(x.name) + (x.qty > 1 ? ' ' + num(x.qty) + ' ใบ' : '');

  // ---------- พนักงาน: คูปอง / Coin ที่ได้ ในหน้าต่างลงทะเบียนสำเร็จ ----------
  window.evGiftHtml = j => {
    if (j.giftErr) return '<div class="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">ลงทะเบียนแล้ว แต่ของรางวัลยังเข้าไม่ครบ <b>สแกน QR เดิมอีกครั้ง</b>เพื่อรับส่วนที่เหลือ</div>';
    const g = j.gifts || [], c = +j.coin || 0;
    return (c ? '<div id="evCoinGot" class="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-left"><p class="text-xs font-bold"><i class="fa-solid fa-coins"></i> ' + (j.coinNew ? 'ได้รับ PBD Coin แล้ว เข้ายอดเหรียญของคุณ' : 'คุณได้รับ Coin ของงานนี้ไปแล้ว') + '</p><p class="font-extrabold text-xl mt-0.5">' + (j.coinNew ? '+' : '') + num(c) + ' Coin</p></div>' : '') + (!g.length ? '' : '<div id="evGiftGot" class="mt-2 p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-900 text-left"><p class="text-xs font-bold"><i class="fa-solid fa-gift"></i> ' + (j.giftNew ? 'ได้รับคูปองแล้ว เก็บไว้ในคูปองของฉัน' : 'คุณได้รับคูปองของงานนี้ไปแล้ว') + '</p>' + g.map(x => '<p class="font-bold text-sm mt-1">' + qtyTxt(x) + '</p>').join('') + '</div>');
  };

  // ---------- ผู้จัด: เลือกคูปอง / ใส่ Coin ----------
  let D = null, err = '';
  const coinOf = id => +((D.coins || {})[id]) || 0, baht = n => D.per > 0 ? ' = ' + (n / D.per).toLocaleString('th-TH', { maximumFractionDigits: 2 }) + ' บาท' : '';
  const G = window.evGifts = {
    async load() { try { D = await call({ wl: 'ev_g_info' }); err = ''; } catch (e) { D = null; err = e.message; } },
    line(id) {
      if (!D) return err ? '<span class="text-amber-700">' + esc('ดูของที่ได้ตอนลงทะเบียนไม่ได้: ' + err) + '</span>' : '';
      const s = D.sets[id] || [], n = D.given[id] || 0, c = coinOf(id);
      return s.length || c ? '<i class="fa-solid fa-gift text-orange-600"></i> ลงทะเบียนแล้วได้: ' + (c ? ['<b>' + num(c) + ' Coin</b>'] : []).concat(s.map(x => (x.bad ? '<s>' + qtyTxt(x) + '</s> <span class="text-red-600">(' + esc(x.bad) + ' จะไม่แจก)</span>' : '<b>' + qtyTxt(x) + '</b>'))).join(', ') + (n ? ' · แจกแล้ว ' + num(n) + ' คน' : '') : '<span class="text-gray-500">' + (D.maxCoin ? 'ลงทะเบียนแล้วยังไม่ได้คูปองหรือ Coin' : 'ลงทะเบียนแล้วยังไม่ได้คูปอง') + '</span>';
    },
    /** เลือกคูปองได้หลายแบบ ใส่จำนวนต่อคน · Coin ต่อคน (ระบบหลังบ้านรุ่นก่อนไม่มี maxCoin = ไม่แสดงช่อง) → true เมื่อบันทึกแล้ว */
    async edit(ev) {
      if (!D) { Swal.fire({ title: 'กำลังโหลด…', allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() }); await G.load(); if (!D) { Swal.fire('เปิดไม่ได้', esc(err), 'error'); return false; } }
      const cur = {}; (D.sets[ev.id] || []).forEach(x => { cur[x.id] = x.qty; });
      const list = D.rewards.filter(r => !r.expired).sort((a, b) => (cur[b.id] ? 1 : 0) - (cur[a.id] ? 1 : 0) || (b.active ? 1 : 0) - (a.active ? 1 : 0)), given = D.given[ev.id] || 0;
      const hasCoin = !!D.maxCoin, coin0 = coinOf(ev.id);
      if (!list.length && !hasCoin) { Swal.fire('ยังไม่มีคูปองให้เลือก', 'สร้างคูปองในหน้าจัดการคูปองก่อน', 'info'); return false; }
      const r = await Swal.fire({
        title: hasCoin ? 'ของที่ได้ตอนลงทะเบียน' : 'คูปองที่ได้ตอนลงทะเบียน', width: 460, showCancelButton: true, confirmButtonText: 'บันทึก', cancelButtonText: 'ยกเลิก', confirmButtonColor: '#dc2626', allowOutsideClick: () => !Swal.isLoading(),
        html: '<p class="text-sm font-bold text-gray-900">' + esc(ev.title) + '</p><p class="text-xs text-gray-600 mb-2">' + (hasCoin ? 'ทุกคนที่สแกนลงทะเบียนได้ตามนี้ คนละ 1 ครั้ง ตั้ง Coin คูปอง หรือทั้งสองอย่างก็ได้' : 'ทุกคนที่สแกนลงทะเบียนได้คูปองที่เลือก คนละ 1 ชุด') + '</p>' + (given ? '<p class="text-xs text-amber-800 bg-amber-50 rounded-xl p-2 mb-2">แจกไปแล้ว ' + num(given) + ' คน ชุดใหม่ใช้กับคนที่ลงทะเบียนหลังจากนี้</p>' : '')
          + (hasCoin ? '<label class="flex items-center justify-between gap-3 p-3 mb-2 rounded-xl border border-amber-300 bg-amber-50 text-left"><span><b class="text-sm text-gray-900"><i class="fa-solid fa-coins text-amber-600"></i> PBD Coin ต่อคน</b><br><span id="evgBaht" class="text-[11px] text-gray-700">ไม่แจก Coin</span></span><input type="number" inputmode="numeric" id="evgCoin" min="0" max="' + D.maxCoin + '" placeholder="0" value="' + (coin0 || '') + '" class="w-28 shrink-0 text-center border border-gray-300 rounded-lg py-2 text-lg font-extrabold text-gray-900"></label>' + (list.length ? '<p class="text-xs font-bold text-gray-700 text-left mb-1">คูปอง</p>' : '<p class="text-xs text-gray-600 text-left">ยังไม่มีคูปองให้เลือก สร้างได้ในหน้าจัดการคูปอง</p>') : '')
          + '<div class="text-left space-y-1.5 max-h-[40vh] overflow-y-auto">' + list.map((c, i) => '<div class="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200"><label class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"><input type="checkbox" class="evgC w-5 h-5 shrink-0 accent-red-600" data-i="' + i + '"' + (cur[c.id] ? ' checked' : '') + '><span class="min-w-0"><b class="text-sm text-gray-900">' + esc(c.name) + '</b>' + (c.active ? '' : '<br><span class="text-[11px] text-gray-500">ปิดแลกด้วยเหรียญ แต่แจกได้</span>') + '</span></label>'
            + '<label class="shrink-0 text-xs text-gray-600"><input type="number" inputmode="numeric" min="1" max="' + D.maxQty + '" value="' + (cur[c.id] || 1) + '" class="evgQ w-14 text-center border border-gray-300 rounded-lg py-1.5 text-sm font-bold text-gray-900" data-i="' + i + '" aria-label="จำนวนใบต่อคน ' + esc(c.name) + '"> ใบ</label></div>').join('') + '</div>',
        didOpen: () => { const el = $id('evgCoin'), f = () => { const n = Number(el.value) || 0; $id('evgBaht').textContent = n > 0 ? num(n) + ' Coin' + baht(n) : 'ไม่แจก Coin'; }; if (el) { el.oninput = () => { Swal.resetValidationMessage(); f(); }; f(); } },
        showLoaderOnConfirm: true,
        preConfirm: async () => {
          const items = [...document.querySelectorAll('.evgC')].filter(x => x.checked).map(x => ({ id: list[+x.dataset.i].id, qty: Number(document.querySelector('.evgQ[data-i="' + x.dataset.i + '"]').value) }));
          if (items.length > D.maxKind) { Swal.showValidationMessage('เลือกได้ไม่เกิน ' + D.maxKind + ' แบบ'); return false; }
          if (items.some(x => !(x.qty === Math.floor(x.qty) && x.qty >= 1 && x.qty <= D.maxQty))) { Swal.showValidationMessage('จำนวนต่อคนต้องเป็น 1 ถึง ' + D.maxQty); return false; }
          const q = { wl: 'ev_g_save', id: ev.id, items: items }, el = $id('evgCoin');
          if (el) { q.coin = el.validity.badInput ? NaN : Number(el.value || 0); if (!(q.coin === Math.floor(q.coin) && q.coin >= 0 && q.coin <= D.maxCoin)) { Swal.showValidationMessage('Coin ต่อคนต้องเป็นจำนวนเต็ม 0 ถึง ' + num(D.maxCoin)); return false; } }
          try { const j = await call(q); D.sets[ev.id] = j.set; if (el) D.coins[ev.id] = j.coin; return { n: items.length + (el ? j.coin : 0) }; } catch (e) { Swal.showValidationMessage(esc(e.message)); return false; }
        }
      });
      if (!r.isConfirmed) return false;
      Swal.fire({ toast: true, position: 'top', icon: 'success', title: r.value.n ? 'บันทึกแล้ว' : 'งานนี้ไม่แจกอะไรตอนลงทะเบียนแล้ว', timer: 1800, showConfirmButton: false });
      return true;
    }
  };

  // ---------- ผู้จัด: จอลงทะเบียนสด (ถามระบบทุก 5 วินาที เฉพาะตอนหน้านี้อยู่บนจอ) ----------
  let W = null;   // {id, n, box, alive, onNew, timer, busy, wake}
  function begin(o) {
    L.stop(); W = o; const snd = window.PBD_SND && PBD_SND.arm && PBD_SND.arm('checkinadmin');
    Promise.resolve(snd).then(u => { o.snd = !!u; draw(o); }).catch(() => { });
    o.timer = setInterval(() => tick(o), 5000); tick(o);
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { if (W === o) o.wake = w; else w.release(); }).catch(() => { });
  }
  async function tick(o) {
    if (W !== o || o.busy || document.hidden) return;
    if (o.alive && !o.alive()) return L.stop();
    o.busy = true; let j = null; try { j = await api({ wl: 'ev_g_live', id: o.id }); } catch (e) { } o.busy = false;
    if (W !== o) return; o.bad = !j || !j.ok; if (o.bad) { o.why = j && j.error; return draw(o); }
    const old = o.n; o.n = j.n; o.last = j.last || [];
    if (typeof old === 'number' && j.n > old) { o.hot = Date.now(); o.add = j.n - old; try { PBD_SND.ring('checkinadmin', o.id + '-' + j.n); } catch (e) { } try { navigator.vibrate && navigator.vibrate(120); } catch (e) { } if (o.onNew) o.onNew(); }
    draw(o);
  }
  function draw(o) {
    const el = o.box && $id(o.box); if (!el) return;
    if (o.bad && o.n === undefined) { el.innerHTML = '<p class="mt-3 text-xs text-amber-800">' + (/คำสั่งไม่ถูกต้อง/.test(o.why || '') ? '' : 'ดูจำนวนคนลงทะเบียนไม่ได้ กำลังลองใหม่') + '</p>'; return; }
    if (o.n === undefined) return;
    const hot = o.hot && Date.now() - o.hot < 9000;
    el.innerHTML = '<div class="mt-3 rounded-2xl border p-3 text-left ' + (hot ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200') + '"><div class="flex items-center justify-between gap-2"><p class="text-sm font-bold text-gray-900">ลงทะเบียนแล้ว <span id="evLiveN" class="text-2xl text-emerald-700">' + num(o.n) + '</span> คน</p>'
      + (o.snd ? '<button type="button" id="evLiveTry" class="px-3 py-2 rounded-lg bg-gray-100 text-xs font-bold text-gray-700"><i class="fa-solid fa-volume-high"></i> ลองเสียง</button>' : '<span class="text-[11px] text-gray-500">ยังไม่มีไฟล์เสียง</span>') + '</div>'
      + o.last.slice(0, 4).map((r, i) => '<p class="text-xs mt-1 ' + (hot && i < o.add ? 'font-bold text-emerald-800' : 'text-gray-700') + '">' + num(r.no) + '. ' + esc(r.name) + (r.branch ? ' · ' + esc(r.branch) : '') + ' · ' + esc(String(r.at || '').slice(11, 16)) + ' น.</p>').join('')
      + (o.bad ? '<p class="text-[11px] text-amber-800 mt-1">การเชื่อมต่อหลุด กำลังลองใหม่</p>' : '') + '</div>';
    const b = $id('evLiveTry'); if (b) b.onclick = () => PBD_SND.ring('checkinadmin');
  }
  const L = window.evLive = {
    start(id, box) { begin({ id: id, box: box }); },
    /** หน้าผู้เข้าร่วมกิจกรรม: รู้จำนวนเดิมแล้ว · alive = หน้ายังเปิดอยู่ไหม · onNew = โหลดรายชื่อใหม่ */
    watch(id, n, alive, onNew) { begin({ id: id, n: n, alive: alive, onNew: onNew }); },
    stop() { if (!W) return; clearInterval(W.timer); try { W.wake && W.wake.release(); } catch (e) { } W = null; }
  };
})();
