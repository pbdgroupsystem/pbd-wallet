/* PBD Wallet — กล่องสำรองของหน้าต่างยืนยัน (28 ธ.ค. 2569)
 * ใช้เฉพาะตอนที่ SweetAlert2 โหลดไม่ได้เลย (ทั้งไฟล์ของเราและจากเว็บภายนอก) — ปุ่มต้องไม่เงียบ
 *   ข้อความ / ถามยืนยัน / ช่องพิมพ์ช่องเดียว → กล่องของเครื่อง (alert, confirm, prompt)
 *   กำลังโหลด → จอบังกันกดซ้ำ · toast → แถบข้อความด้านบน
 *   ฟอร์มหลายช่อง ตัวเลือก รูป QR → กล่องของเครื่องทำไม่ได้: บอกให้เปิดแอปใหม่ และถือว่า "ไม่ยืนยัน" เสมอ (ห้ามทำรายการเงิน/คูปอง/Coin แทนผู้ใช้) */
(function () {
    'use strict';
    if (window.Swal) return;
    const REOPEN = 'ปิดแอปให้สนิทแล้วเปิดใหม่ หรือเปิดผ่าน LINE';
    const RICH = /<(input|select|textarea|button|svg|img|canvas)\b/i, NO = () => ({ isConfirmed: false, isDenied: false, isDismissed: true });
    let cover = null, bar = null;

    function plain(html) {
        const d = new DOMParser().parseFromString(String(html == null ? '' : html).replace(/<br\s*\/?>|<\/(p|div|li|label|tr)>/gi, '$&\n'), 'text/html').body;
        d.querySelectorAll('details, svg, style, script, button, select, textarea').forEach(x => x.remove());
        return d.textContent.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n').trim();
    }
    function clear() { if (cover) cover.remove(); if (bar) bar.remove(); cover = bar = null; }
    function layer(css, text) {
        const d = document.createElement('div'), t = document.createElement('div');
        d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;display:flex;justify-content:center;font-size:16px;' + css;
        t.style.cssText = 'background:#111827;color:#fff;border-radius:14px;padding:14px 20px;margin:16px;white-space:pre-line;text-align:center';
        t.textContent = text; d.setAttribute('role', 'status'); d.appendChild(t); document.body.appendChild(d); return d;
    }
    function toast(o, msg) {
        const b = bar = layer('', msg + (o.showConfirmButton ? '\n(แตะเพื่อ' + (plain(o.confirmButtonText) || 'เปิด') + ')' : ''));
        return new Promise(r => {
            const end = v => { b.remove(); r(v); };
            b.onclick = () => end(o.showConfirmButton ? { isConfirmed: true, value: true } : NO());
            setTimeout(() => end(NO()), o.timer || 3000);
        });
    }

    async function ask(o, msg) {
        await null;   // ให้โค้ดที่เรียกทำต่อจนจบก่อน เหมือนหน้าต่างจริง (เช่น ตั้งตัวจับเวลาที่ willClose ต้องหยุด)
        const text = o.input === 'text' || o.input === 'textarea', rich = RICH.test(o.html || '');
        // ต้องกรอกหรือเลือก แต่กล่องของเครื่องทำไม่ได้ → ไม่ยืนยันแทน
        if (o.preConfirm || (o.input && !text) || (o.showCancelButton && (rich || o.showDenyButton))) {
            alert(plain(o.title) + '\n\nเครื่องนี้เปิดหน้าต่างนี้ไม่ได้ จึงยังไม่ได้ทำรายการนี้\n' + REOPEN);
            return NO();
        }
        if (text) {
            const max = +(o.inputAttributes || {}).maxlength || 1000;
            for (let err = ''; ;) {
                let v = prompt([msg, err || o.inputPlaceholder].filter(Boolean).join('\n\n'), o.inputValue || '');
                if (v === null) return NO();
                v = v.trim().slice(0, max); err = o.inputValidator && await o.inputValidator(v);
                if (!err) return { isConfirmed: true, value: v };
            }
        }
        if (o.showCancelButton) {   // บอกว่าปุ่มไหนคืออะไร: "ยกเลิก" ของเครื่องกับ "ยกเลิกรายการ" ของเราคนละความหมาย
            return confirm(msg + '\n\nOK (ตกลง) = ' + plain(o.confirmButtonText || 'ตกลง') + '\nCancel (ยกเลิก) = ' + plain(o.cancelButtonText || 'ไม่ทำ')) ? { isConfirmed: true, value: true } : NO();
        }
        alert(msg + (rich || o.didOpen || o.showDenyButton ? '\n\n(เครื่องนี้แสดงได้แค่ข้อความ ถ้าต้องใช้รูป QR หรือปุ่ม ' + REOPEN + ')' : ''));
        return o.showConfirmButton === false ? NO() : { isConfirmed: true, value: true };
    }

    window.Swal = {
        fire(a, b) {
            const o = a && typeof a === 'object' ? a : { title: a, html: b };
            clear();
            const msg = [plain(o.title), o.html ? plain(o.html) : String(o.text || '')].filter(Boolean).join('\n\n');
            if (o.didOpen && /showLoading/.test(o.didOpen)) { cover = layer('bottom:0;align-items:center;background:rgba(0,0,0,.45);', msg); return Promise.resolve(NO()); }
            if (o.toast) return toast(o, msg);
            return ask(o, msg).then(r => { if (o.willClose) o.willClose(); return r; });
        },
        close: clear,
        getTitle: () => cover && cover.firstChild,   // หน้าอื่นเปลี่ยนข้อความระหว่างรอ
        isVisible: () => true,   // ask.js: อย่าเด้งแบบสอบถามเองตอนใช้กล่องสำรอง
        showLoading() { }, showValidationMessage() { }, resetValidationMessage() { }
    };
})();
