/* App thi DUY NHẤT cho học sinh: đăng nhập Google → chọn MÔN → chọn KHỐI → chọn bài thi → làm bài có đồng hồ → nộp bài → xem kết quả.
   Khối 1–5 dùng giao diện tiểu học (mỗi màn hình một câu, hình to, điểm TT27); khối 6 trở lên dùng giao diện THCS (cuộn một trang). */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const $hop = document.getElementById('hop');
  const DANG = { TN: 'Nhiều lựa chọn', DS: 'Đúng/Sai', TLN: 'Trả lời ngắn', TL: 'Tự luận' };
  const PHAN = { TN: 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn', DS: 'PHẦN II. Câu trắc nghiệm đúng sai', TLN: 'PHẦN III. Câu trắc nghiệm trả lời ngắn', TL: 'PHẦN IV. Tự luận' };
  const HUONG_DAN = { TN: 'Mỗi câu em chỉ chọn một phương án.', DS: 'Trong mỗi ý a), b), c), d) em chọn Đúng hoặc Sai.', TLN: 'Em viết câu trả lời ngắn gọn vào ô trống.', TL: 'Em trình bày câu trả lời vào ô bên dưới.' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tenLop = l => /^khối/i.test(l || '') ? l : 'Lớp ' + l;
  const fmtDiem = x => (Math.round((+x || 0) * 100) / 100).toString().replace('.', ',');

  let S = JSON.parse(sessionStorage.getItem('thi_phien') || 'null') || {};
  const luuPhien = () => sessionStorage.setItem('thi_phien', JSON.stringify(S));

  async function api(action, d) {
    if (!SHEET_URL) throw new Error('Cô chưa dán địa chỉ máy chủ vào tệp cau-hinh.js.');
    let r;
    try {
      r = await fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, tok: S.tok }, d)) });
    } catch (e) { throw new Error('Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại.'); }
    const j = await r.json().catch(() => ({ ok: false, msg: 'Máy chủ trả lời không hợp lệ.' }));
    if (!j.ok) { const e = new Error(j.msg || 'Có lỗi xảy ra.'); if (/hết hạn/.test(j.msg || '')) e.hetHan = true; throw e; }
    return j;
  }
  function loi(e, sau) {
    if (e.hetHan) { S = { coDS: S.coDS }; luuPhien(); return manDangNhap(e.message); }
    $app.querySelector('.bao-loi')?.remove();
    const b = document.createElement('div'); b.className = 'bao loi bao-loi'; b.textContent = e.message;
    ($app.querySelector(sau || '.the') || $app.firstElementChild).append(b);
  }
  function dauTrang(tieuDe, phu) {
    phu = phu === undefined && tieuDe !== 'Thi online GritSchools' ? 'Thi online GritSchools' : phu;
    return `<header class="dau-trang"><div class="logo" aria-hidden="true">✎</div><h1>${esc(tieuDe)}</h1>${phu ? `<p class="mo">${esc(phu)}</p>` : ''}</header>`;
  }
  function theNguoi() {
    const u = S.user || {};
    return `<div class="hang cach the"><div class="nguoi">${u.anh ? `<img src="${esc(u.anh)}" alt="" referrerpolicy="no-referrer">` : ''}<div><b>${esc(S.ten || u.ten)}</b> · ${esc(tenLop(S.lop))}${u.hs ? ` · Mã HS ${esc(u.hs.ma)}` : ''}<div class="mo">${esc(u.email || 'Chế độ thử (chưa xác thực Google)')}</div></div></div>
      <div class="hang">${u.hs ? '' : '<button class="nut nho" id="doi-tt">Sửa tên, lớp</button>'}<button class="nut nho" id="thoat">Đăng xuất</button></div></div>`;
  }
  function ganNguoi() {
    const d = document.getElementById('doi-tt'); if (d) d.onclick = manThongTin;
    document.getElementById('thoat').onclick = () => { S = { coDS: S.coDS }; luuPhien(); try { google.accounts.id.disableAutoSelect(); } catch (e) {} manDangNhap(); };
  }

  /* Tranh lớp học GritSchools ở trang đăng nhập */
  function tranhLop() {
    let ban = '';
    for (let d = 0; d < 4; d++) for (let h = 0; h < 4; h++) {
      const x = 92 + d * 104, y = 150 + h * 30;
      ban += `<rect x="${x}" y="${y}" width="56" height="14" rx="3" fill="#C99A6B"/><circle cx="${x + 16}" cy="${y + 21}" r="5" fill="#5B8DEF"/><circle cx="${x + 40}" cy="${y + 21}" r="5" fill="#5B8DEF"/>`;
    }
    const truong = typeof TEN_TRUONG !== 'undefined' ? TEN_TRUONG : '';
    return `<header class="dau-trang lop-dn">
      <img class="logo-truong" src="anh/logo-grit.png" alt="Logo GRIT" width="180" height="149">
      <svg viewBox="0 0 560 290" role="img" aria-label="Tranh lớp học: bảng, màn hình tương tác, bàn giáo viên và 16 bàn học sinh">
        <rect x="4" y="4" width="552" height="282" rx="14" fill="#FBF6EE" stroke="#8A97A8" stroke-width="6"/>
        <rect x="20" y="16" width="70" height="26" rx="4" fill="#E8EDF3" stroke="#9AA6B5"/><text x="55" y="33" font-size="11" text-anchor="middle" fill="#5B6B80">Kệ</text>
        <rect x="104" y="14" width="124" height="70" rx="5" fill="#2F6B4F" stroke="#7A5A3A" stroke-width="5"/>
        <text x="166" y="46" font-size="17" font-weight="800" text-anchor="middle" fill="#fff">Thi online</text>
        <text x="166" y="66" font-size="10" text-anchor="middle" fill="#CFE8DA">Bảng</text>
        <rect x="244" y="14" width="150" height="70" rx="5" fill="#1B2A3D"/>
        <text x="319" y="48" font-size="15" font-weight="800" text-anchor="middle" fill="#fff">GritSchools</text>
        <text x="319" y="66" font-size="10" text-anchor="middle" fill="#9DB4D3">Màn hình tương tác</text>
        <rect x="410" y="14" width="124" height="70" rx="5" fill="#2F6B4F" stroke="#7A5A3A" stroke-width="5"/>
        <text x="472" y="54" font-size="10" text-anchor="middle" fill="#CFE8DA">Bảng</text>
        <rect x="408" y="98" width="96" height="30" rx="5" fill="#A9773F"/><text x="456" y="117" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">Bàn giáo viên</text>
        <circle cx="456" cy="138" r="6" fill="#E36A5C"/>
        ${ban}
        <rect x="0" y="150" width="12" height="42" fill="#F4F7FB"/><text x="16" y="175" font-size="9" fill="#5B6B80">Cửa</text>
        <rect x="548" y="150" width="12" height="90" fill="#CFE3F7"/><rect x="540" y="96" width="12" height="40" fill="#CFE3F7"/>
      </svg>
      <h1>Thi online GritSchools</h1>${truong ? `<p class="mo">${esc(truong)}</p>` : ''}
    </header>`;
  }

  /* ===== 1. Đăng nhập ===== */
  function manDangNhap(thongBao) {
    document.body.classList.remove('tieu-hoc');
    $app.innerHTML = `<div class="khung" style="max-width:560px">${tranhLop()}
      <section class="the the-dn"><h2>Đăng nhập</h2>
      ${thongBao ? `<div class="bao vang">${esc(thongBao)}</div>` : ''}
      ${GOOGLE_CLIENT_ID ? `<p class="mo">Em đăng nhập bằng tài khoản Google (email) của mình để làm bài. Bài làm và kết quả được lưu theo tài khoản này.</p><div id="nut-google" class="hang giua" style="min-height:48px"></div>`
        : S.coDS ? `<div class="bao vang">Chế độ thử: cô chưa bật đăng nhập Google, em nhập mã học sinh để vào thi.</div><form id="f-ma"><label class="truong">Mã học sinh<input type="text" name="ma" required maxlength="30" autocomplete="off" placeholder="Ví dụ: G2015072"></label><button class="nut chinh" style="width:100%">Tiếp tục</button></form>`
        : `<div class="bao vang">Chế độ thử: cô chưa bật đăng nhập Google, em chỉ cần ghi họ tên.</div><button class="nut chinh" id="vao-thu" style="width:100%">Tiếp tục</button>`}
      </section></div>`;
    if (!GOOGLE_CLIENT_ID) {
      if (S.coDS) document.getElementById('f-ma').onsubmit = ev => { ev.preventDefault(); xacThuc({ ma: new FormData(ev.target).get('ma') }); };
      else document.getElementById('vao-thu').onclick = () => xacThuc({});
      return;
    }
    const ve = () => {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: r => xacThuc({ credential: r.credential }), ux_mode: 'popup' });
      google.accounts.id.renderButton(document.getElementById('nut-google'), { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', locale: 'vi' });
    };
    if (window.google && google.accounts) ve();
    else { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ve; s.onerror = () => loi(new Error('Không tải được nút đăng nhập Google. Em kiểm tra mạng.')); document.head.append(s); }
  }
  async function xacThuc(d) {
    try {
      const j = await api('dangNhap', d);
      S.tok = j.tok; S.user = j.user; luuPhien();
      sauDangNhap();
    } catch (e) { loi(e); }
  }

  function sauDangNhap() {
    const u = S.user;
    if (u.hs) { S.ten = u.hs.ten; S.lop = u.hs.lop; luuPhien(); return manDsKyThi(); }
    if (u.canMa) return manNhapMa();
    if (!S.ten) S.ten = u.ten || '';
    manThongTin();
  }

  /* ===== 2a. Lần đầu: nhập mã học sinh để gắn với email ===== */
  function manNhapMa() {
    $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Nhập mã học sinh')}
      <form class="the" id="f"><p>Tài khoản <b>${esc(S.user.email)}</b> chưa có trong danh sách lớp. Em nhập <b>mã học sinh</b> thầy cô đã phát. Em chỉ cần nhập một lần, những lần sau app tự nhận ra em.</p>
      <label class="truong">Mã học sinh<input type="text" name="ma" required maxlength="30" autocomplete="off" placeholder="Ví dụ: G2015072"></label>
      <button class="nut chinh" style="width:100%">Xác nhận</button><button type="button" class="nut" id="thoat" style="width:100%;margin-top:8px">Dùng tài khoản khác</button></form></div>`;
    document.getElementById('thoat').onclick = () => { S = { coDS: S.coDS }; luuPhien(); manDangNhap(); };
    document.getElementById('f').onsubmit = async ev => {
      ev.preventDefault();
      const ma = new FormData(ev.target).get('ma');
      const b = ev.target.querySelector('button.chinh'); b.disabled = true;
      try {
        const j = await api('ganMa', { ma });
        S.user = j.user; S.ten = j.user.hs.ten; S.lop = j.user.hs.lop; luuPhien();
        $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Xin chào ' + S.ten)}<div class="the"><div class="bao xanh">Đã gắn tài khoản <b>${esc(S.user.email)}</b> với mã học sinh <b>${esc(j.user.hs.ma)}</b>.</div>
          <p>Họ tên: <b>${esc(S.ten)}</b><br>Lớp: <b>${esc(S.lop)}</b></p><p class="mo">Nếu đây không phải em, em báo ngay cho thầy cô.</p><button class="nut chinh" id="tiep" style="width:100%">Xem bài thi</button></div></div>`;
        document.getElementById('tiep').onclick = manDsKyThi;
      } catch (e) { b.disabled = false; loi(e); }
    };
  }

  /* ===== 2. Họ tên, lớp ===== */
  function manThongTin() {
    const nho = JSON.parse(localStorage.getItem('thi_hs_' + ((S.user && S.user.email) || 'thu')) || '{}');
    $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Thông tin của em')}
      <form class="the" id="f"><p class="mo">${S.user && S.user.email ? 'Tài khoản: <b>' + esc(S.user.email) + '</b>' : 'Chế độ thử'}</p>
      <label class="truong">Họ và tên<input type="text" name="ten" required maxlength="80" autocomplete="name" value="${esc(S.ten || nho.ten || '')}" placeholder="Ví dụ: Nguyễn Văn An"></label>
      <label class="truong">Lớp<input type="text" name="lop" required maxlength="30" value="${esc(S.lop || nho.lop || '')}" placeholder="Ví dụ: 6A1"></label>
      <button class="nut chinh" style="width:100%">Xem bài thi của lớp</button></form></div>`;
    document.getElementById('f').onsubmit = ev => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      S.ten = f.get('ten').trim().replace(/\s+/g, ' '); S.lop = f.get('lop').trim().toUpperCase().replace(/\s+/g, '');
      if (!S.ten || !S.lop) return;
      luuPhien(); localStorage.setItem('thi_hs_' + ((S.user && S.user.email) || 'thu'), JSON.stringify({ ten: S.ten, lop: S.lop }));
      manDsKyThi();
    };
  }

  /* Mã hình của bộ tiểu học: [[anh:cn3/01_2]] → ảnh tieu-hoc/anh/cn3/01_2.jpg; [[hinh:💧]] → hình biểu tượng */
  const hinh = s => esc(s).replace(/\[\[anh:([\w\-/]+?)\]\]/g, (m, d) => d.includes('..') ? m : `<img class="anh-cau" src="tieu-hoc/anh/${d}.jpg" alt="Hình minh họa" loading="lazy">`).replace(/\[\[hinh:([^\]]{1,16})\]\]/g, '<span class="hinh-cau" role="img" aria-label="Hình minh họa">$1</span>');

  /* ===== 3. Chọn môn → khối → bài thi ===== */
  let DS = null; // các bài thi đang mở cho em (mỗi bài có môn và khối)
  const laKhoiTH = k => { const n = parseInt(k, 10); return n >= 1 && n <= 5; };
  const soKhoi = k => { const n = parseInt(k, 10); return isNaN(n) ? 99 : n; };
  const khoiCuaEm = () => (String(S.lop || '').match(/\d+/) || [''])[0];
  const tenMon = m => m || 'Chung';
  const tenKhoi = k => k ? 'Khối ' + k : 'Khối khác';
  const theoKieu = th => document.body.classList.toggle('tieu-hoc', !!th);
  const nhomTheo = (ds, f) => { const o = {}; ds.forEach(k => { const g = f(k); (o[g] = o[g] || []).push(k); }); return o; };

  async function taiDs() { const j = await api('dsKyThi', { ten: S.ten, lop: S.lop }); DS = j.ds; return DS; }
  function khungDs(tieuDe, phu, truoc) {
    theoKieu(false);
    $app.innerHTML = `<div class="khung">${dauTrang(tieuDe, phu)}${theNguoi()}${truoc || ''}<div id="ds"><p class="mo">Đang tải…</p></div></div>`;
    ganNguoi();
  }
  /* Điểm vào của mọi nơi "về danh sách": luôn tải lại rồi về màn chọn môn */
  function manDsKyThi() { S.mon = null; S.khoi = null; luuPhien(); return manChonMon(); }

  async function manChonMon() {
    khungDs('Chọn môn thi');
    try {
      await taiDs();
      const $ds = document.getElementById('ds');
      if (!DS.length) { $ds.innerHTML = `<div class="the"><p>Hiện chưa có bài thi nào đang mở cho em.</p><button class="nut" id="tai-lai">Tải lại</button></div>`; document.getElementById('tai-lai').onclick = manChonMon; return; }
      const nhom = nhomTheo(DS, k => k.mon);
      const tenCac = Object.keys(nhom).sort((x, y) => x.localeCompare(y, 'vi'));
      $ds.innerHTML = `<p class="mo">Em chọn môn muốn thi.</p><div class="luoi-chon">${tenCac.map(m => `<button class="the chon-the" data-mon="${esc(m)}"><b>${esc(tenMon(m))}</b><span class="mo">${nhom[m].length} bài thi đang mở</span></button>`).join('')}</div>`;
      $ds.querySelectorAll('button[data-mon]').forEach(b => b.onclick = () => { S.mon = b.dataset.mon; S.khoi = null; luuPhien(); manChonKhoi(); });
    } catch (e) { loi(e, '#ds'); }
  }

  async function manChonKhoi() {
    khungDs('Chọn khối thi', tenMon(S.mon), `<div class="hang" style="margin-bottom:12px"><button class="nut nho" id="doi-mon">← Đổi môn</button></div>`);
    document.getElementById('doi-mon').onclick = manDsKyThi;
    try {
      if (!DS) await taiDs();
      const $ds = document.getElementById('ds');
      const nhom = nhomTheo(DS.filter(k => k.mon === S.mon), k => k.khoi);
      const cac = Object.keys(nhom).sort((x, y) => soKhoi(x) - soKhoi(y));
      if (!cac.length) return manDsKyThi();
      $ds.innerHTML = `<p class="mo">Em chọn khối của bài thi${khoiCuaEm() ? ` (em đang học khối ${esc(khoiCuaEm())})` : ''}.</p><div class="luoi-chon">${cac.map(g => `<button class="the chon-the ${g && g === khoiCuaEm() ? 'cua-em' : ''}" data-khoi="${esc(g)}"><b>${esc(tenKhoi(g))}</b><span class="mo">${nhom[g].length} bài thi đang mở</span></button>`).join('')}</div>`;
      $ds.querySelectorAll('button[data-khoi]').forEach(b => b.onclick = () => { S.khoi = b.dataset.khoi; luuPhien(); manBaiThi(); });
    } catch (e) { loi(e, '#ds'); }
  }

  async function manBaiThi() {
    const th = laKhoiTH(S.khoi);
    khungDs('Chọn bài thi', `${tenMon(S.mon)} · ${tenKhoi(S.khoi)}`, `<div class="hang" style="margin-bottom:12px"><button class="nut nho" id="doi-khoi">← Đổi khối</button><button class="nut nho" id="doi-mon">Đổi môn</button></div>`);
    theoKieu(th);
    document.getElementById('doi-khoi').onclick = manChonKhoi;
    document.getElementById('doi-mon').onclick = manDsKyThi;
    try {
      await taiDs();
      const ds = DS.filter(k => k.mon === S.mon && k.khoi === S.khoi);
      const $ds = document.getElementById('ds');
      if (!ds.length) { $ds.innerHTML = `<div class="the"><p>Hiện chưa có bài thi nào đang mở cho môn và khối này.</p><button class="nut" id="tai-lai">Tải lại</button></div>`; document.getElementById('tai-lai').onclick = manBaiThi; return; }
      $ds.innerHTML = ds.map(k => {
        const het = !k.dangLam && k.daLam >= k.soLan;
        return `<section class="the ky-thi"><div><h3>${esc(k.ten)}</h3><div class="hang mo">
          <span>⏱ ${k.phut} phút</span>${k.soCau ? `<span>${k.soCau} câu</span>` : ''}${k.diemToiDa ? `<span>${fmtDiem(k.diemToiDa)} điểm</span>` : ''}
          <span>Đã làm ${k.daLam}/${k.soLan} lần</span></div></div>
          <div class="hang">${k.xem ? `<button class="nut" data-xem="${esc(k.xem)}">Xem kết quả</button>` : ''}
          ${k.dangLam ? `<button class="nut chinh" data-ma="${esc(k.ma)}">Làm tiếp</button>` : het ? '<span class="nhan xanh">Đã hoàn thành</span>' : `<button class="nut chinh" data-ma="${esc(k.ma)}" data-moi="1">Vào thi</button>`}</div></section>`;
      }).join('');
      $ds.querySelectorAll('button[data-ma]').forEach(b => b.onclick = () => {
        const k = ds.find(x => x.ma === b.dataset.ma);
        if (!b.dataset.moi) return vaoThi(k.ma, th);
        hoi(`<h2>${esc(k.ten)}</h2><p>Thời gian làm bài: <b>${k.phut} phút</b>. Đồng hồ bắt đầu đếm ngược ngay khi em bấm <b>Bắt đầu</b> và không dừng lại khi em thoát ra.</p><p class="mo">Bài làm được lưu trên máy liên tục. Hết giờ, bài tự động được nộp.</p>`, 'Bắt đầu', () => vaoThi(k.ma, th));
      });
      $ds.querySelectorAll('button[data-xem]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        try { const j = await api('xemBai', { maBai: b.dataset.xem }); manKetQua(j, false, th, true); } catch (e) { b.disabled = false; loi(e, '#ds'); }
      });
    } catch (e) { loi(e, '#ds'); }
  }

  function hoi(html, nutOk, ok, nutHuy = 'Quay lại') {
    $hop.innerHTML = `${html}<div class="hang" style="justify-content:flex-end;margin-top:16px"><button class="nut" value="huy">${esc(nutHuy)}</button><button class="nut chinh" value="ok">${esc(nutOk)}</button></div>`;
    $hop.querySelectorAll('button').forEach(b => b.onclick = () => { $hop.close(); if (b.value === 'ok') ok(); });
    $hop.showModal();
  }

  /* ===== 4. Phòng thi ===== */
  let T = null; // bài đang làm
  async function vaoThi(maKT, th) {
    $app.innerHTML = `<div class="khung"><div class="the"><p>Đang mở đề…</p></div></div>`;
    try {
      const j = await api('batDau', { kyThi: maKT, ten: S.ten, lop: S.lop });
      T = { maKT, maBai: j.maBai, maDe: j.maDe, ten: j.ten, cau: j.cau, ketThuc: j.ketThuc, lech: j.bayGio - Date.now(), phut: j.phut, th: !!th };
      T.tl = JSON.parse(localStorage.getItem('thi_tl_' + j.maBai) || 'null') || j.cau.map(() => null);
      T.roiTrang = +localStorage.getItem('thi_roi_' + j.maBai) || 0;
      S.dangThi = maKT; S.dangTH = !!th; luuPhien();
      theoKieu(th);
      vePhongThi();
    } catch (e) { $app.innerHTML = `<div class="khung"><div class="the"><button class="nut" id="ve">← Danh sách bài thi</button></div></div>`; document.getElementById('ve').onclick = manDsKyThi; S.dangThi = null; luuPhien(); loi(e); }
  }

  function vePhongThi() {
    if (T.th) return vePhongThiTH();
    let html = '', phanTruoc = '';
    const dem = {};
    T.cau.forEach((q, i) => {
      dem[q.dang] = (dem[q.dang] || 0) + 1;
      if (q.dang !== phanTruoc) { phanTruoc = q.dang; html += `<h2 class="phan-tieu-de">${PHAN[q.dang] || DANG[q.dang]}</h2><p class="mo">${HUONG_DAN[q.dang]}</p>`; }
      html += `<section class="the cau" id="c${i}" data-i="${i}"><span class="diem">${fmtDiem(q.diem)} đ</span><div class="nd"><span class="so">Câu ${dem[q.dang]}.</span>${hinh(q.nd)}</div>${oTraLoi(q, i)}</section>`;
    });
    $app.innerHTML = `<div class="thanh-thi"><div class="trong"><div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(T.ten)}</b><span class="mo">Mã đề ${esc(T.maDe)} · ${esc(S.ten)} · ${esc(S.lop)}</span></div>
      <div class="dong-ho" id="dh" role="timer" aria-label="Thời gian còn lại">--:--</div></div><div class="tien-do"><i id="td"></i></div></div>
      <div class="khung"><nav class="the" aria-label="Danh sách câu"><div class="hang cach"><b>Câu đã làm: <span id="sl">0</span>/${T.cau.length}</b></div><div class="o-so" id="oso" style="margin-top:10px">${T.cau.map((q, i) => `<a href="#c${i}" data-i="${i}">${i + 1}</a>`).join('')}</div></nav>
      ${html}</div>
      <div class="day-nop"><div class="trong"><span class="mo" id="luu">Bài làm được lưu tự động trên máy</span><button class="nut chinh" id="nop">Nộp bài</button></div></div>`;
    // khôi phục câu trả lời
    T.cau.forEach((q, i) => datLai(q, i, T.tl[i]));
    $app.querySelectorAll('.cau').forEach(el => {
      el.addEventListener('input', () => ghiNhan(+el.dataset.i));
      el.addEventListener('change', () => ghiNhan(+el.dataset.i));
    });
    document.getElementById('nop').onclick = () => {
      // Học sinh phải làm đủ mọi câu, mọi phần mới được nộp (hết giờ thì app tự nộp)
      const thieu = T.cau.map((q, i) => i).filter(i => !daTraLoi(T.tl[i]));
      if (thieu.length) {
        const ten = i => { const q = T.cau[i]; return DANG[q.dang] + ' – câu ' + T.cau.slice(0, i + 1).filter(x => x.dang === q.dang).length; };
        $hop.innerHTML = `<h2>Em chưa làm xong bài</h2><div class="bao vang">Em phải làm đủ tất cả các câu ở mọi phần rồi mới nộp được bài. Còn <b>${thieu.length}</b> câu chưa làm:</div><ul>${thieu.slice(0, 12).map(i => `<li>${esc(ten(i))}</li>`).join('')}${thieu.length > 12 ? '<li>…</li>' : ''}</ul><div class="hang" style="justify-content:flex-end;margin-top:16px"><button class="nut chinh" value="ok">Làm tiếp</button></div>`;
        $hop.querySelector('button').onclick = () => { $hop.close(); const el = document.getElementById('c' + thieu[0]); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('nhac'); setTimeout(() => el.classList.remove('nhac'), 2500); } };
        $hop.showModal();
        return;
      }
      hoi(`<h2>Nộp bài?</h2><p>Em đã làm tất cả các câu.</p><p class="mo">Sau khi nộp, em không sửa được bài nữa.</p>`, 'Nộp bài', nopBai, 'Làm tiếp');
    };
    capNhatTienDo();
    batDongHo();
  }
  function oTraLoi(q, i) {
    if (q.dang === 'TN') return `<div class="lua-chon" role="radiogroup">${q.o.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"><span class="chu-cai">${'ABCD'[j]}.</span><span>${hinh(o)}</span></label>`).join('')}</div>`;
    if (q.dang === 'DS') return `<table class="ds"><tbody>${q.y.map((y, j) => `<tr><td><b>${'abcd'[j]})</b> ${hinh(y)}</td><td style="width:1%"><div class="chon-ds" role="radiogroup" aria-label="Ý ${'abcd'[j]}"><label><input type="radio" name="q${i}_${j}" value="1">Đúng</label><label><input type="radio" name="q${i}_${j}" value="0">Sai</label></div></td></tr>`).join('')}</tbody></table>`;
    if (q.dang === 'TLN') return `<label class="truong" style="margin:0">Câu trả lời<input type="text" name="q${i}" maxlength="200" autocomplete="off"></label>`;
    return `<textarea name="q${i}" maxlength="5000" rows="7" aria-label="Bài làm câu tự luận"></textarea>`;
  }
  /* Đổi mã hình trong nội dung câu hỏi thành ảnh */
  function hien(s, lop) {
    let html = esc(s).replace(/\[\[anh:([\w\/-]+)\]\]/g, (_, p) => `<img class="th-anh ${lop || ''}" src="tieu-hoc/anh/${p}.jpg" alt="Hình minh họa" loading="lazy">`)
      .replace(/\[\[hinh:([^\]]+)\]\]/g, (_, e) => `<span class="hinh-bt ${lop || ''}" role="img" aria-label="Hình minh họa">${e}</span>`);
    return html;
  }
  const chiChu = s => String(s || '').replace(/\[\[[^\]]*\]\]/g, '').trim();
  const coHinh = s => /\[\[(anh|hinh):/.test(String(s || ''));
  const tachHinh = s => { const hinh = (String(s).match(/\[\[(anh|hinh):[^\]]*\]\]/g) || []).join(' '); return { chu: chiChu(s), hinh }; };
  function vePhongThiTH() {
    const n = T.cau.length;
    $app.innerHTML = `<div class="thanh-thi"><div class="trong"><div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(T.ten)}</b><span class="mo">${esc(S.ten)} · ${esc(tenLop(S.lop))} · Đề ${esc(T.maDe)}</span></div>
      <div class="dong-ho" id="dh" role="timer" aria-label="Thời gian còn lại">--:--</div></div><div class="tien-do"><i id="td"></i></div></div>
      <div class="khung th-khung"><nav class="the th-oso" aria-label="Danh sách câu"><div class="hang cach"><b>Em đã làm <span id="sl">0</span>/${n} câu</b><span class="mo">Bấm số để chuyển câu</span></div>
      <div class="o-so" id="oso" style="margin-top:10px">${T.cau.map((q, i) => `<a href="#" data-i="${i}" aria-label="Câu ${i + 1}">${i + 1}</a>`).join('')}</div></nav>
      ${T.cau.map((q, i) => `<section class="the cau th-cau an" id="c${i}" data-i="${i}"><div class="th-dau"><span class="th-so">Câu ${i + 1}<small>/${n}</small></span><span class="diem">${fmtDiem(q.diem)} điểm</span></div>${oCau(q, i)}</section>`).join('')}
      <div class="th-dieu-huong"><button class="nut to" id="lui">← Câu trước</button><button class="nut chinh to" id="toi">Câu sau →</button></div></div>
      <div class="day-nop"><div class="trong"><span class="mo" id="luu">Bài làm được lưu tự động trên máy</span><button class="nut chinh" id="nop">Nộp bài</button></div></div>`;
    T.cau.forEach((q, i) => datLai(q, i, T.tl[i]));
    $app.querySelectorAll('.cau').forEach(el => {
      el.addEventListener('change', () => { ghiNhan(+el.dataset.i); });
      el.addEventListener('input', () => ghiNhan(+el.dataset.i));
    });
    $app.querySelectorAll('#oso a').forEach(a => a.onclick = ev => { ev.preventDefault(); denCau(+a.dataset.i); });
    document.getElementById('lui').onclick = () => denCau(T.dang - 1);
    document.getElementById('toi').onclick = () => {
      const thieu = T.cau.map((q, i) => i).filter(i => !daTraLoi(T.tl[i]));
      if (T.dang < n - 1) return denCau(T.dang + 1);
      if (thieu.length) return denCau(thieu[0]);
      document.getElementById('nop').click();
    };
    document.getElementById('nop').onclick = () => {
      const thieu = T.cau.map((q, i) => i).filter(i => !daTraLoi(T.tl[i]));
      if (thieu.length) {
        $hop.innerHTML = `<h2>Em chưa làm xong bài</h2><div class="bao vang">Em còn <b>${thieu.length}</b> câu chưa làm: câu ${thieu.map(i => i + 1).join(', ')}. Em làm hết rồi mới nộp bài nhé.</div><div class="hang" style="justify-content:flex-end;margin-top:16px"><button class="nut chinh to" value="ok">Làm tiếp câu ${thieu[0] + 1}</button></div>`;
        $hop.querySelector('button').onclick = () => { $hop.close(); denCau(thieu[0]); };
        $hop.showModal();
        return;
      }
      hoi(`<h2>Nộp bài nhé?</h2><p>Em đã làm hết ${n} câu.</p><p class="mo">Sau khi nộp, em không sửa được bài nữa.</p>`, 'Nộp bài', nopBai, 'Xem lại bài');
    };
    T.dang = Math.max(0, T.tl.findIndex(x => !daTraLoi(x)));
    denCau(T.dang);
    capNhatTienDo();
    batDongHo();
  }
  function denCau(i) {
    const n = T.cau.length;
    if (i < 0 || i >= n) return;
    T.dang = i;
    $app.querySelectorAll('.th-cau').forEach(el => el.classList.toggle('an', +el.dataset.i !== i));
    $app.querySelectorAll('#oso a').forEach(a => a.classList.toggle('dang', +a.dataset.i === i));
    document.getElementById('lui').disabled = i === 0;
    document.getElementById('toi').textContent = i < n - 1 ? 'Câu sau →' : 'Nộp bài ✓';
    window.scrollTo({ top: 0 });
  }
  /* Câu nối / sắp xếp ghi trong nội dung:
     nối:    "Đề\n1. X\n2. Y\n---\na. P\nb. Q\n[[noi]]"  → đáp án "1-b, 2-a"
     sắp xếp: "Đề\n(1) X\n(2) Y\n(3) Z\n[[sapxep]]"     → đáp án "2-1-3" (thứ tự số của các bước) */
  function phanTich(nd) {
    const dong = String(nd).split('\n').map(x => x.trim()).filter(Boolean);
    const dau = [], trai = [], phai = [], buoc = [];
    let sauGach = false;
    const kieu = /\[\[noi\]\]/.test(nd) ? 'noi' : /\[\[sapxep\]\]/.test(nd) ? 'sapxep' : '';
    dong.forEach(x => {
      if (x === '---') { sauGach = true; return; }
      let m;
      if (kieu === 'noi' && !sauGach && (m = x.match(/^(\d+)\.\s*(.*)$/))) trai.push(m[2]);
      else if (kieu === 'noi' && sauGach && (m = x.match(/^([a-d])\.\s*(.*)$/))) phai.push(m[2]);
      else if (kieu === 'sapxep' && (m = x.match(/^\((\d+)\)\s*(.*)$/))) buoc.push(m[2]);
      else dau.push(x);
    });
    return { kieu, dau: dau.join(' '), trai, phai, buoc };
  }
  const muc = (s, lop) => { const t = tachHinh(s); return `${t.hinh ? hien(t.hinh, lop) : ''}${t.chu ? `<span>${esc(t.chu)}</span>` : ''}`; };
  /* Một câu: đề (chữ + hình) và phần trả lời */
  function oCau(q, i) {
    const pt = q.dang === 'TLN' ? phanTich(q.nd) : { kieu: '' };
    const de = tachHinh(pt.kieu ? pt.dau : q.nd);
    let html = `<div class="nd th-nd">${esc(de.chu)}</div>${de.hinh ? `<div class="th-hinh">${hien(de.hinh, 'to')}</div>` : ''}`;
    if (q.dang === 'TN') {
      const toanHinh = q.o.every(o => coHinh(o) && !chiChu(o));
      html += `<div class="lua-chon th-chon ${toanHinh ? 'chon-hinh' : ''} ${q.o.length === 2 ? 'hai' : ''}" role="radiogroup" aria-label="Chọn đáp án câu ${i + 1}">${q.o.map((o, j) =>
        `<label><input type="radio" name="q${i}" value="${j}"><span class="chu-cai">${'ABCD'[j]}</span><span class="th-pa">${muc(o, 'nho')}</span></label>`).join('')}</div>`;
    } else if (q.dang === 'DS') {
      html += `<p class="mo">Em chọn <b>Đ</b> (đúng) hoặc <b>S</b> (sai) cho từng ý.</p><table class="ds th-ds"><tbody>${q.y.map((y, j) => `<tr><td><b>${'abcd'[j]})</b> ${muc(y, 'nho')}</td><td style="width:1%"><div class="chon-ds" role="radiogroup" aria-label="Ý ${'abcd'[j]}"><label><input type="radio" name="q${i}_${j}" value="1">Đ</label><label><input type="radio" name="q${i}_${j}" value="0">S</label></div></td></tr>`).join('')}</tbody></table>`;
    } else if (pt.kieu === 'noi') {
      const ab = 'abcd';
      html += `<div class="th-noi"><div class="th-cot"><p class="mo">Cột A</p>${pt.trai.map((t, k) => `<div class="th-the"><b class="th-nhan">${k + 1}</b><span class="th-pa">${muc(t, 'nho')}</span>
          <select class="th-sel" data-k="${k}" aria-label="Nối ${k + 1} với"><option value="">Nối với…</option>${pt.phai.map((_, j) => `<option value="${ab[j]}">${ab[j]}</option>`).join('')}</select></div>`).join('')}</div>
        <div class="th-cot"><p class="mo">Cột B</p>${pt.phai.map((t, j) => `<div class="th-the"><b class="th-nhan b">${ab[j]}</b><span class="th-pa">${muc(t, 'nho')}</span></div>`).join('')}</div></div>`;
    } else if (pt.kieu === 'sapxep') {
      html += `<div class="th-cot">${pt.buoc.map((t, k) => `<div class="th-the"><b class="th-nhan">(${k + 1})</b><span class="th-pa">${muc(t, 'nho')}</span></div>`).join('')}</div>
        <p class="mo" style="margin-top:12px">Em chọn số của việc làm ở từng bước:</p><div class="th-buoc">${pt.buoc.map((_, k) => `<label>Bước ${k + 1}<select class="th-sel" data-k="${k}"><option value="">…</option>${pt.buoc.map((__, j) => `<option value="${j + 1}">(${j + 1})</option>`).join('')}</select></label>`).join('')}</div>`;
    } else if (q.dang === 'TLN') {
      html += `<label class="truong" style="margin:0">Em viết câu trả lời<input type="text" name="q${i}" maxlength="200" autocomplete="off" class="th-o"></label>`;
    } else {
      html += `<p class="mo">Em viết câu trả lời vào ô dưới đây. Thầy cô sẽ chấm phần này.</p><textarea name="q${i}" maxlength="5000" rows="6" aria-label="Bài làm" class="th-o"></textarea>`;
    }
    return html;
  }
  function docTraLoi(q, i) {
    const el = document.getElementById('c' + i);
    if (q.dang === 'TN') { const c = el.querySelector('input:checked'); return c ? +c.value : null; }
    if (q.dang === 'DS') return q.y.map((_, j) => { const c = el.querySelector(`input[name="q${i}_${j}"]:checked`); return c ? c.value === '1' : null; });
    const sel = [...el.querySelectorAll('select.th-sel')];
    if (sel.length) {
      if (sel.some(x => !x.value)) return sel.some(x => x.value) ? { nhap: sel.map(x => x.value) } : null;
      return /\[\[noi\]\]/.test(q.nd) ? sel.map((x, k) => `${k + 1}-${x.value}`).join(', ') : sel.map(x => x.value).join('-');
    }
    return el.querySelector('input,textarea').value;
  }
  function datLai(q, i, v) {
    if (v == null) return;
    const el = document.getElementById('c' + i);
    if (q.dang === 'TN') { const c = el.querySelector(`input[value="${v}"]`); if (c) c.checked = true; }
    else if (q.dang === 'DS') v.forEach((x, j) => { if (x != null) { const c = el.querySelector(`input[name="q${i}_${j}"][value="${x ? 1 : 0}"]`); if (c) c.checked = true; } });
    else {
      const sel = [...el.querySelectorAll('select.th-sel')];
      if (sel.length) {
        const ds = v && v.nhap ? v.nhap : String(v).split(/,\s*|-(?=\d)|-$/).map(x => x.includes('-') ? x.split('-')[1] : x);
        sel.forEach((x, k) => { if (ds[k] != null) x.value = ds[k]; });
      } else el.querySelector('input,textarea').value = v;
    }
  }
  const daTraLoi = x => Array.isArray(x) ? x.every(v => v != null) : (x != null && typeof x !== 'object' && String(x).trim() !== '');
  function ghiNhan(i) {
    T.tl[i] = docTraLoi(T.cau[i], i);
    localStorage.setItem('thi_tl_' + T.maBai, JSON.stringify(T.tl));
    capNhatTienDo();
  }
  function capNhatTienDo() {
    let n = 0;
    T.tl.forEach((x, i) => { const ok = daTraLoi(x); if (ok) n++; document.querySelector(`#oso a[data-i="${i}"]`)?.classList.toggle('xong', ok); });
    document.getElementById('sl').textContent = n;
  }
  function batDongHo() {
    clearInterval(T.hen);
    const tong = T.phut * 60000;
    const $dh = document.getElementById('dh'), $td = document.getElementById('td');
    let baoNam = false, baoMot = false;
    const tick = () => {
      const con = T.ketThuc - (Date.now() + T.lech);
      const s = Math.max(0, Math.ceil(con / 1000));
      const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
      $dh.textContent = (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
      $dh.classList.toggle('sap-het', s <= 300 && s > 60); $dh.classList.toggle('gap', s <= 60);
      $td.style.width = Math.min(100, 100 * (1 - con / tong)) + '%';
      if (s <= 300 && !baoNam && s > 60) { baoNam = true; nhacNho('Còn 5 phút. Em kiểm tra lại bài nhé.'); }
      if (s <= 60 && !baoMot) { baoMot = true; nhacNho('Còn 1 phút! Hết giờ bài sẽ tự nộp.'); }
      if (con <= 0) { clearInterval(T.hen); nopBai(true); }
    };
    tick(); T.hen = setInterval(tick, 500);
  }
  function nhacNho(t) { const el = document.getElementById('luu'); if (el) { el.textContent = t; el.style.color = 'var(--sai)'; el.style.fontWeight = '700'; } }
  document.addEventListener('visibilitychange', () => {
    if (T && !T.xong && document.visibilityState === 'hidden') { T.roiTrang++; localStorage.setItem('thi_roi_' + T.maBai, T.roiTrang); }
  });
  window.addEventListener('beforeunload', e => { if (T && !T.xong) { e.preventDefault(); e.returnValue = ''; } });

  async function nopBai(hetGio) {
    if (T.dangNop) return; T.dangNop = true; const th0 = T.th;
    T.cau.forEach((q, i) => { if (document.getElementById('c' + i)) T.tl[i] = docTraLoi(q, i); });
    localStorage.setItem('thi_tl_' + T.maBai, JSON.stringify(T.tl));
    const $nop = document.getElementById('nop'); if ($nop) { $nop.disabled = true; $nop.textContent = 'Đang nộp…'; }
    try {
      const j = await api('nopBai', { maBai: T.maBai, traLoi: T.tl.map(x => x && typeof x === 'object' && !Array.isArray(x) ? '' : x), roiTrang: T.roiTrang });
      clearInterval(T.hen); T.xong = true;
      localStorage.removeItem('thi_tl_' + T.maBai); localStorage.removeItem('thi_roi_' + T.maBai);
      S.dangThi = null; luuPhien();
      manKetQua(j, hetGio, th0);
    } catch (e) {
      T.dangNop = false;
      if ($nop) { $nop.disabled = false; $nop.textContent = 'Nộp lại'; }
      if (e.hetHan) return loi(e);
      hoi(`<h2>Chưa nộp được bài</h2><div class="bao loi">${esc(e.message)}</div><p>Bài làm của em vẫn được lưu trên máy. Em bấm <b>Thử lại</b>.</p>`, 'Thử lại', () => nopBai(hetGio), 'Đóng');
    }
  }

  /* ===== 5. Kết quả (và xem lại từng câu đúng, sai) ===== */
  const NHAN_KET = { dung: ['Đúng', 'xanh'], mot: ['Đúng một phần', 'vang'], sai: ['Sai', 'do'], cho: ['Chờ thầy cô chấm', 'vang'] };
  const trangTL = v => v ? `<div class="bai-tl">${esc(v)}</div>` : '<div class="mo">(Em không trả lời)</div>';
  function veChiTiet(ct, coDapAn, th) {
    const dem = {};
    return ct.map((q, i) => {
      dem[q.dang] = (dem[q.dang] || 0) + 1;
      const so = th ? `Câu ${i + 1}` : `${DANG[q.dang]} · câu ${dem[q.dang]}`;
      const nh = NHAN_KET[q.ket] || ['', ''];
      let than = '';
      if (q.dang === 'TN') {
        than = `<div class="xem-pa">${q.o.map((o, j) => {
          const chon = q.chon === j, dung = coDapAn && q.d === j;
          return `<div class="${chon ? 'chon' : ''} ${dung ? 'dap-an' : ''}"><b>${'ABCD'[j]}.</b> ${hinh(o)}${chon ? ' <span class="nhan">Em chọn</span>' : ''}${dung ? ' <span class="nhan xanh">Đáp án đúng</span>' : ''}</div>`;
        }).join('')}</div>${q.chon < 0 ? '<div class="mo">(Em không chọn phương án nào)</div>' : ''}`;
      } else if (q.dang === 'DS') {
        than = `<div class="xem-pa">${q.y.map((y, j) => {
          const c = q.chon[j], ok = q.yDung[j];
          return `<div class="${ok ? 'y-dung' : 'y-sai'}"><b>${'abcd'[j]})</b> ${hinh(y)} <span class="mo">— Em chọn: <b>${c === 1 ? 'Đúng' : c === 0 ? 'Sai' : 'chưa chọn'}</b> ${ok ? '✓' : '✗'}${coDapAn ? ` · Đáp án: <b>${q.d[j] ? 'Đúng' : 'Sai'}</b>` : ''}</span></div>`;
        }).join('')}</div>`;
      } else {
        than = `<div class="mo">Bài làm của em:</div>${trangTL(q.tl)}`;
        if (q.tc) than += `<ul class="tieu-chi">${q.tc.map((v, j) => `<li class="${v ? 'y-dung' : 'y-sai'}">Ý ${j + 1}: ${v ? 'có trong bài làm ✓' : 'chưa có ✗'}</li>`).join('')}</ul>`;
        if (coDapAn && q.r) than += `<div class="mo" style="margin-top:8px">Đáp án gợi ý:</div><div class="bai-tl dap-an">${esc(q.r)}</div>`;
      }
      const nd = hinh(String(q.nd).replace(/\[\[(noi|sapxep)\]\]/g, '').replace(/\n---\n/g, '\n'));
      return `<section class="the xem-cau ket-${q.ket}"><div class="hang cach"><b>${esc(so)}</b><span class="hang"><span class="nhan ${nh[1]}">${nh[0]}</span><span class="mo">${fmtDiem(q.diem)} đ</span></span></div><div class="nd xem-nd">${nd}</div>${than}</section>`;
    }).join('');
  }
  function manKetQua(j, hetGio, th, xemLai) {
    const k = j.ketQua, cau = (T && T.cau) || [];
    T = null;
    theoKieu(th);
    let noiDung = '<p>Bài làm của em đã được lưu. Thầy cô sẽ thông báo điểm sau.</p>';
    if (k && th) {
      const nguyen = x => Math.floor((+x || 0) + 0.5); // TT27: điểm số nguyên, 0,5 làm tròn lên
      const ct = j.chiTiet || cau;
      // Bài đánh giá bằng nhận xét (TNXH/STEAM 2, 3): mọi câu trắc nghiệm 1 điểm → hiện số câu đúng và mức
      const nhanXet = ct.length && ct.every(q => q.dang === 'TN' && +q.diem === 1);
      if (nhanXet) {
        const d = Math.round(+k.tong || 0), n = ct.length;
        const m = d >= 9 ? ['Hoàn thành tốt', 'Tuyệt vời! Em nắm rất chắc bài.'] : d >= 5 ? ['Hoàn thành', 'Em làm bài tốt. Cùng ôn thêm nhé!'] : ['Chưa hoàn thành', 'Em cần ôn lại bài thêm. Cố lên nhé!'];
        noiDung = `<p class="mo">Em làm đúng</p><div class="diem-to">${d}/${n} câu</div><p class="th-muc">${m[0]}</p><p class="th-khen">${m[1]}</p>`;
      } else if (k.coTL) {
        noiDung = `<p class="mo">Điểm phần máy chấm</p><div class="diem-to">${fmtDiem(k.tong)}</div><p class="th-khen">Em đã làm xong bài!</p><p class="mo">Phần tự luận thầy cô sẽ chấm rồi cộng vào. Điểm cuối cùng là số nguyên trên thang 10.</p>`;
      } else {
        const d = nguyen(k.tong);
        noiDung = `<p class="mo">Điểm của em</p><div class="diem-to">${d}</div><p class="th-khen">${d >= 9 ? 'Tuyệt vời! Em làm bài rất tốt.' : d >= 7 ? 'Em làm bài tốt lắm!' : d >= 5 ? 'Em đã cố gắng. Cùng ôn thêm nhé!' : 'Em cần ôn lại bài thêm. Cố lên nhé!'}</p>`;
      }
    } else if (k) {
      noiDung = `<p class="mo">${k.coTL ? 'Điểm phần máy chấm' : 'Điểm của em'}</p><div class="diem-to">${fmtDiem(k.tong)}</div>
        <table class="bang" style="margin:16px 0"><tbody><tr><td>Nhiều lựa chọn</td><td class="so">${fmtDiem(k.TN)}</td></tr><tr><td>Đúng/Sai</td><td class="so">${fmtDiem(k.DS)}</td></tr><tr><td>Trả lời ngắn</td><td class="so">${fmtDiem(k.TLN)}</td></tr>${!k.coTL && (+k.TL || (j.chiTiet || []).some(q => q.dang === 'TL')) ? `<tr><td>Tự luận</td><td class="so">${fmtDiem(k.TL)}</td></tr>` : ''}</tbody></table>
        ${k.coTL ? '<p class="mo">Phần tự luận sẽ được thầy cô chấm và cộng vào sau.</p>' : ''}`;
    }
    const xem = j.chiTiet ? `<h2 class="phan-tieu-de" style="margin-top:24px">Em xem lại bài làm</h2><p class="mo">${j.xemDapAn ? 'Dưới đây là câu em làm đúng, câu em làm sai và đáp án.' : 'Dưới đây là câu em làm đúng và câu em làm sai.'}</p>${veChiTiet(j.chiTiet, j.xemDapAn, th)}` : '';
    $app.innerHTML = `<div class="khung" style="max-width:${j.chiTiet ? 760 : 560}px">${dauTrang(xemLai ? (j.ten || 'Kết quả bài thi') : th ? 'Em đã nộp bài' : 'Đã nộp bài')}
      <section class="the" style="text-align:center">${hetGio ? '<div class="bao vang">Hết giờ, bài của em đã được nộp tự động.</div>' : ''}
      ${j.tre ? '<div class="bao vang">Bài được ghi nhận là nộp muộn.</div>' : ''}${noiDung}
      <button class="nut chinh${th ? ' to' : ''}" id="ve">Về danh sách bài thi</button></section>${xem}
      ${j.chiTiet ? `<div style="text-align:center;margin:16px 0"><button class="nut chinh${th ? ' to' : ''}" id="ve2">Về danh sách bài thi</button></div>` : ''}</div>`;
    document.getElementById('ve').onclick = manBaiThiHoacDs;
    const v2 = document.getElementById('ve2'); if (v2) v2.onclick = manBaiThiHoacDs;
    window.scrollTo({ top: 0 });
  }
  const manBaiThiHoacDs = () => (S.mon != null && S.khoi != null) ? manBaiThi() : manDsKyThi();

  /* ===== Khởi động ===== */
  if (!SHEET_URL) { $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Thi online GritSchools')}<div class="the bao loi">Cô chưa dán địa chỉ máy chủ (SHEET_URL) vào tệp cau-hinh.js.</div></div>`; return; }
  if (!S.tok) api('cauHinh').then(j => { S.coDS = j.coDanhSach; luuPhien(); manDangNhap(); }).catch(e => { manDangNhap(); loi(e); });
  else if (S.user && S.user.canMa) manNhapMa();
  else if (!S.ten || !S.lop) manThongTin();
  else if (S.dangThi) vaoThi(S.dangThi, S.dangTH);
  else manDsKyThi();
})();
