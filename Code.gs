/**
 * APP THI LÝ THUYẾT CÔNG NGHỆ 6, 7, 8
 * Google Apps Script (V8) - gắn với một Google Sheets.
 *
 * LƯU Ý BẢO MẬT: hàm có tên kết thúc bằng "_" thì trình duyệt của học sinh
 * KHÔNG gọi được. Đáp án đúng không bao giờ gửi xuống máy học sinh khi đang thi.
 */

const SHEET = {
  HS: 'HocSinh',
  CH: 'CauHoi',
  CFG: 'CauHinh',
  BAI: 'BaiThi',
  KQ: 'KetQua',
  TH: 'BangDiem',
  CHAM: 'ChamBai',
  MT: 'MaTran',
  DS: 'DeSan',
  THE: 'TheTH',
  RB: 'RubricTH',
  TOHOP: 'ToHopTH',
  GIAO: 'GiaoTH',
  CTH: 'ChamTH',
  CKI: 'DiemCKI',
  SUCO: 'SuCo',
  GS: 'GiamSat'
};

const TIEU_DE = {
  HocSinh: ['MaHS', 'HoTen', 'Lop', 'MaPIN', 'TrangThai'],
  CauHoi: ['Khoi', 'ChuDe', 'CauHoi', 'A', 'B', 'C', 'D', 'DapAn',
           'ID', 'Loai', 'Nhom', 'MD1', 'MD2', 'MD3', 'MD4', 'Diem', 'DuocDuyet'],
  CauHinh: ['Khoi', 'TenDe', 'SoCau', 'SoPhut', 'SoLanToiDa', 'TrangThai', 'XemDapAn',
            'CheDo', 'MoLuc', 'VaoMuonNhat', 'DongLuc', 'ChoPhepTaiNha'],
  MaTran: ['Khoi', 'Nhom', 'Loai', 'SoCau', 'DiemLT'],
  DeSan: ['MaHS', 'Khoi', 'ChuKy', 'DanhSachID', 'TrangThai', 'TaoLuc'],
  TheTH: ['Khoi', 'Nhom', 'ID_The', 'TenNhiemVu', 'VatTu', 'NhiemVu', 'SanPham', 'Phut', 'DiemCKI', 'DaDuyet'],
  RubricTH: ['Khoi', 'ID_The', 'STT', 'TieuChi', 'ChiBao1', 'ChiBao2', 'Diem05', 'Diem025', 'Diem0'],
  ToHopTH: ['Khoi', 'MaToHop', 'The1', 'The2', 'Phut', 'DiemCKI', 'DaDuyet'],
  GiaoTH: ['MaHS', 'Khoi', 'MaToHop', 'The1', 'The2', 'TrangThai', 'GiaoLuc'],
  ChamTH: ['MaHS', 'HoTen', 'Lop', 'Khoi', 'IDThe', 'STT', 'TieuChi', 'ChiBao', 'Diem', 'GhiChu'],
  DiemCKI: ['MaHS', 'HoTen', 'Lop', 'Khoi', 'DiemLT', 'DiemTH', 'DiemCKI', 'GhiChu'],
  SuCo: ['ThoiGian', 'MaHS', 'Loai', 'MoTa', 'XuLy', 'NguoiGhi'],
  GiamSat: ['MaHS', 'HoTen', 'Lop', 'TrangThai', 'ConLaiPhut', 'CapNhatLuc'],
  BaiThi: ['MaBai', 'MaHS', 'Khoi', 'BatDau', 'HanNop', 'TrangThai', 'De', 'TraLoi'],
  KetQua: ['ThoiGianNop', 'MaBai', 'MaHS', 'HoTen', 'Lop', 'Mon', 'LanThi',
           'SoDung', 'TongCau', 'Diem', 'PhutLamBai', 'CachNop', 'GhiChu',
           'DiemTuDong', 'DiemMo', 'TrangThaiCham'],
  ChamBai: ['MaBai', 'MaHS', 'HoTen', 'Lop', 'STT', 'ID', 'Loai', 'CauHoi', 'TraLoi',
            'DapAnThamKhao', 'TC1', 'TC2', 'TC3', 'Diem', 'GhiChu']
};

// Điểm tối đa mỗi loại câu: MC 0,5 | TF 4 ý x 0,25 | SA 0,5 | ESSAY 3 tiêu chí x 0,5
const DIEM_TOI_DA = { MC: 0.5, TF: 1, SA: 0.5, ESSAY: 1.5 };
const DO_DAI_TL = { SA: 300, ESSAY: 3000 };

const GIA_HAN_MS = 0;           // ONLINE_NHA-v2: không cộng thêm giây nào sau hạn nộp
const PHIEN_BAN = 'ONLINE_NHA-v2';
const PHIEN_GIAY = 6 * 60 * 60; // phiên đăng nhập tối đa 6 giờ
const SAI_TOI_DA = 5;           // số lần nhập sai PIN trước khi tạm khóa
const KHOA_GIAY = 10 * 60;
const CO_MAT_GIAY = 70;         // quá thời gian này không báo về thì coi như đã rời lớp
const SO_NHAN_VAT = 26;

/* ===================== WEB APP ===================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .append(HtmlService.createHtmlOutputFromFile('Anh').getContent()) // ảnh nhân vật
    .setTitle('Thi lý thuyết Công nghệ 6-7-8')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ===================== API CHO HỌC SINH ===================== */

function dangNhap(maHS, pin) {
  const ma = String(maHS || '').trim().toUpperCase();
  const mk = String(pin || '').trim();
  if (!ma || !mk) return loi_('Em hãy nhập mã học sinh và mã PIN.');

  const cache = CacheService.getScriptCache();
  const khoaSai = 'sai_' + ma;
  const soSai = Number(cache.get(khoaSai) || 0);
  if (soSai >= SAI_TOI_DA) return loi_('Nhập sai quá nhiều lần. Em thử lại sau 10 phút.');

  const hs = timHocSinh_(ma);
  if (!hs || !hs.pin || hs.pin !== mk) {
    cache.put(khoaSai, String(soSai + 1), KHOA_GIAY);
    return loi_('Mã học sinh hoặc mã PIN không đúng.');
  }
  if (hs.khoa) return loi_('Tài khoản đang bị khóa. Em hãy báo giáo viên.');

  cache.remove(khoaSai);
  const token = Utilities.getUuid();
  cache.put('tk_' + token, ma, PHIEN_GIAY);
  luuDanhSachLop_(token, hs);
  return Object.assign({ token: token }, trangChu_(hs));
}

function taiTrangChu(token) {
  const hs = xacThuc_(token);
  if (!hs) return hetPhien_();
  return trangChu_(hs);
}

function batDauThi(token) {
  const hs = xacThuc_(token);
  if (!hs) return hetPhien_();
  chotBaiHetHan_(hs.ma);

  const cfg = docCauHinh_()[hs.khoi];
  if (!cfg) return loi_('Chưa có đề thi cho khối của em.');
  const nganHang = docCauHoi_().filter(q => q.khoi === hs.khoi);

  return voiKhoa_(() => {
    const cacBai = docBaiThi_().filter(b => b.maHS === hs.ma && b.khoi === hs.khoi);
    const dangDo = cacBai.find(b => b.trangThai === 'DANG_THI');
    if (dangDo) return goiDeThi_(dangDo, cfg); // làm tiếp bài dở

    if (!cfg.mo) return loi_('Đề thi đang đóng. Em chờ giáo viên mở đề.');
    const bay = Date.now();
    if (cfg.cheDo === 'TAI_NHA' && !cfg.choPhepTaiNha) return loi_('Đề này chỉ thi tại trường.');
    if (cfg.moLuc !== null && !(bay >= cfg.moLuc)) return loi_('Chưa đến giờ mở đề.');
    if (cfg.vaoMuonNhat !== null && !(bay <= cfg.vaoMuonNhat)) return loi_('Đã quá giờ được vào thi.');
    if (cfg.dongLuc !== null && !(bay < cfg.dongLuc)) return loi_('Đề thi đã đóng.');
    const daThi = cacBai.filter(b => b.trangThai !== 'HUY').length;
    if (daThi >= cfg.soLan) return loi_('Em đã dùng hết số lần thi.');
    if (!nganHang.length) return loi_('Ngân hàng câu hỏi của khối này đang trống.');

    // Mỗi câu: nội dung đã chụp lại (đáp án chỉ nằm ở máy chủ)
    const rut = rutDe_(hs, nganHang, cfg);
    if (!rut.ok) return rut;
    const de = rut.cau.map(taoCauDe_);
    const batDau = Date.now();
    const bai = {
      maBai: Utilities.getUuid(),
      maHS: hs.ma,
      khoi: hs.khoi,
      batDau: batDau,
      hanNop: cfg.dongLuc !== null ? Math.min(batDau + cfg.soPhut * 60000, cfg.dongLuc) : batDau + cfg.soPhut * 60000,
      trangThai: 'DANG_THI',
      de: de,
      traLoi: de.map(traLoiRong_)
    };
    sheet_(SHEET.BAI).appendRow([bai.maBai, bai.maHS, bai.khoi, bai.batDau, bai.hanNop,
      bai.trangThai, JSON.stringify(bai.de), JSON.stringify(bai.traLoi)]);
    danhDauDeSanDaDung_(hs.ma, hs.khoi);
    SpreadsheetApp.flush();
    return goiDeThi_(bai, cfg);
  });
}

/** Tự lưu trong lúc làm bài, để mất mạng / tắt máy không mất bài. */
function luuTam(token, maBai, traLoi) {
  const hs = xacThuc_(token);
  if (!hs) return hetPhien_();
  const bai = timBai_(maBai);
  if (!bai || bai.maHS !== hs.ma) return loi_('Không tìm thấy bài thi.');
  if (bai.trangThai !== 'DANG_THI') return { ok: true, daNop: true };
  if (Date.now() > bai.hanNop + GIA_HAN_MS) return { ok: true, daNop: true };
  sheet_(SHEET.BAI).getRange(bai.dong, 8)
    .setValue(JSON.stringify(chuanHoa_(traLoi, bai.de)));
  return { ok: true, conLaiMs: Math.max(0, bai.hanNop - Date.now()) };
}

function nopBai(token, maBai, traLoi) {
  const hs = xacThuc_(token);
  if (!hs) return hetPhien_();
  return voiKhoa_(() => {
    const bai = timBai_(maBai);
    if (!bai || bai.maHS !== hs.ma) return loi_('Không tìm thấy bài thi.');
    if (bai.trangThai === 'HUY') return loi_('Bài thi này đã bị giáo viên hủy.');

    if (bai.trangThai === 'DANG_THI') {
      const now = Date.now();
      // Nộp quá hạn thì chỉ chấm phần đã tự lưu trước đó
      const kip = now <= bai.hanNop + GIA_HAN_MS;
      if (kip) bai.traLoi = chuanHoa_(traLoi, bai.de); // quá hạn: chỉ chấm phần đã tự lưu trước hạn
      chamVaLuu_(bai, hs, kip ? 'Học sinh nộp' : 'AUTO_TIMEOUT');
    }
    return ketQuaBai_(bai);
  });
}

/* ===================== THẤY NHAU TRONG LỚP ===================== */

/**
 * Gọi lặp lại từ máy học sinh. Chỉ dùng bộ nhớ đệm, không đọc Sheets,
 * để cả lớp gọi cùng lúc vẫn nhẹ. Không bao giờ trả về mã học sinh hay điểm.
 */
function coMat(token, nhanVat, trangThai) {
  const cache = CacheService.getScriptCache();
  const tho = cache.get('lop_' + token);
  if (!tho || !cache.get('tk_' + token)) return hetPhien_();
  const lop = JSON.parse(tho);
  const nv = Number.isInteger(nhanVat) && nhanVat >= 0 && nhanVat < SO_NHAN_VAT ? nhanVat : 0;
  cache.put('co_' + lop.ma, JSON.stringify({ nv: nv, tt: trangThai === 'thi' ? 'thi' : 'cho' }), CO_MAT_GIAY);

  const dangCo = cache.getAll(lop.ds.map(x => 'co_' + x.ma));
  const ban = [];
  lop.ds.forEach((x, i) => {
    const v = dangCo['co_' + x.ma];
    if (!v || x.ma === lop.ma) return;
    const o = JSON.parse(v);
    ban.push({ so: i + 1, ten: x.ten, nv: o.nv, tt: o.tt });
  });
  return { ok: true, ban: ban };
}

function roiLop(token) {
  const cache = CacheService.getScriptCache();
  const ma = cache.get('tk_' + token);
  if (ma) cache.remove('co_' + ma);
  cache.remove('tk_' + token);
  return { ok: true };
}

/** Danh sách lớp theo thứ tự chỗ ngồi, chỉ giữ ở máy chủ. */
function luuDanhSachLop_(token, hs) {
  const ds = docBang_(SHEET.HS)
    .filter(r => String(r.MaHS).trim() && chuanLop_(r.Lop) === hs.lop)
    .map(r => ({
      ma: String(r.MaHS).trim().toUpperCase(),
      ten: String(r.HoTen).trim().split(/\s+/).slice(-2).join(' ')
    }));
  CacheService.getScriptCache().put('lop_' + token, JSON.stringify({ ma: hs.ma, ds: ds }), PHIEN_GIAY);
}

/* ===================== XỬ LÝ NỘI BỘ ===================== */

function trangChu_(hs) {
  chotBaiHetHan_(hs.ma);
  const cfg = docCauHinh_()[hs.khoi];
  const cacBai = docBaiThi_().filter(b => b.maHS === hs.ma);
  const lichSu = docBang_(SHEET.KQ)
    .filter(r => String(r.MaHS) === hs.ma && String(r.GhiChu) !== 'HUY')
    .map(r => ({
      thoiGian: dinhDangNgay_(r.ThoiGianNop),
      mon: String(r.Mon),
      lan: Number(r.LanThi),
      diem: String(r.Diem).trim() === '' ? null : Number(r.Diem),
      choCham: String(r.TrangThaiCham) === 'CHO_CHAM',
      soDung: Number(r.SoDung),
      tong: Number(r.TongCau)
    }))
    .reverse();

  let de = null;
  if (cfg) {
    const bai = cacBai.filter(b => b.khoi === hs.khoi && b.trangThai !== 'HUY');
    de = {
      ten: cfg.ten,
      soCau: Math.min(cfg.soCau, docCauHoi_().filter(q => q.khoi === hs.khoi).length),
      soPhut: cfg.soPhut,
      soLan: cfg.soLan,
      daThi: bai.length,
      mo: cfg.mo,
      dangDo: bai.some(b => b.trangThai === 'DANG_THI')
    };
  }
  return { ok: true, hocSinh: { ma: hs.ma, ten: hs.ten, lop: hs.lop }, cho: choNgoi_(hs), de: de, lichSu: lichSu };
}

/** Chỗ ngồi = thứ tự trong danh sách lớp. Chỉ gửi số, không gửi tên bạn khác. */
function choNgoi_(hs) {
  const lop = docBang_(SHEET.HS)
    .filter(r => String(r.MaHS).trim() && chuanLop_(r.Lop) === hs.lop)
    .map(r => String(r.MaHS).trim().toUpperCase());
  return { so: lop.indexOf(hs.ma) + 1, siSo: lop.length };
}

/** Gói đề gửi xuống trình duyệt: KHÔNG kèm đáp án đúng. */
function goiDeThi_(bai, cfg) {
  return {
    ok: true,
    maBai: bai.maBai,
    ten: cfg.ten,
    conLaiMs: Math.max(0, bai.hanNop - Date.now()),
    cauHoi: bai.de.map(q => ({ t: q.t || 'MC', c: q.c, p: q.p, m: q.m })),
    traLoi: bai.traLoi
  };
}

function chamVaLuu_(bai, hs, cachNop) {
  const k = tinhTuDong_(bai);
  const cfg = docCauHinh_()[bai.khoi];
  const lan = docBaiThi_().filter(b =>
    b.maHS === bai.maHS && b.khoi === bai.khoi && b.trangThai !== 'HUY' && b.dong <= bai.dong).length;
  const ketThuc = Math.min(Date.now(), bai.hanNop);
  const choCham = k.moCan > 0;

  // Ghi kết quả trước, đổi trạng thái sau: nếu lỗi giữa chừng thì lần sau không ghi trùng
  const daGhi = docBang_(SHEET.KQ).some(r => r.MaBai === bai.maBai);
  if (!daGhi) {
    sheet_(SHEET.KQ).appendRow([new Date(), bai.maBai, hs.ma, anToan_(hs.ten), anToan_(hs.lop),
      anToan_(cfg ? cfg.ten : 'Công nghệ ' + bai.khoi), lan, k.soDung, k.tong,
      choCham ? '' : lamTron1_((k.tuDong + k.moTuDong) / k.max * 10),
      Math.round((ketThuc - bai.batDau) / 6000) / 10, cachNop, '',
      k.tuDong, choCham ? '' : k.moTuDong, choCham ? 'CHO_CHAM' : 'DA_CHAM']);
    taoDongChamBai_(bai, hs);
  }
  const sh = sheet_(SHEET.BAI);
  sh.getRange(bai.dong, 8).setValue(JSON.stringify(bai.traLoi));
  sh.getRange(bai.dong, 6).setValue('DA_NOP');
  SpreadsheetApp.flush();
  bai.trangThai = 'DA_NOP';
}

/** Điểm làm tròn 1 chữ số theo kiểu half-up, chỉ làm tròn một lần ở bước cuối. */
function lamTron1_(x) { return Math.floor(x * 10 + 0.5 + 1e-9) / 10; }

function taoCauDe_(q) {
  if (q.loai === 'TF') return { t: 'TF', id: q.id, c: q.cauHoi, m: q.menhDe, d: q.dapAnTF };
  if (q.loai === 'SA' || q.loai === 'ESSAY') return { t: q.loai, id: q.id, c: q.cauHoi, r: q.thamKhao, k: q.quyTac || undefined };
  const thuTu = tron_(q.phuongAn.map((_, i) => i));
  return { t: 'MC', id: q.id, c: q.cauHoi, p: thuTu.map(i => q.phuongAn[i]), d: thuTu.indexOf(q.dapAn) };
}

function traLoiRong_(q) {
  const t = q.t || 'MC';
  return t === 'TF' ? [-1, -1, -1, -1] : (t === 'SA' || t === 'ESSAY') ? '' : -1;
}

/** Bỏ dấu, chữ thường, ký tự lạ thành khoảng trắng; "50×20 mm" thành "50 x 20". */
function chuanChu_(s) {
  return ' ' + String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d+)\s*mm/g, '$1').replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1 x ')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

/** Quy tắc: nhóm cách nhau ";" (đủ mọi nhóm); trong nhóm các cách viết cách nhau "|" (khớp một là đủ). */
function khopQuyTac_(quyTac, traLoi) {
  const t = chuanChu_(traLoi);
  const khop = a => { const x = chuanChu_(a).trim(); return !!x && new RegExp('(^| )' + x + '( |$)').test(t); }; // khớp nguyên từ, tránh "hong" trong "khong"
  return String(quyTac).split(';').every(nhom => {
    const m = nhom.match(/^\s*(\d+)\s*:([\s\S]*)$/); // "2:a|b|c" = cần khớp ít nhất 2 ý khác nhau
    const ds = (m ? m[2] : nhom).split('|');
    return ds.filter(khop).length >= (m ? +m[1] : 1);
  });
}

/** Bỏ khỏi bài làm mọi đoạn từ 7 từ liên tiếp trở lên chép nguyên từ đề, để chép đề không được điểm. */
function boChepDe_(de, tl) {
  const A = chuanChu_(de).trim().split(' '), B = chuanChu_(tl).trim().split(' ');
  if (B.length < 7 || A.length < 7) return tl;
  const bo = Array(B.length).fill(false);
  let truoc = Array(B.length + 1).fill(0);
  for (let i = 1; i <= A.length; i++) {
    const nay = Array(B.length + 1).fill(0);
    for (let j = 1; j <= B.length; j++) {
      if (A[i - 1] === B[j - 1]) {
        nay[j] = truoc[j - 1] + 1;
        if (nay[j] >= 7) for (let k = j - 6; k <= j; k++) bo[k - 1] = true;
      }
    }
    truoc = nay;
  }
  return B.filter((_, k) => !bo[k]).join(' ');
}

/** Điểm máy chấm cho câu mở theo từ khóa: SA 0 hoặc 0,5; ESSAY 3 tiêu chí mỗi tiêu chí 0 hoặc 0,5.
 *  Trả về null nếu câu chưa có từ khóa (giáo viên chấm). */
function chamMoTuKhoa_(q, x) {
  if (!Array.isArray(q.k) || !q.k.length) return null;
  const tl = boChepDe_(q.c, typeof x === 'string' ? x : '');
  const d = q.k.map(k => khopQuyTac_(k, tl) ? 0.5 : 0);
  if (q.t === 'SA') return q.k.length === 1 ? { tc: d, tong: d[0] } : null;
  return q.k.length === 3 ? { tc: d, tong: d[0] + d[1] + d[2] } : null;
}

/** Điểm máy chấm (MC, TF). Câu mở có từ khóa được máy chấm (moTuDong); câu không có thì chờ giáo viên (moCan). */
function tinhTuDong_(bai) {
  let tuDong = 0, max = 0, soDung = 0, moCan = 0, moTuDong = 0;
  bai.de.forEach((q, i) => {
    const t = q.t || 'MC', x = bai.traLoi[i];
    max += DIEM_TOI_DA[t];
    if (t === 'MC') {
      if (x === q.d) { tuDong += 0.5; soDung++; }
    } else if (t === 'TF') {
      const dung = q.d.reduce((n, v, j) => n + (Array.isArray(x) && x[j] === (v ? 1 : 0) ? 1 : 0), 0);
      tuDong += dung * 0.25;
      if (dung === 4) soDung++;
    } else {
      const m = chamMoTuKhoa_(q, x);
      if (m) { moTuDong += m.tong; if (m.tong === DIEM_TOI_DA[t]) soDung++; } else moCan++;
    }
  });
  return { tuDong: tuDong, max: max, soDung: soDung, tong: bai.de.length, moCan: moCan, moTuDong: moTuDong };
}

function taoDongChamBai_(bai, hs) {
  const rows = [];
  bai.de.forEach((q, i) => {
    if (q.t !== 'SA' && q.t !== 'ESSAY') return;
    const m = chamMoTuKhoa_(q, bai.traLoi[i]);
    const tc = m && q.t === 'ESSAY' ? m.tc : ['', '', ''];
    rows.push([bai.maBai, hs.ma, anToan_(hs.ten), anToan_(hs.lop), i + 1, q.id || '', q.t,
      anToan_(q.c), anToan_(bai.traLoi[i] || ''), anToan_(q.r || ''), tc[0], tc[1], tc[2],
      m ? m.tong : '', m ? 'MAY_CHAM' : '']);
  });
  if (!rows.length) return;
  const sh = sheet_(SHEET.CHAM);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

/**
 * Cộng điểm giáo viên chấm vào KetQua. SA: nhập cột Diem (0 hoặc 0,5).
 * ESSAY: nhập TC1, TC2, TC3 mỗi ô 0 hoặc 0,5. Dòng sai sẽ ghi lỗi ở GhiChu.
 */
function tinhLaiDiemMo_() {
  const sh = sheet_(SHEET.CHAM);
  const theoBai = {};
  docBang_(SHEET.CHAM).forEach(r => {
    const loi = [];
    let d = null;
    const hop = x => x === 0 || x === 0.5;
    const so = x => String(x).trim() === '' ? null : Number(String(x).replace(',', '.'));
    if (r.Loai === 'ESSAY') {
      const tc = [r.TC1, r.TC2, r.TC3].map(so);
      if (tc.every(x => x !== null)) {
        if (tc.every(hop)) d = tc[0] + tc[1] + tc[2]; else loi.push('Mỗi tiêu chí chỉ 0 hoặc 0,5');
      }
    } else {
      const x = so(r.Diem);
      if (x !== null) { if (hop(x)) d = x; else loi.push('Điểm chỉ 0 hoặc 0,5'); }
    }
    sh.getRange(r._dong, 15).setValue(loi.length ? 'LỖI: ' + loi[0] : (String(r.GhiChu) === 'MAY_CHAM' ? 'MAY_CHAM' : ''));
    if (d !== null) sh.getRange(r._dong, 14).setValue(d);
    (theoBai[r.MaBai] = theoBai[r.MaBai] || []).push(loi.length ? null : d);
  });
  let n = 0;
  const kq = sheet_(SHEET.KQ);
  docBang_(SHEET.KQ).forEach(r => {
    const ds = theoBai[r.MaBai];
    if (!ds || String(r.TrangThaiCham) === 'DA_CHAM') return;
    if (ds.some(x => x === null)) return; // còn câu chưa chấm hoặc sai
    const mo = ds.reduce((a, b) => a + b, 0);
    const bai = timBai_(String(r.MaBai));
    const tong = bai ? bai.de.reduce((s, q) => s + DIEM_TOI_DA[q.t || 'MC'], 0) : 10;
    kq.getRange(r._dong, 10).setValue(lamTron1_((Number(r.DiemTuDong) + mo) / tong * 10));
    kq.getRange(r._dong, 15).setValue(mo);
    kq.getRange(r._dong, 16).setValue('DA_CHAM');
    n++;
  });
  return n;
}

/** CKI = LT x (điểm LT trong CKI / 10) + TH. Làm tròn half-up một lần ở cuối. */
function tinhCKI_(khoi, lt10, th) {
  const he = { '6': 0.5, '7': 0.5, '8': 0.4 }[String(khoi)];
  if (he === undefined) throw new Error('Khối không hợp lệ');
  return lamTron1_(lt10 * he + th);
}

/** Chi tiết từng câu để học sinh xem câu đúng, câu sai sau khi nộp.
 *  Đáp án (d, r) chỉ gửi khi CauHinh.XemDapAn = CO; khi tắt, câu mở chỉ báo từng ý đạt hay chưa. Từ khóa chấm không bao giờ gửi. */
function chiTietBai_(bai, xemDapAn) {
  return bai.de.map((q, i) => {
    const t = q.t || 'MC', x = bai.traLoi[i], o = { t: t, c: q.c };
    if (t === 'MC') {
      o.p = q.p; o.chon = x;
      o.ket = x === q.d ? 'dung' : 'sai';
      if (xemDapAn) o.d = q.d;
    } else if (t === 'TF') {
      o.m = q.m; o.chon = Array.isArray(x) ? x : [-1, -1, -1, -1];
      o.y = q.d.map((v, j) => o.chon[j] === (v ? 1 : 0));
      const n = o.y.filter(Boolean).length;
      o.ket = n === 4 ? 'dung' : n > 0 ? 'mot' : 'sai';
      if (xemDapAn) o.d = q.d.map(v => (v ? 1 : 0));
    } else {
      o.tl = typeof x === 'string' ? x : '';
      if (xemDapAn) o.r = q.r || '';
      const m = chamMoTuKhoa_(q, x);
      if (!m) { o.ket = 'cho'; }
      else {
        o.ket = m.tong === DIEM_TOI_DA[t] ? 'dung' : m.tong > 0 ? 'mot' : 'sai';
        if (t === 'ESSAY') o.tc = m.tc.map(v => v > 0);
      }
    }
    return o;
  });
}

function ketQuaBai_(bai) {
  const cfg = docCauHinh_()[bai.khoi];
  const k = tinhTuDong_(bai);
  const kq = { ok: true, daNop: true, soDung: k.soDung, tong: k.tong };
  if (k.moCan > 0) {
    kq.choCham = true;
  } else {
    kq.diem = lamTron1_((k.tuDong + k.moTuDong) / k.max * 10);
  }
  kq.chiTiet = chiTietBai_(bai, !!(cfg && cfg.xemDapAn));
  return kq;
}

/** Chấm các bài đã quá giờ mà học sinh không nộp (tắt máy, mất mạng...). */
function chotBaiHetHan_(maHS) {
  const quaHan = b => b.trangThai === 'DANG_THI' && Date.now() > b.hanNop + GIA_HAN_MS &&
    (!maHS || b.maHS === maHS);
  if (!docBaiThi_().some(quaHan)) return 0;
  return voiKhoa_(() => {
    let n = 0;
    docBaiThi_().filter(quaHan).forEach(b => {
      const hs = timHocSinh_(b.maHS) || { ma: b.maHS, ten: '', lop: '' };
      chamVaLuu_(b, hs, 'AUTO_TIMEOUT');
      n++;
    });
    return n;
  });
}

/* ===================== ĐỌC DỮ LIỆU ===================== */

function sheet_(ten) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ten);
  if (!sh) throw new Error('Thiếu trang tính ' + ten + '. Hãy chạy hàm caiDat.');
  return sh;
}

/** Đọc cả bảng thành mảng đối tượng theo dòng tiêu đề. */
function docBang_(ten) {
  const v = sheet_(ten).getDataRange().getValues();
  const head = v.shift();
  return v.map((row, i) => {
    const o = { _dong: i + 2 };
    head.forEach((h, j) => o[String(h).trim()] = row[j]);
    return o;
  });
}

/** '6g1', '6G1 ', '6 G1' là cùng một lớp. */
function chuanLop_(x) {
  return String(x).replace(/\s+/g, '').toUpperCase();
}

function timHocSinh_(ma) {
  const r = docBang_(SHEET.HS).find(x => String(x.MaHS).trim().toUpperCase() === ma);
  if (!r) return null;
  const lop = chuanLop_(r.Lop);
  const m = lop.match(/^[678]/);
  return {
    ma: ma,
    ten: String(r.HoTen).trim(),
    lop: lop,
    khoi: m ? m[0] : '',
    pin: String(r.MaPIN).trim(),
    khoa: String(r.TrangThai).trim().toUpperCase() === 'KHOA'
  };
}

/** Dòng câu hỏi có được duyệt không. Cột trống (ngân hàng cũ) coi như đã duyệt. */
function daDuyet_(r) {
  return String(r.DuocDuyet === undefined ? '' : r.DuocDuyet).trim() !== '0';
}

/** Đọc một dòng câu hỏi; trả về null nếu dòng lỗi hoặc thiếu dữ liệu. */
function docMotCau_(r) {
  const loai = (String(r.Loai || '').trim().toUpperCase()) || 'MC';
  const goc = { khoi: String(r.Khoi).trim(), cauHoi: String(r.CauHoi).trim(), loai: loai,
    id: String(r.ID || '').trim(), nhom: String(r.Nhom || '').trim() };
  if (!goc.cauHoi) return null;
  if (loai === 'TF') {
    const md = [r.MD1, r.MD2, r.MD3, r.MD4].map(x => String(x).trim());
    const ds = String(r.DapAn).toUpperCase().replace(/[^DS]/g, ''); // chấp nhận "D,S,D,S" hoặc "DSDS"
    if (md.some(x => !x) || ds.length !== 4) return null;
    return Object.assign(goc, { menhDe: md, dapAnTF: ds.split('').map(c => c === 'D') });
  }
  if (loai === 'SA' || loai === 'ESSAY') {
    const soTC = loai === 'ESSAY' ? 3 : 1;
    const qt = [r.MD1, r.MD2, r.MD3].slice(0, soTC).map(x => String(x == null ? '' : x).trim());
    return Object.assign(goc, { thamKhao: String(r.DapAn).trim(),
      quyTac: qt.every(x => x) ? qt : null });
  }
  if (loai !== 'MC') return null;
  const tho = [r.A, r.B, r.C, r.D].map(x => String(x).trim());
  const chu = String(r.DapAn).trim().toUpperCase();
  const viTri = 'ABCD'.indexOf(chu);
  if (chu.length !== 1 || viTri < 0 || !tho[viTri]) return null;
  const giu = tho.map((t, i) => i).filter(i => tho[i]);
  if (giu.length < 2) return null;
  return Object.assign(goc, { phuongAn: giu.map(i => tho[i]), dapAn: giu.indexOf(viTri) });
}

/** Chỉ trả về câu đã duyệt và đọc được. Câu chưa duyệt không bao giờ vào đề. */
function docCauHoi_() {
  return docBang_(SHEET.CH).filter(daDuyet_).map(docMotCau_).filter(Boolean);
}

function docCauHinh_() {
  const out = {};
  docBang_(SHEET.CFG).forEach(r => {
    const khoi = String(r.Khoi).trim();
    if (!khoi) return;
    out[khoi] = {
      ten: String(r.TenDe).trim() || 'Công nghệ ' + khoi,
      soCau: Math.max(1, Math.floor(Number(r.SoCau)) || 15),
      soPhut: Math.max(1, Number(r.SoPhut) || 15),
      soLan: Math.max(1, Math.floor(Number(r.SoLanToiDa)) || 1),
      mo: String(r.TrangThai).trim().toUpperCase() === 'MO',
      xemDapAn: String(r.XemDapAn).trim().toUpperCase() === 'CO',
      cheDo: String(r.CheDo || '').trim().toUpperCase() === 'TAI_NHA' ? 'TAI_NHA' : 'TAI_TRUONG',
      moLuc: gio_(r.MoLuc),
      vaoMuonNhat: gio_(r.VaoMuonNhat),
      dongLuc: gio_(r.DongLuc),
      choPhepTaiNha: ['1', 'CO'].indexOf(String(r.ChoPhepTaiNha).trim().toUpperCase()) >= 0
    };
  });
  return out;
}

/** Ô giờ (Date hoặc chữ) -> mili giây; ô trống -> null; giá trị lạ -> NaN (đóng đề cho an toàn). */
function gio_(x) {
  if (x instanceof Date) return x.getTime();
  const t = String(x === undefined ? '' : x).trim();
  if (!t) return null;
  const v = new Date(t.replace(' ', 'T')).getTime();
  return v;
}

function docBaiThi_() {
  return docBang_(SHEET.BAI).map(r => ({
    dong: r._dong,
    maBai: String(r.MaBai),
    maHS: String(r.MaHS),
    khoi: String(r.Khoi),
    batDau: Number(r.BatDau),
    hanNop: Number(r.HanNop),
    trangThai: String(r.TrangThai),
    de: JSON.parse(r.De || '[]'),
    traLoi: JSON.parse(r.TraLoi || '[]')
  }));
}

function timBai_(maBai) {
  return docBaiThi_().find(b => b.maBai === String(maBai)) || null;
}

/* ===================== TIỆN ÍCH ===================== */

function xacThuc_(token) {
  if (!token) return null;
  const ma = CacheService.getScriptCache().get('tk_' + token);
  if (!ma) return null;
  const hs = timHocSinh_(ma);
  return hs && !hs.khoa ? hs : null;
}

function voiKhoa_(fn) {
  const lock = LockService.getScriptLock();
  if (lock.hasLock()) return fn();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

function chuanHoa_(traLoi, de) {
  return de.map((q, i) => {
    const t = q.t || 'MC';
    const x = Array.isArray(traLoi) ? traLoi[i] : undefined;
    if (t === 'TF') {
      return [0, 1, 2, 3].map(j => Array.isArray(x) && (x[j] === 0 || x[j] === 1) ? x[j] : -1);
    }
    if (t === 'SA' || t === 'ESSAY') return typeof x === 'string' ? x.slice(0, DO_DAI_TL[t]) : '';
    return Number.isInteger(x) && x >= 0 && x < q.p.length ? x : -1;
  });
}

function tron_(mang) {
  const a = mang.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Chặn nội dung bị Sheets hiểu nhầm thành công thức. */
function anToan_(s) {
  const t = String(s);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function dinhDangNgay_(d) {
  return d instanceof Date
    ? Utilities.formatDate(d, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm')
    : String(d);
}

function loi_(msg) { return { ok: false, msg: msg }; }
function hetPhien_() { return { ok: false, hetPhien: true, msg: 'Phiên đăng nhập đã hết. Em đăng nhập lại.' }; }

/* ===================== RÚT ĐỀ THEO MA TRẬN ===================== */

const SO_LAN_THU_RUT = 80;

function docMaTran_(khoi) {
  return docBang_(SHEET.MT)
    .filter(r => String(r.Khoi).trim() === String(khoi) && String(r.Nhom).trim())
    .map(r => ({ nhom: String(r.Nhom).trim(), loai: String(r.Loai).trim().toUpperCase(),
                 so: Math.max(1, Math.floor(Number(r.SoCau)) || 1) }));
}

/** Đề đã phát và đề tạo sẵn của cùng khối: dùng để tránh trùng đề và cân bằng câu. */
function deDaCo_(khoi) {
  const ds = [];
  docBaiThi_().filter(b => b.khoi === String(khoi) && b.trangThai !== 'HUY')
    .forEach(b => ds.push(b.de.map(q => q.id || '')));
  docBang_(SHEET.DS).filter(r => String(r.Khoi) === String(khoi))
    .forEach(r => ds.push(String(r.DanhSachID).split('|')));
  return ds;
}

/**
 * Mỗi nhóm trong ma trận rút đúng số câu quy định từ các câu ĐÃ DUYỆT của nhóm đó.
 * Ưu tiên câu ít được dùng nhất (cân bằng), và chữ ký bộ ID không được trùng đề nào đã có.
 */
function rutTheoMaTran_(khoi, nganHang, maTran) {
  const theoNhom = maTran.map(g => ({ g: g, ds: nganHang.filter(q => q.nhom === g.nhom && q.loai === g.loai) }));
  const thieu = theoNhom.filter(x => x.ds.length < x.g.so).map(x => x.g.nhom);
  if (thieu.length) return loi_('Ngân hàng chưa đủ câu đã duyệt cho nhóm: ' + thieu.join(', '));

  const co = deDaCo_(khoi);
  const dung = {};
  const chuKy = {};
  co.forEach(ids => { chuKy[ids.join('|')] = true; ids.forEach(i => dung[i] = (dung[i] || 0) + 1); });

  for (let lan = 0; lan < SO_LAN_THU_RUT; lan++) {
    const chon = [];
    theoNhom.forEach(x => {
      let ds = tron_(x.ds);
      if (lan < SO_LAN_THU_RUT / 2) ds.sort((a, b) => (dung[a.id] || 0) - (dung[b.id] || 0));
      chon.push.apply(chon, ds.slice(0, x.g.so));
    });
    const ids = chon.map(q => q.id);
    if (!chuKy[ids.join('|')]) return { ok: true, cau: chon, ids: ids };
  }
  return loi_('Không tạo được đề khác với các đề đã có. Hãy báo giáo viên.');
}

/** Rút đề cho một học sinh: dùng đề tạo sẵn nếu còn, nếu không thì rút mới; ngân hàng cũ (chưa có ma trận) rút ngẫu nhiên. */
function rutDe_(hs, nganHang, cfg) {
  const maTran = docMaTran_(hs.khoi);
  if (!maTran.length) {
    if (!nganHang.length) return loi_('Ngân hàng câu hỏi của khối này đang trống.');
    return { ok: true, cau: tron_(nganHang).slice(0, cfg.soCau) };
  }
  const san = docBang_(SHEET.DS).find(r => String(r.MaHS) === hs.ma && String(r.Khoi) === hs.khoi &&
    String(r.TrangThai) === 'CHUA_DUNG');
  if (san) {
    const theoId = {};
    nganHang.forEach(q => theoId[q.id] = q);
    const cau = String(san.DanhSachID).split('|').map(i => theoId[i]);
    if (cau.every(Boolean)) return { ok: true, cau: cau, ids: cau.map(q => q.id) };
  }
  return rutTheoMaTran_(hs.khoi, nganHang, maTran);
}

function danhDauDeSanDaDung_(ma, khoi) {
  const r = docBang_(SHEET.DS).find(x => String(x.MaHS) === ma && String(x.Khoi) === khoi &&
    String(x.TrangThai) === 'CHUA_DUNG');
  if (r) sheet_(SHEET.DS).getRange(r._dong, 5).setValue('DA_DUNG');
}

/** Tạo sẵn đề cho học sinh của một khối chưa có đề. Đề đã dùng không bao giờ bị đổi. */
function taoDeSan_(khoi) {
  const nganHang = docCauHoi_().filter(q => q.khoi === String(khoi));
  const maTran = docMaTran_(khoi);
  if (!maTran.length) throw new Error('Chưa có ma trận cho khối ' + khoi);
  const daCo = {};
  docBang_(SHEET.DS).forEach(r => { if (String(r.Khoi) === String(khoi)) daCo[String(r.MaHS)] = true; });
  const dsHS = docBang_(SHEET.HS)
    .filter(r => String(r.MaHS).trim() && khoiCuaLop_(r.Lop) === String(khoi))
    .map(r => String(r.MaHS).trim().toUpperCase())
    .filter(ma => !daCo[ma]);
  let n = 0;
  const sh = sheet_(SHEET.DS);
  dsHS.forEach(ma => {
    const rut = rutTheoMaTran_(khoi, nganHang, maTran);
    if (!rut.ok) throw new Error(rut.msg);
    sh.appendRow([ma, String(khoi), rut.ids.join('|'), rut.ids.join('|'), 'CHUA_DUNG', new Date()]);
    SpreadsheetApp.flush();
    n++;
  });
  return n;
}

function khoiCuaLop_(lop) {
  const m = String(lop).replace(/\s+/g, '').match(/^[678]/);
  return m ? m[0] : '';
}

/**
 * Kiểm tra ngân hàng + ma trận trước khi mở đề. Trả về báo cáo, không sửa dữ liệu.
 * K = số bộ đề khác nhau có thể rút = tích số câu đã duyệt của từng nhóm.
 */
function kiemTraNganHang_() {
  const bc = { loi: [], canhBao: [], khoi: {} };
  const raw = docBang_(SHEET.CH);
  const thayId = {};
  raw.forEach(r => {
    const id = String(r.ID || '').trim();
    if (!id) return;
    if (thayId[id]) bc.loi.push('Trùng ID câu hỏi: ' + id);
    thayId[id] = true;
  });
  raw.filter(daDuyet_).forEach(r => {
    if (!docMotCau_(r)) bc.loi.push('Câu đã duyệt nhưng dữ liệu lỗi: ' + (r.ID || 'dòng ' + r._dong));
  });
  const cau = docCauHoi_();
  const sinhVien = docBang_(SHEET.HS).filter(r => String(r.MaHS).trim());
  ['6', '7', '8'].forEach(k => {
    const mt = docMaTran_(k);
    const o = { soCauMoiDe: 0, loai: {}, nhom: {}, K: 0, soHS: sinhVien.filter(r => khoiCuaLop_(r.Lop) === k).length };
    bc.khoi[k] = o;
    if (!mt.length) { bc.canhBao.push('Khối ' + k + ': chưa có ma trận (sẽ rút ngẫu nhiên).'); return; }
    let K = 1, tong = 0;
    mt.forEach(g => {
      const ds = cau.filter(q => q.khoi === k && q.nhom === g.nhom && q.loai === g.loai);
      o.nhom[g.nhom] = ds.length;
      o.soCauMoiDe += g.so; o.loai[g.loai] = (o.loai[g.loai] || 0) + g.so;
      tong += g.so * DIEM_TOI_DA[g.loai];
      if (ds.length < g.so) bc.loi.push('Khối ' + k + ' nhóm ' + g.nhom + ': thiếu câu đã duyệt');
      else if (ds.length < 3) bc.canhBao.push('Khối ' + k + ' nhóm ' + g.nhom + ': chỉ ' + ds.length + ' câu đã duyệt');
      K *= ds.length;
    });
    o.K = K; o.tongDiem = tong;
    if (Math.abs(tong - 10) > 1e-9) bc.loi.push('Khối ' + k + ': tổng điểm đề là ' + tong + ', phải bằng 10');
    if (K < o.soHS) bc.loi.push('Khối ' + k + ': số bộ đề (' + K + ') ít hơn số học sinh (' + o.soHS + ')');
  });
  return bc;
}

/* ===================== THỰC HÀNH, CKI, GIÁM SÁT, SỰ CỐ ===================== */

const DIEM_TH_MAX = { '6': 5, '7': 5, '8': 6 };   // điểm thực hành tối đa trong CKI
const MUC_DIEM_TH = [0, 0.25, 0.5];               // mỗi tiêu chí chỉ được 0, 0,25 hoặc 0,5

function duyet1_(x) { return ['1', 'CO', 'TRUE'].indexOf(String(x).trim().toUpperCase()) >= 0; }

/** Kiểm tra thẻ, tiêu chí, tổ hợp thực hành. Không sửa dữ liệu. */
function kiemTraTH_() {
  const bc = { loi: [], soToHop: {} };
  const the = docBang_(SHEET.THE).filter(r => duyet1_(r.DaDuyet));
  const rb = docBang_(SHEET.RB);
  const theId = {};
  the.forEach(r => theId[String(r.ID_The)] = r);
  const tieuChiCua = id => rb.filter(r => String(r.ID_The) === id);
  the.forEach(r => {
    const id = String(r.ID_The), tc = tieuChiCua(id);
    const can = String(r.Khoi) === '8' ? 6 : 5;
    if (tc.length !== can) bc.loi.push('Thẻ ' + id + ': có ' + tc.length + ' tiêu chí, cần ' + can);
  });
  docBang_(SHEET.TOHOP).filter(r => duyet1_(r.DaDuyet)).forEach(r => {
    const k = String(r.Khoi);
    bc.soToHop[k] = (bc.soToHop[k] || 0) + 1;
    [r.The1, r.The2].forEach(t => { if (!theId[String(t)]) bc.loi.push('Tổ hợp ' + r.MaToHop + ': thẻ ' + t + ' chưa duyệt hoặc không có'); });
    const tong = [r.The1, r.The2].reduce((n, t) => n + tieuChiCua(String(t)).length * 0.5, 0);
    if (Math.abs(tong - DIEM_TH_MAX[k]) > 1e-9) bc.loi.push('Tổ hợp ' + r.MaToHop + ': điểm tối đa ' + tong + ', cần ' + DIEM_TH_MAX[k]);
  });
  return bc;
}

/** Giao tổ hợp thực hành cho học sinh chưa có, chia đều các tổ hợp. Đã giao thì không đổi. */
function giaoToHop_() {
  const daGiao = {};
  const dem = {};
  docBang_(SHEET.GIAO).forEach(r => { daGiao[String(r.MaHS)] = true; dem[String(r.MaToHop)] = (dem[String(r.MaToHop)] || 0) + 1; });
  const sh = sheet_(SHEET.GIAO);
  let n = 0;
  docBang_(SHEET.HS).filter(r => String(r.MaHS).trim()).forEach(h => {
    const ma = String(h.MaHS).trim().toUpperCase(), k = khoiCuaLop_(h.Lop);
    if (!k || daGiao[ma]) return;
    const ds = docBang_(SHEET.TOHOP).filter(r => String(r.Khoi) === k && duyet1_(r.DaDuyet));
    if (!ds.length) return;
    const it = Math.min.apply(null, ds.map(r => dem[String(r.MaToHop)] || 0));
    const t = tron_(ds.filter(r => (dem[String(r.MaToHop)] || 0) === it))[0];
    sh.appendRow([ma, k, String(t.MaToHop), String(t.The1), String(t.The2), 'DA_GIAO', new Date()]);
    dem[String(t.MaToHop)] = (dem[String(t.MaToHop)] || 0) + 1;
    daGiao[ma] = true; n++;
  });
  SpreadsheetApp.flush();
  return n;
}

/** Tạo phiếu chấm (mỗi tiêu chí một dòng) cho học sinh đã được giao tổ hợp. Không tạo trùng. */
function taoPhieuTH_() {
  const co = {};
  docBang_(SHEET.CTH).forEach(r => co[r.MaHS + '|' + r.IDThe + '|' + r.STT] = true);
  const hs = {};
  docBang_(SHEET.HS).forEach(r => hs[String(r.MaHS).trim().toUpperCase()] = r);
  const rb = docBang_(SHEET.RB);
  const rows = [];
  docBang_(SHEET.GIAO).forEach(g => {
    const h = hs[String(g.MaHS)] || {};
    [g.The1, g.The2].forEach(t => rb.filter(r => String(r.ID_The) === String(t)).forEach(r => {
      if (co[g.MaHS + '|' + t + '|' + r.STT]) return;
      rows.push([String(g.MaHS), anToan_(h.HoTen || ''), anToan_(h.Lop || ''), String(g.Khoi), String(t), Number(r.STT),
        anToan_(r.TieuChi), anToan_('1) ' + r.ChiBao1 + ' | 2) ' + r.ChiBao2), '', '']);
    }));
  });
  if (rows.length) {
    const sh = sheet_(SHEET.CTH);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  }
  return rows.length;
}

/** LT (thang 10) + TH -> CKI cho từng học sinh. Thiếu điểm nào thì ghi rõ, không đoán. */
function tinhCKIHocSinh_() {
  const cth = docBang_(SHEET.CTH);
  const giao = {};
  docBang_(SHEET.GIAO).forEach(g => giao[String(g.MaHS)] = g);
  const rbDem = id => docBang_(SHEET.RB).filter(r => String(r.ID_The) === String(id)).length;
  const kq = docBang_(SHEET.KQ).filter(r => String(r.GhiChu) !== 'HUY' && String(r.TrangThaiCham) === 'DA_CHAM');
  const rows = docBang_(SHEET.HS).filter(h => String(h.MaHS).trim()).map(h => {
    const ma = String(h.MaHS).trim().toUpperCase(), k = khoiCuaLop_(h.Lop);
    const luot = kq.filter(r => String(r.MaHS) === ma);
    const lt = luot.length ? Number(luot[luot.length - 1].Diem) : null;
    const g = giao[ma];
    let th = null, ghi = [];
    if (!g) ghi.push('Chưa giao tổ hợp thực hành');
    else {
      const mine = cth.filter(r => String(r.MaHS) === ma);
      const can = rbDem(g.The1) + rbDem(g.The2);
      const hopLe = x => String(x).trim() !== '' && MUC_DIEM_TH.indexOf(Number(String(x).replace(',', '.'))) >= 0;
      if (mine.length !== can || mine.some(r => String(r.Diem).trim() === '')) ghi.push('Chưa chấm đủ thực hành');
      else if (mine.some(r => !hopLe(r.Diem))) ghi.push('Có điểm thực hành không hợp lệ (chỉ 0; 0,25; 0,5)');
      else th = mine.reduce((n, r) => n + Number(String(r.Diem).replace(',', '.')), 0);
    }
    if (lt === null) ghi.push('Chưa có điểm lý thuyết đã chấm xong');
    const cki = lt !== null && th !== null && k ? tinhCKI_(k, lt, th) : '';
    return [ma, anToan_(h.HoTen), anToan_(h.Lop), k, lt === null ? '' : lt, th === null ? '' : th, cki, ghi.join('; ')];
  });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET.CKI) || ss.insertSheet(SHEET.CKI);
  sh.clearContents();
  const bang = [TIEU_DE.DiemCKI].concat(rows);
  sh.getRange(1, 1, bang.length, 8).setValues(bang);
  sh.getRange(1, 1, 1, 8).setFontWeight('bold');
  return rows.length;
}

/** Bảng giám sát cho giáo viên coi thi: ai chưa thi, đang thi, đã nộp, chờ chấm. */
function capNhatGiamSat_() {
  const bai = docBaiThi_().filter(b => b.trangThai !== 'HUY');
  const kq = docBang_(SHEET.KQ).filter(r => String(r.GhiChu) !== 'HUY');
  const bay = Date.now();
  const rows = docBang_(SHEET.HS).filter(h => String(h.MaHS).trim()).map(h => {
    const ma = String(h.MaHS).trim().toUpperCase();
    const dang = bai.find(b => b.maHS === ma && b.trangThai === 'DANG_THI');
    const xong = kq.filter(r => String(r.MaHS) === ma);
    let tt = 'CHUA_THI', con = '';
    if (dang) { tt = 'DANG_THI'; con = Math.max(0, Math.round((dang.hanNop - bay) / 6000) / 10); }
    else if (xong.length) tt = String(xong[xong.length - 1].TrangThaiCham) === 'CHO_CHAM' ? 'CHO_CHAM' : 'DA_NOP';
    return [ma, anToan_(h.HoTen), anToan_(h.Lop), tt, con, new Date()];
  });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET.GS) || ss.insertSheet(SHEET.GS);
  sh.clearContents();
  const bang = [TIEU_DE.GiamSat].concat(rows);
  sh.getRange(1, 1, bang.length, 6).setValues(bang);
  sh.getRange(1, 1, 1, 6).setFontWeight('bold');
  return rows.length;
}

function ghiSuCo_(ma, loai, moTa, xuLy) {
  sheet_(SHEET.SUCO).appendRow([new Date(), String(ma), String(loai), anToan_(moTa), anToan_(xuLy || ''), anToan_(nguoiDung_())]);
}

function nguoiDung_() {
  try { return Session.getActiveUser().getEmail() || ''; } catch (e) { return ''; }
}
