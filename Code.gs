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
  TH: 'BangDiem'
};

const TIEU_DE = {
  HocSinh: ['MaHS', 'HoTen', 'Lop', 'MaPIN', 'TrangThai'],
  CauHoi: ['Khoi', 'ChuDe', 'CauHoi', 'A', 'B', 'C', 'D', 'DapAn'],
  CauHinh: ['Khoi', 'TenDe', 'SoCau', 'SoPhut', 'SoLanToiDa', 'TrangThai', 'XemDapAn'],
  BaiThi: ['MaBai', 'MaHS', 'Khoi', 'BatDau', 'HanNop', 'TrangThai', 'De', 'TraLoi'],
  KetQua: ['ThoiGianNop', 'MaBai', 'MaHS', 'HoTen', 'Lop', 'Mon', 'LanThi',
           'SoDung', 'TongCau', 'Diem', 'PhutLamBai', 'CachNop', 'GhiChu']
};

const GIA_HAN_MS = 60 * 1000;   // bù độ trễ mạng khi nộp lúc hết giờ
const PHIEN_GIAY = 6 * 60 * 60; // phiên đăng nhập tối đa 6 giờ
const SAI_TOI_DA = 5;           // số lần nhập sai PIN trước khi tạm khóa
const KHOA_GIAY = 10 * 60;

/* ===================== WEB APP ===================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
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
    const daThi = cacBai.filter(b => b.trangThai !== 'HUY').length;
    if (daThi >= cfg.soLan) return loi_('Em đã dùng hết số lần thi.');
    if (!nganHang.length) return loi_('Ngân hàng câu hỏi của khối này đang trống.');

    // Mỗi câu: [thứ tự hiển thị phương án, vị trí đáp án đúng, nội dung đã chụp lại]
    const de = tron_(nganHang).slice(0, cfg.soCau).map(q => {
      const thuTu = tron_(q.phuongAn.map((_, i) => i));
      return {
        c: q.cauHoi,
        p: thuTu.map(i => q.phuongAn[i]),
        d: thuTu.indexOf(q.dapAn)
      };
    });
    const batDau = Date.now();
    const bai = {
      maBai: Utilities.getUuid(),
      maHS: hs.ma,
      khoi: hs.khoi,
      batDau: batDau,
      hanNop: batDau + cfg.soPhut * 60000,
      trangThai: 'DANG_THI',
      de: de,
      traLoi: de.map(() => -1)
    };
    sheet_(SHEET.BAI).appendRow([bai.maBai, bai.maHS, bai.khoi, bai.batDau, bai.hanNop,
      bai.trangThai, JSON.stringify(bai.de), JSON.stringify(bai.traLoi)]);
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
      if (now <= bai.hanNop + GIA_HAN_MS) bai.traLoi = chuanHoa_(traLoi, bai.de);
      chamVaLuu_(bai, hs, now >= bai.hanNop ? 'Hết giờ' : 'Học sinh nộp');
    }
    return ketQuaBai_(bai);
  });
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
      diem: Number(r.Diem),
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
  return { ok: true, hocSinh: { ma: hs.ma, ten: hs.ten, lop: hs.lop }, de: de, lichSu: lichSu };
}

/** Gói đề gửi xuống trình duyệt: KHÔNG kèm đáp án đúng. */
function goiDeThi_(bai, cfg) {
  return {
    ok: true,
    maBai: bai.maBai,
    ten: cfg.ten,
    conLaiMs: Math.max(0, bai.hanNop - Date.now()),
    cauHoi: bai.de.map(q => ({ c: q.c, p: q.p })),
    traLoi: bai.traLoi
  };
}

function chamVaLuu_(bai, hs, cachNop) {
  const soDung = bai.de.reduce((s, q, i) => s + (bai.traLoi[i] === q.d ? 1 : 0), 0);
  const tong = bai.de.length;
  const diem = Math.round(soDung / tong * 100) / 10;
  const cfg = docCauHinh_()[bai.khoi];
  const lan = docBaiThi_().filter(b =>
    b.maHS === bai.maHS && b.khoi === bai.khoi && b.trangThai !== 'HUY' && b.dong <= bai.dong).length;
  const ketThuc = Math.min(Date.now(), bai.hanNop);

  // Ghi kết quả trước, đổi trạng thái sau: nếu lỗi giữa chừng thì lần sau không ghi trùng
  const daGhi = docBang_(SHEET.KQ).some(r => r.MaBai === bai.maBai);
  if (!daGhi) {
    sheet_(SHEET.KQ).appendRow([new Date(), bai.maBai, hs.ma, anToan_(hs.ten), anToan_(hs.lop),
      anToan_(cfg ? cfg.ten : 'Công nghệ ' + bai.khoi), lan, soDung, tong, diem,
      Math.round((ketThuc - bai.batDau) / 6000) / 10, cachNop, '']);
  }
  const sh = sheet_(SHEET.BAI);
  sh.getRange(bai.dong, 8).setValue(JSON.stringify(bai.traLoi));
  sh.getRange(bai.dong, 6).setValue('DA_NOP');
  SpreadsheetApp.flush();
  bai.trangThai = 'DA_NOP';
}

function ketQuaBai_(bai) {
  const cfg = docCauHinh_()[bai.khoi];
  const soDung = bai.de.reduce((s, q, i) => s + (bai.traLoi[i] === q.d ? 1 : 0), 0);
  const kq = {
    ok: true,
    daNop: true,
    soDung: soDung,
    tong: bai.de.length,
    diem: Math.round(soDung / bai.de.length * 100) / 10
  };
  if (cfg && cfg.xemDapAn) {
    kq.chiTiet = bai.de.map((q, i) => ({ c: q.c, p: q.p, d: q.d, chon: bai.traLoi[i] }));
  }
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
      chamVaLuu_(b, hs, 'Hết giờ (tự chốt)');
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

function timHocSinh_(ma) {
  const r = docBang_(SHEET.HS).find(x => String(x.MaHS).trim().toUpperCase() === ma);
  if (!r) return null;
  const lop = String(r.Lop).trim();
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

function docCauHoi_() {
  return docBang_(SHEET.CH).map(r => {
    const tho = [r.A, r.B, r.C, r.D].map(x => String(x).trim());
    const chu = String(r.DapAn).trim().toUpperCase();
    const viTri = 'ABCD'.indexOf(chu);
    if (chu.length !== 1 || viTri < 0 || !tho[viTri] || !String(r.CauHoi).trim()) return null;
    const giu = tho.map((t, i) => i).filter(i => tho[i]);
    if (giu.length < 2) return null;
    return {
      khoi: String(r.Khoi).trim(),
      cauHoi: String(r.CauHoi).trim(),
      phuongAn: giu.map(i => tho[i]),
      dapAn: giu.indexOf(viTri)
    };
  }).filter(Boolean);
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
      xemDapAn: String(r.XemDapAn).trim().toUpperCase() === 'CO'
    };
  });
  return out;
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
    const x = Array.isArray(traLoi) ? traLoi[i] : -1;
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
