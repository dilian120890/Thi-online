/* Trang giáo viên: tải ngân hàng đề, tách thành các đề, mở/đóng kỳ thi, xem kết quả */
(function () {
  'use strict';
  const $app = document.getElementById('app'), $hop = document.getElementById('hop');
  const DANG = { TN: 'Nhiều lựa chọn', DS: 'Đúng/Sai', TLN: 'Trả lời ngắn', TL: 'Tự luận' };
  const DIEM = { TN: 0.25, DS: 1, TLN: 0.5, TL: '' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Mã hình của bộ tiểu học: [[anh:cn3/01_2_5]] → ảnh tieu-hoc/anh/cn3/01_2_5.jpg; [[hinh:💧]] → hình biểu tượng */
  const hinh = s => esc(s).replace(/\[\[anh:([\w\-./]+?)\]\]/g, (m, d) => d.includes('..') ? m : `<img class="anh-cau" src="tieu-hoc/anh/${d}.jpg" alt="" loading="lazy">`)
    .replace(/\[\[hinh:([^\]]{1,16})\]\]/g, '<span class="hinh-cau" aria-hidden="true">$1</span>');
  const rut = (s, n) => { s = String(s == null ? '' : s); if (s.length <= n) return s; let c = s.slice(0, n); const a = c.lastIndexOf('[['); if (a >= 0 && c.indexOf(']]', a) < 0) { const b = s.indexOf(']]', a); c = b >= 0 ? s.slice(0, b + 2) : c.slice(0, a); } return c + '…'; };
  const fd = x => x === '' || x == null ? '' : (Math.round(+x * 100) / 100).toString().replace('.', ',');
  const gio = t => t ? new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';
  let MK = sessionStorage.getItem('gv_mk') || '', sheetUrl = '', tab = 'hs', NH = [], KT = [], HS = [];

  async function api(action, d) {
    if (!SHEET_URL) throw new Error('Chưa dán địa chỉ máy chủ (SHEET_URL) vào tệp cau-hinh.js.');
    let r;
    try { r = await fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, matKhau: MK }, d)) }); }
    catch (e) { throw new Error('Không kết nối được máy chủ. Cô kiểm tra mạng hoặc địa chỉ SHEET_URL.'); }
    const j = await r.json().catch(() => ({ ok: false, msg: 'Máy chủ trả lời không hợp lệ. Cô kiểm tra đã triển khai Apps Script cho "Bất kỳ ai" chưa.' }));
    if (!j.ok) { if (j.auth) { MK = ''; sessionStorage.removeItem('gv_mk'); } throw new Error(j.msg || 'Có lỗi xảy ra'); }
    return j;
  }
  function bao(el, msg, loai = 'loi') { el.innerHTML = `<div class="bao ${loai}">${esc(msg)}</div>`; }

  /* ===== Đăng nhập ===== */
  function manDangNhap(msg) {
    $app.innerHTML = `<div class="khung" style="max-width:440px"><header class="dau-trang"><div class="logo" aria-hidden="true">✎</div><h1>Trang giáo viên</h1><p class="mo">Thi online GritSchools</p></header>
      <form class="the" id="f"><label class="truong">Mật khẩu giáo viên<input type="password" name="mk" required autocomplete="current-password"></label>
      <button class="nut chinh" style="width:100%">Vào</button><div id="tb">${msg ? `<div class="bao loi">${esc(msg)}</div>` : ''}</div>
      <p class="mo" style="margin-top:12px">Mật khẩu là dòng MAT_KHAU_GV trong tệp Code.gs của cô.</p></form></div>`;
    document.getElementById('f').onsubmit = async ev => {
      ev.preventDefault(); MK = new FormData(ev.target).get('mk');
      try { const j = await api('gv_dangNhap'); sheetUrl = j.sheetUrl; sessionStorage.setItem('gv_mk', MK); khung(); } catch (e) { bao(document.getElementById('tb'), e.message); }
    };
  }

  function khung() {
    $app.innerHTML = `<div class="khung rong"><div class="hang cach" style="margin:8px 0 16px"><h1 style="margin:0">Trang giáo viên</h1>
      <div class="hang"><a class="nut nho" href="index.html" target="_blank">Trang học sinh ↗</a>${sheetUrl ? `<a class="nut nho" href="${esc(sheetUrl)}" target="_blank" rel="noopener">Mở Google Sheet ↗</a>` : ''}<button class="nut nho" id="thoat">Đăng xuất</button></div></div>
      <div class="tab" role="tablist">${[['hs', '1. Học sinh'], ['nh', '2. Ngân hàng đề'], ['tao', '3. Tách đề, tạo kỳ thi'], ['kt', '4. Kỳ thi'], ['kq', '5. Kết quả'], ['sd', '6. Sơ đồ lớp']].map(([k, t]) => `<button role="tab" data-t="${k}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>
      <div id="noi"></div></div>`;
    document.getElementById('thoat').onclick = () => { MK = ''; sessionStorage.removeItem('gv_mk'); manDangNhap(); };
    $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; khung(); });
    ({ hs: tabHocSinh, nh: tabNganHang, tao: tabTao, kt: tabKyThi, kq: tabKetQua, sd: tabSoDo })[tab]();
  }
  const $noi = () => document.getElementById('noi');
  async function taiNH() { NH = (await api('gv_dsNganHang')).ds; return NH; }
  async function taiKT() { KT = (await api('gv_dsKyThi')).ds; return KT; }
  function bangDem(b) {
    const muc = [...new Set(Object.keys(b.dem).map(k => k.split('|')[1]))].sort();
    return `<table class="bang"><thead><tr><th>Dạng</th>${muc.map(m => `<th class="so">${m ? 'Mức ' + m : 'Không ghi mức'}</th>`).join('')}<th class="so">Cộng</th></tr></thead><tbody>
      ${Object.keys(DANG).filter(d => muc.some(m => b.dem[d + '|' + m])).map(d => `<tr><td>${DANG[d]}</td>${muc.map(m => `<td class="so">${b.dem[d + '|' + m] || ''}</td>`).join('')}<td class="so"><b>${muc.reduce((s, m) => s + (b.dem[d + '|' + m] || 0), 0)}</b></td></tr>`).join('')}</tbody></table>`;
  }

  /* ===== 1. Học sinh ===== */
  async function tabHocSinh() {
    $noi().innerHTML = `<section class="the"><h2>Tải danh sách học sinh</h2>
      <p class="mo">Cô chọn tệp Excel (.xlsx) hoặc .csv có cột <b>Mã học sinh</b> và <b>Họ và tên</b>; có thể thêm cột <b>Lớp</b>, <b>Email</b>. Danh sách chia theo dòng "LỚP 6G1" hoặc theo trang tính "KHỐI 6" như danh sách toàn trường cũng đọc được.</p>
      <p class="mo">Khi có danh sách, học sinh đăng nhập bằng email Google rồi nhập mã học sinh <b>một lần</b>; app gắn email với mã, tự điền họ tên, lớp. Nếu cô đã có email của các em thì ghi sẵn vào cột Email, các em không cần nhập mã.</p>
      <div class="keo-tha" id="kt" tabindex="0" role="button">Kéo tệp danh sách vào đây hoặc <b>bấm để chọn tệp</b><input type="file" id="tep" accept=".xlsx,.xls,.ods,.csv" hidden></div>
      <div id="xem"></div></section>
      <section class="the"><div class="hang cach"><h2 style="margin:0">Danh sách đã lưu</h2><input type="text" id="loc" placeholder="Lọc theo lớp, tên, mã, email" style="min-width:240px"></div><div id="ds" style="margin-top:12px"><p class="mo">Đang tải…</p></div></section>`;
    const $tep = document.getElementById('tep'), $kt = document.getElementById('kt');
    $kt.onclick = () => $tep.click(); $kt.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $tep.click(); } };
    $kt.ondragover = e => { e.preventDefault(); $kt.classList.add('dang-keo'); }; $kt.ondragleave = () => $kt.classList.remove('dang-keo');
    $kt.ondrop = e => { e.preventDefault(); $kt.classList.remove('dang-keo'); if (e.dataTransfer.files[0]) doc(e.dataTransfer.files[0]); };
    $tep.onchange = () => $tep.files[0] && doc($tep.files[0]);
    async function doc(f) {
      const $x = document.getElementById('xem'); $x.innerHTML = '<p class="mo">Đang đọc tệp…</p>';
      try {
        const r = await NhapDe.docDanhSach(f), lop = {};
        r.ds.forEach(h => lop[h.lop || '(chưa có lớp)'] = (lop[h.lop || '(chưa có lớp)'] || 0) + 1);
        $x.innerHTML = `<hr style="border:none;border-top:1px solid var(--vien);margin:20px 0"><h3>Đọc được ${r.ds.length} học sinh có mã</h3>
          <div class="chi-so">${Object.keys(lop).map(l => `<div><b>${lop[l]}</b><span class="mo">${esc(l)}</span></div>`).join('')}</div>
          ${r.thieuMa.length ? `<div class="bao vang"><b>${r.thieuMa.length} em chưa có mã học sinh</b> nên chưa được thêm: ${r.thieuMa.map(h => esc(h.ten) + ' (' + esc(h.lop) + ')').join(', ')}. Cô bổ sung mã trong tệp rồi tải lại, hoặc gõ thêm vào trang tính HocSinh.</div>` : ''}
          ${r.trungMa.length ? `<div class="bao loi">Có mã bị trùng: ${r.trungMa.map(esc).join(', ')}. Mỗi mã chỉ giữ một em; cô kiểm tra lại tệp.</div>` : ''}
          <p class="mo">Lớp được ghi theo dòng "LỚP …" hoặc tên trang tính "KHỐI …". Khi tạo kỳ thi, cô ghi lớp đúng như ở đây (ví dụ <b>6G1</b> hoặc <b>Khối 7</b>); ghi <b>6</b> là cả khối 6.</p>
          <div class="cuon" style="margin:12px 0;max-height:300px"><table class="bang"><thead><tr><th>Mã HS</th><th>Họ và tên</th><th>Lớp</th><th>Email</th></tr></thead><tbody>${r.ds.slice(0, 500).map(h => `<tr><td>${esc(h.ma)}</td><td>${esc(h.ten)}</td><td>${esc(h.lop)}</td><td class="mo">${esc(h.email)}</td></tr>`).join('')}</tbody></table></div>
          <div class="hang"><label class="hang"><input type="checkbox" id="thay"> Xoá những em không có trong tệp này</label><button class="nut chinh" id="luu">Lưu ${r.ds.length} học sinh</button></div><div id="tb"></div>`;
        document.getElementById('luu').onclick = async ev => {
          const b = ev.target; b.disabled = true; b.textContent = 'Đang lưu…';
          try { const j = await api('gv_luuHocSinh', { ds: r.ds, thayThe: document.getElementById('thay').checked }); bao(document.getElementById('tb'), `Đã lưu: thêm ${j.them} em, cập nhật ${j.sua} em. Danh sách có ${j.tong} em.`, 'xanh'); b.textContent = 'Đã lưu'; tai(); }
          catch (e) { b.disabled = false; b.textContent = 'Lưu lại'; bao(document.getElementById('tb'), e.message); }
        };
      } catch (e) { bao($x, e.message); }
    }
    const ve = () => {
      const loc = document.getElementById('loc').value.trim().toLowerCase();
      const ds = HS.filter(h => !loc || (h.ma + ' ' + h.ten + ' ' + h.lop + ' ' + h.email).toLowerCase().includes(loc));
      const gan = HS.filter(h => h.email).length;
      document.getElementById('ds').innerHTML = !HS.length ? '<p class="mo">Chưa có danh sách. Khi chưa có danh sách, học sinh tự ghi họ tên và lớp lúc vào thi.</p>'
        : `<div class="chi-so" style="margin-bottom:12px"><div><b>${HS.length}</b><span class="mo">học sinh</span></div><div><b>${gan}</b><span class="mo">đã gắn email</span></div><div><b>${HS.length - gan}</b><span class="mo">chưa đăng nhập</span></div></div>
        <div class="cuon"><table class="bang"><thead><tr><th>Lớp</th><th>Mã HS</th><th>Họ và tên</th><th>Email đã gắn</th><th></th></tr></thead><tbody>
        ${ds.map(h => `<tr><td>${esc(h.lop)}</td><td>${esc(h.ma)}</td><td>${esc(h.ten)}</td><td class="mo">${esc(h.email)}</td><td>${h.email ? `<button class="nut nho" data-bo="${esc(h.ma)}" title="Dùng khi em gắn nhầm tài khoản">Bỏ gắn email</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
      document.querySelectorAll('[data-bo]').forEach(b => b.onclick = async () => {
        if (!confirm('Bỏ gắn email của mã ' + b.dataset.bo + '? Lần sau em đăng nhập sẽ phải nhập lại mã.')) return;
        try { await api('gv_boGan', { ma: b.dataset.bo }); tai(); } catch (e) { alertLoi(e); }
      });
    };
    const tai = async () => { try { HS = (await api('gv_dsHocSinh')).ds; ve(); } catch (e) { bao(document.getElementById('ds'), e.message); } };
    document.getElementById('loc').oninput = ve;
    tai();
  }

  /* ===== 2. Ngân hàng đề ===== */
  async function tabNganHang() {
    $noi().innerHTML = `<section class="the"><h2>Tải ngân hàng đề lên</h2>
      <p class="mo">Cô chọn tệp <b>Excel (.xlsx)</b>, <b>.csv</b>, <b>Word (.docx)</b>, <b>.txt</b> hoặc <b>.json</b>, hoặc dán văn bản vào ô bên dưới. App đọc từng câu, cô xem lại rồi bấm Lưu.</p>
      <div class="keo-tha" id="kt" tabindex="0" role="button">Kéo tệp vào đây hoặc <b>bấm để chọn tệp</b><input type="file" id="tep" accept=".xlsx,.xls,.ods,.csv,.tsv,.txt,.json,.docx" hidden></div>
      <details style="margin-top:12px"><summary><b>Hoặc dán văn bản từ Word</b></summary>
        <textarea id="vb" rows="10" placeholder="Dán nội dung ngân hàng đề vào đây"></textarea><button class="nut" id="doc-vb" style="margin-top:8px">Đọc văn bản</button>
        <pre class="mau">PHẦN I. Trắc nghiệm nhiều lựa chọn
[Mức 1] [Chủ đề: Bài 1]
Câu 1. Nhà ở là gì?
A. Nơi bán hàng
*B. Nơi để ở, sinh hoạt của gia đình      ← dấu * trước đáp án đúng
C. Công viên
D. Trường học

PHẦN II. Đúng sai
Câu 1. Xét các ý sau:
a) Ý thứ nhất (Đ)
b) Ý thứ hai (S)
c) Ý thứ ba (S)
d) Ý thứ tư (Đ)

PHẦN III. Trả lời ngắn
Câu 1. Bạn Nam nặng 45 kg, cao 1,5 m. Tính BMI.
Đáp án: 20                               ← nhiều đáp án đúng: 20|20,0

PHẦN IV. Tự luận
Câu 1 (1,5 điểm). Kể tên các phương pháp …
Hướng dẫn chấm: …</pre>
      </details>
      <p class="mo" style="margin-top:12px">Tải <a href="mau/ngan-hang-mau.csv" download>tệp mẫu Excel/CSV</a> (Công nghệ 6, 239 câu) để xem cách điền cột.</p>
      <div id="xem"></div></section>
      <section class="the"><h2>Các bộ ngân hàng đã lưu</h2><div id="ds"><p class="mo">Đang tải…</p></div></section>`;
    const $tep = document.getElementById('tep'), $kt = document.getElementById('kt');
    $kt.onclick = () => $tep.click(); $kt.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $tep.click(); } };
    $kt.ondragover = e => { e.preventDefault(); $kt.classList.add('dang-keo'); }; $kt.ondragleave = () => $kt.classList.remove('dang-keo');
    $kt.ondrop = e => { e.preventDefault(); $kt.classList.remove('dang-keo'); if (e.dataTransfer.files[0]) docTep(e.dataTransfer.files[0]); };
    $tep.onchange = () => $tep.files[0] && docTep($tep.files[0]);
    document.getElementById('doc-vb').onclick = () => { try { xemTruoc(NhapDe.tuVanBan(document.getElementById('vb').value), 'Văn bản dán'); } catch (e) { bao(document.getElementById('xem'), e.message); } };
    async function docTep(f) {
      const $x = document.getElementById('xem'); $x.innerHTML = '<p class="mo">Đang đọc tệp…</p>';
      try { xemTruoc(await NhapDe.docTep(f), f.name.replace(/\.[^.]+$/, '')); } catch (e) { bao($x, e.message); }
    }
    try { await taiNH(); veDsNH(); } catch (e) { bao(document.getElementById('ds'), e.message); }
  }
  function veDsNH() {
    const $ds = document.getElementById('ds');
    if (!NH.length) { $ds.innerHTML = '<p class="mo">Chưa có bộ nào. Cô tải ngân hàng đề lên ở trên.</p>'; return; }
    $ds.innerHTML = NH.map(b => `<div style="margin-bottom:18px"><div class="hang cach"><h3 style="margin:0">${esc(b.ten)} <span class="nhan">${b.tong} câu</span></h3>
      <button class="nut nho chinh" data-bo="${esc(b.ten)}">Tách đề từ bộ này →</button></div>
      ${b.chuDe.length ? `<p class="mo">Chủ đề: ${b.chuDe.map(esc).join(', ')}</p>` : ''}<div class="cuon" style="max-height:none">${bangDem(b)}</div></div>`).join('');
    $ds.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { tab = 'tao'; khung(); setTimeout(() => { const s = document.getElementById('bo'); if (s) { s.value = b.dataset.bo; s.onchange(); } }, 300); });
  }
  function xemTruoc(ds, tenGoiY) {
    const $x = document.getElementById('xem');
    if (!ds.length) return bao($x, 'Không đọc được câu hỏi nào. Cô xem lại cách ghi (Câu 1. …, A. …, đáp án có dấu *).');
    const loi = NhapDe.kiemTra(ds), dem = {};
    ds.forEach(c => dem[c.dang] = (dem[c.dang] || 0) + 1);
    $x.innerHTML = `<hr style="border:none;border-top:1px solid var(--vien);margin:20px 0"><h3>Xem trước: đọc được ${ds.length} câu</h3>
      <div class="chi-so">${Object.keys(DANG).filter(k => dem[k]).map(k => `<div><b>${dem[k]}</b><span class="mo">${DANG[k]}</span></div>`).join('')}</div>
      ${loi.length ? `<div class="bao vang"><b>${loi.length} chỗ cần xem lại</b> (các câu này vẫn được lưu, nhưng nên sửa trong Google Sheet):<ul>${loi.slice(0, 15).map(l => `<li>${esc(l)}</li>`).join('')}${loi.length > 15 ? '<li>…</li>' : ''}</ul></div>` : '<div class="bao xanh">Tất cả các câu đều có đủ đáp án.</div>'}
      <div class="cuon" style="margin:12px 0"><table class="bang"><thead><tr><th>#</th><th>Dạng</th><th>Chủ đề</th><th>Mức</th><th>Nội dung</th><th>Đáp án</th><th class="so">Điểm</th></tr></thead><tbody>
      ${ds.slice(0, 300).map((c, i) => `<tr><td>${i + 1}</td><td>${c.dang}</td><td>${esc(c.chuDe)}</td><td>${esc(c.muc)}</td><td>${hinh(rut(c.nd, 160))}${c.A ? `<div class="mo">A. ${hinh(rut(c.A, 60))} · B. ${hinh(rut(c.B, 60))}${c.C ? ' · C. ' + hinh(rut(c.C, 60)) : ''}${c.D ? ' · D. ' + hinh(rut(c.D, 60)) : ''}</div>` : ''}</td><td class="dap-an">${esc(c.dapAn || (c.hd ? 'Có HD chấm' : '')).slice(0, 60)}</td><td class="so">${fd(c.diem)}</td></tr>`).join('')}</tbody></table></div>
      <div class="hang"><label class="truong" style="margin:0;flex:1;min-width:220px">Tên bộ ngân hàng (môn, khối, kỳ)<input type="text" id="ten-bo" value="${esc(tenGoiY)}" maxlength="60"></label>
      <label class="hang" style="margin-top:22px"><input type="checkbox" id="thay"> Thay thế bộ cùng tên</label>
      <button class="nut chinh" id="luu" style="margin-top:22px">Lưu ${ds.length} câu vào ngân hàng</button></div><div id="tb-luu"></div>`;
    document.getElementById('luu').onclick = async ev => {
      const b = ev.target, bo = document.getElementById('ten-bo').value.trim();
      if (!bo) return bao(document.getElementById('tb-luu'), 'Cô đặt tên cho bộ ngân hàng.');
      b.disabled = true; b.textContent = 'Đang lưu…';
      try {
        let n = 0;
        for (let i = 0; i < ds.length; i += 400) n += (await api('gv_luuNganHang', { bo, cau: ds.slice(i, i + 400), thayThe: i === 0 && document.getElementById('thay').checked })).soCau;
        bao(document.getElementById('tb-luu'), `Đã lưu ${n} câu vào bộ "${bo}".`, 'xanh'); b.textContent = 'Đã lưu';
        await taiNH(); veDsNH();
      } catch (e) { b.disabled = false; b.textContent = 'Lưu lại'; bao(document.getElementById('tb-luu'), e.message); }
    };
  }

  /* ===== 2. Tách đề ===== */
  async function tabTao() {
    $noi().innerHTML = '<p class="mo">Đang tải…</p>';
    try { await taiNH(); await taiKT().catch(() => {}); } catch (e) { return bao($noi(), e.message); }
    if (!NH.length) { $noi().innerHTML = '<div class="the">Chưa có ngân hàng đề. Cô vào mục <b>2. Ngân hàng đề</b> để tải lên trước.</div>'; return; }
    $noi().innerHTML = `<form class="the" id="f"><h2>Tách ngân hàng thành các đề</h2>
      <p class="mo">App chọn ngẫu nhiên câu hỏi theo cấu trúc cô đặt, ưu tiên câu ít được dùng và phủ đều các chủ đề, nên các đề khác nhau nhưng tương đương.</p>
      <div class="luoi"><label class="truong">Bộ ngân hàng<select id="bo" name="bo">${NH.map(b => `<option>${esc(b.ten)}</option>`).join('')}</select></label>
        <label class="truong">Tên kỳ thi<input type="text" name="ten" required maxlength="120" placeholder="Kiểm tra cuối HK1 – Công nghệ 6"></label>
        <label class="truong">Môn thi<input type="text" name="mon" required maxlength="60" list="ds-mon" placeholder="Công nghệ"></label><datalist id="ds-mon">${[...new Set(KT.map(k => k.mon).filter(Boolean))].map(m => `<option value="${esc(m)}">`).join('')}</datalist>
        <label class="truong">Khối thi (học sinh chọn khối này khi thi)<input type="text" name="khoi" required maxlength="20" placeholder="6"></label>
        <label class="truong">Lớp được thi (không bắt buộc)<input type="text" name="lop" placeholder="6G1, Khối 7 (trống = mọi lớp)"></label>
        <label class="truong">Thời gian (phút)<input type="number" name="phut" value="45" min="1" max="300" required></label>
        <label class="truong">Số đề cần tách<input type="number" name="soDe" value="4" min="1" max="100" required></label>
        <label class="truong">Số lần mỗi em được làm<input type="number" name="soLan" value="1" min="1" max="20" required></label></div>
      <div class="bao"><label class="hang"><input type="checkbox" name="moiEmMotDe" id="moi-em"> <b>Mỗi học sinh một đề riêng</b></label>
        <div class="mo" id="moi-em-mo">App tách số đề bằng số học sinh của các lớp trên (theo danh sách ở mục 1) và giao cố định cho từng em. Mỗi em chỉ được làm một lần.</div></div>
      <div class="hang" style="margin-bottom:12px"><label class="hang"><input type="checkbox" name="tronCau" checked> Trộn thứ tự câu trong mỗi phần</label>
        <label class="hang"><input type="checkbox" name="tronDapAn" checked> Trộn thứ tự phương án A–D</label>
        <label class="hang"><input type="checkbox" name="hienDiem" checked> Cho học sinh xem điểm ngay sau khi nộp</label>
        <label class="hang"><input type="checkbox" name="xemDungSai" checked> Cho xem câu đúng, câu sai</label>
        <label class="hang"><input type="checkbox" name="xemDapAn"> Cho xem đáp án sau khi nộp</label>
        <label class="hang"><input type="checkbox" name="chamDS"> Đúng/Sai chấm tuyến tính (mỗi ý đúng = điểm câu ÷ 4)</label>
        <label class="hang"><input type="checkbox" name="mo"> Mở cho học sinh vào thi ngay</label></div>
      <h3>Cấu trúc mỗi đề</h3><p class="mo">Ghi số câu cần lấy ở mỗi ô (số trong ngoặc là số câu đang có trong ngân hàng). Để trống ô điểm thì lấy điểm ghi trong ngân hàng.</p>
      <div id="ctruc"></div><p id="tong" style="font-weight:700"></p>
      <button class="nut chinh">Tách đề và tạo kỳ thi</button><div id="tb"></div></form>`;
    const $bo = document.getElementById('bo');
    const $moi = document.getElementById('moi-em'), $f = document.getElementById('f');
    $moi.onchange = () => { $f.soDe.disabled = $moi.checked; if ($moi.checked) { $f.soLan.value = 1; } $f.soLan.disabled = $moi.checked; };
    $bo.onchange = () => veCauTruc(NH.find(b => b.ten === $bo.value));
    veCauTruc(NH[0]);
    document.getElementById('f').onsubmit = async ev => {
      ev.preventDefault();
      const f = new FormData(ev.target), b = ev.submitter || ev.target.querySelector('button.chinh');
      const phan = [];
      ev.target.querySelectorAll('input[data-dang]').forEach(i => { if (+i.value > 0) phan.push({ dang: i.dataset.dang, muc: i.dataset.muc, so: +i.value, diem: ev.target.querySelector(`input[data-diem="${i.dataset.dang}"]`).value.replace(',', '.') }); });
      if (!phan.length) return bao(document.getElementById('tb'), 'Cô ghi số câu cho ít nhất một ô.');
      b.disabled = true; b.textContent = 'Đang tách đề…';
      try {
        const j = await api('gv_taoKyThi', { bo: f.get('bo'), ten: f.get('ten'), lop: f.get('lop'), phut: +f.get('phut'), soDe: +f.get('soDe') || 1, soLan: +f.get('soLan') || 1, moiEmMotDe: !!f.get('moiEmMotDe'), tronCau: !!f.get('tronCau'), tronDapAn: !!f.get('tronDapAn'), hienDiem: !!f.get('hienDiem'), mo: !!f.get('mo'), mon: f.get('mon'), khoi: f.get('khoi'), xemDungSai: !!f.get('xemDungSai'), xemDapAn: !!f.get('xemDapAn'), chamDS: f.get('chamDS') ? 'tuyen-tinh' : '', phan });
        document.getElementById('tb').innerHTML = `<div class="bao xanh">Đã tách <b>${j.soDe} đề</b> (mã đề 101–${100 + j.soDe})${j.moiEmMotDe ? ', mỗi học sinh một đề riêng' : ''}, mỗi đề ${j.soCau} câu, ${fd(j.tongDiem)} điểm. Mã kỳ thi: <b>${esc(j.ma)}</b>.<br>${f.get('mo') ? 'Kỳ thi đã mở cho học sinh.' : 'Kỳ thi đang đóng; cô mở ở mục <b>4. Kỳ thi</b>.'}</div><button class="nut" type="button" id="xem-kt">Xem kỳ thi →</button>`;
        document.getElementById('xem-kt').onclick = () => { tab = 'kt'; khung(); };
        b.textContent = 'Tách thêm kỳ thi khác'; b.disabled = false;
      } catch (e) { b.disabled = false; b.textContent = 'Tách đề và tạo kỳ thi'; bao(document.getElementById('tb'), e.message); }
    };
  }
  function veCauTruc(b) {
    const muc = [...new Set(Object.keys(b.dem).map(k => k.split('|')[1]))].sort();
    const dangCo = Object.keys(DANG).filter(d => muc.some(m => b.dem[d + '|' + m]));
    document.getElementById('ctruc').innerHTML = `<div class="cuon" style="max-height:none;margin-bottom:12px"><table class="bang"><thead><tr><th>Dạng</th>${muc.map(m => `<th>${m ? 'Mức ' + m + (m === '1' ? ' (Biết)' : m === '2' ? ' (Hiểu)' : m === '3' ? ' (Vận dụng)' : '') : 'Không ghi mức'}</th>`).join('')}<th>Điểm mỗi câu</th></tr></thead><tbody>
      ${dangCo.map(d => `<tr><td><b>${DANG[d]}</b></td>${muc.map(m => b.dem[d + '|' + m] ? `<td><input type="number" min="0" max="${b.dem[d + '|' + m]}" data-dang="${d}" data-muc="${esc(m)}" aria-label="${DANG[d]} mức ${m}"> <span class="mo">(${b.dem[d + '|' + m]})</span></td>` : '<td></td>').join('')}
        <td><input type="text" inputmode="decimal" data-diem="${d}" value="${fd(DIEM[d])}" style="width:72px;min-height:36px" aria-label="Điểm mỗi câu ${DANG[d]}"></td></tr>`).join('')}</tbody></table></div>`;
    const tinh = () => {
      let n = 0, diem = 0, thieu = false;
      document.querySelectorAll('#ctruc input[data-dang]').forEach(i => { const k = +i.value || 0; n += k; const dd = document.querySelector(`#ctruc input[data-diem="${i.dataset.dang}"]`).value.replace(',', '.'); if (k && dd === '') thieu = true; diem += k * (+dd || 0); });
      document.getElementById('tong').textContent = n ? `Mỗi đề: ${n} câu · ${thieu ? 'khoảng ' : ''}${fd(diem)} điểm${thieu ? ' + điểm tự luận theo ngân hàng' : ''}` : '';
    };
    document.querySelectorAll('#ctruc input').forEach(i => i.oninput = tinh);
    // Bộ chỉ có câu nhiều lựa chọn (bộ tiểu học): gợi ý TT27, 10 câu × 1 điểm, Mức 1–2–3 = 5–3–2.
    // Bộ THCS: gợi ý cấu trúc CV 7991 khi ngân hàng đủ câu.
    // Bộ tiểu học có câu ghi "TT27" (kết hợp TN và tự luận): 13 câu theo đề mẫu Sở Hà Nội, điểm lấy theo ngân hàng.
    const tieuHoc = dangCo.length === 1 && dangCo[0] === 'TN', tt27 = !!b.tt27;
    const goiY = tt27 ? { 'TN|1': 6, 'DS|1': 1, 'TLN|1': 1, 'TN|2': 2, 'TLN|2': 1, 'TL|2': 1, 'TL|3': 1 }
      : tieuHoc ? { 'TN|1': 5, 'TN|2': 3, 'TN|3': 2 } : { 'TN|1': 8, 'TN|2': 4, 'DS|': 2, 'TLN|1': 1, 'TLN|2': 2, 'TLN|3': 1, 'TL|2': 1, 'TL|3': 1 };
    if (tt27) document.querySelectorAll('#ctruc input[data-diem]').forEach(o => { o.value = ''; });
    else if (tieuHoc) { const o = document.querySelector('#ctruc input[data-diem="TN"]'); if (o) o.value = '1'; }
    document.querySelectorAll('#ctruc input[data-dang]').forEach(i => { const v = goiY[i.dataset.dang + '|' + i.dataset.muc]; if (v && v <= +i.max) i.value = v; });
    tinh();
  }

  /* ===== 3. Kỳ thi ===== */
  async function tabKyThi() {
    $noi().innerHTML = '<p class="mo">Đang tải…</p>';
    try { await taiKT(); } catch (e) { return bao($noi(), e.message); }
    if (!KT.length) { $noi().innerHTML = '<div class="the">Chưa có kỳ thi. Cô vào mục <b>3. Tách đề, tạo kỳ thi</b>.</div>'; return; }
    $noi().innerHTML = KT.slice().reverse().map(k => `<section class="the" data-ma="${esc(k.ma)}"><div class="hang cach"><div><h3 style="margin:0">${esc(k.ten)} ${k.mo ? '<span class="nhan xanh">Đang mở</span>' : '<span class="nhan">Đang đóng</span>'}</h3>
      <div class="mo">${esc(k.mon || 'Chưa đặt môn')} · ${k.khoi ? 'Khối ' + esc(k.khoi) : 'Chưa đặt khối'} · Mã ${esc(k.ma)} · Bộ "${esc(k.bo)}" · ${k.soDe} đề × ${k.soCau} câu · ${fd(k.tongDiem)} điểm · ${k.phut} phút · Lớp: ${esc(k.lop || 'mọi lớp')} · ${k.soBai} bài${k.dangLam ? ` (${k.dangLam} em đang làm)` : ''}</div></div>
      <div class="hang"><button class="nut nho ${k.mo ? 'do' : 'chinh'}" data-act="mo">${k.mo ? 'Đóng kỳ thi' : 'Mở cho học sinh'}</button><button class="nut nho" data-act="diem">${k.hienDiem ? 'Ẩn điểm với HS' : 'Cho HS xem điểm'}</button><button class="nut nho" data-act="dungsai">${k.xemDungSai ? 'Ẩn đúng/sai' : 'Cho xem đúng/sai'}</button><button class="nut nho" data-act="dapan">${k.xemDapAn ? 'Ẩn đáp án' : 'Cho xem đáp án'}</button>
      <button class="nut nho" data-act="sua">Sửa lớp, giờ</button><button class="nut nho" data-act="de">Xem đề, đáp án</button><button class="nut nho" data-act="kq">Kết quả</button></div></div></section>`).join('');
    $noi().querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
      const ma = b.closest('[data-ma]').dataset.ma, k = KT.find(x => x.ma === ma);
      try {
        if (b.dataset.act === 'mo') { b.disabled = true; await api('gv_suaKyThi', { ma, mo: !k.mo }); tabKyThi(); }
        if (b.dataset.act === 'diem') { b.disabled = true; await api('gv_suaKyThi', { ma, hienDiem: !k.hienDiem }); tabKyThi(); }
        if (b.dataset.act === 'dungsai') { b.disabled = true; await api('gv_suaKyThi', { ma, xemDungSai: !k.xemDungSai }); tabKyThi(); }
        if (b.dataset.act === 'dapan') { b.disabled = true; await api('gv_suaKyThi', { ma, xemDapAn: !k.xemDapAn }); tabKyThi(); }
        if (b.dataset.act === 'sua') suaKT(k);
        if (b.dataset.act === 'de') xemDe(ma, '');
        if (b.dataset.act === 'kq') { tab = 'kq'; khung(); setTimeout(() => { const s = document.getElementById('chon-kt'); if (s) { s.value = ma; s.onchange(); } }, 200); }
      } catch (e) { alertLoi(e); }
    });
  }
  function alertLoi(e) { $hop.innerHTML = `<div class="bao loi">${esc(e.message)}</div><div class="hang" style="justify-content:flex-end"><button class="nut" onclick="this.closest('dialog').close()">Đóng</button></div>`; $hop.showModal(); }
  function suaKT(k) {
    $hop.innerHTML = `<form method="dialog" id="fs"><h2>Sửa kỳ thi</h2><label class="truong">Môn thi<input type="text" name="mon" value="${esc(k.mon)}" maxlength="60"></label><label class="truong">Khối thi<input type="text" name="khoi" value="${esc(k.khoi)}" maxlength="20"></label><label class="truong">Lớp được thi<input type="text" name="lop" value="${esc(k.lop)}" placeholder="để trống = mọi lớp"></label>
      <label class="truong">Thời gian (phút)<input type="number" name="phut" value="${k.phut}" min="1"></label><label class="truong">Số lần mỗi em được làm<input type="number" name="soLan" value="${k.soLan}" min="1"></label>
      <div class="hang" style="justify-content:flex-end"><button class="nut" value="huy" formnovalidate>Huỷ</button><button class="nut chinh" value="ok">Lưu</button></div></form>`;
    $hop.showModal();
    $hop.onclose = async () => {
      $hop.onclose = null; if ($hop.returnValue !== 'ok') return;
      const f = new FormData(document.getElementById('fs'));
      try { await api('gv_suaKyThi', { ma: k.ma, mon: f.get('mon'), khoi: f.get('khoi'), lop: f.get('lop'), phut: +f.get('phut'), soLan: +f.get('soLan') }); tabKyThi(); } catch (e) { alertLoi(e); }
    };
  }
  async function xemDe(ma, maDe) {
    $hop.innerHTML = '<p>Đang tải đề…</p>'; if (!$hop.open) $hop.showModal();
    try {
      const j = await api('gv_xemDe', { ma, maDe });
      const dem = {}; let phan = '';
      $hop.innerHTML = `<div class="hang cach"><h2 style="margin:0">Mã đề ${esc(j.maDe)}</h2><div class="hang"><select id="chon-de">${j.cacDe.map(d => `<option value="${esc(d.ma)}" ${d.ma === j.maDe ? 'selected' : ''}>Đề ${esc(d.ma)}${d.giao ? ' · ' + esc(d.giao) : ''}</option>`).join('')}</select><button class="nut nho" id="in">In</button><button class="nut nho" id="dong">Đóng</button></div></div>
        ${j.cau.map(q => { dem[q.dang] = (dem[q.dang] || 0) + 1; const h = q.dang !== phan ? `<h3 class="phan-tieu-de">${DANG[q.dang]}</h3>` : ''; phan = q.dang;
          return `${h}<div style="margin-bottom:14px"><b>Câu ${dem[q.dang]}.</b> <span style="white-space:pre-wrap">${hinh(q.nd)}</span> <span class="mo">(${fd(q.diem)} đ)</span>
          ${q.o ? `<div>${q.o.map((o, i) => `<div ${'ABCD'[i] === q.dapAn ? 'class="dap-an"' : ''}>${'ABCD'[i]}. ${hinh(o)}</div>`).join('')}</div>` : ''}
          ${q.y ? `<div>${q.y.map((y, i) => `<div>${'abcd'[i]}) ${hinh(y)} <span class="dap-an">(${q.dapAn[i] || '?'})</span></div>`).join('')}</div>` : ''}
          ${q.dang === 'TLN' ? `<div class="dap-an">Đáp án: ${esc(q.dapAn)}</div>` : ''}${q.dang === 'TL' && q.dapAn ? `<div class="mo" style="white-space:pre-wrap"><b>Hướng dẫn chấm:</b>\n${esc(q.dapAn)}</div>` : ''}</div>`; }).join('')}`;
      document.getElementById('chon-de').onchange = e => xemDe(ma, e.target.value);
      document.getElementById('dong').onclick = () => $hop.close();
      document.getElementById('in').onclick = () => { const w = window.open(''); w.document.write(`<meta charset="utf-8"><title>Đề ${esc(j.maDe)}</title><link rel="stylesheet" href="${location.href.replace(/[^/]*$/, '')}chung.css"><div class="khung">${$hop.innerHTML}</div>`); w.document.close(); setTimeout(() => w.print(), 500); };
    } catch (e) { $hop.innerHTML = `<div class="bao loi">${esc(e.message)}</div><button class="nut" onclick="this.closest('dialog').close()">Đóng</button>`; }
  }

  /* ===== 4. Kết quả ===== */
  async function tabKetQua() {
    $noi().innerHTML = '<p class="mo">Đang tải…</p>';
    try { await taiKT(); } catch (e) { return bao($noi(), e.message); }
    $noi().innerHTML = `<section class="the"><div class="hang cach"><label class="truong" style="margin:0;min-width:280px">Kỳ thi<select id="chon-kt"><option value="">Tất cả kỳ thi</option>${KT.slice().reverse().map(k => `<option value="${esc(k.ma)}">${esc(k.ten)} (${esc(k.ma)})</option>`).join('')}</select></label>
      <div class="hang"><input type="text" id="loc" placeholder="Lọc theo lớp hoặc tên" style="min-width:200px"><button class="nut" id="tai">Tải lại</button><button class="nut" id="csv">Tải về Excel (.csv)</button></div></div>
      <p class="mo">Điểm tự luận: cô nhập vào cột <b>TL (GV chấm)</b> trong Google Sheet, trang <b>KetQua</b>; cột Tổng tự cộng.</p><div id="kq"></div></section>`;
    let DS = [];
    const ve = () => {
      const loc = document.getElementById('loc').value.trim().toLowerCase();
      const ds = DS.filter(r => !loc || (r.lop + ' ' + r.ten + ' ' + r.email).toLowerCase().includes(loc));
      const nop = ds.filter(r => r.trangThai !== 'Đang làm'), tb = nop.length ? nop.reduce((s, r) => s + (+r.tong || 0), 0) / nop.length : 0;
      document.getElementById('kq').innerHTML = `<div class="chi-so" style="margin-bottom:12px"><div><b>${ds.length}</b><span class="mo">bài</span></div><div><b>${nop.length}</b><span class="mo">đã nộp</span></div><div><b>${ds.length - nop.length}</b><span class="mo">đang làm</span></div><div><b>${fd(tb)}</b><span class="mo">điểm TB</span></div></div>
        <div class="cuon"><table class="bang"><thead><tr><th>Lớp</th><th>Mã HS</th><th>Họ và tên</th><th>Email</th><th>Đề</th><th>Bắt đầu</th><th>Nộp</th><th class="so">Phút</th><th class="so">TN</th><th class="so">Đ/S</th><th class="so">TLN</th><th class="so">TL</th><th class="so">Tổng</th><th>Trạng thái</th><th class="so" title="Số lần rời khỏi trang thi">Rời trang</th><th></th></tr></thead><tbody>
        ${ds.sort((a, b) => String(a.lop).localeCompare(b.lop) || String(a.ten).split(' ').pop().localeCompare(String(b.ten).split(' ').pop(), 'vi')).map(r => `<tr><td>${esc(r.lop)}</td><td>${esc(r.maHS)}</td><td>${esc(r.ten)}</td><td class="mo">${esc(r.email)}</td><td>${esc(r.maDe)}</td><td>${gio(r.batDau)}</td><td>${gio(r.nop)}</td><td class="so">${fd(r.phut)}</td>
          <td class="so">${fd(r.TN)}</td><td class="so">${fd(r.DS)}</td><td class="so">${fd(r.TLN)}</td><td class="so">${fd(r.TL)}</td><td class="so"><b>${fd(r.tong)}</b></td>
          <td><span class="nhan ${r.trangThai === 'Đã chấm' ? 'xanh' : r.trangThai === 'Nộp muộn' ? 'do' : r.trangThai === 'Đang làm' ? '' : 'vang'}">${esc(r.trangThai)}</span></td><td class="so">${+r.roiTrang ? `<span class="nhan ${r.roiTrang > 2 ? 'do' : 'vang'}">${r.roiTrang}</span>` : ''}</td>
          <td><button class="nut nho do" data-xoa="${esc(r.maBai)}" title="Xoá bài này để em làm lại">Cho làm lại</button></td></tr>`).join('') || '<tr><td colspan="16" class="mo">Chưa có bài làm.</td></tr>'}</tbody></table></div>`;
      document.querySelectorAll('[data-xoa]').forEach(b => b.onclick = async () => {
        const r = DS.find(x => x.maBai === b.dataset.xoa);
        if (!confirm(`Xoá bài của ${r.ten} (${r.lop}) để em làm lại? Không khôi phục được.`)) return;
        try { await api('gv_xoaBai', { maBai: r.maBai }); tai(); } catch (e) { alertLoi(e); }
      });
    };
    const tai = async () => {
      document.getElementById('kq').innerHTML = '<p class="mo">Đang tải…</p>';
      try { DS = (await api('gv_ketQua', { ma: document.getElementById('chon-kt').value })).ds; ve(); } catch (e) { bao(document.getElementById('kq'), e.message); }
    };
    document.getElementById('chon-kt').onchange = tai; document.getElementById('tai').onclick = tai; document.getElementById('loc').oninput = ve;
    document.getElementById('csv').onclick = () => {
      const cot = ['Lớp', 'Mã HS', 'Họ và tên', 'Email', 'Kỳ thi', 'Mã đề', 'Bắt đầu', 'Nộp lúc', 'Số phút', 'Nhiều lựa chọn', 'Đúng/Sai', 'Trả lời ngắn', 'Tự luận', 'Tổng', 'Trạng thái', 'Rời trang'];
      const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const csv = '﻿' + [cot].concat(DS.map(r => [r.lop, r.maHS, r.ten, r.email, r.kyThi, r.maDe, gio(r.batDau), gio(r.nop), fd(r.phut), fd(r.TN), fd(r.DS), fd(r.TLN), fd(r.TL), fd(r.tong), r.trangThai, r.roiTrang])).map(r => r.map(q).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'ket-qua-thi.csv'; a.click();
    };
    tai();
  }

  /* ===== 6. Sơ đồ lớp: xếp chỗ ngồi và theo dõi trong giờ thi ===== */
  let hen = null;
  async function tabSoDo() {
    clearInterval(hen);
    $noi().innerHTML = '<p class="mo">Đang tải…</p>';
    try { await taiKT(); HS = (await api('gv_dsHocSinh')).ds; } catch (e) { return bao($noi(), e.message); }
    const cacLop = [...new Set(HS.map(h => h.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    let lop = sessionStorage.getItem('sd_lop') || cacLop[0] || '', kt = '', soDo = null, sua = false, chon = -1, KQ = [];
    const SO_DAY = 4, SO_HANG = 4, SO_BAN = SO_DAY * SO_HANG;
    const hsLop = () => HS.filter(h => h.lop === lop);
    const ktLop = () => KT.filter(k => !k.lop || String(k.lop).toUpperCase().replace(/\s/g, '').split(/[,;]/).some(x => x && (lop.toUpperCase().replace(/\s/g, '') === x || lop.toUpperCase().replace(/\D/g, '').startsWith(x) && /^\d+$/.test(x))));
    const macDinh = () => { const c = hsLop().map(h => h.ma.toUpperCase()); while (c.length < SO_BAN) c.push(''); return c.slice(0, Math.max(SO_BAN, c.length)); };
    async function taiSoDo() { const j = await api('gv_soDo', { lop }); soDo = j.soDo && j.soDo.cho ? j.soDo.cho : macDinh(); while (soDo.length < SO_BAN) soDo.push(''); }
    async function taiKQ() { KQ = kt ? (await api('gv_ketQua', { ma: kt })).ds : []; }
    const tt = ma => {
      if (!kt) return null;
      const bai = KQ.filter(r => String(r.maHS).toUpperCase() === ma);
      if (!bai.length) return { lop: 'chua', chu: 'Chưa vào' };
      const r = bai[bai.length - 1];
      if (r.trangThai === 'Đang làm') { const k = KT.find(x => x.ma === kt); const con = Math.max(0, Math.round((r.batDau + (k ? k.phut : 45) * 60000 - Date.now()) / 60000)); return { lop: 'dang', chu: 'Đang làm · còn ' + con + "'", roi: r.roiTrang }; }
      return { lop: r.trangThai === 'Nộp muộn' ? 'muon' : 'xong', chu: (r.trangThai === 'Nộp muộn' ? 'Nộp muộn · ' : 'Đã nộp · ') + fd(r.tong) + ' đ', roi: r.roiTrang, de: r.maDe };
    };
    function ban(i) {
      const ma = soDo[i] || '', h = HS.find(x => x.ma.toUpperCase() === ma), t = ma ? tt(ma) : null;
      const day = i % SO_DAY + 1, hang = Math.floor(i / SO_DAY) + 1;
      return `<button class="ban ${ma ? '' : 'trong'} ${t ? 'tt-' + t.lop : ''} ${chon === i ? 'dang-chon' : ''}" data-b="${i}" title="Dãy ${day}, bàn ${hang}">
        <span class="ban-mat"><span class="ban-so">${day}.${hang}</span>${h ? `<b>${esc(h.ten.split(' ').slice(-2).join(' '))}</b><span class="mo">${esc(h.ma)}</span>` : `<span class="mo">${ma ? esc(ma) : 'Trống'}</span>`}
        ${t ? `<span class="ban-tt">${esc(t.chu)}</span>` : ''}${t && +t.roi ? `<span class="ban-roi" title="Số lần rời trang thi">⚠ ${t.roi}</span>` : ''}</span><span class="ghe" aria-hidden="true"></span></button>`;
    }
    function ve() {
      const chuaXep = hsLop().filter(h => !soDo.includes(h.ma.toUpperCase()));
      const dem = { chua: 0, dang: 0, xong: 0, muon: 0 }; if (kt) soDo.forEach(m => { if (m) { const t = tt(m); if (t) dem[t.lop]++; } });
      $noi().innerHTML = `<section class="the"><div class="hang cach"><div class="hang">
        <label class="truong" style="margin:0">Lớp<select id="sd-lop">${cacLop.map(l => `<option ${l === lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="truong" style="margin:0;min-width:260px">Theo dõi kỳ thi<select id="sd-kt"><option value="">Không (chỉ xếp chỗ)</option>${ktLop().slice().reverse().map(k => `<option value="${esc(k.ma)}" ${k.ma === kt ? 'selected' : ''}>${esc(k.ten)}${k.mo ? ' · đang mở' : ''}</option>`).join('')}</select></label></div>
        <div class="hang">${sua ? '<button class="nut" id="sd-tron">Xếp theo danh sách</button><button class="nut" id="sd-huy">Huỷ</button><button class="nut chinh" id="sd-luu">Lưu chỗ ngồi</button>' : `<button class="nut" id="sd-sua">Xếp lại chỗ ngồi</button>${kt ? '<button class="nut" id="sd-tai">Cập nhật</button>' : ''}`}</div></div>
        ${sua ? `<div class="bao">Bấm một bàn rồi bấm bàn khác để đổi chỗ hai em. Bấm một bàn trống rồi bấm tên em ở danh sách "Chưa xếp chỗ" để xếp em vào bàn đó.</div>` : kt ? `<div class="chi-so sd-dem"><div><b>${dem.chua}</b><span class="mo">chưa vào</span></div><div><b>${dem.dang}</b><span class="mo">đang làm</span></div><div><b>${dem.xong}</b><span class="mo">đã nộp</span></div><div><b>${dem.muon}</b><span class="mo">nộp muộn</span></div></div><p class="mo">Tự cập nhật mỗi 20 giây. ⚠ là số lần em rời khỏi trang thi.</p>` : ''}
        <div class="phong" role="group" aria-label="Sơ đồ lớp ${esc(lop)}">
          <div class="tuong-tren"><div class="ke-tren">Góc sách</div><div class="bang-lop">Bảng lớp<br><small>bảng phụ</small></div><div class="man-hinh">Màn hình tương tác</div><div class="bang-lop">Bảng lớp<br><small>kế hoạch, thời gian</small></div><div class="ke-tren">Tủ</div></div>
          <div class="giua-phong"><div class="cua trai"><span>Cửa ra vào</span><span>Cửa sổ</span></div>
            <div class="khu-ban"><div class="ban-gv-hang"><div></div><div></div><div></div><div class="ban-gv">Bàn giáo viên</div></div>
              <div class="luoi-ban" style="grid-template-columns:repeat(${SO_DAY},1fr)">${soDo.slice(0, SO_BAN).map((_, i) => ban(i)).join('')}</div>
              <div class="mo" style="display:flex;justify-content:space-around;margin-top:6px">${Array.from({ length: SO_DAY }, (_, d) => `<span>Dãy ${d + 1}</span>`).join('')}</div></div>
            <div class="cua phai"><span>Cửa sổ</span></div></div>
          <div class="tuong-duoi">Tủ / Kệ đồ dùng, sách vở</div></div>
        ${sua || chuaXep.length ? `<h3 style="margin-top:16px">Chưa xếp chỗ (${chuaXep.length})</h3><div class="hang">${chuaXep.map(h => `<button class="nut nho" data-hs="${esc(h.ma.toUpperCase())}">${esc(h.ten)}</button>`).join('') || '<span class="mo">Đã xếp đủ.</span>'}</div>` : ''}
        ${soDo.length > SO_BAN && soDo.slice(SO_BAN).some(Boolean) ? `<p class="bao vang">Lớp có hơn ${SO_BAN} em; các em sau bàn ${SO_BAN} chưa có chỗ trên sơ đồ.</p>` : ''}</section>`;
      document.getElementById('sd-lop').onchange = async e => { lop = e.target.value; sessionStorage.setItem('sd_lop', lop); kt = ''; sua = false; chon = -1; await taiSoDo(); ve(); };
      document.getElementById('sd-kt').onchange = async e => { kt = e.target.value; await taiKQ(); ve(); hen_(); };
      const q = id => document.getElementById(id);
      if (q('sd-sua')) q('sd-sua').onclick = () => { sua = true; chon = -1; ve(); };
      if (q('sd-tai')) q('sd-tai').onclick = async () => { await taiKQ(); ve(); };
      if (q('sd-huy')) q('sd-huy').onclick = async () => { sua = false; chon = -1; await taiSoDo(); ve(); };
      if (q('sd-tron')) q('sd-tron').onclick = () => { soDo = macDinh(); chon = -1; ve(); };
      if (q('sd-luu')) q('sd-luu').onclick = async () => { try { await api('gv_luuSoDo', { lop, day: SO_DAY, cho: soDo }); sua = false; chon = -1; ve(); } catch (e) { alertLoi(e); } };
      $noi().querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
        const i = +b.dataset.b;
        if (!sua) { const ma = soDo[i], h = HS.find(x => x.ma.toUpperCase() === ma); if (!h) return; const t = tt(ma);
          $hop.innerHTML = `<h2>${esc(h.ten)}</h2><p>Mã HS ${esc(h.ma)} · Lớp ${esc(h.lop)}${h.email ? ' · ' + esc(h.email) : ''}</p>${t ? `<p><b>${esc(t.chu)}</b>${t.de ? ' · Đề ' + esc(t.de) : ''}${+t.roi ? ' · rời trang ' + t.roi + ' lần' : ''}</p>` : ''}<div class="hang" style="justify-content:flex-end"><button class="nut" onclick="this.closest('dialog').close()">Đóng</button></div>`; $hop.showModal(); return; }
        if (chon < 0) { chon = i; } else if (chon === i) { chon = -1; } else { [soDo[chon], soDo[i]] = [soDo[i], soDo[chon]]; chon = -1; }
        ve();
      });
      $noi().querySelectorAll('[data-hs]').forEach(b => b.onclick = () => {
        if (!sua) { sua = true; }
        let i = chon >= 0 ? chon : soDo.findIndex((m, j) => j < SO_BAN && !m); if (i < 0) return alertLoi(new Error('Không còn bàn trống. Cô chọn một bàn để thay.'));
        const cu = soDo[i]; soDo[i] = b.dataset.hs; if (cu) { const k = soDo.indexOf(''); if (k >= 0 && k !== i) soDo[k] = cu; }
        chon = -1; ve();
      });
    }
    function hen_() { clearInterval(hen); if (kt) hen = setInterval(async () => { if (tab !== 'sd' || !document.getElementById('sd-kt')) return clearInterval(hen); if (sua || $hop.open) return; try { await taiKQ(); ve(); } catch (e) {} }, 20000); }
    const moTruoc = ktLop().filter(k => k.mo).pop(); if (moTruoc) kt = moTruoc.ma;
    try { await taiSoDo(); await taiKQ(); } catch (e) { return bao($noi(), e.message); }
    ve(); hen_();
  }

  if (!MK) manDangNhap(); else api('gv_dangNhap').then(j => { sheetUrl = j.sheetUrl; khung(); }).catch(e => manDangNhap(e.message));
})();
