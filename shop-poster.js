/* PBD Wallet — โปสเตอร์ QR ร้านค้า (พนักงานสแกนจ่ายด้วย PBD Coin) · ใช้ใน merchant.html และ admin-shop.html · 25 ธ.ค. 2569
 * QR เป็นลิงก์เปิด Wallet ของพนักงาน (?sp=รหัสร้าน) — เปิดหน้าร้านไม่ได้ และไม่มีรหัสลิงก์ของร้านอยู่ข้างใน */
(function () {
  const LIFF = '2012225566-hFrR9T1Q';
  const link = code => 'https://liff.line.me/' + LIFF + '?sp=' + encodeURIComponent(code);
  function canvas(shop) {   // A4 แนวตั้ง 150 dpi
    const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), q = qrcode(0, 'M'); q.addData(link(shop.payCode)); q.make();
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#111827'); gr.addColorStop(.55, '#7f1d1d'); gr.addColorStop(1, '#dc2626');
    g.fillStyle = gr; g.fillRect(0, 0, W, 330);
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '600 44px Kanit, sans-serif'; g.fillText('PBD CONNECT+', W / 2, 105);
    let fs = 104; do { g.font = '700 ' + fs + 'px Kanit, sans-serif'; fs -= 4; } while (g.measureText(shop.name).width > W - 140 && fs > 40);
    g.fillText(shop.name, W / 2, 235);
    g.fillStyle = '#111827'; g.font = '700 76px Kanit, sans-serif'; g.fillText('สแกนจ่ายด้วย PBD Coin', W / 2, 460);
    const n = q.getModuleCount(), S = 800, cell = Math.floor(S / n), w = cell * n, x = (W - w) / 2, y = 590;
    g.strokeStyle = '#dc2626'; g.lineWidth = 10; g.strokeRect(x - 95, y - 85, w + 190, w + 190);
    g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x + k * cell, y + 10 + r * cell, cell, cell);
    const b = y + w + 185; g.fillStyle = '#374151'; g.font = '500 42px Kanit, sans-serif';
    ['1. เปิดกล้องมือถือ หรือปุ่มสแกนใน Wallet แล้วส่อง QR นี้', '2. เลือกจำนวน Coin แล้วกดจ่าย', '3. ดูเลขคิวในหน้าจอ แล้วรอรับของ'].forEach((t, i) => g.fillText(t, W / 2, b + i * 62));
    return c;
  }
  async function ready() { try { await Promise.all(['600 44px Kanit', '700 104px Kanit', '500 42px Kanit'].map(f => document.fonts.load(f, 'กA'))); } catch (e) { } }
  window.ShopPoster = {
    link: link,
    async show(shop) {
      if (typeof qrcode === 'undefined') return Swal.fire('โหลดตัวสร้าง QR ไม่สำเร็จ', 'ตรวจอินเทอร์เน็ต แล้วลองใหม่', 'warning');
      await ready();
      const url = canvas(shop).toDataURL('image/png');
      const r = await Swal.fire({ title: 'QR ร้านสำหรับติดหน้าร้าน', width: 420,
        html: `<img src="${url}" alt="QR ร้าน" style="width:100%;border:1px solid #e5e7eb;border-radius:12px"><p style="font-size:12px;color:#6b7280;margin-top:8px">QR นี้พิมพ์ติดได้ ใช้จ่ายเงินเข้าร้านนี้เท่านั้น</p>`,
        showCancelButton: true, showDenyButton: true, confirmButtonText: 'พิมพ์', denyButtonText: 'บันทึกรูป', cancelButtonText: 'ปิด', confirmButtonColor: '#dc2626', denyButtonColor: '#111827' });
      if (r.isDenied) { const a = document.createElement('a'); a.href = url; a.download = 'QR-จ่ายด้วย-Coin-' + shop.name.replace(/[\\/:*?"<>|]/g, '-') + '.png'; document.body.appendChild(a); a.click(); a.remove(); }
      if (r.isConfirmed) {
        let p = document.getElementById('printArea'); if (!p) { p = document.createElement('div'); p.id = 'printArea'; document.body.appendChild(p); }
        if (!document.getElementById('posterCss')) { const s = document.createElement('style'); s.id = 'posterCss'; s.textContent = '#printArea{display:none}@media print{body>*:not(#printArea){display:none!important}#printArea{display:block!important}body{background:#fff!important;padding:0!important}@page{size:A4;margin:0}}'; document.head.appendChild(s); }
        const im = new Image(); im.onload = () => { p.innerHTML = ''; im.style.cssText = 'width:100%;display:block'; p.appendChild(im); setTimeout(() => window.print(), 100); }; im.src = url;
      }
    }
  };
})();
