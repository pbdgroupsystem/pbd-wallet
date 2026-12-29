/* PBD Wallet — บันทึกประวัติการใช้งานในแอป (23 ธ.ค. 2569)
 * เก็บ: เปิดหน้า · เปิดเมนู · กดปุ่ม · การใช้งานใน PBD City / ห้องกิจกรรม (แชท สร้าง จองพื้นที่ จอ LED แคสจอ ฯลฯ) · เวลาที่อยู่ใน PBD City
 * วิธี: เก็บไว้ในเครื่องก่อน (localStorage) แล้วหน้า Wallet (index.html) ส่งเป็นชุดไปที่ GAS (wl: 'ui_log') ทุก 1 นาที
 *       หน้าอื่น (ขอลา, PBD City, แอดมิน) เก็บไว้ก่อน แล้วส่งเมื่อกลับมาหน้า Wallet
 * เก็บข้อความแชท PBD City (ไม่เกิน 180 ตัวอักษร เลขยาว 9 หลักขึ้นไปปิดเป็น #)
 * ไม่เก็บ: ตัวเลขที่พิมพ์ในช่องกรอก รหัส/โทเคน ลิงก์ รูป — ปุ่มเก็บแค่ชื่อที่เห็นบนจอ
 * กดซ้ำปุ่มเดิมภายใน 20 วินาที → รวมเป็นแถวเดียว (นับครั้ง) · ตำแหน่งตัวละครเดินไม่เก็บ */
(function () {
    'use strict';
    if (window.PBDLOG) return;
    const KEY = 'PBD_WL_LOGQ', MAX = 600, MERGE_MS = 20000, BATCH = 40;
    const FILE = window.PT_PWA ? 'pbd-time.html' : (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const Q = new URLSearchParams(location.search);
    const ROOMS = { lounge: 'PBD City', wian: 'ห้องเวียนเทียน', loy: 'ห้องลอยกระทง', xmas: 'ห้องคริสต์มาส' };
    const PAGES = {
        'index.html': 'Wallet', 'leave.html': 'ขอลา/อนุมัติลา', 'staff.html': 'เมนูพนักงาน', 'admin-activity.html': 'แอดมินกิจกรรม',
        'admin-branch.html': 'แอดมินสาขา', 'admin-deduct.html': 'รายการหัก', 'admin-points.html': 'ตั้งค่าพ้อย/Coin', 'pbd-time.html': 'PBD Time'
    };
    const CITY = FILE === 'event-room.html';
    const PAGE = CITY ? (ROOMS[Q.get('type')] || Q.get('title') || 'ห้องกิจกรรม') : (PAGES[FILE] || FILE.replace(/\.html$/, ''));
    const DEMO = !!Q.get('demo');   // หน้าทดสอบ → ไม่เก็บ
    const now = () => Date.now();
    const rid = () => now().toString(36) + Math.random().toString(36).slice(2, 8);
    const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

    function load() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); } catch (e) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-100))); } catch (e2) { } } }

    let lastMain = null;   // เหตุการณ์หลักล่าสุด (เมนู/PBD City) — ใช้ผูกกับปุ่มที่กด
    let pendClick = null, pendTimer = 0;

    /** บันทึก 1 เหตุการณ์ · k = ชนิด (ui_page, ui_menu, ui_click, city) · n = ทำอะไร · d = รายละเอียด · s = วินาที */
    function ev(k, n, d, s) {
        if (DEMO) return null;
        n = clean(n).slice(0, 80); d = clean(d).slice(0, 220); if (!n) return null;
        if (k !== 'ui_click') takeClick(d2 => { d = d ? d + ' · ' + d2 : d2; });
        const a = load(), t = now(), L = a[a.length - 1];
        let e;
        if (L && L.k === k && L.n === n && (L.d || '') === d && L.p === PAGE && t - (L.t2 || L.t) < MERGE_MS && !s) { L.c = (L.c || 1) + 1; L.t2 = t; e = L; }
        else { e = { i: rid(), t: t, t2: t, k: k, n: n, d: d, p: PAGE, c: 1 }; if (s) e.s = Math.round(s); a.push(e); }
        save(a);
        if (k !== 'ui_click') lastMain = { i: e.i, t: t, k: k };
        soon();
        return e.i;
    }
    /** เติมรายละเอียดให้เหตุการณ์ที่บันทึกไปแล้ว (ถ้ายังไม่ถูกส่ง) */
    function addDetail(id, txt) {
        const a = load(), e = a.find(x => x.i === id); if (!e || !txt) return;
        if ((e.d || '').indexOf(txt) >= 0) return;
        e.d = clean((e.d ? e.d + ' · ' : '') + txt).slice(0, 220); save(a);
    }

    // ---------- ปุ่มที่กด (ทุกหน้า) ----------
    function labelOf(el) {
        const t = el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.textContent || el.value || '';
        let s = clean(t);
        if (!s) { const i = el.querySelector('img[alt]'); if (i) s = clean(i.alt); }
        return s.replace(/\d[\d,.]{3,}/g, '#').slice(0, 40);   // ไม่เก็บตัวเลขยาว (ยอดเงิน/เบอร์)
    }
    function takeClick(fn) {
        if (!pendClick) return;
        if (now() - pendClick.t < 1500) fn('กด: ' + pendClick.l);
        clearTimeout(pendTimer); pendClick = null;
    }
    function flushClick() { if (!pendClick) return; const p = pendClick; pendClick = null; clearTimeout(pendTimer); ev('ui_click', 'กด: ' + p.l, ''); }
    document.addEventListener('click', e => {
        const el = e.target && e.target.closest && e.target.closest('button, a, [role="button"], [onclick], .qm-tile, .nav-item, summary, label');
        if (!el || el.closest('[data-nolog]')) return;
        if (el.matches('input, textarea') || (el.isContentEditable)) return;
        const l = labelOf(el); if (!l) return;
        // จับตอนเริ่มกด (capture) → ถ้าปุ่มนี้เปิดเมนู/ทำรายการใน PBD City ภายใน 1.5 วิ จะรวมเป็นแถวเดียวกัน
        flushClick();
        pendClick = { l: l, t: now() }; pendTimer = setTimeout(flushClick, 1200);
    }, true);

    // ---------- เมนูในหน้า Wallet (ห่อฟังก์ชันเดิม ไม่แก้โค้ดเดิม) ----------
    const TAB = { home: 'หน้าแรก', list: 'กิจกรรม/ประวัติ', wallet: 'บัญชี Wallet', profile: 'โปรไฟล์', admin: 'แอดมิน' };
    const SEC = { rewardsModal: 'รางวัล/แลกคูปอง', adminModal: 'แอดมินกิจกรรม', salesDashboardModal: 'ยอดขาย/ค่าคอม', historyModal: 'ยอดขายย้อนหลัง' };
    const SUB = { deduct: 'รายการหัก', sold: 'สินค้าที่ขาย', coupons: 'คูปองของฉัน', catalog: 'แลกของรางวัล', mine: 'คูปองของฉัน', usage: 'ประวัติใช้คูปอง', redeem: 'ประวัติแลก' };
    const MENU = {
        switchTab: a => 'แท็บ: ' + (TAB[a[0]] || a[0]),
        openSection: a => SEC[a[0]] || a[0],
        switchWalletSubTab: a => 'บัญชี: ' + (SUB[a[0]] || a[0]),
        switchRewardTab: a => 'รางวัล: ' + (SUB[a[0]] || a[0]),
        switchAdminTab: a => 'แอดมิน: ' + (SUB[a[0]] || a[0]),
        openRequests: 'คำขอ (รออนุมัติ)', openPendingAll: 'รายการรออนุมัติทั้งหมด', openAllFines: 'ค่าปรับ', openPersonalDashboard: 'Dashboard ส่วนตัว',
        openCoinRate: 'เรท PBD Coin', openAward: 'PBD Award', showWorkDays: 'วันทำงาน/เวลาเข้างาน', showDevices: 'เครื่องที่จับคู่', showPairScreen: 'จับคู่เครื่อง',
        openFaceScan: 'สแกนหน้านอกพื้นที่', openPos: 'PBD POS', openMemo: 'PBD MEMO', openMeowEx: 'MeowEx', openDemo: 'PBD Demo', openScanner: 'สแกน QR',
        showTicket: 'ตั๋วกิจกรรม', showMyQr: 'QR ของฉัน', openAdminPage: a => 'หน้าแอดมิน: ' + (PAGES[String(a[0] || '').split('?')[0]] || a[0]),
        openMoreExtensions: 'เมนูเพิ่มเติม', openLeaderReport: 'รายงานหัวหน้าทีม', showNotifications: 'การแจ้งเตือน', showWeather: 'สภาพอากาศ',
        openLounge: 'PBD City', openFestRoom: 'ห้องเทศกาล', showEventResponses: 'ผู้ตอบรับกิจกรรม', showEventQr: 'QR กิจกรรม', showEventQrById: 'QR กิจกรรม',
        openFromNotice: a => 'เปิดจากแจ้งเตือน: ' + (a[0] || ''), showCash: 'แจ้งเงินเข้า',
        // features.js
        openTasks: 'งาน/มอบหมาย', openEventAdmin: 'จัดการกิจกรรม', openNewsAdmin: 'จัดการประกาศ', openNewsArchive: 'ประกาศย้อนหลัง', openStock: 'PBD STOCK',
        openUsersAdmin: 'สิทธิ์ผู้ใช้ PBD Users', openCommCalc: 'คาดการณ์ค่าคอม', openAttendees: 'รายชื่อผู้ร่วมกิจกรรม', openFreeQr: 'QR คูปองฟรีหน้างาน', openFsr: 'ตรวจสแกนหน้านอกพื้นที่',
        soonMenu: a => 'เมนูเร็วๆ นี้: ' + (a[0] || ''), evEdit: 'กิจกรรม: แก้ไข', evQr: 'กิจกรรม: QR', tkTab: a => 'งาน: แท็บ ' + (a[0] || ''), tkKind: a => 'งาน: สั่งงาน ' + (a[0] || '')
    };
    let depth = 0;
    function wrapMenus() {
        Object.keys(MENU).forEach(name => {
            const f = window[name];
            if (typeof f !== 'function' || f.__wl) return;
            const lab = MENU[name];
            const w = function () {
                try {
                    const args = [].slice.call(arguments).map(x => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, 30) : '');
                    const t = 'เปิดเมนู: ' + (typeof lab === 'function' ? lab(args) : lab);
                    if (depth && lastMain) addDetail(lastMain.i, t.replace('เปิดเมนู: ', 'ต่อด้วย '));   // เมนูที่ถูกเปิดต่อจากเมนูแรก (ในคำสั่งเดียวกัน)
                    else ev('ui_menu', t, '');
                } catch (e) { }
                depth++;
                try { return f.apply(this, arguments); } finally { depth--; }
            };
            w.__wl = true; window[name] = w;
        });
    }
    // หน้าต่างกลางของ features.js (หัวข้อเปลี่ยน = เปิดเมนูใหม่) — ไม่ซ้ำกับเมนูที่บันทึกไปแล้ว
    function watchSheet() {
        const h = document.getElementById('fxSheetTitle'); if (!h || h.__wl) return; h.__wl = true;
        new MutationObserver(() => {
            const t = clean(h.textContent); if (!t) return;
            if (lastMain && now() - lastMain.t < 800) { addDetail(lastMain.i, 'หน้าต่าง: ' + t); return; }
            ev('ui_menu', 'เปิดเมนู: ' + t, '');
        }).observe(h, { childList: true, characterData: true, subtree: true });
    }

    // ---------- PBD City / ห้องกิจกรรม: อ่านจากการเขียน Firebase (ไม่แก้โค้ดในห้อง) ----------
    const C = (n) => (PAGE === 'PBD City' ? 'PBD City: ' : PAGE + ': ') + n;
    const POSE = { sit: 'นั่ง', slide: 'เล่นสไลเดอร์', wave: 'โบกมือ', dance: 'เต้น', hold: 'ถือของ', build: 'โหมดสร้าง', santa: 'แต่งชุดซานต้า', home: 'เข้าบ้าน',
        sex: 'เปลี่ยนตัวละคร', color: 'เปลี่ยนตัวละคร', lk: 'เปลี่ยนตัวละคร', fl: 'เลือกดอกไม้', ic: 'จุดธูป/เทียน', cl: 'เปลี่ยนชุด', done: 'เวียนเทียนครบ' };
    const ALWAYS = { sex: 1, color: 1, lk: 1, cl: 1, fl: 1 };
    function chatTx(t) { const x = clean(t).replace(/\d[\d\s-]{7,}\d/g, m => m.replace(/\D/g, '').length >= 9 ? '#' : m); return x.length > 180 ? x.slice(0, 180) + '…' : x; }
    function cityWrite(op, path, val) {
        let p = String(path || '').replace(/^\/+/, '').split('/');
        if (p[0] !== 'rooms') return;
        const room = p[1] || '', seg = p.slice(2), a = seg[0] || '', b = seg[1] || '', c = seg[2] || '';
        const isObj = val && typeof val === 'object';
        if (room === '_all' && a === 'music') return ev('city', C('ตั้งเพลงทุกห้อง'), val ? 'เปิด' : 'ปิด');
        switch (a) {
            case 'presence': {
                if (op !== 'update' || !isObj) return;
                const ks = Object.keys(val).filter(k => POSE[k] && (ALWAYS[k] || val[k]));
                const names = [...new Set(ks.map(k => POSE[k]))];
                if (names.length) ev('city', C(names.join(', ')), '');
                return;
            }
            case 'stats': case 'ledv': return;   // ตัวนับ / ไฟล์วิดีโอที่ส่งเป็นชิ้น
            case 'chat': if (op === 'push' && isObj) {   // เก็บข้อความแชท (ไม่เกิน 180 ตัวอักษร) · เลขยาว 9 หลักขึ้นไป (เบอร์/บัญชี) ปิดเป็น #
                ev('city', C('พิมพ์แชท'), 'ข้อความ: ' + chatTx(val.text) + (val.mentions && val.mentions.length ? ' · แท็ก ' + val.mentions.length + ' คน' : ''));
            } return;
            case 'krathong': if (op !== 'push') return;
                if (isObj && val.x0 !== undefined) return ev('city', C('ปล่อยโคมลอย'), typeof val.x === 'string' && val.x ? 'ข้อความ: ' + chatTx(val.x) : '');   // ห้องปีใหม่
                return ev('city', C('ลอยกระทง'), '');
            case 'snowman': if (op === 'push') ev('city', C('ปั้นตุ๊กตาหิมะ'), ''); return;
            case 'ornament': if (op !== 'push') return;
                if (isObj && val.h) return ev('city', C('ซ่อนข้อความปีใหม่ (แอดมิน)'), '');
                return ev('city', C('แขวนของตกแต่งต้นไม้'), '');
            case 'gift': if (op !== 'push') return;
                if (isObj && typeof val.x === 'string' && !val.to) return ev('city', C('เขียนคำอวยพรปีใหม่'), 'ข้อความ: ' + chatTx(val.x));   // กำแพงคำอวยพร (ห้องปีใหม่)
                return ev('city', C('ส่งของขวัญ'), isObj && val.toName ? 'ให้ ' + val.toName : '');
            case 'snowball': if (op !== 'push') return;
                if (isObj && val.s && !val.to && val.c !== undefined) return ev('city', C('จุดพลุ'), '');   // ห้องปีใหม่
                return ev('city', C('ปาหิมะ'), '');
            case 'flower': if (op === 'push') ev('city', C('วางดอกไม้'), ''); return;
            case 'thanks': if (op !== 'push' || !isObj) return;
                return ev('city', C(val.kind === 'water' ? 'รดน้ำสวนให้เพื่อน' : val.co ? 'ช่วยปลูกสวนเพื่อน' : 'ส่งคำขอบคุณ (สวน)'), val.toName ? 'ให้ ' + clean(val.toName).slice(0, 30) : '');
            case 'plotreq': if (op === 'push') ev('city', C('ขอร่วมปลูกสวน'), isObj && val.plot ? 'แปลง ' + val.plot : ''); return;
            case 'plots':
                if (!b) return;
                if (op === 'transaction') return ev('city', C('จองแปลงสวน'), 'แปลง ' + b);
                if (op === 'remove' && !c) return ev('city', C('คืนแปลงสวน'), 'แปลง ' + b);
                if (c === 'own') return ev('city', C('ตั้งเจ้าของแปลงสวน'), 'แปลง ' + b);
                if (c === 'uid') return;
                if (op === 'update' && isObj) { const ks = Object.keys(val).filter(k => k !== 'uid'); if (!ks.length) return; if (ks.every(k => k === 'w')) return ev('city', C('รดน้ำสวน'), 'แปลง ' + b); }
                return ev('city', C('ปลูก/จัดแปลงดอกไม้'), 'แปลง ' + b);
            case 'lotreq':
                if (op === 'push') return ev('city', C('ขอพื้นที่สาขา'), isObj && val.lot ? 'พื้นที่ ' + val.lot : '');
                if (b && isObj && val.st) return ev('city', C('ตอบคำขอพื้นที่: ' + val.st), '');
                return;
            case 'lots': {
                if (!b) return;
                if (op === 'transaction') return ev('city', C('จองพื้นที่สาขา'), 'พื้นที่ ' + b);
                if (op === 'remove' && !c) return ev('city', C('คืนพื้นที่สาขา'), 'พื้นที่ ' + b);
                if (op === 'update' && isObj) {
                    const ks = Object.keys(val); if (ks.length === 1 && ks[0] === 'uid') return;
                    // own/ มี 2 แบบ: เจ้าของบ้าน {e:รหัส} และคนสร้างของในสาขา {e:'+รหัส'} · ห้องบอกมาทาง PBD_LOT_HOME ว่าเป็นเรื่องบ้านไหม (ตอนลบ ค่าเป็น null แยกเองไม่ได้)
                    const it = ks.filter(k => /^items\//.test(k)), items = it.length > 0, del = (items ? it : ks.filter(k => k !== 'uid')).every(k => val[k] === null);
                    const hint = window.PBD_LOT_HOME, house = typeof hint === 'boolean' ? hint : ks.some(k => /^own\//.test(k) && !(val[k] && String(val[k].e || '')[0] === '+'));
                    const what = house ? (del ? 'รื้อบ้าน' : 'สร้าง/แก้บ้าน') : items ? (del ? 'ลบสิ่งปลูกสร้าง' : 'สร้าง/ย้าย/หมุนสิ่งปลูกสร้าง') : 'แก้พื้นที่';
                    return ev('city', C(what), 'พื้นที่ ' + b);
                }
                return ev('city', C('แก้พื้นที่'), 'พื้นที่ ' + b);
            }
            case 'led':
                if (b === 'now') return ev('city', C('เปลี่ยนสื่อที่เล่นบนจอ LED'), '');
                if (b === 'items' && op === 'remove') return ev('city', C('ลบสื่อจอ LED'), '');
                if (b === 'items' && (op === 'set' || op === 'push') && isObj) return ev('city', C('ลงสื่อบนจอ LED'), ({ mp4: 'วิดีโอ', img: 'รูป', yt: 'YouTube', url: 'ลิงก์' })[val.t] || clean(val.t || val.type || '').slice(0, 20));
                return;
            case 'cast':
                if (b === 'now') return ev('city', C(val ? 'เริ่มแคสหน้าจอขึ้นจอ LED' : 'หยุดแคสหน้าจอ'), '');
                return;   // สัญญาณเชื่อมต่อ (peers) ไม่เก็บ
            case 'music': return ev('city', C('ตั้งเพลงในห้อง'), val ? 'เปิด' : 'ปิด');
            default: if (a) ev('city', C('อื่น ๆ: ' + a), op);
        }
    }
    function pathOf(ref) {
        try { return decodeURIComponent(new URL(ref.toString()).pathname); } catch (e) { return ''; }
    }
    function hookFirebase() {
        const fb = window.firebase, D = fb && fb.database;
        const R = D && D.Reference && D.Reference.prototype;
        if (!R || R.__wl) return !!(R && R.__wl);
        R.__wl = true;
        ['set', 'update', 'push', 'remove', 'transaction'].forEach(op => {
            const f = R[op]; if (typeof f !== 'function') return;
            R[op] = function (v) {
                try { if (!(op === 'push' && v === undefined)) cityWrite(op, pathOf(this), op === 'transaction' ? null : v); } catch (e) { }
                return f.apply(this, arguments);
            };
        });
        return true;
    }

    // ---------- ส่งขึ้นชีต (เฉพาะหน้า Wallet ที่ล็อกอินแล้ว) ----------
    let sending = false, timer = 0;
    function ready() {
        try { return FILE === 'index.html' && typeof api === 'function' && typeof appState !== 'undefined' && appState.loaded && appState.empId && appState.empId !== '–'; } catch (e) { return false; }
    }
    function soon() { if (FILE !== 'index.html') return; clearTimeout(timer); timer = setTimeout(send, 60000); }
    async function send() {
        if (sending || !ready()) return;
        const a = load(); if (!a.length) return;
        const batch = a.slice(0, BATCH).map(e => ({ i: e.i, t: e.t, k: e.k, n: e.n, d: e.d, p: e.p, c: e.c, s: e.s }));
        sending = true;
        try {
            const j = await api({ wl: 'ui_log', ev: batch });
            if (j && j.ok) {
                const done = new Set(batch.map(e => e.i)), cur = load();
                // แถวสุดท้ายที่ยังนับครั้งเพิ่มได้ → ถ้าถูกนับเพิ่มหลังส่ง เก็บส่วนที่เพิ่มไว้ส่งรอบหน้า
                const keep = cur.filter(e => { if (!done.has(e.i)) return true; const b = batch.find(x => x.i === e.i); if ((e.c || 1) > (b.c || 1)) { e.c = e.c - b.c; e.i = rid(); e.t = e.t2 || e.t; return true; } return false; });
                save(keep);
                if (keep.length >= BATCH) setTimeout(send, 2000);
            }
        } catch (e) { }
        sending = false;
    }

    // ---------- เริ่ม ----------
    const t0 = now();
    if (CITY) ev('city', 'เข้า ' + PAGE, Q.get('go') ? 'ไปที่ ' + Q.get('go') : '');
    else ev('ui_page', FILE === 'index.html' ? 'เปิดแอป Wallet' : 'เปิดหน้า: ' + PAGE, '');
    let left = false, tIn = t0;
    function leave() {   // ออกจากห้อง / สลับไปแอปอื่น → บันทึกเวลาที่อยู่ในห้องช่วงนี้
        flushClick(); if (left) return; left = true;
        if (CITY) { const s = (now() - tIn) / 1000; if (s >= 5) ev('city', 'ออกจาก ' + PAGE, 'อยู่ ' + (s < 90 ? Math.round(s) + ' วินาที' : Math.round(s / 60) + ' นาที'), s); }
    }
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') { leave(); if (FILE === 'index.html') send(); }
        else if (left) { left = false; tIn = now(); if (CITY) ev('city', 'กลับเข้า ' + PAGE, ''); }
    });
    if (CITY) { let n = 0; const iv = setInterval(() => { if (hookFirebase() || ++n > 240) clearInterval(iv); }, 500); }
    else {
        wrapMenus(); watchSheet();
        window.addEventListener('load', () => { wrapMenus(); watchSheet(); });
        setTimeout(() => { wrapMenus(); watchSheet(); }, 3000);
    }
    if (FILE === 'index.html') { let n = 0; const iv = setInterval(() => { if (ready()) { clearInterval(iv); send(); setInterval(send, 60000); } else if (++n > 120) clearInterval(iv); }, 3000); }

    window.PBDLOG = { ev: ev, send: send, count: () => load().length };
    if (FILE === 'index.html') { const a = document.createElement('script'); a.src = 'ask.js?v=1'; document.body.appendChild(a); }   // คำถามเลขา (ask.js · 25 ธ.ค. 2569)
})();
