/* Trang thi của học sinh: đăng nhập Google → ghi họ tên, lớp → chọn kỳ thi → làm bài có đồng hồ → nộp bài */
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

  /* ===== 3. Chọn bài thi ===== */
  /* Học sinh lớp 1–5 dùng trang thi tiểu học (tieu-hoc/): chuyển sang, mang theo phiên đăng nhập */
  const laTieuHoc = l => { const x = String(l || '').trim().toUpperCase().replace(/^(LỚP|KHỐI)\s*/, '').replace(/\s+/g, ''); return /^[1-5](\D|$)/.test(x) || x === 'DEMOTH'; };
  function sangTieuHoc() {
    const P = Object.assign({}, S); delete P.dangThi;
    try { sessionStorage.setItem('thi_phien_th', JSON.stringify(P)); } catch (e) {}
    $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Trang thi tiểu học')}<div class="the"><p>Em học <b>${esc(tenLop(S.lop))}</b>, em làm bài ở trang thi tiểu học. Đang chuyển trang…</p><a class="nut chinh" href="tieu-hoc/" style="width:100%">Vào trang thi tiểu học</a></div></div>`;
    setTimeout(() => { location.href = 'tieu-hoc/'; }, 800);
  }
  async function manDsKyThi() {
    if (laTieuHoc(S.lop) && !S.dangThi) return sangTieuHoc();
    $app.innerHTML = `<div class="khung">${dauTrang('Chọn bài thi')}${theNguoi()}<div id="ds"><p class="mo">Đang tải danh sách bài thi…</p></div></div>`;
    ganNguoi();
    try {
      const j = await api('dsKyThi', { ten: S.ten, lop: S.lop });
      const $ds = document.getElementById('ds');
      if (!j.ds.length) { $ds.innerHTML = `<div class="the"><p>Hiện chưa có bài thi nào đang mở cho <b>${esc(tenLop(S.lop).replace(/^L/, 'l').replace(/^K/, 'k'))}</b>.</p><button class="nut" id="tai-lai">Tải lại</button></div>`; document.getElementById('tai-lai').onclick = manDsKyThi; return; }
      $ds.innerHTML = j.ds.map(k => {
        const het = !k.dangLam && k.daLam >= k.soLan;
        return `<section class="the ky-thi"><div><h3>${esc(k.ten)}</h3><div class="hang mo">
          <span>⏱ ${k.phut} phút</span>${k.soCau ? `<span>${k.soCau} câu</span>` : ''}${k.diemToiDa ? `<span>${fmtDiem(k.diemToiDa)} điểm</span>` : ''}
          <span>Đã làm ${k.daLam}/${k.soLan} lần</span></div></div>
          ${k.dangLam ? `<button class="nut chinh" data-ma="${esc(k.ma)}">Làm tiếp</button>` : het ? '<span class="nhan xanh">Đã hoàn thành</span>' : `<button class="nut chinh" data-ma="${esc(k.ma)}" data-moi="1">Vào thi</button>`}</section>`;
      }).join('');
      $ds.querySelectorAll('button[data-ma]').forEach(b => b.onclick = () => {
        const k = j.ds.find(x => x.ma === b.dataset.ma);
        if (!b.dataset.moi) return vaoThi(k.ma);
        hoi(`<h2>${esc(k.ten)}</h2><p>Thời gian làm bài: <b>${k.phut} phút</b>. Đồng hồ bắt đầu đếm ngược ngay khi em bấm <b>Bắt đầu</b> và không dừng lại khi em thoát ra.</p><p class="mo">Bài làm được lưu trên máy liên tục. Hết giờ, bài tự động được nộp.</p>`, 'Bắt đầu', () => vaoThi(k.ma));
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
  async function vaoThi(maKT) {
    $app.innerHTML = `<div class="khung"><div class="the"><p>Đang mở đề…</p></div></div>`;
    try {
      const j = await api('batDau', { kyThi: maKT, ten: S.ten, lop: S.lop });
      T = { maKT, maBai: j.maBai, maDe: j.maDe, ten: j.ten, cau: j.cau, ketThuc: j.ketThuc, lech: j.bayGio - Date.now(), phut: j.phut };
      T.tl = JSON.parse(localStorage.getItem('thi_tl_' + j.maBai) || 'null') || j.cau.map(() => null);
      T.roiTrang = +localStorage.getItem('thi_roi_' + j.maBai) || 0;
      S.dangThi = maKT; luuPhien();
      vePhongThi();
    } catch (e) { $app.innerHTML = `<div class="khung"><div class="the"><button class="nut" id="ve">← Danh sách bài thi</button></div></div>`; document.getElementById('ve').onclick = manDsKyThi; S.dangThi = null; luuPhien(); loi(e); }
  }

  function vePhongThi() {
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
  function docTraLoi(q, i) {
    const el = document.getElementById('c' + i);
    if (q.dang === 'TN') { const c = el.querySelector('input:checked'); return c ? +c.value : null; }
    if (q.dang === 'DS') return q.y.map((_, j) => { const c = el.querySelector(`input[name="q${i}_${j}"]:checked`); return c ? c.value === '1' : null; });
    return el.querySelector('input,textarea').value;
  }
  function datLai(q, i, v) {
    if (v == null) return;
    const el = document.getElementById('c' + i);
    if (q.dang === 'TN') { const c = el.querySelector(`input[value="${v}"]`); if (c) c.checked = true; }
    else if (q.dang === 'DS') v.forEach((x, j) => { if (x != null) { const c = el.querySelector(`input[name="q${i}_${j}"][value="${x ? 1 : 0}"]`); if (c) c.checked = true; } });
    else el.querySelector('input,textarea').value = v;
  }
  const daTraLoi = x => Array.isArray(x) ? x.every(v => v != null) : (x != null && String(x).trim() !== '');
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
    if (T.dangNop) return; T.dangNop = true;
    T.cau.forEach((q, i) => { if (document.getElementById('c' + i)) T.tl[i] = docTraLoi(q, i); });
    localStorage.setItem('thi_tl_' + T.maBai, JSON.stringify(T.tl));
    const $nop = document.getElementById('nop'); if ($nop) { $nop.disabled = true; $nop.textContent = 'Đang nộp…'; }
    try {
      const j = await api('nopBai', { maBai: T.maBai, traLoi: T.tl, roiTrang: T.roiTrang });
      clearInterval(T.hen); T.xong = true;
      localStorage.removeItem('thi_tl_' + T.maBai); localStorage.removeItem('thi_roi_' + T.maBai);
      S.dangThi = null; luuPhien();
      manKetQua(j, hetGio);
    } catch (e) {
      T.dangNop = false;
      if ($nop) { $nop.disabled = false; $nop.textContent = 'Nộp lại'; }
      if (e.hetHan) return loi(e);
      hoi(`<h2>Chưa nộp được bài</h2><div class="bao loi">${esc(e.message)}</div><p>Bài làm của em vẫn được lưu trên máy. Em bấm <b>Thử lại</b>.</p>`, 'Thử lại', () => nopBai(hetGio), 'Đóng');
    }
  }

  /* ===== 5. Kết quả ===== */
  function manKetQua(j, hetGio) {
    const k = j.ketQua;
    T = null;
    $app.innerHTML = `<div class="khung" style="max-width:560px">${dauTrang('Đã nộp bài')}
      <section class="the" style="text-align:center">${hetGio ? '<div class="bao vang">Hết giờ, bài của em đã được nộp tự động.</div>' : ''}
      ${j.tre ? '<div class="bao vang">Bài được ghi nhận là nộp muộn.</div>' : ''}
      ${k ? `<p class="mo">Điểm phần máy chấm</p><div class="diem-to">${fmtDiem(k.tong)}</div>
        <table class="bang" style="margin:16px 0"><tbody><tr><td>Nhiều lựa chọn</td><td class="so">${fmtDiem(k.TN)}</td></tr><tr><td>Đúng/Sai</td><td class="so">${fmtDiem(k.DS)}</td></tr><tr><td>Trả lời ngắn</td><td class="so">${fmtDiem(k.TLN)}</td></tr></tbody></table>
        ${k.coTL ? '<p class="mo">Phần tự luận sẽ được thầy cô chấm và cộng vào sau.</p>' : ''}` : '<p>Bài làm của em đã được lưu. Thầy cô sẽ thông báo điểm sau.</p>'}
      <button class="nut chinh" id="ve">Về danh sách bài thi</button></section></div>`;
    document.getElementById('ve').onclick = manDsKyThi;
  }

  /* ===== Khởi động ===== */
  if (!SHEET_URL) { $app.innerHTML = `<div class="khung" style="max-width:520px">${dauTrang('Thi online GritSchools')}<div class="the bao loi">Cô chưa dán địa chỉ máy chủ (SHEET_URL) vào tệp cau-hinh.js.</div></div>`; return; }
  if (!S.tok) api('cauHinh').then(j => { S.coDS = j.coDanhSach; luuPhien(); manDangNhap(); }).catch(e => { manDangNhap(); loi(e); });
  else if (S.user && S.user.canMa) manNhapMa();
  else if (!S.ten || !S.lop) manThongTin();
  else if (S.dangThi) vaoThi(S.dangThi);
  else manDsKyThi();
})();
