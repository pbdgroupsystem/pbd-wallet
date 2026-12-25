/* PBD Wallet — คำถามเลขา: ดูและตอบใน Wallet แทน LINE (25 ธ.ค. 2569)
 * โหลดจาก wl-log.js เฉพาะหน้า index.html (ไม่แก้ index.html เพราะไฟล์นั้นมักถูกอัปโหลดทับ)
 * ข้อมูล: appState.askNotices จาก GAS (wl: 'me') — มีเฉพาะเลขา/บัญชีทดสอบ คนอื่นได้ [] และไม่เห็นอะไรเพิ่ม
 * ตอบ: wl: 'ask_answer' + รหัสข้อ → คำตอบลงแถวของข้อนั้นเสมอ · กดจากแจ้งเตือนมือถือ = ./?ask=1 */
(function () {
    'use strict';
    if (window.PBDASK) return;
    const items = () => (Array.isArray(appState.askNotices) ? appState.askNotices : []).filter(a => a && /^Q[A-Z0-9]+$/.test(a.id || ''));
    const day = s => { const m = String(s || '').match(/^\d{4}-(\d{2})-(\d{2}) (\d{1,2}:\d{2})/); return m ? +m[2] + '/' + +m[1] + ' ' + m[3] + ' น.' : ''; };

    // ---------- กระดิ่ง + การ์ดหน้าแรก ----------
    const bell = window.notifItems;
    window.notifItems = function () {
        return items().map(a => ({ key: 'q:' + a.id, cls: 'bg-red-50 border-red-100',
            html: `<b>💬 ระบบ PBD ขอสอบถาม:</b> ${esc(a.q)} <span class="text-gray-400">(${esc(a.id)})</span><div class="mt-1"><button type="button" data-askopen="${a.id}" class="inline-block px-3 py-1 rounded-lg bg-red-600 text-white">ตอบคำถาม</button></div>` })).concat(bell());
    };
    const badge = window.updateNotifBadge;
    window.updateNotifBadge = function () { badge(); card(); };
    function card() {
        const n = items().length; let el = $id('askCard');
        if (!n) { if (el) el.remove(); return; }
        if (!el) {
            const home = $id('view-home'); if (!home) return;
            el = document.createElement('section'); el.id = 'askCard';
            el.className = 'relative z-10 mx-4 mt-1 bg-white rounded-2xl shadow-md border border-red-200 p-4';
            home.insertBefore(el, home.firstChild);
        }
        el.innerHTML = `<div class="flex items-center gap-3"><div class="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-xl shrink-0"><i class="fa-solid fa-comment-dots"></i></div>
            <div class="min-w-0 flex-1"><h2 class="text-sm font-bold text-gray-900">ระบบ PBD ขอสอบถาม ${n} ข้อ</h2><p class="text-xs text-gray-600 truncate">${esc(items()[0].q)}</p></div></div>
            <button type="button" data-askopen class="mt-3 w-full rounded-xl py-2.5 text-sm font-bold text-white bg-red-600">ตอบคำถาม</button>`;
    }

    // ---------- หน้าตอบคำถาม ----------
    const picked = {}, typed = {}, done = {};   // ต่อรหัสข้อ: ปุ่มที่เลือก · ข้อความที่พิมพ์ · ผลที่บันทึกแล้ว
    let busy = '', focusId = '';

    function answerOf(a) {
        const c = picked[a.id] === undefined ? '' : a.choices[picked[a.id]] || '', t = String(typed[a.id] || '').trim();
        // ข้อปิดยอด/ประชุม: ระบบอ่านวันที่จากข้อความ → ใช้อย่างใดอย่างหนึ่ง ไม่ต่อกัน
        return a.topic === 'อื่นๆ' ? [c, t].filter(Boolean).join(' · ') : (t || c);
    }
    function qHtml(a) {
        if (done[a.id]) return `<div class="p-3 rounded-xl border border-green-200 bg-green-50"><p class="text-xs text-gray-500">${esc(a.id)}</p><p class="text-sm font-semibold text-green-700 whitespace-pre-line">✓ ${esc(done[a.id])}</p></div>`;
        return `<div class="p-3 rounded-xl border border-gray-200 bg-white" data-q="${esc(a.id)}">
            <p class="text-xs text-gray-500">${esc(a.id)}${a.topic && a.topic !== 'อื่นๆ' ? ' · ' + esc(a.topic) : ''}${day(a.at) ? ' · ' + day(a.at) : ''}</p>
            <p class="text-sm font-semibold text-gray-900 mt-1 whitespace-pre-line">${esc(a.q)}</p>
            ${a.ref && a.topic === 'อื่นๆ' ? `<p class="text-xs text-gray-500 mt-1">อ้างอิง: ${esc(a.ref)}</p>` : ''}
            <div class="mt-2 space-y-1.5">${(a.choices || []).map((c, i) => `<button type="button" data-pick="${i}" aria-pressed="${picked[a.id] === i}" class="block w-full text-left px-3 py-2.5 rounded-lg border text-sm ${picked[a.id] === i ? 'border-red-600 bg-red-50 text-red-700 font-semibold' : 'border-gray-300 text-gray-800'}">${esc(c)}</button>`).join('')}</div>
            <textarea data-text rows="2" maxlength="250" aria-label="พิมพ์คำตอบ ${esc(a.id)}" placeholder="${(a.choices || []).length ? (a.topic === 'อื่นๆ' ? 'เพิ่มรายละเอียด หรือพิมพ์คำตอบเอง' : 'หรือพิมพ์คำตอบเอง') : 'พิมพ์คำตอบ'}" class="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">${esc(typed[a.id] || '')}</textarea>
            <p data-err class="hidden text-xs text-red-600 mt-1"></p>
            <button type="button" data-send class="mt-2 w-full rounded-lg py-2.5 text-sm font-bold text-white bg-red-600 disabled:opacity-40" ${answerOf(a) && !busy ? '' : 'disabled'}>${busy === a.id ? 'กำลังบันทึก…' : 'ส่งคำตอบ'}</button>
        </div>`;
    }
    let shown = [];
    function draw() {
        const box = $id('askBox'); if (!box) return;
        const left = shown.filter(a => !done[a.id]).length;
        box.innerHTML = (typeof pushOn === 'function' && !pushOn() && shown.length && !$id('btnPush')?.classList.contains('hidden')
            ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-gray-700 flex items-center gap-2"><span class="flex-1">เปิดแจ้งเตือนไว้ มือถือจะเตือนเมื่อมีคำถามใหม่</span><button type="button" data-push class="px-3 py-2 rounded-lg bg-amber-500 text-white font-bold shrink-0">เปิดแจ้งเตือน</button></div>` : '')
            + (shown.length ? shown.map(qHtml).join('') : '<p class="text-sm text-gray-500 text-center py-6">ไม่มีคำถามรอตอบ</p>');
        const t = Swal.getTitle && Swal.getTitle(); if (t) t.textContent = left ? 'คำถามรอตอบ ' + left + ' ข้อ' : 'ตอบครบแล้ว';
        if (focusId) { const el = box.querySelector(`[data-q="${focusId}"]`); focusId = ''; if (el) el.scrollIntoView({ block: 'start' }); }
    }
    function onTap(e) {
        const push = e.target.closest('[data-push]'); if (push) { Swal.close(); togglePush(); return; }
        const box = e.target.closest('[data-q]'); if (!box || busy) return;
        const a = shown.find(x => x.id === box.getAttribute('data-q')); if (!a) return;
        const p = e.target.closest('[data-pick]');
        if (p) { const i = +p.getAttribute('data-pick'); picked[a.id] = picked[a.id] === i ? undefined : i; if (a.topic !== 'อื่นๆ') typed[a.id] = ''; draw(); return; }
        if (e.target.closest('[data-send]')) submit(a);
    }
    function onType(e) {
        const box = e.target.closest('[data-q]'); if (!box || !e.target.matches('[data-text]')) return;
        const a = shown.find(x => x.id === box.getAttribute('data-q')); if (!a) return;
        typed[a.id] = e.target.value;
        box.querySelector('[data-send]').disabled = !answerOf(a) || !!busy;   // ไม่วาดใหม่ระหว่างพิมพ์ (คีย์บอร์ดจะหุบ)
    }
    async function submit(a) {
        const text = answerOf(a); if (!text || busy) return;
        busy = a.id; draw();
        let err = '';
        try {
            const j = await api({ wl: 'ask_answer', id: a.id, text: text });
            if (j.ok) { done[a.id] = j.ack || 'บันทึกคำตอบแล้ว'; forget(a.id); }
            else if (j.gone) { done[a.id] = j.error; forget(a.id); }
            else err = j.authFail ? 'ต้องเข้าสู่ระบบใหม่ ปิดแล้วเปิดแอปอีกครั้ง' : (j.error || 'บันทึกไม่สำเร็จ');
        } catch (e) { err = 'เชื่อมต่อไม่ได้ คำตอบยังไม่ถูกบันทึก ลองกดส่งอีกครั้ง'; }
        busy = ''; draw();
        if (err) { const el = document.querySelector(`#askBox [data-q="${a.id}"] [data-err]`); if (el) { el.textContent = err; el.classList.remove('hidden'); } }
    }
    /** ตอบแล้ว → เอาออกจากกระดิ่ง/การ์ด และจากข้อมูลที่เก็บไว้ในเครื่อง */
    function forget(id) {
        appState.askNotices = items().filter(x => x.id !== id);
        try { const j = JSON.parse(localStorage.getItem(ME_KEY()) || 'null'); if (j && j.askNotices) { j.askNotices = j.askNotices.filter(x => x.id !== id); localStorage.setItem(ME_KEY(), JSON.stringify(j)); } } catch (e) { }
        window.updateNotifBadge();
    }
    async function refresh() {
        try {
            const j = await api({ wl: 'ask_list' }); if (!j.ok) return false;
            appState.askNotices = j.items || []; window.updateNotifBadge();
            const fresh = items(), keep = shown.filter(a => done[a.id] || a.id === busy || picked[a.id] !== undefined || typed[a.id]);   // กำลังตอบอยู่ → ไม่เอาออกจากจอ
            shown = fresh.concat(keep.filter(a => !fresh.some(f => f.id === a.id)));
            if (!(document.activeElement && document.activeElement.matches && document.activeElement.matches('#askBox textarea'))) draw();
            return true;
        } catch (e) { return false; }
    }
    function open(id) {
        Object.keys(done).forEach(k => delete done[k]);
        shown = items(); focusId = /^Q[A-Z0-9]+$/.test(id || '') ? id : '';
        Swal.fire({ title: 'คำถามจากระบบ PBD', html: '<div id="askBox" class="text-left space-y-3 max-h-[65vh] overflow-y-auto"></div>', showConfirmButton: false, showCloseButton: true,
            didOpen: () => { const b = $id('askBox'); b.addEventListener('click', onTap); b.addEventListener('input', onType); draw(); refresh(); } });
    }

    // ---------- เปิดจากแจ้งเตือนมือถือ (?ask=1) — รอให้เข้าสู่ระบบเสร็จก่อน ----------
    if (new URLSearchParams(location.search).get('ask')) {
        try { history.replaceState(null, '', location.pathname); } catch (e) { }
        let n = 0; const iv = setInterval(() => {
            const lock = $id('lockScreen'), ok = appState.loaded && appState.empId && appState.empId !== '–' && (DEVICE.mode || idToken || accessToken) && !(lock && !lock.classList.contains('hidden')) && !Swal.isVisible();
            if (ok) { clearInterval(iv); open(); } else if (++n > 240) clearInterval(iv);
        }, 500);
    }
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-askopen]'); if (b) open(b.getAttribute('data-askopen')); });
    window.PBDASK = { open: open };
    if (appState.loaded) window.updateNotifBadge();
})();
