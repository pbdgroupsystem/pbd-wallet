/* PBD Wallet — เมนูเพิ่มเติม (30 พ.ย. 2569)
 * คาดการณ์ค่าคอม · งาน/มอบหมาย · จัดการกิจกรรม (แท็บ Events) · ประกาศย้อนหลัง · PBD Stock · ตรวจสแกนหน้า
 * สิทธิ์ผู้ใช้ PBD Users · เมนูเร็วๆ นี้ · จุดแดงบนเมนูที่มีรายการใหม่ · เงินเดือนในการ์ดค่าคอม
 * ใช้ฟังก์ชันจาก index.html: api, esc, num, baht, $id, appState, Swal, fxToday, fxThDate, menuRights, renderMenus, fetchUserData */
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const thd = d => { try { return fxThDate(d); } catch (e) { return d || ''; } };
    const today = () => { try { return fxToday(); } catch (e) { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); } };
    const n2 = x => Math.round(x * 100) / 100;

    // ---------- แผ่นหน้าต่างกลาง (ใช้ร่วมทุกเมนู) ----------
    const sheet = document.createElement('div');
    sheet.id = 'fxSheet';
    sheet.className = 'hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm items-end sm:items-center justify-center p-0 sm:p-4';
    sheet.innerHTML = '<div class="relative bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden text-gray-900">'
        + '<div class="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-gray-100 shrink-0"><div id="fxSheetIcon" class="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0"></div>'
        + '<div class="min-w-0 flex-1"><h2 id="fxSheetTitle" class="text-base font-bold leading-tight truncate"></h2><p id="fxSheetSub" class="text-[11px] text-gray-500 truncate"></p></div>'
        + '<button type="button" onclick="fxSheetClose()" class="w-9 h-9 rounded-full text-gray-400 hover:text-gray-800 hover:bg-gray-100 shrink-0" aria-label="ปิด"><i class="fa-solid fa-xmark text-lg"></i></button></div>'
        + '<div id="fxSheetBody" class="overflow-y-auto px-5 py-4 space-y-3"></div></div>';
    sheet.addEventListener('click', e => { if (e.target === sheet) fxSheetClose(); });
    document.body.appendChild(sheet);
    function sheetOpen(title, sub, icon, html) {
        $('fxSheetTitle').textContent = title; $('fxSheetSub').textContent = sub || '';
        $('fxSheetIcon').innerHTML = '<i class="fa-solid ' + icon + '"></i>';
        $('fxSheetBody').innerHTML = html || '<p class="text-center text-gray-400 py-8"><i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลด…</p>';
        sheet.classList.remove('hidden'); sheet.classList.add('flex'); $('fxSheetBody').scrollTop = 0;
    }
    function body(html) { $('fxSheetBody').innerHTML = html; }
    window.fxSheetClose = () => { sheet.classList.add('hidden'); sheet.classList.remove('flex'); };
    const errBox = m => '<div class="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">' + esc(m) + '</div>';
    async function call(q) { const d = await api(q); if (!d || !d.ok) throw new Error((d && (d.error || d.message)) || 'เชื่อมต่อระบบไม่ได้'); return d; }

    // ---------- จุดแดงบนเมนู: จำว่าเห็นข้อมูลชุดไหนแล้ว ----------
    const SEEN_KEY = 'pbdMenuSeen';
    const seenAll = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch (e) { return {}; } };
    window.menuSeenGet = id => seenAll()[id];
    window.menuSeen = id => {
        try {
            const m = (typeof QUICK_MENU !== 'undefined' ? QUICK_MENU : []).find(x => x.id === id); if (!m || !m.sig) return;
            const s = seenAll(); s[id] = String(m.sig(menuRights()) || ''); localStorage.setItem(SEEN_KEY, JSON.stringify(s));
            setTimeout(() => { try { renderMenus(); } catch (e) { } }, 50);
        } catch (e) { }
    };

    // ---------- เมนูลิงก์ภายนอก ----------
    const STOCK_URL = 'https://liff.line.me/2012225566-F4pRX5QY';   // PBD Stock (LIFF) — เปิดลิงก์ exec ตรงใน LINE แล้วเจอ "ไม่พบเพจ" กรณีล็อกอิน Google หลายบัญชี
    function openExt(url) {
        try { if (typeof liff !== 'undefined' && liff.isInClient && liff.isInClient()) { liff.openWindow({ url: url, external: false }); return; } } catch (e) { }
        location.href = url;
    }
    window.openStock = () => openExt(STOCK_URL);
    window.openFsr = () => { if (!appState.fsrUrl) return Swal.fire('ไม่มีสิทธิ์ตรวจ', 'เมนูนี้สำหรับผู้ดูแลระบบและแอดมินสาขาในระบบสแกนหน้า', 'info'); openExt(appState.fsrUrl); };
    window.soonMenu = (name, what) => Swal.fire({ icon: 'info', title: name + ' — เร็วๆ นี้', text: what + ' · กำลังพัฒนา จะแจ้งให้ทราบเมื่อเปิดใช้งาน', confirmButtonColor: '#6b7280', confirmButtonText: 'รับทราบ' });

    // ---------- เงินเดือนในการ์ดค่าคอม ----------
    window.renderCommSalary = () => {
        const box = $('commSalary'); if (!box) return;
        const sal = Number(appState.salary || 0), comm = Number(appState.commission || 0), bonus = Number(appState.cashBonus || 0);
        box.innerHTML = sal
            ? '<div class="grid grid-cols-3 gap-2 text-center">'
                + '<div class="rounded-xl border border-gray-200 py-2" style="background:rgba(148,163,184,.12)"><p class="text-[10px] text-gray-500">เงินเดือน</p><p class="font-extrabold">฿' + num(sal) + '</p></div>'
                + '<div class="rounded-xl border border-gray-200 py-2" style="background:rgba(148,163,184,.12)"><p class="text-[10px] text-gray-500">ค่าคอม' + (bonus ? ' + โบนัส' : '') + '</p><p class="font-extrabold text-emerald-600">฿' + num(comm + bonus) + '</p></div>'
                + '<div class="rounded-xl border border-red-300 py-2" style="background:rgba(239,68,68,.14)"><p class="text-[10px] text-gray-500">รวมก่อนหัก</p><p class="font-extrabold text-red-500">฿' + num(sal + comm + bonus) + '</p></div></div>'
            : '<button type="button" onclick="switchTab(\'wallet\')" class="w-full text-left text-gray-500"><i class="fa-solid fa-sack-dollar text-emerald-600"></i> ยังไม่ได้กรอกเงินเดือน — <span class="font-bold text-emerald-700 underline">กรอกที่หน้าบัญชี</span> เพื่อดูรายได้รวม</button>';
    };

    // ======================= คาดการณ์ค่าคอม =======================
    const CC = { vals: {} };
    function ccGroups() {
        const rates = appState.commRates || [], g = {};
        rates.filter(r => !r.perUnit).forEach(r => (g[r.type] = g[r.type] || []).push(r));
        Object.keys(g).forEach(k => g[k].sort((a, b) => a.lo - b.lo));
        return g;
    }
    function ccLabel(type) {
        if (/ขายเอง/.test(type)) return { name: 'พ้อยขายเอง', unit: 'พ้อย' };
        if (/^ลูกทีม/.test(type)) return { name: 'พ้อยรวม' + type, unit: 'พ้อย' };
        if (/ทีม/.test(type)) return { name: 'ยอดทีม', unit: 'ตัว' };
        if (/สาขา/.test(type)) return { name: 'ยอดสาขา', unit: 'ตัว' };
        return { name: type, unit: '' };
    }
    function ccMainType(types) { return ['ยอดสาขา', 'ยอดทีม', 'ขายเอง'].find(t => types.indexOf(t) >= 0) || types[0]; }
    window.openCommCalc = () => {
        const g = ccGroups(), types = Object.keys(g);
        if (!types.length) return Swal.fire('ยังไม่มีตารางเรท', 'ไม่พบเรทค่าคอมของตำแหน่ง ' + (appState.position || '-') + ' ในแท็บ Point_Commission_Rates', 'info');
        const cur = {}; (appState.commissionLines || []).forEach(l => { if (l.tier !== 'ต่อตัว') cur[l.type] = l.base; });
        const main = ccMainType(types), order = [main].concat(types.filter(t => t !== main));
        CC.vals = {}; order.forEach(t => { CC.vals[t] = cur[t] !== undefined ? cur[t] : 0; });
        const inputs = order.map(t => { const L = ccLabel(t), isMain = t === main;
            return '<label class="block ' + (isMain ? '' : 'opacity-90') + '"><span class="text-xs font-bold text-gray-700">' + esc(L.name) + (isMain ? ' <span class="text-red-600">(หลัก)</span>' : '') + '</span>'
                + '<div class="flex items-center gap-2 mt-1"><input data-cc="' + esc(t) + '" type="number" inputmode="decimal" min="0" step="0.5" value="' + esc(String(CC.vals[t])) + '" class="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-gray-300 text-lg font-extrabold text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-red-500">'
                + '<span class="text-sm text-gray-500 w-10">' + L.unit + '</span></div>'
                + '<p class="text-[10px] text-gray-400 mt-0.5">ตอนนี้: ' + num(cur[t] || 0) + ' ' + L.unit + '</p></label>'; }).join('');
        sheetOpen('คาดการณ์ค่าคอม', 'ตำแหน่ง ' + (appState.position || '-') + (appState.period ? ' · พีเรียด ' + appState.period.label : ''), 'fa-calculator',
            '<p class="text-xs text-gray-600">ใส่พ้อย/ยอดที่ตั้งเป้าไว้ แล้วกด <b>คำนวณ</b> เพื่อดูว่าถ้าทำได้ถึงตรงนั้นจะได้ค่าคอมเท่าไร</p>'
            + '<div class="space-y-3">' + inputs + '</div>'
            + '<button type="button" onclick="calcComm()" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow active:scale-[.98] transition"><i class="fa-solid fa-calculator"></i> คำนวณ</button>'
            + '<div id="ccOut"></div>'
            + '<p class="text-[10px] text-gray-400">ประมาณการจากตารางเรทในระบบ (แท็บ Point_Commission_Rates) · ยังไม่รวมการหักพ้อยเครื่องคืนและรายการหัก · ค่าคอมจริงตามใบแจ้งยอด</p>');
        $('fxSheetBody').querySelectorAll('input[data-cc]').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') calcComm(); }));
        calcComm();
    };
    window.calcComm = () => {
        const g = ccGroups(), lines = [];
        $('fxSheetBody').querySelectorAll('input[data-cc]').forEach(i => { CC.vals[i.dataset.cc] = Math.max(0, Number(i.value) || 0); });
        Object.keys(CC.vals).forEach(t => {
            const rows = g[t] || [], b = CC.vals[t], c = rows.filter(r => b >= r.lo).pop() || null, nx = rows.find(r => r.lo > b) || null, L = ccLabel(t);
            lines.push({ t: t, L: L, b: b, rate: c ? c.rate : 0, range: c ? c.range : 'ยังไม่ถึงขั้นต่ำ', amt: c ? n2(b * c.rate) : 0, next: nx ? { need: n2(nx.lo - b), rate: nx.rate } : null });
        });
        const per = (appState.commissionLines || []).filter(l => l.tier === 'ต่อตัว'), perAmt = n2(per.reduce((a, l) => a + (l.amount || 0), 0));
        const total = n2(lines.reduce((a, l) => a + l.amt, 0) + perAmt), sal = Number(appState.salary || 0), nowComm = Number(appState.commission || 0);
        $('ccOut').innerHTML = '<div class="rounded-2xl border border-gray-200 overflow-hidden">'
            + lines.map(l => '<div class="px-3 py-2.5 border-b border-gray-100 text-xs"><div class="flex justify-between gap-2"><span class="font-bold text-gray-800">' + esc(l.L.name) + ' ' + num(l.b) + ' ' + l.L.unit + '</span><span class="font-extrabold text-gray-900">฿' + num(l.amt) + '</span></div>'
                + '<p class="text-gray-500 mt-0.5">ขั้น ' + esc(l.range) + (l.rate ? ' · เรท ฿' + num(l.rate) + '/' + (l.L.unit || 'หน่วย') : '') + '</p>'
                + (l.next ? '<p class="text-red-600 font-semibold mt-0.5"><i class="fa-solid fa-arrow-trend-up"></i> ทำเพิ่มอีก ' + num(l.next.need) + ' ' + l.L.unit + ' → เรท ฿' + num(l.next.rate) + '</p>' : '<p class="text-emerald-600 font-semibold mt-0.5"><i class="fa-solid fa-crown"></i> ขั้นสูงสุดแล้ว</p>') + '</div>').join('')
            + (per.length ? '<div class="px-3 py-2.5 border-b border-gray-100 text-xs flex justify-between gap-2"><span class="text-gray-600">ค่าคอมต่อตัว (จากที่ขายจริงพีเรียดนี้)</span><span class="font-bold">฿' + num(perAmt) + '</span></div>' : '')
            + '<div class="px-3 py-3 bg-red-50 flex justify-between items-center"><span class="font-bold text-gray-800">ค่าคอมคาดการณ์</span><span class="text-2xl font-extrabold text-red-600">฿' + num(total) + '</span></div></div>'
            + '<div class="grid grid-cols-2 gap-2 text-center text-xs">'
            + '<div class="rounded-xl bg-gray-50 border border-gray-100 py-2"><p class="text-gray-500">ค่าคอมตอนนี้</p><p class="font-extrabold">฿' + num(nowComm) + '</p></div>'
            + '<div class="rounded-xl bg-emerald-50 border border-emerald-100 py-2"><p class="text-gray-500">เพิ่มขึ้น</p><p class="font-extrabold text-emerald-700">' + (total - nowComm >= 0 ? '+' : '') + '฿' + num(n2(total - nowComm)) + '</p></div></div>'
            + (sal ? '<div class="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs flex justify-between"><span>รวมเงินเดือน ฿' + num(sal) + '</span><b class="text-emerald-700">฿' + num(n2(total + sal)) + '</b></div>' : '');
    };

    // ======================= งาน/มอบหมาย =======================
    const TK = { d: null, tab: 'mine', kind: 'emp', picked: {}, q: '' };
    const ST_C = { 'ยังไม่เปิดอ่าน': 'bg-gray-100 text-gray-600', 'รับทราบ': 'bg-sky-100 text-sky-700', 'กำลังทำ': 'bg-amber-100 text-amber-700', 'เสร็จแล้ว': 'bg-emerald-100 text-emerald-700', 'ติดปัญหา': 'bg-red-100 text-red-700' };
    const chip = st => '<span class="inline-block shrink-0 self-start h-fit whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold ' + (ST_C[st] || 'bg-gray-100 text-gray-600') + '">' + esc(st) + '</span>';
    const dueTxt = t => t.due ? '<span class="' + (!t.closed && t.due < today() ? 'text-red-600 font-bold' : 'text-gray-500') + '"><i class="fa-regular fa-calendar"></i> ส่ง ' + thd(t.due) + '</span>' : '';
    window.openTasks = async (tab) => {
        sheetOpen('งาน/มอบหมาย', 'งานที่ได้รับ · สั่งงาน · ติดตามสถานะ', 'fa-list-check');
        if (tab) TK.tab = tab;
        try { TK.d = await call({ wl: 'tk_list' }); } catch (e) { return body(errBox(e.message)); }
        if (!TK.d.boss) TK.tab = 'mine';
        tkRender();
        // เปิดอ่านแล้ว → แจ้งผู้สั่งว่า "รับทราบ" อัตโนมัติ
        const unread = (TK.d.mine || []).filter(t => !t.closed && t.my && t.my.status === 'ยังไม่เปิดอ่าน');
        for (const t of unread) { try { await call({ wl: 'tk_status', id: t.id, status: 'รับทราบ' }); t.my.status = 'รับทราบ'; } catch (e) { } }
        if (unread.length) { tkRender(); fetchUserData(true).catch(() => { }); }
    };
    function tkTabs() {
        if (!TK.d.boss) return '';
        const b = (k, l) => '<button type="button" onclick="tkTab(\'' + k + '\')" class="flex-1 py-2 rounded-xl text-xs font-bold ' + (TK.tab === k ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600') + '">' + l + '</button>';
        return '<div class="flex gap-1.5 sticky top-0 bg-white pb-2 z-10">' + b('mine', 'งานของฉัน (' + (TK.d.mine || []).filter(t => !t.closed).length + ')') + b('new', '+ สั่งงาน') + b('sent', 'ติดตามงาน (' + (TK.d.sent || []).filter(t => !t.closed).length + ')') + '</div>';
    }
    window.tkTab = k => { TK.tab = k; tkRender(); };
    function tkRender() {
        const d = TK.d; let h = tkTabs();
        if (TK.tab === 'mine') {
            const L = d.mine || [];
            h += L.length ? L.map(t => {
                const my = t.my || {}, sts = d.statuses || [];
                return '<div class="rounded-2xl border ' + (t.closed ? 'border-gray-200 opacity-60' : my.status === 'เสร็จแล้ว' ? 'border-emerald-200' : 'border-red-200') + ' p-3">'
                    + '<div class="flex justify-between gap-2"><p class="font-bold text-sm">' + esc(t.title) + '</p>' + chip(t.closed ? 'ปิดแล้ว' : my.status || 'ยังไม่เปิดอ่าน') + '</div>'
                    + '<p class="text-[11px] text-gray-500 mt-0.5">จาก ' + esc(t.by) + ' · ' + esc(String(t.at).slice(0, 16)) + (t.kind === 'branch' ? ' · งานของ' + esc(my.name || 'สาขา') : '') + ' ' + dueTxt(t) + '</p>'
                    + (t.detail ? '<p class="text-xs text-gray-700 mt-2 whitespace-pre-line">' + esc(t.detail) + '</p>' : '')
                    + (my.note ? '<p class="text-[11px] text-gray-500 mt-1">หมายเหตุล่าสุด: ' + esc(my.note) + (my.by ? ' — ' + esc(my.by) : '') + '</p>' : '')
                    + (t.closed ? '' : '<div class="grid grid-cols-3 gap-1.5 mt-3">' + sts.filter(s => s !== 'รับทราบ').map(s => '<button type="button" onclick="tkSet(\'' + esc(t.id) + '\', \'' + s + '\')" class="py-2 rounded-lg text-[11px] font-bold border ' + (my.status === s ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 text-gray-700') + '">' + s + '</button>').join('') + '</div>')
                    + '</div>';
            }).join('') : '<p class="text-center text-gray-400 py-8"><i class="fa-regular fa-face-smile text-2xl"></i><br>ยังไม่มีงานที่ได้รับมอบหมาย</p>';
        } else if (TK.tab === 'new') {
            h += tkNewForm();
        } else {
            const L = d.sent || [];
            h += L.length ? L.map(t => {
                const pct = t.total ? Math.round(t.done / t.total * 100) : 0;
                return '<details class="rounded-2xl border ' + (t.closed ? 'border-gray-200 opacity-70' : 'border-gray-200') + ' p-3"><summary class="cursor-pointer list-none">'
                    + '<div class="flex justify-between gap-2"><p class="font-bold text-sm">' + esc(t.title) + '</p><span class="text-xs font-extrabold ' + (pct === 100 ? 'text-emerald-600' : 'text-gray-700') + ' shrink-0">' + t.done + '/' + t.total + '</span></div>'
                    + '<div class="h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden"><div class="h-full ' + (pct === 100 ? 'bg-emerald-500' : 'bg-red-500') + '" style="width:' + pct + '%"></div></div>'
                    + '<p class="text-[11px] text-gray-500 mt-1">' + (t.kind === 'branch' ? 'ส่งถึงสาขา' : 'ส่งถึงพนักงาน') + ' · ' + esc(String(t.at).slice(0, 16)) + ' ' + dueTxt(t) + (t.closed ? ' · <b>ปิดแล้ว</b>' : '') + '</p></summary>'
                    + (t.detail ? '<p class="text-xs text-gray-700 mt-2 whitespace-pre-line">' + esc(t.detail) + '</p>' : '')
                    + '<div class="mt-2 space-y-1">' + t.targets.map(x => '<div class="flex justify-between gap-2 text-xs p-1.5 rounded-lg bg-gray-50"><span class="min-w-0"><b>' + esc(x.name) + '</b>' + (x.note ? '<span class="block text-[10px] text-gray-500">' + esc(x.note) + '</span>' : '') + (x.at ? '<span class="block text-[10px] text-gray-400">' + esc(String(x.at).slice(0, 16)) + (x.by ? ' · ' + esc(x.by) : '') + '</span>' : '') + '</span>' + chip(x.status) + '</div>').join('') + '</div>'
                    + '<button type="button" onclick="tkClose(\'' + esc(t.id) + '\', ' + (t.closed ? 'false' : 'true') + ')" class="mt-2 text-xs font-bold ' + (t.closed ? 'text-sky-600' : 'text-gray-500') + ' underline">' + (t.closed ? 'เปิดงานอีกครั้ง' : 'ปิดงานนี้') + '</button></details>';
            }).join('') : '<p class="text-center text-gray-400 py-8">ยังไม่ได้สั่งงาน — กด "+ สั่งงาน"</p>';
        }
        body(h);
        if (TK.tab === 'new') tkPickRender();
    }
    function tkNewForm() {
        const k = TK.kind, b = (v, l, ic) => '<button type="button" onclick="tkKind(\'' + v + '\')" class="flex-1 py-2 rounded-xl text-xs font-bold border ' + (k === v ? 'bg-red-600 text-white border-red-600' : 'bg-white border-gray-200 text-gray-700') + '"><i class="fa-solid ' + ic + '"></i> ' + l + '</button>';
        return '<div class="space-y-3">'
            + '<div><p class="text-xs font-bold text-gray-700 mb-1">ส่งถึง</p><div class="flex gap-2">' + b('emp', 'เลือกพนักงาน', 'fa-user') + b('branch', 'เลือกสาขา', 'fa-store') + '</div></div>'
            + (k === 'emp' ? '<input id="tkSearch" type="search" placeholder="ค้นหาชื่อ / รหัส / สาขา" value="' + esc(TK.q) + '" oninput="tkSearch(this.value)" class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">' : '')
            + '<div id="tkPick" class="max-h-56 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100"></div>'
            + '<p id="tkPicked" class="text-[11px] text-gray-500"></p>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">หัวข้องาน</span><input id="tkTitle" maxlength="120" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900" placeholder="เช่น ส่งรูปจัดหน้าร้านก่อนเปิดบูธ"></label>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">รายละเอียด</span><textarea id="tkDetail" rows="3" maxlength="1500" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900" placeholder="สิ่งที่ต้องทำ / วิธีส่งงาน"></textarea></label>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">กำหนดส่ง (ไม่ใส่ได้)</span><input id="tkDue" type="date" min="' + today() + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>'
            + '<button id="tkSend" type="button" onclick="tkSend()" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow active:scale-[.98]"><i class="fa-solid fa-paper-plane"></i> สั่งงาน + แจ้งเตือนผู้รับ</button></div>';
    }
    window.tkKind = k => { TK.kind = k; TK.picked = {}; TK.q = ''; tkRender(); };
    window.tkSearch = q => { TK.q = q; tkPickRender(); };
    window.tkToggle = (id, on) => { if (on) TK.picked[id] = 1; else delete TK.picked[id]; tkPickedTxt(); };
    function tkPickedTxt() { const n = Object.keys(TK.picked).length; const e = $('tkPicked'); if (e) e.innerHTML = n ? 'เลือกแล้ว <b class="text-red-600">' + n + '</b> ' + (TK.kind === 'branch' ? 'สาขา' : 'คน') : 'ยังไม่ได้เลือก'; }
    function tkPickRender() {
        const box = $('tkPick'); if (!box) return;
        const row = (id, title, sub) => '<label class="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-gray-50"><input type="checkbox" class="w-4 h-4 accent-red-600" ' + (TK.picked[id] ? 'checked' : '') + ' onchange="tkToggle(\'' + esc(id) + '\', this.checked)"><span class="min-w-0"><b>' + esc(title) + '</b> <span class="text-[11px] text-gray-500">' + esc(sub) + '</span></span></label>';
        if (TK.kind === 'branch') box.innerHTML = (TK.d.branches || []).map(b => row(b.code, 'สาขา ' + b.code, b.n + ' คน')).join('') || '<p class="p-3 text-xs text-gray-400">ไม่พบสาขา</p>';
        else { const q = TK.q.trim().toLowerCase(), L = (TK.d.people || []).filter(p => !q || (p.name + ' ' + p.id + ' ' + p.branch).toLowerCase().indexOf(q) >= 0).slice(0, 150);
            box.innerHTML = L.map(p => row(p.id, p.name, 'รหัส ' + p.id + (p.branch ? ' · ' + p.branch : ''))).join('') || '<p class="p-3 text-xs text-gray-400">ไม่พบพนักงาน</p>'; }
        tkPickedTxt();
    }
    window.tkSend = async () => {
        const targets = Object.keys(TK.picked), title = ($('tkTitle').value || '').trim();
        if (!targets.length) return Swal.fire('ยังไม่ได้เลือกผู้รับ', 'เลือกพนักงานหรือสาขาอย่างน้อย 1', 'warning');
        if (!title) return Swal.fire('ใส่หัวข้องาน', '', 'warning');
        const btn = $('tkSend'); btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังส่ง…';
        try {
            const r = await call({ wl: 'tk_new', kind: TK.kind, targets: targets, title: title, detail: $('tkDetail').value, due: $('tkDue').value });
            TK.picked = {}; TK.tab = 'sent';
            Swal.fire({ icon: 'success', title: 'สั่งงานแล้ว', text: 'แจ้งเตือนถึงเครื่องผู้รับ ' + num(r.pushed || 0) + ' เครื่อง (คนที่ไม่ได้เปิดรับแจ้งเตือนจะเห็นจุดแดงที่เมนู)', confirmButtonColor: '#16a34a' });
            openTasks('sent');
        } catch (e) { Swal.fire('สั่งงานไม่สำเร็จ', e.message, 'error'); btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> สั่งงาน + แจ้งเตือนผู้รับ'; }
    };
    window.tkSet = async (id, status) => {
        let note = '';
        if (status === 'ติดปัญหา' || status === 'เสร็จแล้ว') {
            const r = await Swal.fire({ title: status, input: 'textarea', inputPlaceholder: status === 'ติดปัญหา' ? 'ติดปัญหาอะไร (จำเป็น)' : 'หมายเหตุถึงผู้สั่งงาน (ไม่ใส่ได้)', showCancelButton: true, confirmButtonText: 'ส่ง', cancelButtonText: 'ยกเลิก', confirmButtonColor: status === 'ติดปัญหา' ? '#dc2626' : '#16a34a',
                inputValidator: v => status === 'ติดปัญหา' && !String(v || '').trim() ? 'บอกปัญหาให้ผู้สั่งงานทราบ' : undefined });
            if (!r.isConfirmed) return; note = String(r.value || '').trim();
        }
        try { await call({ wl: 'tk_status', id: id, status: status, note: note }); Swal.fire({ toast: true, position: 'top', icon: 'success', title: 'อัปเดตสถานะ: ' + status, timer: 1500, showConfirmButton: false }); fetchUserData(true).catch(() => { }); openTasks('mine'); }
        catch (e) { Swal.fire('ไม่สำเร็จ', e.message, 'error'); }
    };
    window.tkClose = async (id, close) => {
        try { await call({ wl: close ? 'tk_close' : 'tk_open', id: id }); openTasks('sent'); } catch (e) { Swal.fire('ไม่สำเร็จ', e.message, 'error'); }
    };

    // ======================= จัดการกิจกรรม (แท็บ Events) =======================
    const EV = { list: [], today: '' };
    window.openEventAdmin = async () => {
        sheetOpen('จัดการกิจกรรม', 'เพิ่ม / แก้ไข / ปิดกิจกรรม (แท็บ Events)', 'fa-calendar-plus');
        try { const d = await call({ wl: 'ev_list' }); EV.list = d.events || []; EV.today = d.today; } catch (e) { return body(errBox(e.message)); }
        window.EV_BY_ID = {}; EV.list.forEach(e => { window.EV_BY_ID[e.id] = { title: e.title, date: e.date, time: e.time, target: e.target, closed: e.closed }; });
        evRender();
    };
    function evRender() {
        body('<div class="grid grid-cols-2 gap-2"><button type="button" onclick="evEdit()" class="py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow"><i class="fa-solid fa-plus"></i> เพิ่มกิจกรรม</button>'
            + '<button type="button" onclick="openFreeQr()" class="py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow"><i class="fa-solid fa-gift"></i> QR รับคูปองฟรี</button></div>'
            + (EV.list.length ? EV.list.map((e, i) => { const past = e.date && e.date < EV.today;
                return '<div class="rounded-2xl border ' + (e.closed || past ? 'border-gray-200 opacity-70' : 'border-amber-300') + ' p-3"><div class="flex justify-between gap-2"><div class="min-w-0"><p class="font-bold text-sm truncate">' + esc(e.title) + '</p>'
                    + '<p class="text-[11px] text-gray-500">' + thd(e.date) + (e.time ? ' · ' + esc(e.time) : '') + (e.place ? ' · ' + esc(e.place) : '') + '</p>'
                    + '<p class="text-[11px] text-gray-500">เป้าหมาย: ' + esc(e.target || 'ทุกคน') + (e.branch ? ' · สาขา ' + esc(e.branch) : '') + '</p></div>'
                    + '<span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full h-fit ' + (e.closed ? 'bg-gray-100 text-gray-600' : past ? 'bg-gray-100 text-gray-500' : 'bg-emerald-100 text-emerald-700') + '">' + (e.closed ? 'ปิด' : past ? 'ผ่านแล้ว' : 'เปิด') + '</span></div>'
                    + '<div class="flex items-center justify-between gap-2 mt-2 text-[11px]"><span><span class="text-emerald-600 font-bold">✓ ' + e.join + '</span> · <span class="text-red-600 font-bold">✗ ' + e.decline + '</span> · <span class="text-sky-600 font-bold"><i class="fa-solid fa-qrcode"></i> ' + e.checkin + '</span></span>'
                    + '<span class="flex gap-3">' + (!e.closed && !past ? '<button type="button" onclick="evQr(' + i + ')" class="font-bold text-sky-700"><i class="fa-solid fa-qrcode"></i> QR ลงทะเบียน</button>' : '') + '<button type="button" onclick="evEdit(' + i + ')" class="font-bold text-sky-600">แก้ไข</button><button type="button" onclick="evToggle(' + i + ')" class="font-bold ' + (e.closed ? 'text-emerald-600' : 'text-gray-500') + '">' + (e.closed ? 'เปิดอีกครั้ง' : 'ปิดกิจกรรม') + '</button></span></div></div>'; }).join('')
            : '<p class="text-center text-gray-400 py-6">ยังไม่มีกิจกรรม</p>')
            + '<p class="text-[10px] text-gray-400">ตอบรับ ✓/✗ และลงทะเบียนหน้างาน (QR) ดูรายชื่อได้ที่การ์ด "กิจกรรม · ตอบรับ / ลงทะเบียน" ในแท็บจัดการ</p>');
    }
    window.evEdit = i => {
        const e = i === undefined ? { date: '', time: '', title: '', detail: '', place: '', target: 'ทุกคน', branch: '', banner: '', status: 'เปิด' } : EV.list[i];
        const f = (id, label, val, type, ph) => '<label class="block"><span class="text-xs font-bold text-gray-700">' + label + '</span><input id="ev_' + id + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>';
        const tg = ['ทุกคน', 'ฝ่ายขาย', 'พนักงานขาย', 'หัวหน้าทีม', 'ผู้จัดการ', 'ผู้ดูแลระบบ', 'ผู้บริหาร'];
        body('<button type="button" onclick="evBack()" class="text-xs font-bold text-gray-500"><i class="fa-solid fa-chevron-left"></i> กลับรายการ</button>'
            + '<h3 class="font-bold">' + (i === undefined ? 'เพิ่มกิจกรรมใหม่' : 'แก้ไข: ' + esc(e.title)) + '</h3>'
            + f('title', 'ชื่อกิจกรรม *', e.title, 'text', 'เช่น ประชุมประจำปี 2569')
            + '<div class="grid grid-cols-2 gap-2">' + f('date', 'วันที่ *', e.date, 'date') + f('time', 'เวลา', e.time, 'text', '09:00') + '</div>'
            + f('place', 'สถานที่', e.place, 'text', 'เช่น โรงแรม…')
            + '<label class="block"><span class="text-xs font-bold text-gray-700">รายละเอียด</span><textarea id="ev_detail" rows="3" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">' + esc(e.detail || '') + '</textarea></label>'
            + f('target', 'กลุ่มเป้าหมาย (คั่นด้วย ,)', e.target, 'text', 'ทุกคน')
            + '<div class="flex flex-wrap gap-1.5">' + tg.map(t => '<button type="button" onclick="evTarget(\'' + t + '\')" class="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] font-semibold text-gray-700">' + t + '</button>').join('') + '</div>'
            + f('branch', 'เฉพาะสาขา (ว่าง = ทุกสาขา · คั่นด้วย ,)', e.branch, 'text', 'เช่น NT, KK')
            + f('banner', 'ลิงก์รูปแบนเนอร์ (https://… ไม่ใส่ได้)', e.banner, 'url')
            + '<label class="flex items-center gap-2 text-sm"><input id="ev_open" type="checkbox" class="w-4 h-4 accent-red-600" ' + (e.closed ? '' : 'checked') + '> เปิดให้พนักงานเห็นและตอบรับ</label>'
            + '<button id="evSave" type="button" onclick="evSave(' + (i === undefined ? '' : i) + ')" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow"><i class="fa-solid fa-floppy-disk"></i> บันทึกกิจกรรม</button>'
            + '<p class="text-[10px] text-gray-400">กิจกรรมใหม่จะแจ้งเตือนพนักงานในกลุ่มเป้าหมายอัตโนมัติ (รอบละ 10 นาที ช่วง 07:00–22:00)</p>');
    };
    window.evBack = () => evRender();
    window.evQr = i => { const e = EV.list[i]; if (e) showEventQrById(e.id, e.qr || ''); };   // QR ลงทะเบียนหน้างาน · 21 ธ.ค. 2569

    // ======================= QR รับคูปองฟรีหน้างาน (แท็บ Free_Coupon_QR) · 22 ธ.ค. 2569 =======================
    // แอดมินสร้าง QR ผูกกับของรางวัลในแท็บ Rewards_Catalog → ตั้งไว้หน้างาน → พนักงานสแกน = ได้คูปองฟรีเข้าคูปองของฉัน (คนละ 1 ใบต่อ QR)
    const FQ = { items: [], rewards: [], today: '' };
    window.openFreeQr = async () => {
        sheetOpen('QR รับคูปองฟรี', 'สแกนหน้างาน รับคูปองเข้าคูปองของฉัน (คนละ 1 ใบ)', 'fa-gift');
        try { const d = await call({ wl: 'ev_fq_list' }); FQ.items = d.items || []; FQ.rewards = d.rewards || []; FQ.today = d.today || today(); }
        catch (e) { return body(errBox(/คำสั่งไม่ถูกต้อง/.test(e.message) ? 'ระบบหลังบ้านยังไม่อัปเดต (รอ deploy Line-log เวอร์ชันใหม่)' : e.message)); }
        fqRender();
    };
    function fqRender() {
        body('<button type="button" onclick="evBackList()" class="text-xs font-bold text-gray-500"><i class="fa-solid fa-chevron-left"></i> กลับจัดการกิจกรรม</button>'
            + '<button type="button" onclick="fqEdit()" class="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow"><i class="fa-solid fa-plus"></i> สร้าง QR รับคูปองฟรี</button>'
            + (FQ.items.length ? FQ.items.map((q, i) => { const past = q.to && q.to < FQ.today, off = q.closed || past;
                return '<div class="rounded-2xl border ' + (off ? 'border-gray-200 opacity-70' : 'border-orange-300') + ' p-3"><div class="flex justify-between gap-2"><div class="min-w-0">'
                    + '<p class="font-bold text-sm truncate"><i class="fa-solid fa-gift text-orange-500"></i> ' + esc(q.rewardName || q.rewardId) + '</p>'
                    + '<p class="text-[11px] text-gray-500">' + (q.from ? thd(q.from) : 'วันนี้') + (q.to && q.to !== q.from ? ' – ' + thd(q.to) : '') + (q.note ? ' · ' + esc(q.note) : '') + '</p>'
                    + '<p class="text-[11px] text-gray-500">รับแล้ว <b class="text-orange-600">' + num(q.claimed || 0) + '</b>' + (q.limit ? ' / ' + num(q.limit) + ' ใบ' : ' ใบ (ไม่จำกัด)') + '</p></div>'
                    + '<span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full h-fit ' + (off ? 'bg-gray-100 text-gray-500' : 'bg-emerald-100 text-emerald-700') + '">' + (q.closed ? 'ปิด' : past ? 'หมดเวลา' : 'เปิด') + '</span></div>'
                    + '<div class="flex justify-end gap-3 mt-2 text-[11px]">' + (off ? '' : '<button type="button" onclick="fqShow(' + i + ')" class="font-bold text-orange-600"><i class="fa-solid fa-qrcode"></i> เปิด QR</button>')
                    + '<button type="button" onclick="fqToggle(' + i + ')" class="font-bold ' + (q.closed ? 'text-emerald-600' : 'text-gray-500') + '">' + (q.closed ? 'เปิดอีกครั้ง' : 'ปิด QR') + '</button></div></div>'; }).join('')
            : '<p class="text-center text-gray-400 py-6">ยังไม่มี QR รับคูปองฟรี</p>')
            + '<p class="text-[10px] text-gray-400">ของรางวัลมาจากแท็บ Rewards_Catalog (ใส่ราคา 0 และสถานะ Inactive ได้ ถ้าไม่ต้องการให้แลกด้วยเหรียญ) · คูปองที่รับไปบันทึกในแท็บ My_Coupons</p>');
    }
    window.evBackList = () => openEventAdmin();
    window.fqEdit = () => {
        if (!FQ.rewards.length) return Swal.fire('ยังไม่มีของรางวัล', 'เพิ่มของรางวัลในแท็บ Rewards_Catalog ของชีต Wallet ก่อน', 'info');
        const t = FQ.today || today();
        body('<button type="button" onclick="fqBack()" class="text-xs font-bold text-gray-500"><i class="fa-solid fa-chevron-left"></i> กลับรายการ</button>'
            + '<h3 class="font-bold">สร้าง QR รับคูปองฟรี</h3>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">ของรางวัล (คูปอง) *</span><select id="fq_reward" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">'
            + FQ.rewards.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name) + (r.active ? '' : ' (ปิดแลกด้วยเหรียญ)') + '</option>').join('') + '</select></label>'
            + '<div class="grid grid-cols-2 gap-2"><label class="block"><span class="text-xs font-bold text-gray-700">สแกนได้ตั้งแต่</span><input id="fq_from" type="date" value="' + esc(t) + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">ถึง</span><input id="fq_to" type="date" value="' + esc(t) + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label></div>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">จำนวนคูปองทั้งหมด (ว่าง = ไม่จำกัด)</span><input id="fq_limit" type="number" min="1" inputmode="numeric" placeholder="เช่น 50" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">หมายเหตุ (เช่น ชื่องาน)</span><input id="fq_note" type="text" maxlength="100" placeholder="เช่น ประชุมประจำปี" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>'
            + '<button id="fqSave" type="button" onclick="fqSave()" class="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold shadow"><i class="fa-solid fa-floppy-disk"></i> สร้าง QR</button>'
            + '<p class="text-[10px] text-gray-400">พนักงาน 1 คนรับได้ 1 ใบต่อ QR · สแกนด้วยกล้องมือถือ / LINE / ปุ่มสแกนใน Wallet ได้</p>');
    };
    window.fqBack = () => fqRender();
    window.fqSave = async () => {
        const v = id => ($('fq_' + id).value || '').trim(), q = { wl: 'ev_fq_save', rewardId: v('reward'), from: v('from'), to: v('to'), limit: v('limit'), note: v('note') };
        if (q.from && q.to && q.to < q.from) return Swal.fire('วันที่ไม่ถูกต้อง', 'วันสิ้นสุดต้องไม่ก่อนวันเริ่ม', 'warning');
        const b = $('fqSave'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        try { const d = await call(q); await openFreeQr(); const i = FQ.items.findIndex(x => x.id === d.id); if (i >= 0) fqShow(i); }
        catch (err) { Swal.fire('สร้างไม่สำเร็จ', err.message, 'error'); b.disabled = false; b.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> สร้าง QR'; }
    };
    window.fqToggle = async i => {
        const q = FQ.items[i]; if (!q) return;
        const r = await Swal.fire({ icon: 'question', title: (q.closed ? 'เปิด' : 'ปิด') + ' QR นี้?', text: q.rewardName, showCancelButton: true, confirmButtonText: q.closed ? 'เปิด' : 'ปิด', cancelButtonText: 'ยกเลิก', confirmButtonColor: '#dc2626' });
        if (!r.isConfirmed) return;
        try { await call({ wl: 'ev_fq_save', id: q.id, status: q.closed ? 'เปิด' : 'ปิด' }); openFreeQr(); } catch (err) { Swal.fire('ไม่สำเร็จ', err.message, 'error'); }
    };
    window.fqShow = i => {
        const q = FQ.items[i]; if (!q || !q.qr) return;
        const link = fcLink(q.qr);
        Swal.fire({ title: 'สแกนรับคูปองฟรี', width: 440, confirmButtonText: 'ปิด', confirmButtonColor: '#6b7280', showDenyButton: true, denyButtonText: '<i class="fa-solid fa-download"></i> บันทึกรูป QR', denyButtonColor: '#F26A21',
            html: '<p class="font-bold text-gray-900">' + esc(q.rewardName) + '</p><p class="text-xs text-gray-500">' + (q.note ? esc(q.note) + ' · ' : '') + (q.from ? thd(q.from) : '') + (q.to && q.to !== q.from ? ' – ' + thd(q.to) : '') + '</p>'
                + '<div class="mx-auto my-3 w-72 max-w-full bg-white p-2 rounded-2xl border border-gray-200">' + qrSvg(link) + '</div>'
                + '<p class="text-sm text-gray-700">สแกนด้วย<b>กล้องมือถือ</b> หรือ <b>LINE</b> · หรือเปิด <b>PBD Wallet</b> → กด <b>สแกน QR</b></p>'
                + '<p class="text-[11px] text-gray-400 mt-1">คนละ 1 ใบ · คูปองเข้า "คูปองของฉัน" ทันที</p>',
            preDeny: () => { fqDownload(q, link); return false; } }).then(() => fqRender());
    };
    function fqDownload(q, link) {
        try {
            const qq = qrcode(0, 'M'); qq.addData(link); qq.make();
            const n = qq.getModuleCount(), cell = 14, pad = 60, W = n * cell + pad * 2, H = W + 150, c = document.createElement('canvas'); c.width = W; c.height = H;
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111';
            for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qq.isDark(r, k)) g.fillRect(pad + k * cell, 110 + r * cell, cell, cell);
            g.textAlign = 'center'; g.font = 'bold 34px sans-serif'; g.fillText(('รับฟรี ' + String(q.rewardName)).slice(0, 40), W / 2, 58); g.font = '24px sans-serif'; g.fillStyle = '#555'; g.fillText('สแกนด้วยกล้องมือถือ / LINE / PBD Wallet เพื่อรับคูปอง', W / 2, H - 28);
            const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'QR-คูปองฟรี-' + String(q.id) + '.png'; document.body.appendChild(a); a.click(); a.remove();
        } catch (err) { Swal.showValidationMessage('บันทึกรูปไม่ได้ — แคปหน้าจอแทน'); }
    }
    window.evTarget = t => { const el = $('ev_target'); if (t === 'ทุกคน') { el.value = 'ทุกคน'; return; } const a = el.value.split(',').map(x => x.trim()).filter(x => x && x !== 'ทุกคน'); if (a.indexOf(t) < 0) a.push(t); el.value = a.join(', '); };
    window.evSave = async i => {
        const e = i === undefined || i === '' ? null : EV.list[i], v = id => ($('ev_' + id).value || '').trim();
        const q = { wl: 'ev_save', id: e ? e.id : '', title: v('title'), date: v('date'), time: v('time'), place: v('place'), detail: $('ev_detail').value, target: v('target'), branch: v('branch'), banner: v('banner'), status: $('ev_open').checked ? 'เปิด' : 'ปิด' };
        if (!q.title || !q.date) return Swal.fire('ข้อมูลไม่ครบ', 'ใส่ชื่อกิจกรรมและวันที่', 'warning');
        const b = $('evSave'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        try { await call(q); Swal.fire({ toast: true, position: 'top', icon: 'success', title: 'บันทึกกิจกรรมแล้ว', timer: 1500, showConfirmButton: false }); fetchUserData(true).catch(() => { }); openEventAdmin(); }
        catch (err) { Swal.fire('บันทึกไม่สำเร็จ', err.message, 'error'); b.disabled = false; b.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> บันทึกกิจกรรม'; }
    };
    window.evToggle = async i => {
        const e = EV.list[i]; if (!e) return;
        const r = await Swal.fire({ icon: 'question', title: (e.closed ? 'เปิด' : 'ปิด') + 'กิจกรรมนี้?', text: e.title, showCancelButton: true, confirmButtonText: e.closed ? 'เปิด' : 'ปิด', cancelButtonText: 'ยกเลิก', confirmButtonColor: '#dc2626' });
        if (!r.isConfirmed) return;
        try { await call({ wl: 'ev_save', id: e.id, title: e.title, date: e.date, time: e.time, place: e.place, detail: e.detail, target: e.target, branch: e.branch, banner: e.banner, status: e.closed ? 'เปิด' : 'ปิด' }); fetchUserData(true).catch(() => { }); openEventAdmin(); }
        catch (err) { Swal.fire('ไม่สำเร็จ', err.message, 'error'); }
    };

    // ======================= ประกาศย้อนหลัง =======================
    window.openNewsArchive = async () => {
        sheetOpen('ประกาศ', 'ข่าวประชาสัมพันธ์ทั้งหมด รวมย้อนหลัง', 'fa-bullhorn');
        let items = [];
        try { const j = await (await fetch('news.json?d=' + today() + '-' + new Date().getHours(), { cache: 'no-cache' })).json(); items = j.items || []; } catch (e) { items = (typeof NEWS_ITEMS !== 'undefined' ? NEWS_ITEMS : []); }
        items = (appState.news || []).concat(items);   // + ประกาศที่แอดมินลงจาก Wallet
        const d = today(), C = { important: 'border-red-200', good: 'border-emerald-200', info: 'border-sky-200' };
        const L = items.filter(n => n && n.id && n.title && (!n.from || n.from <= d)).sort((a, b) => String(b.from || '').localeCompare(String(a.from || '')));
        body(L.length ? L.map(n => { const exp = n.to && n.to < d;
            return '<div class="rounded-2xl border ' + (C[n.level] || C.info) + ' p-3 ' + (exp ? 'opacity-60' : '') + '"><div class="flex items-start gap-3"><div class="text-2xl leading-none">' + esc(n.icon || '📢') + '</div><div class="min-w-0 flex-1">'
                + '<div class="flex justify-between gap-2"><p class="font-bold text-sm">' + esc(n.title) + '</p>' + (exp ? '<span class="text-[10px] font-bold text-gray-500 shrink-0">หมดอายุ</span>' : '<span class="text-[10px] font-bold text-emerald-600 shrink-0">ล่าสุด</span>') + '</div>'
                + (n.body ? '<p class="text-xs text-gray-600 mt-1 whitespace-pre-line">' + esc(n.body) + '</p>' : '')
                + '<p class="text-[10px] text-gray-400 mt-1">' + (n.from ? thd(n.from) : '') + (n.to ? ' – ' + thd(n.to) : '') + '</p>'
                + (n.img && /^https:\/\//.test(n.img) ? '<img src="' + esc(n.img) + '" alt="" loading="lazy" class="mt-2 w-full rounded-xl object-cover max-h-56" onerror="this.remove()">' : '')
                + (/^https:\/\//.test(n.link || '') ? '<a href="' + esc(n.link) + '" target="_blank" rel="noopener" class="mt-2 inline-flex items-center gap-1 text-xs font-bold text-red-600"><i class="fa-solid fa-arrow-up-right-from-square"></i> ' + esc(n.linkText || 'อ่านเพิ่มเติม') + '</a>' : '')
                + '</div></div></div>'; }).join('')
            : '<p class="text-center text-gray-400 py-8"><i class="fa-solid fa-bullhorn text-2xl"></i><br>ยังไม่มีประกาศ</p>');
    };

    // ======================= ผู้เข้าร่วมกิจกรรม (ลงทะเบียนด้วยการสแกน QR หน้างานเท่านั้น) =======================
    const AT = { events: [], cur: null, q: '' };
    window.openAttendees = async () => {
        sheetOpen('ผู้เข้าร่วมกิจกรรม', 'นับเฉพาะผู้ที่สแกน QR ลงทะเบียนหน้างาน', 'fa-user-check');
        let today = '';
        try { const d = await call({ wl: 'ev_list' }); AT.events = d.events || []; today = d.today; }
        catch (e) { AT.events = (appState.eventsAdmin || []).map(x => ({ id: x.id, date: x.date, time: x.time, title: x.title, checkin: (x.checkins || []).length })); today = (typeof fxToday === 'function' ? fxToday() : ''); }
        if (!AT.events.length) return body('<p class="text-center text-gray-400 py-8">ยังไม่มีกิจกรรม</p>');
        // เลือกอัตโนมัติ: งานวันนี้ → งานล่าสุดที่มีคนลงทะเบียน → งานถัดไป
        const pick = AT.events.find(e => e.date === today) || AT.events.find(e => e.checkin > 0 && e.date <= today) || AT.events.slice().reverse().find(e => e.date >= today) || AT.events[0];
        body('<label class="block"><span class="text-xs font-bold text-gray-700">เลือกกิจกรรม</span><select id="atSel" onchange="atLoad(this.value)" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">'
            + AT.events.map(e => '<option value="' + esc(e.id) + '"' + (e.id === pick.id ? ' selected' : '') + '>' + esc(thd(e.date)) + ' · ' + esc(e.title) + ' (' + num(e.checkin || 0) + ' คน)</option>').join('') + '</select></label>'
            + '<div id="atBody"></div>');
        atLoad(pick.id);
    };
    window.atLoad = async id => {
        const box = $('atBody'); box.innerHTML = '<p class="text-center text-gray-400 py-6"><i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรายชื่อ…</p>';
        try { AT.cur = await call({ wl: 'ev_att', id: id }); }
        catch (e) {   // หลังบ้านยังไม่ deploy → ใช้ข้อมูลที่มีในหน้า (กิจกรรมย้อนหลัง 14 วัน)
            const x = (appState.eventsAdmin || []).find(z => z.id === id);
            if (!x) { box.innerHTML = errBox('ยังโหลดรายชื่อของกิจกรรมนี้ไม่ได้ — ดูได้ที่แท็บ Event_Checkins ในชีต Wallet'); return; }
            AT.cur = { id: x.id, title: x.title, date: x.date, time: x.time, checkins: x.checkins || [], joinNoShow: (x.responses || []).filter(r => r.answer === 'เข้าร่วม' && !(x.checkins || []).some(c => String(c.empId).replace(/^0+/, '') === String(r.empId).replace(/^0+/, ''))), joinCount: x.join };
        }
        AT.q = ''; atRender();
    };
    window.atSearch = q => { AT.q = q; atRender(true); };
    function atRender(listOnly) {
        const d = AT.cur, q = AT.q.trim().toLowerCase(), ck = d.checkins || [];
        const L = ck.map((c, i) => Object.assign({ no: i + 1 }, c)).filter(c => !q || [c.name, c.empId, c.branch, c.position].join(' ').toLowerCase().indexOf(q) >= 0);
        const brs = {}; ck.forEach(c => { const b = c.branch || '-'; brs[b] = (brs[b] || 0) + 1; });
        const list = (L.length ? L.map(c => '<div class="flex items-center gap-3 p-2.5 rounded-xl border border-gray-100 bg-gray-50"><span class="w-8 h-8 shrink-0 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center">' + c.no + '</span>'
            + '<div class="min-w-0 flex-1"><p class="text-sm font-bold truncate">' + esc(c.name) + '</p><p class="text-[11px] text-gray-500 truncate">รหัส ' + esc(String(c.empId).replace(/^'/, '')) + (c.position ? ' · ' + esc(c.position) : '') + (c.branch ? ' · ' + esc(c.branch) : '') + '</p>'
            + (c.note ? '<p class="text-[10px] font-semibold text-amber-600">' + esc(c.note) + '</p>' : '') + '</div><span class="shrink-0 text-xs font-bold text-emerald-700">' + esc(String(c.at || '').slice(11, 16)) + ' น.</span></div>').join('')
            : '<p class="text-center text-gray-400 py-6">' + (ck.length ? 'ไม่พบชื่อที่ค้นหา' : 'ยังไม่มีผู้สแกนลงทะเบียน') + '</p>');
        if (listOnly) { $('atList').innerHTML = list; return; }
        const ns = d.joinNoShow || [];
        $('atBody').innerHTML = '<div class="grid grid-cols-3 gap-2 text-center mt-3">'
            + '<div class="rounded-xl bg-emerald-50 border border-emerald-200 py-2"><p class="text-2xl font-extrabold text-emerald-700">' + num(ck.length) + '</p><p class="text-[10px] text-gray-600">ลงทะเบียน (สแกน QR)</p></div>'
            + '<div class="rounded-xl bg-gray-50 border border-gray-200 py-2"><p class="text-2xl font-extrabold text-gray-800">' + num(d.joinCount || 0) + '</p><p class="text-[10px] text-gray-600">ตอบรับเข้าร่วม</p></div>'
            + '<div class="rounded-xl bg-amber-50 border border-amber-200 py-2"><p class="text-2xl font-extrabold text-amber-700">' + num(ns.length) + '</p><p class="text-[10px] text-gray-600">ตอบรับแต่ยังไม่มา</p></div></div>'
            + (Object.keys(brs).length > 1 ? '<div class="flex flex-wrap gap-1.5 mt-2">' + Object.keys(brs).sort().map(b => '<span class="px-2 py-0.5 rounded-full bg-gray-100 text-[11px] font-semibold text-gray-700">' + esc(b) + ' ' + brs[b] + '</span>').join('') + '</div>' : '')
            + '<div class="flex gap-2 mt-3"><input type="search" placeholder="ค้นหาชื่อ / รหัส / สาขา" oninput="atSearch(this.value)" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">'
            + '<button type="button" onclick="atLoad(\'' + esc(d.id) + '\')" class="px-3 rounded-xl border border-gray-300 text-gray-600" aria-label="โหลดใหม่"><i class="fa-solid fa-rotate"></i></button>'
            + '<button type="button" onclick="atCsv()" class="px-3 rounded-xl border border-gray-300 text-gray-600 text-xs font-bold" aria-label="ดาวน์โหลด CSV"><i class="fa-solid fa-file-arrow-down"></i> CSV</button></div>'
            + '<div id="atList" class="space-y-1.5 mt-2">' + list + '</div>'
            + (ns.length ? '<details class="mt-3 rounded-xl border border-amber-200 p-2.5"><summary class="text-xs font-bold text-amber-700 cursor-pointer">ตอบรับเข้าร่วมแต่ยังไม่สแกนลงทะเบียน (' + ns.length + ')</summary><div class="mt-2 space-y-1">'
                + ns.map(r => '<p class="text-xs text-gray-700">' + esc(r.name) + ' <span class="text-gray-400">' + esc(r.branch || '') + '</span></p>').join('') + '</div></details>' : '')
            + '<p class="text-[10px] text-gray-400 mt-2">การกด "เข้าร่วม" ไม่นับเป็นการลงทะเบียน · ลงทะเบียนได้เฉพาะสแกน QR หน้างานในวันงาน · ข้อมูลทั้งหมดอยู่ที่แท็บ Event_Checkins</p>';
    }
    window.atCsv = () => {
        const d = AT.cur; if (!d) return;
        const rows = [['ลำดับ', 'เวลาลงทะเบียน', 'รหัส', 'ชื่อ', 'ตำแหน่ง', 'สาขา', 'หมายเหตุ']].concat((d.checkins || []).map((c, i) => [i + 1, c.at, String(c.empId).replace(/^'/, ''), c.name, c.position, c.branch, c.note || '']));
        const csv = '﻿' + rows.map(r => r.map(x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
        try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'ผู้เข้าร่วม-' + d.id + '.csv'; document.body.appendChild(a); a.click(); a.remove(); }
        catch (e) { Swal.fire('ดาวน์โหลดไม่ได้ในแอปนี้', 'เปิดแท็บ Event_Checkins ในชีต Wallet แทน', 'info'); }
    };

    // ======================= ประชาสัมพันธ์ (แอดมินลงข่าว) =======================
    const NW = { list: [], today: '' };
    const NW_LV = { important: ['สำคัญ', 'bg-red-100 text-red-700'], info: ['ทั่วไป', 'bg-sky-100 text-sky-700'], good: ['ข่าวดี', 'bg-emerald-100 text-emerald-700'] };
    const NW_FOR = { all: 'ทุกคน', sales: 'ฝ่ายขาย', staff: 'พนักงานทั่วไป', mgmt: 'ผู้บริหาร/แอดมิน' };
    window.openNewsAdmin = async () => {
        sheetOpen('ประชาสัมพันธ์', 'ลงข่าวแจ้งพนักงาน — ขึ้นการ์ดหน้าหลัก + เมนูประกาศ', 'fa-newspaper');
        try { const d = await call({ wl: 'nw_list' }); NW.list = d.items || []; NW.today = d.today; } catch (e) { return body(errBox(e.message)); }
        nwRender();
    };
    function nwRender() {
        body('<button type="button" onclick="nwEdit()" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow"><i class="fa-solid fa-plus"></i> ลงประกาศใหม่</button>'
            + (NW.list.length ? NW.list.map((n, i) => { const live = (!n.from || n.from <= NW.today) && (!n.to || NW.today <= n.to), lv = NW_LV[n.level] || NW_LV.info;
                return '<div class="rounded-2xl border ' + (live ? 'border-gray-200' : 'border-gray-200 opacity-60') + ' p-3"><div class="flex justify-between gap-2"><div class="min-w-0 flex gap-2"><span class="text-xl leading-none">' + esc(n.icon || '📢') + '</span><div class="min-w-0"><p class="font-bold text-sm">' + esc(n.title) + (n.pin ? ' <i class="fa-solid fa-thumbtack text-red-500 text-[10px]"></i>' : '') + '</p>'
                    + '<p class="text-[11px] text-gray-500">' + (n.from ? thd(n.from) : '') + (n.to ? ' – ' + thd(n.to) : ' · ไม่มีวันหมด') + ' · ' + (NW_FOR[n.for] || 'ทุกคน') + (n.branches && n.branches.length ? ' · สาขา ' + esc(n.branches.join(', ')) : '') + '</p>'
                    + '<p class="text-[10px] text-gray-400">โดย ' + esc(n.by || '-') + ' · ' + esc(String(n.at || '').slice(0, 16)) + '</p></div></div>'
                    + '<span class="shrink-0 h-fit text-[10px] font-bold px-2 py-0.5 rounded-full ' + (live ? lv[1] : 'bg-gray-100 text-gray-500') + '">' + (live ? lv[0] : n.from > NW.today ? 'ตั้งเวลาไว้' : 'หมดอายุ') + '</span></div>'
                    + '<div class="flex justify-end gap-4 mt-2 text-[11px] font-bold"><button type="button" onclick="nwEdit(' + i + ')" class="text-sky-600">แก้ไข</button><button type="button" onclick="nwDel(' + i + ')" class="text-red-600">ลบ</button></div></div>'; }).join('')
            : '<p class="text-center text-gray-400 py-6">ยังไม่มีประกาศที่ลงจาก Wallet</p>')
            + '<p class="text-[10px] text-gray-400">ประกาศแสดงบนหน้าหลักตามช่วงวันที่ · พนักงานกดปิดได้ (ยกเว้นปักหมุด) · ดูย้อนหลังได้ที่เมนู "ประกาศ" · เก็บที่แท็บ News ในชีต Wallet</p>');
    }
    window.nwEdit = i => {
        const n = i === undefined ? { title: '', body: '', icon: '📢', level: 'info', from: NW.today, to: '', for: 'all', branches: [], link: '', linkText: '', img: '', pin: false } : NW.list[i];
        const f = (id, label, val, type, ph) => '<label class="block"><span class="text-xs font-bold text-gray-700">' + label + '</span><input id="nw_' + id + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"></label>';
        const chips = (name, opts, cur) => '<div class="flex flex-wrap gap-1.5" data-g="' + name + '">' + Object.keys(opts).map(k => '<button type="button" data-v="' + k + '" onclick="nwPick(\'' + name + '\', \'' + k + '\')" class="px-3 py-1.5 rounded-full text-xs font-bold border ' + (k === cur ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-200') + '">' + opts[k] + '</button>').join('') + '</div>';
        NW.edit = { level: n.level || 'info', for: n.for || 'all' };
        body('<button type="button" onclick="nwBack()" class="text-xs font-bold text-gray-500"><i class="fa-solid fa-chevron-left"></i> กลับรายการ</button>'
            + '<h3 class="font-bold">' + (i === undefined ? 'ลงประกาศใหม่' : 'แก้ไขประกาศ') + '</h3>'
            + '<div class="grid grid-cols-[64px_1fr] gap-2">' + f('icon', 'ไอคอน', n.icon, 'text', '📢') + f('title', 'หัวข้อ *', n.title, 'text', 'เช่น วันหยุดสิ้นปี 2569') + '</div>'
            + '<label class="block"><span class="text-xs font-bold text-gray-700">รายละเอียด</span><textarea id="nw_body" rows="4" maxlength="1500" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white text-gray-900" placeholder="ข้อความที่ต้องการแจ้ง">' + esc(n.body || '') + '</textarea></label>'
            + '<div><p class="text-xs font-bold text-gray-700 mb-1">ระดับ</p>' + chips('level', { important: '🔴 สำคัญ', info: '🔵 ทั่วไป', good: '🟢 ข่าวดี' }, NW.edit.level) + '</div>'
            + '<div class="grid grid-cols-2 gap-2">' + f('from', 'แสดงตั้งแต่', n.from, 'date') + f('to', 'ถึง (ไม่ใส่ = ไม่หมด)', n.to, 'date') + '</div>'
            + '<div><p class="text-xs font-bold text-gray-700 mb-1">ให้ใครเห็น</p>' + chips('for', NW_FOR, NW.edit.for) + '</div>'
            + f('branches', 'เฉพาะสาขา (ว่าง = ทุกสาขา · คั่นด้วย ,)', (n.branches || []).join(', '), 'text', 'เช่น NT, KK')
            + '<div class="grid grid-cols-2 gap-2">' + f('link', 'ลิงก์ (https://…)', n.link, 'url') + f('linkText', 'ข้อความปุ่ม', n.linkText, 'text', 'อ่านเพิ่มเติม') + '</div>'
            + f('img', 'ลิงก์รูป (https://… ไม่ใส่ได้)', n.img, 'url')
            + '<label class="flex items-center gap-2 text-sm"><input id="nw_pin" type="checkbox" class="w-4 h-4 accent-red-600" ' + (n.pin ? 'checked' : '') + '> ปักหมุด (พนักงานกดปิดไม่ได้)</label>'
            + '<label class="flex items-center gap-2 text-sm"><input id="nw_notify" type="checkbox" class="w-4 h-4 accent-red-600" ' + (i === undefined ? 'checked' : '') + '> แจ้งเตือนเข้ามือถือพนักงาน</label>'
            + '<button id="nwSave" type="button" onclick="nwSave(' + (i === undefined ? '' : i) + ')" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow"><i class="fa-solid fa-paper-plane"></i> เผยแพร่ประกาศ</button>');
    };
    window.nwPick = (g, v) => { NW.edit[g] = v; $('fxSheetBody').querySelectorAll('[data-g="' + g + '"] button').forEach(b => { const on = b.dataset.v === v; b.className = 'px-3 py-1.5 rounded-full text-xs font-bold border ' + (on ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-200'); }); };
    window.nwBack = () => nwRender();
    window.nwSave = async i => {
        const n = i === undefined || i === '' ? null : NW.list[i], v = id => ($('nw_' + id).value || '').trim();
        const q = { wl: 'nw_save', id: n ? n.id : '', title: v('title'), body: $('nw_body').value, icon: v('icon'), level: NW.edit.level, for: NW.edit.for, from: v('from'), to: v('to'), branches: v('branches'), link: v('link'), linkText: v('linkText'), img: v('img'), pin: $('nw_pin').checked, notify: $('nw_notify').checked };
        if (!q.title) return Swal.fire('ใส่หัวข้อประกาศ', '', 'warning');
        const b = $('nwSave'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        try { const r = await call(q); Swal.fire({ icon: 'success', title: 'เผยแพร่แล้ว', text: q.notify ? 'แจ้งเตือนเข้ามือถือ ' + num(r.pushed || 0) + ' เครื่อง' : '', timer: 1800, showConfirmButton: false }); fetchUserData(true).catch(() => { }); openNewsAdmin(); }
        catch (e) { Swal.fire('ไม่สำเร็จ', e.message, 'error'); b.disabled = false; b.innerHTML = '<i class="fa-solid fa-paper-plane"></i> เผยแพร่ประกาศ'; }
    };
    window.nwDel = async i => {
        const n = NW.list[i]; if (!n) return;
        const r = await Swal.fire({ icon: 'warning', title: 'ลบประกาศนี้?', text: n.title + ' — จะไม่แสดงในแอปอีก (ข้อมูลยังเก็บในชีต)', showCancelButton: true, confirmButtonText: 'ลบ', cancelButtonText: 'ยกเลิก', confirmButtonColor: '#dc2626' });
        if (!r.isConfirmed) return;
        try { await call({ wl: 'nw_del', id: n.id }); fetchUserData(true).catch(() => { }); openNewsAdmin(); } catch (e) { Swal.fire('ไม่สำเร็จ', e.message, 'error'); }
    };

    // ======================= สิทธิ์ผู้ใช้ PBD Users =======================
    const PU = { d: null, q: '', br: '' };
    window.openUsersAdmin = async () => {
        sheetOpen('สิทธิ์ผู้ใช้', 'PBD Users — เปิด/ปิดการเข้าถึงแต่ละระบบ', 'fa-user-lock');
        try { PU.d = await call({ wl: 'pu_list' }); } catch (e) { return body(errBox(e.message)); }
        const brs = Array.from(new Set(PU.d.users.map(u => u.branch).filter(Boolean))).sort();
        body('<div class="flex gap-2 sticky top-0 bg-white pb-2 z-10"><input type="search" placeholder="ค้นหาชื่อ / รหัส / LINE" oninput="puFilter(this.value)" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white text-gray-900">'
            + '<select onchange="puBranch(this.value)" class="px-2 py-2 rounded-xl border border-gray-300 text-sm bg-white text-gray-900"><option value="">ทุกสาขา</option>' + brs.map(b => '<option>' + esc(b) + '</option>').join('') + '</select></div>'
            + '<p id="puCount" class="text-[11px] text-gray-500"></p><div id="puList" class="space-y-2"></div>'
            + '<p class="text-[10px] text-gray-400">แก้แล้วมีผลกับทุกระบบทันที (ระบบอ่านแท็บ PBD Users ทุก 2 นาที) · กดที่ชื่อระบบเพื่อเปิด/ปิด</p>');
        puRender();
    };
    window.puFilter = q => { PU.q = q; puRender(); };
    window.puBranch = b => { PU.br = b; puRender(); };
    function puRender() {
        const q = PU.q.trim().toLowerCase(), L = PU.d.users.filter(u => (!PU.br || u.branch === PU.br) && (!q || [u.nick, u.lineName, u.empId, u.position, u.branch].join(' ').toLowerCase().indexOf(q) >= 0));
        $('puCount').textContent = 'แสดง ' + Math.min(L.length, 80) + ' จาก ' + L.length + ' คน';
        $('puList').innerHTML = L.slice(0, 80).map(u => { const idx = PU.d.users.indexOf(u), on = u.status === 'ใช้งาน';
            return '<div class="rounded-2xl border ' + (on ? 'border-gray-200' : 'border-red-200 bg-red-50/40') + ' p-3">'
                + '<div class="flex justify-between gap-2"><div class="min-w-0"><p class="font-bold text-sm truncate">' + esc(u.nick || u.lineName || '-') + ' <span class="text-[11px] font-normal text-gray-500">' + esc(u.lineName && u.lineName !== u.nick ? u.lineName : '') + '</span></p>'
                + '<p class="text-[11px] text-gray-500">' + (u.empId ? 'รหัส ' + esc(u.empId) + ' · ' : '') + esc(u.position || '-') + (u.branch ? ' · ' + esc(u.branch) : '') + (u.team ? ' · ' + esc(u.team) : '') + '</p></div>'
                + '<select onchange="puStatus(' + idx + ', this.value)" class="shrink-0 h-fit px-2 py-1 rounded-lg border text-[11px] font-bold ' + (on ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-700') + ' bg-white">' + ['ใช้งาน', 'ระงับ', 'รออนุมัติ', 'ไม่อนุมัติ'].map(s => '<option' + (s === u.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>'
                + '<div class="flex flex-wrap gap-1.5 mt-2">' + PU.d.perms.map((p, pi) => '<button type="button" onclick="puToggle(' + idx + ', ' + pi + ')" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ' + (u.perms[p] ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-400 border-gray-200 line-through') + '">' + esc(p) + '</button>').join('') + '</div></div>'; }).join('') || '<p class="text-center text-gray-400 py-6">ไม่พบผู้ใช้</p>';
    }
    async function puSave(idx, q) {
        const u = PU.d.users[idx];
        try { const r = await call(Object.assign({ wl: 'pu_set', row: u.row, sub: u.sub }, q)); Object.assign(u, r.user); puRender(); Swal.fire({ toast: true, position: 'top', icon: 'success', title: 'บันทึกแล้ว', timer: 1000, showConfirmButton: false }); }
        catch (e) { Swal.fire('บันทึกไม่สำเร็จ', e.message, 'error'); openUsersAdmin(); }
    }
    window.puToggle = (idx, pi) => { const u = PU.d.users[idx], p = PU.d.perms[pi]; u.perms[p] = !u.perms[p]; puRender(); puSave(idx, { perm: p, value: u.perms[p] }); };
    window.puStatus = async (idx, st) => {
        const u = PU.d.users[idx];
        if (st !== 'ใช้งาน') { const r = await Swal.fire({ icon: 'warning', title: 'เปลี่ยนสถานะเป็น "' + st + '"?', text: (u.nick || u.lineName) + ' จะเข้าใช้ระบบ PBD ไม่ได้', showCancelButton: true, confirmButtonText: 'ยืนยัน', cancelButtonText: 'ยกเลิก', confirmButtonColor: '#dc2626' }); if (!r.isConfirmed) return puRender(); }
        puSave(idx, { status: st });
    };
})();
