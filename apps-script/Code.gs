/**
 * MÁY CHỦ APP THI ONLINE (Google Apps Script gắn với một Google Sheet)
 * ---------------------------------------------------------------
 * Cô chỉ cần sửa 2 dòng trong CAU_HINH bên dưới, rồi Triển khai > Ứng dụng web
 * (Thực thi với tư cách: Tôi; Người có quyền truy cập: Bất kỳ ai).
 *
 * Các trang tính app tự tạo trong Sheet:
 *   HocSinh  : danh sách học sinh (Mã HS, họ tên, lớp, email). Email tự điền khi em đăng nhập lần đầu.
 *   NganHang : mỗi dòng một câu hỏi (cô có thể dán, sửa trực tiếp)
 *   KyThi    : mỗi dòng một kỳ thi (cột "Mở" = TRUE/FALSE để mở, đóng)
 *   De       : các đề app đã tách từ ngân hàng (không cần sửa)
 *   KetQua   : mỗi dòng một bài làm. Cột "TL (GV chấm)" cô nhập điểm tự luận, cột Tổng tự cộng.
 */
var CAU_HINH = {
  MAT_KHAU_GV: 'doi-mat-khau-nay',   // mật khẩu vào trang giáo viên – HÃY ĐỔI
  GOOGLE_CLIENT_ID: '',              // Client ID của nút "Đăng nhập bằng Google" (xem hướng dẫn). Để trống = chế độ thử, không xác thực Google
  PHUT_DU: 2                         // số phút cho phép nộp trễ do mạng chậm
};

var COT = {
  NganHang: ['Mã câu', 'Bộ ngân hàng', 'Dạng', 'Chủ đề', 'Mức', 'Nội dung', 'A', 'B', 'C', 'D', 'Đáp án', 'Điểm', 'Hướng dẫn chấm', 'Từ khóa'],
  KyThi: ['Mã kỳ thi', 'Tên kỳ thi', 'Bộ ngân hàng', 'Lớp được thi', 'Thời gian (phút)', 'Số lần làm', 'Mở', 'Hiện điểm', 'Số đề', 'Cấu trúc', 'Tạo lúc', 'Môn', 'Khối', 'Xem đúng/sai', 'Xem đáp án', 'Chấm Đ/S'],
  De: ['Mã kỳ thi', 'Mã đề', 'Câu hỏi', 'Giao cho (Mã HS)'],
  HocSinh: ['Mã HS', 'Họ và tên', 'Lớp', 'Email', 'Giới tính', 'Ghi chú'],
  KetQua: ['Mã bài', 'Mã kỳ thi', 'Mã đề', 'Email', 'Họ và tên', 'Lớp', 'Bắt đầu', 'Nộp lúc', 'Số phút làm',
    'Nhiều lựa chọn', 'Đúng/Sai', 'Trả lời ngắn', 'TL (GV chấm)', 'Tổng', 'Trạng thái', 'Số lần rời trang', 'Bài tự luận', 'Chi tiết', 'Mã HS']
};
var DANG = { TN: 'Nhiều lựa chọn', DS: 'Đúng/Sai', TLN: 'Trả lời ngắn', TL: 'Tự luận' };
var DIEM_MAC_DINH = { TN: 0.25, DS: 1, TLN: 0.5, TL: 1 };

/* ================= TIỆN ÍCH ================= */
/* ID của Google Sheet lưu dữ liệu. Để trống nếu dán mã này vào Apps Script mở từ chính Sheet (Tiện ích mở rộng → Apps Script). */
var SHEET_ID = '';
function ss_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }
function sh_(name) {
  var s = ss_().getSheetByName(name);
  if (s && s.getLastColumn() < COT[name].length) { // sheet cũ: chỉ thêm các cột tiêu đề còn thiếu, không đụng dữ liệu
    var cu = s.getLastColumn();
    s.getRange(1, cu + 1, 1, COT[name].length - cu).setValues([COT[name].slice(cu)]).setFontWeight('bold').setBackground('#DCEBFF');
  }
  if (!s) {
    s = ss_().insertSheet(name);
    s.appendRow(COT[name]);
    s.setFrozenRows(1);
    s.getRange(1, 1, 1, COT[name].length).setFontWeight('bold').setBackground('#DCEBFF');
  }
  return s;
}
function rows_(name) {
  var s = sh_(name), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, COT[name].length).getValues();
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function uid_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n || 12); }
function str_(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 500); }
function num_(v, d) { var x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? d : x; }
function bool_(v) { return v === true || /^(true|có|co|x|1|mở|mo)$/i.test(String(v).trim()); }
function round2_(x) { return Math.round(x * 100) / 100; }
function shuffle_(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function cache_() { return CacheService.getScriptCache(); }
function withLock_(fn) { var l = LockService.getScriptLock(); l.waitLock(25000); try { return fn(); } finally { l.releaseLock(); } }

/* ================= CỔNG VÀO ================= */
function doGet() { return json_({ ok: true, hello: 'Máy chủ thi online đang chạy', google: !!CAU_HINH.GOOGLE_CLIENT_ID }); }

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, msg: 'Dữ liệu gửi lên không hợp lệ' }); }
  try {
    var fn = API[d.action];
    if (!fn) return json_({ ok: false, msg: 'Không rõ yêu cầu' });
    if (/^gv_/.test(d.action) && String(d.matKhau) !== String(CAU_HINH.MAT_KHAU_GV)) return json_({ ok: false, msg: 'Sai mật khẩu giáo viên', auth: true });
    return json_(fn(d));
  } catch (err) {
    return json_({ ok: false, msg: String(err && err.message || err) });
  }
}

/* ================= ĐĂNG NHẬP HỌC SINH ================= */
function session_(tok) {
  var s = tok && cache_().get('s_' + tok);
  if (!s) throw new Error('Phiên đăng nhập đã hết hạn, em hãy tải lại trang và đăng nhập lại.');
  return JSON.parse(s);
}

var API = {};

/* ---- Danh sách học sinh ---- */
function dsHS_() {
  return rows_('HocSinh').filter(function (r) { return String(r[0]).trim(); }).map(function (r, i) {
    return { row: i + 2, ma: String(r[0]).trim(), ten: String(r[1]).trim(), lop: String(r[2]).trim(), email: String(r[3]).trim().toLowerCase() };
  });
}
function coDanhSach_() { var s = sh_('HocSinh'); return s.getLastRow() > 1; }
function hsGon_(h) { return h ? { ma: h.ma, ten: h.ten, lop: h.lop } : null; }
function chuanMa_(m) { return String(m || '').trim().toUpperCase().replace(/\s+/g, ''); }

API.cauHinh = function () { return { ok: true, clientId: CAU_HINH.GOOGLE_CLIENT_ID, coDanhSach: coDanhSach_() }; };

/* {credential} từ nút Google; ở chế độ thử: {ma} (nếu có danh sách) hoặc {ten} */
API.dangNhap = function (d) {
  var u, ds = coDanhSach_() ? dsHS_() : null;
  if (CAU_HINH.GOOGLE_CLIENT_ID) {
    if (!d.credential) throw new Error('Em cần đăng nhập bằng tài khoản Google.');
    var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credential), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Không xác thực được tài khoản Google, em thử đăng nhập lại.');
    var t = JSON.parse(r.getContentText());
    if (t.aud !== CAU_HINH.GOOGLE_CLIENT_ID || String(t.email_verified) !== 'true') throw new Error('Tài khoản Google không hợp lệ.');
    u = { email: String(t.email).toLowerCase(), ten: t.name || '', anh: t.picture || '' };
    if (ds) {
      var h = ds.filter(function (x) { return x.email === u.email; })[0];
      if (h) u.hs = hsGon_(h); else u.canMa = true; // lần đầu: em nhập mã học sinh để gắn với email
    }
  } else if (ds) {
    var ma = chuanMa_(d.ma);
    if (!ma) return { ok: true, canMa: true };
    var h2 = ds.filter(function (x) { return chuanMa_(x.ma) === ma; })[0];
    if (!h2) throw new Error('Không tìm thấy mã học sinh ' + ma + '. Em kiểm tra lại hoặc hỏi thầy cô.');
    u = { email: '', ten: h2.ten, thu: true, hs: hsGon_(h2) };
  } else {
    u = { email: '', ten: str_(d.ten, 80), thu: true };
  }
  var tok = uid_(32);
  cache_().put('s_' + tok, JSON.stringify(u), 21600); // 6 giờ
  return { ok: true, tok: tok, user: u };
};

/* Lần đầu đăng nhập: em nhập Mã HS, app gắn email Google của em với mã đó */
API.ganMa = function (d) {
  var u = session_(d.tok), ma = chuanMa_(d.ma);
  if (!u.email) throw new Error('Em cần đăng nhập Google trước.');
  if (!ma) throw new Error('Em nhập mã học sinh.');
  return withLock_(function () {
    var ds = dsHS_();
    var cu = ds.filter(function (x) { return x.email === u.email; })[0];
    if (cu) { u.hs = hsGon_(cu); }
    else {
      var h = ds.filter(function (x) { return chuanMa_(x.ma) === ma; })[0];
      if (!h) throw new Error('Không tìm thấy mã học sinh ' + ma + '. Em kiểm tra lại hoặc hỏi thầy cô.');
      if (h.email && h.email !== u.email) throw new Error('Mã ' + h.ma + ' đã gắn với một tài khoản Google khác. Nếu đó không phải em, em báo thầy cô.');
      sh_('HocSinh').getRange(h.row, 4).setValue(u.email);
      u.hs = hsGon_(h);
    }
    delete u.canMa;
    cache_().put('s_' + d.tok, JSON.stringify(u), 21600);
    return { ok: true, user: u };
  });
};

function maHS_(u, ten, lop) {
  if (u.hs) return u.email || ('ma:' + u.hs.ma);
  return u.email || ('thu:' + String(ten).toLowerCase().replace(/\s+/g, ' ') + '|' + String(lop).toLowerCase());
}
/* Cho phép ghi lớp kiểu "6G1, 6G2", "Khối 6" hoặc "6" (cả khối) */
function chuanLop_(s) { return String(s || '').trim().toUpperCase().replace(/^(LỚP|KHỐI)\s*/, '').replace(/\s+/g, ''); }
function lopKhop_(dsLop, lop) {
  var L = chuanLop_(lop);
  var ds = String(dsLop || '').split(/[,;]/).map(chuanLop_).filter(String);
  return !ds.length || ds.some(function (e) { return e === L || (/^\d+$/.test(e) && L.indexOf(e) === 0 && !/\d/.test(L.charAt(e.length))); });
}
/* Họ tên, lớp của em: lấy từ danh sách nếu cô đã tải danh sách lên */
function nguoiThi_(u, d) {
  if (u.hs) return { ten: u.hs.ten, lop: u.hs.lop, ma: u.hs.ma };
  if (coDanhSach_()) throw new Error('Em cần nhập mã học sinh trước khi thi.');
  return { ten: str_(d.ten, 80), lop: str_(d.lop, 30), ma: '' };
}
function kyThi_(ma) {
  var r = rows_('KyThi').filter(function (x) { return String(x[0]) === String(ma); })[0];
  if (!r) throw new Error('Không tìm thấy kỳ thi');
  return { ma: String(r[0]), ten: r[1], bo: r[2], lop: r[3], phut: num_(r[4], 45), soLan: num_(r[5], 1), mo: bool_(r[6]), hienDiem: bool_(r[7]), soDe: r[8], cauTruc: r[9],
    mon: String(r[11] || '').trim(), khoi: String(r[12] || '').trim(), xemDungSai: bool_(r[13]), xemDapAn: bool_(r[14]), chamDS: String(r[15] || '').trim() };
}

/* Khối của kỳ thi: cột Khối; nếu trống thì lấy từ "Lớp được thi" (ví dụ "6A1, 6A2" → 6) */
function khoiKT_(r) {
  var k = String(r[12] || '').trim();
  if (k) return k.replace(/^(khối|lớp)\s*/i, '');
  var m = String(r[3] || '').match(/\d+/);
  return m ? m[0] : '';
}
/* Danh sách kỳ thi đang mở cho em (mỗi kỳ thi có Môn và Khối; em tự chọn môn, khối rồi thi) */
API.dsKyThi = function (d) {
  var u = session_(d.tok), n = nguoiThi_(u, d), lop = n.lop, id = maHS_(u, n.ten, lop);
  var bai = rows_('KetQua');
  var ds = rows_('KyThi').filter(function (r) { return r[0] && bool_(r[6]) && lopKhop_(r[3], lop); }).map(function (r) {
    var cuaEm = bai.filter(function (b) { return String(b[1]) === String(r[0]) && String(b[3]) === id; });
    var dangLam = cuaEm.filter(function (b) { return b[14] === 'Đang làm'; })[0];
    var ct = {}; try { ct = JSON.parse(r[9]); } catch (err) {}
    return { ma: String(r[0]), ten: r[1], mon: String(r[11] || '').trim(), khoi: khoiKT_(r), phut: num_(r[4], 45), soLan: num_(r[5], 1), daLam: cuaEm.length, dangLam: !!dangLam, soCau: ct.soCau || '', diemToiDa: ct.tongDiem || '',
      xem: cuaEm.filter(function (b) { return b[14] !== 'Đang làm'; }).map(function (b) { return String(b[0]); }).slice(-1)[0] || '' };
  });
  return { ok: true, ds: ds };
};

/* Đề dành cho học sinh (không có đáp án) và khoá chấm, lưu tạm để nhiều em vào thi cùng lúc không bị chậm */
function deDayDu_(maKT, maDe) {
  var key = 'de_' + maKT + '_' + maDe, c = cache_().get(key);
  if (c) return JSON.parse(c);
  var r = rows_('De').filter(function (x) { return String(x[0]) === String(maKT) && String(x[1]) === String(maDe); })[0];
  if (!r) throw new Error('Không tìm thấy đề ' + maDe);
  var ds = JSON.parse(r[2]);
  var bank = {};
  rows_('NganHang').forEach(function (x) { bank[String(x[0])] = x; });
  var cau = [], khoa = [], tt27 = false, tuyen = kyThi_(maKT).chamDS === 'tuyen-tinh';
  ds.forEach(function (it, i) {
    var x = bank[it.id];
    if (!x) throw new Error('Câu ' + it.id + ' không còn trong ngân hàng');
    var dang = String(x[2]).toUpperCase(), opts = [x[6], x[7], x[8], x[9]].map(String);
    var q = { so: i + 1, dang: dang, nd: String(x[5]), diem: it.diem };
    var k = { id: it.id, dang: dang, diem: it.diem };
    if (tuyen) k.tuyen = 1; // đúng/sai chấm tuyến tính: mỗi ý đúng = điểm câu / số ý
    var tk = String(x[13] || '').split('\n').map(function (v) { return v.trim(); }).filter(String);
    if ((dang === 'TLN' || dang === 'TL') && tk.length) { k.tk = tk; k.nd = String(x[5]); } // từ khóa chấm tự động; không bao giờ gửi cho học sinh
    if (/^\s*TT27/i.test(String(x[12] || ''))) { k.tt27 = 1; tt27 = true; } // câu tiểu học chấm theo TT27
    if (dang === 'TN') {
      var n = opts.filter(function (s) { return s !== ''; }).length;
      var perm = (it.p || [0, 1, 2, 3]).filter(function (j) { return j < n; });
      q.o = perm.map(function (j) { return opts[j]; });
      var dung = 'ABCD'.indexOf(String(x[10]).trim().toUpperCase().charAt(0));
      k.a = perm.indexOf(dung);
    } else if (dang === 'DS') {
      var y = opts.filter(function (s) { return s !== ''; });
      var da = String(x[10]).toUpperCase().replace(/[^ĐDS]/g, '').split('').map(function (c) { return c !== 'S'; });
      var py = (it.p && it.p.length === y.length) ? it.p : y.map(function (v, j) { return j; }); // thứ tự ý theo đề gốc
      q.y = py.map(function (j) { return y[j]; });
      k.a = py.map(function (j) { return da[j]; });
    } else if (dang === 'TLN') {
      k.a = String(x[10]); k.hd = String(x[12] || '');
    } else {
      k.hd = String(x[12] || x[10] || '');
    }
    cau.push(q); khoa.push(k);
  });
  var out = { cau: cau, khoa: khoa, tt27: tt27 };
  try { cache_().put(key, JSON.stringify(out), 21600); } catch (err) {}
  return out;
}

/* Bắt đầu (hoặc làm tiếp) bài thi */
API.batDau = function (d) {
  var u = session_(d.tok), n = nguoiThi_(u, d), ten = n.ten, lop = n.lop;
  if (!ten || !lop) throw new Error('Em hãy ghi rõ họ tên và lớp.');
  var kt = kyThi_(d.kyThi);
  if (!kt.mo) throw new Error('Kỳ thi này đang đóng.');
  if (!lopKhop_(kt.lop, lop)) throw new Error('Kỳ thi này không dành cho lớp ' + lop + '.');
  var id = maHS_(u, ten, lop);
  var v = withLock_(function () {
    var s = sh_('KetQua'), bai = rows_('KetQua');
    var cuaEm = bai.filter(function (b) { return String(b[1]) === kt.ma && String(b[3]) === id; });
    var dang = cuaEm.filter(function (b) { return b[14] === 'Đang làm'; })[0];
    var maBai, maDe, batDau;
    if (dang) {
      maBai = String(dang[0]); maDe = String(dang[2]); batDau = new Date(dang[6]).getTime();
    } else {
      if (cuaEm.length >= kt.soLan) throw new Error('Em đã làm đủ ' + kt.soLan + ' lần cho kỳ thi này.');
      var deKT = rows_('De').filter(function (x) { return String(x[0]) === kt.ma; });
      if (!deKT.length) throw new Error('Kỳ thi chưa có đề.');
      var rieng = n.ma && deKT.filter(function (x) { return dsGiao_(x[3]).indexOf(chuanMa_(n.ma)) >= 0; })[0];
      if (rieng) maDe = String(rieng[1]); // mỗi em một đề riêng
      else {
        var chung = deKT.filter(function (x) { return !String(x[3]).trim(); });
        if (!chung.length) chung = deKT;
        // chia đề lần lượt để các bạn ngồi cạnh nhau ít trùng đề
        var daGiao = bai.filter(function (b) { return String(b[1]) === kt.ma; }).length;
        maDe = String(chung[(daGiao + Math.floor(Math.random() * 3)) % chung.length][1]);
      }
      maBai = uid_(10); batDau = Date.now();
      s.appendRow([maBai, kt.ma, maDe, id, ten, lop, new Date(batDau), '', '', '', '', '', '', '', 'Đang làm', 0, '', '', n.ma]);
    }
    return { maBai: maBai, maDe: maDe, batDau: batDau };
  });
  var de = deDayDu_(kt.ma, v.maDe);
  return { ok: true, maBai: v.maBai, maDe: v.maDe, ten: kt.ten, phut: kt.phut, ketThuc: v.batDau + kt.phut * 60000, bayGio: Date.now(), cau: de.cau };
};

/* Chấm câu trả lời ngắn: so khớp không phân biệt hoa thường, dấu cách, dấu chấm cuối; số so theo giá trị */
function chuanHoa_(s) {
  return String(s || '').normalize('NFC').toLowerCase().replace(/[“”"'.。!]+/g, '').replace(/\s+/g, ' ').trim();
}
function khopTLN_(tl, dapAn) {
  var a = chuanHoa_(tl);
  if (!a) return false;
  var cac = String(dapAn).split('|');
  // "Món rau (xào/luộc)" chấp nhận cả "Món rau"
  cac.slice().forEach(function (x) { var y = x.replace(/\(.*?\)/g, '').trim(); if (/[\p{L}\p{N}]/u.test(y) && y !== x) cac.push(y); });
  var gon = function (s) { return s.replace(/[^\p{L}\p{N}]/gu, ''); }; // "(2) – (3) – (1)" khớp "2-3-1"
  return cac.some(function (x) {
    var b = chuanHoa_(x);
    if (a === b || (gon(a) && gon(a) === gon(b))) return true;
    var na = parseFloat(a.replace(',', '.')), nb = parseFloat(b.replace(',', '.'));
    return /^-?[\d.,]+$/.test(a) && /^-?[\d.,]+$/.test(b) && !isNaN(na) && Math.abs(na - nb) < 1e-9;
  });
}
var DS_THANG = [0, 0.1, 0.25, 0.5, 1]; // đúng 1–2–3–4 ý (CV 7991)

/* ---- Chấm tự động bằng từ khóa (câu trả lời ngắn và tự luận) ----
   Mỗi dòng ở cột "Từ khóa" là một tiêu chí; điểm câu chia đều cho các tiêu chí.
   Trong một tiêu chí: ";" ngăn các nhóm (phải có đủ mọi nhóm); "|" ngăn các cách viết (khớp một là đủ);
   "2:a|b|c" nghĩa là cần ít nhất 2 ý khác nhau trong nhóm. So khớp nguyên từ, không phân biệt hoa thường và dấu. */
function chuanChu_(s) {
  return ' ' + String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/(\d+)\s*mm/g, '$1').replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1 x ')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}
function khopQuyTac_(quyTac, traLoi) {
  var t = chuanChu_(traLoi);
  var khop = function (a) { var x = chuanChu_(a).trim(); return !!x && new RegExp('(^| )' + x + '( |$)').test(t); };
  return String(quyTac).split(';').every(function (nhom) {
    var m = nhom.match(/^\s*(\d+)\s*:([\s\S]*)$/);
    var ds = (m ? m[2] : nhom).split('|');
    return ds.filter(khop).length >= (m ? +m[1] : 1);
  });
}
/* Bỏ các đoạn từ 7 từ trở lên chép nguyên từ đề, để chép lại đề không được điểm */
function boChepDe_(de, tl) {
  var A = chuanChu_(de).trim().split(' '), B = chuanChu_(tl).trim().split(' ');
  if (B.length < 7 || A.length < 7) return tl;
  var bo = [], truoc = [], i, j, k;
  for (j = 0; j < B.length; j++) bo.push(false);
  for (j = 0; j <= B.length; j++) truoc.push(0);
  for (i = 1; i <= A.length; i++) {
    var nay = [0];
    for (j = 1; j <= B.length; j++) {
      nay[j] = A[i - 1] === B[j - 1] ? truoc[j - 1] + 1 : 0;
      if (nay[j] >= 7) for (k = j - 6; k <= j; k++) bo[k - 1] = true;
    }
    truoc = nay;
  }
  return B.filter(function (_, q) { return !bo[q]; }).join(' ');
}
/* Trả về {tc:[true/false...], diem} hoặc null nếu câu chưa có từ khóa (giáo viên tự chấm) */
function chamTuKhoa_(k, a) {
  if (!k.tk || !k.tk.length) return null;
  var tl = boChepDe_(k.nd || '', typeof a === 'string' ? a : '');
  var tc = k.tk.map(function (r) { return khopQuyTac_(r, tl); });
  var dung = tc.filter(Boolean).length;
  return { tc: tc, diem: round2_(k.diem * dung / tc.length) };
}

function cham_(khoa, tl) {
  var diem = { TN: 0, DS: 0, TLN: 0, TL: 0 }, tuLuan = [], chiTiet = [], tayTL = false, goiY = 0;
  khoa.forEach(function (k, i) {
    var a = tl[i], d = 0;
    if (k.dang === 'TN') { d = (a === k.a) ? k.diem : 0; diem.TN += d; chiTiet.push(a == null ? '-' : 'ABCD'.charAt(a)); }
    else if (k.dang === 'DS') {
      var n = 0; k.a.forEach(function (v, j) { if (a && a[j] === v) n++; });
      // Tuyến tính (tiểu học TT27, hoặc kỳ thi chọn "tuyến tính"): mỗi ý đúng = điểm câu / số ý. Còn lại: bậc thang CV 7991.
      d = (k.a.length === 4 && !k.tt27 && !k.tuyen) ? DS_THANG[n] * k.diem : k.diem * n / k.a.length; diem.DS += d;
      chiTiet.push((a || []).map(function (v) { return v === true ? 'Đ' : v === false ? 'S' : '-'; }).join(''));
    }
    else if (k.dang === 'TLN') {
      var mk = chamTuKhoa_(k, a);
      d = mk ? mk.diem : (khopTLN_(a, k.a) ? k.diem : 0); diem.TLN += d; chiTiet.push(str_(a, 100));
    }
    else {
      var me = chamTuKhoa_(k, a);
      if (me) { diem.TL += me.diem; goiY += me.diem; chiTiet.push('TL:' + me.diem); }
      else { tayTL = true; chiTiet.push('TL'); }
      tuLuan.push('Câu ' + (i + 1) + ' (' + k.diem + 'đ)' + (me ? ' [máy chấm: ' + me.diem + 'đ]' : '') + ': ' + str_(a, 5000));
    }
  });
  // Có ít nhất một câu tự luận chưa có từ khóa thì giáo viên chấm cả phần tự luận (điểm máy gợi ý ghi cạnh từng câu)
  return { TN: round2_(diem.TN), DS: round2_(diem.DS), TLN: round2_(diem.TLN), TL: tayTL ? '' : round2_(diem.TL), goiY: round2_(goiY),
    tuLuan: tuLuan.join('\n\n'), chiTiet: chiTiet, coTL: tayTL };
}

/* Kết quả từng câu cho học sinh xem sau khi nộp. Đáp án (d, r) chỉ gửi khi kỳ thi bật "Xem đáp án"; từ khóa không bao giờ được gửi. */
function ketQuaTungCau_(de, tl, xemDapAn) {
  return de.cau.map(function (q, i) {
    var k = de.khoa[i], a = tl[i], o = { dang: q.dang, nd: q.nd, diem: q.diem };
    if (q.dang === 'TN') {
      o.o = q.o; o.chon = a == null ? -1 : a; o.ket = a === k.a ? 'dung' : 'sai';
      if (xemDapAn) o.d = k.a;
    } else if (q.dang === 'DS') {
      o.y = q.y; o.chon = Array.isArray(a) ? a.map(function (v) { return v === true ? 1 : v === false ? 0 : -1; }) : q.y.map(function () { return -1; });
      o.yDung = k.a.map(function (v, j) { return o.chon[j] === (v ? 1 : 0); });
      var n = o.yDung.filter(Boolean).length;
      o.ket = n === k.a.length ? 'dung' : n > 0 ? 'mot' : 'sai';
      if (xemDapAn) o.d = k.a.map(function (v) { return v ? 1 : 0; });
    } else {
      o.tl = typeof a === 'string' ? a : '';
      var m = chamTuKhoa_(k, a);
      if (q.dang === 'TLN' && !m) { o.ket = khopTLN_(a, k.a) ? 'dung' : 'sai'; }
      else if (!m) { o.ket = 'cho'; }
      else {
        o.ket = m.diem >= k.diem ? 'dung' : m.diem > 0 ? 'mot' : 'sai';
        if (m.tc.length > 1) o.tc = m.tc;
      }
      if (xemDapAn) {
        var hd = String(k.hd || '').replace(/^\s*TT27\s*[:\-]?\s*/i, '');
        o.r = q.dang === 'TLN' ? String(k.a).split('|').join(' hoặc ') + (hd ? '\n' + hd : '') : hd;
      }
    }
    return o;
  });
}

/* Kết quả gửi cho học sinh: điểm (nếu kỳ thi cho xem) và từng câu đúng/sai (nếu kỳ thi bật "Xem đúng/sai") */
function goiKetQua_(kt, de, tl, kq) {
  var o = { ok: true, hienDiem: kt.hienDiem, ketQua: kt.hienDiem ? kq : null };
  if (kt.hienDiem && kt.xemDungSai) { o.chiTiet = ketQuaTungCau_(de, tl, kt.xemDapAn); o.xemDapAn = kt.xemDapAn; }
  return o;
}
function tongHienThi_(de, c) {
  var tong = round2_(c.TN + c.DS + c.TLN + (c.TL === '' ? 0 : c.TL));
  if (de.tt27 && !c.coTL) tong = Math.round(tong);
  return tong;
}

/* Nộp bài */
API.nopBai = function (d) {
  var u = session_(d.tok);
  return withLock_(function () {
    var s = sh_('KetQua');
    var f = s.getRange('A:A').createTextFinder(String(d.maBai)).matchEntireCell(true).findNext();
    if (!f) throw new Error('Không tìm thấy bài làm');
    var row = f.getRow(), r = s.getRange(row, 1, 1, COT.KetQua.length).getValues()[0];
    var kt = kyThi_(r[1]);
    if (u.email && String(r[3]) !== u.email) throw new Error('Bài làm này không phải của tài khoản đang đăng nhập.');
    if (r[14] !== 'Đang làm') return xemBaiDaNop_(r, kt);
    var de = deDayDu_(r[1], r[2]);
    var tl = Array.isArray(d.traLoi) ? d.traLoi : [];
    var c = cham_(de.khoa, tl);
    var bd = new Date(r[6]).getTime(), now = Date.now();
    var phutLam = round2_((now - bd) / 60000);
    var tre = now > bd + (kt.phut + CAU_HINH.PHUT_DU) * 60000;
    var trangThai = tre ? 'Nộp muộn' : (c.coTL ? 'Chờ chấm tự luận' : 'Đã chấm');
    s.getRange(row, 8, 1, 11).setValues([[new Date(now), phutLam, c.TN, c.DS, c.TLN, c.TL, '', trangThai, Number(d.roiTrang) || 0, c.tuLuan, JSON.stringify({ tl: tl, ct: c.chiTiet })]]);
    // Đề tiểu học (có câu ghi TT27): tổng làm tròn thành số nguyên, 0,5 làm tròn lên
    s.getRange(row, 14).setFormula(de.tt27 ? '=ROUND(SUM(J' + row + ':M' + row + '))' : '=SUM(J' + row + ':M' + row + ')');
    var o = goiKetQua_(kt, de, tl, { TN: c.TN, DS: c.DS, TLN: c.TLN, TL: c.TL === '' ? 0 : c.TL, tong: tongHienThi_(de, c), coTL: c.coTL });
    o.tre = tre;
    return o;
  });
};

/* Bài đã nộp: xem lại kết quả */
function xemBaiDaNop_(r, kt) {
  var de = deDayDu_(r[1], r[2]), tl = [];
  try { tl = JSON.parse(r[17]).tl || []; } catch (err) {}
  var p = { TN: num_(r[9], 0), DS: num_(r[10], 0), TLN: num_(r[11], 0), TL: num_(r[12], 0), coTL: r[14] === 'Chờ chấm tự luận' };
  p.tong = tongHienThi_(de, p); // cộng từ các phần đã chấm (cô sửa điểm tự luận ở Sheet thì kết quả tự cập nhật)
  return goiKetQua_(kt, de, tl, p);
}
API.xemBai = function (d) {
  var u = session_(d.tok);
  var s = sh_('KetQua');
  var f = s.getRange('A:A').createTextFinder(String(d.maBai)).matchEntireCell(true).findNext();
  if (!f) throw new Error('Không tìm thấy bài làm');
  var r = s.getRange(f.getRow(), 1, 1, COT.KetQua.length).getValues()[0];
  if (u.email && String(r[3]) !== u.email) throw new Error('Bài làm này không phải của tài khoản đang đăng nhập.');
  if (maHS_(u, r[4], r[5]) !== String(r[3]) && !u.email) throw new Error('Bài làm này không phải của em.');
  if (r[14] === 'Đang làm') throw new Error('Bài này chưa nộp.');
  var o = xemBaiDaNop_(r, kyThi_(r[1]));
  o.ten = kyThi_(r[1]).ten;
  return o;
};

/* ================= GIÁO VIÊN ================= */
API.gv_dangNhap = function () { return { ok: true, sheetUrl: ss_().getUrl() }; };

/* Tóm tắt các bộ ngân hàng: số câu theo dạng × mức */
API.gv_dsNganHang = function () {
  var bo = {};
  rows_('NganHang').forEach(function (r) {
    if (!r[0]) return;
    var b = String(r[1]) || '(chưa đặt tên)', dg = String(r[2]).toUpperCase(), m = String(r[4] || '');
    bo[b] = bo[b] || { ten: b, tong: 0, dem: {}, chuDe: {} };
    bo[b].tong++;
    if (/^\s*TT27/i.test(String(r[12] || ''))) bo[b].tt27 = true;
    var k = dg + '|' + m; bo[b].dem[k] = (bo[b].dem[k] || 0) + 1;
    if (r[3]) bo[b].chuDe[r[3]] = 1;
  });
  return { ok: true, ds: Object.keys(bo).map(function (k) { var x = bo[k]; x.chuDe = Object.keys(x.chuDe); return x; }) };
};

/* Lưu ngân hàng: {bo, cau:[{dang, chuDe, muc, nd, A,B,C,D, dapAn, diem, hd}], thayThe} */
API.gv_luuNganHang = function (d) {
  var bo = str_(d.bo, 60);
  if (!bo) throw new Error('Cần đặt tên bộ ngân hàng');
  var cau = (d.cau || []).filter(function (c) { return DANG[String(c.dang).toUpperCase()] && str_(c.nd); });
  if (!cau.length) throw new Error('Không có câu hỏi hợp lệ');
  return withLock_(function () {
    var s = sh_('NganHang');
    if (d.thayThe) {
      var dung = {};
      rows_('KyThi').forEach(function (r) { if (String(r[2]) === bo) dung[r[0]] = 1; });
      if (Object.keys(dung).length) throw new Error('Bộ "' + bo + '" đang được dùng cho kỳ thi ' + Object.keys(dung).join(', ') + '. Hãy đặt tên bộ mới hoặc chọn "Thêm vào bộ".');
      var all = rows_('NganHang');
      for (var i = all.length - 1; i >= 0; i--) if (String(all[i][1]) === bo) s.deleteRow(i + 2);
    }
    var tienTo = bo.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase() || 'NH';
    var out = cau.map(function (c) {
      var dg = String(c.dang).toUpperCase();
      return [tienTo + '-' + uid_(6), bo, dg, str_(c.chuDe, 60), str_(c.muc, 5), str_(c.nd, 5000), str_(c.A, 1000), str_(c.B, 1000), str_(c.C, 1000), str_(c.D, 1000),
        str_(c.dapAn, 1000), num_(c.diem, DIEM_MAC_DINH[dg]), str_(c.hd, 5000), str_(c.tuKhoa, 3000)];
    });
    s.getRange(s.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
    return { ok: true, soCau: out.length };
  });
};

/* Tách ngân hàng thành các đề.
   {ten, bo, lop, phut, soLan, hienDiem, soDe, tronCau, tronDapAn,
    phan:[{dang, muc:'' | '1', chuDe:'', so, diem: ''(lấy theo ngân hàng)}]} */
API.gv_taoKyThi = function (d) {
  var bo = str_(d.bo, 60), soDe = Math.max(1, Math.min(100, num_(d.soDe, 4)));
  var nh = rows_('NganHang').filter(function (r) { return r[0] && String(r[1]) === bo; }).map(function (r) {
    return { id: String(r[0]), dang: String(r[2]).toUpperCase(), chuDe: String(r[3]), muc: String(r[4]), diem: num_(r[11], DIEM_MAC_DINH[String(r[2]).toUpperCase()]), dung: 0, nd: String(r[5]), o: [r[6], r[7], r[8], r[9]].join('\n') };
  });
  if (!nh.length) throw new Error('Bộ ngân hàng trống');
  var phan = (d.phan || []).filter(function (p) { return num_(p.so, 0) > 0; });
  var giao = [];
  if (d.moiEmMotDe) {
    giao = dsHS_().filter(function (h) { return lopKhop_(d.lop, h.lop); });
    if (!giao.length) throw new Error('Không có học sinh nào trong danh sách thuộc lớp "' + (d.lop || '') + '". Cô tải danh sách học sinh trước, hoặc bỏ chọn "Mỗi em một đề riêng".');
    if (giao.length > 300) throw new Error('Có ' + giao.length + ' học sinh; mỗi lần chỉ tách tối đa 300 đề riêng. Cô chia theo lớp.');
    soDe = giao.length;
  }
  if (!phan.length) throw new Error('Chưa chọn số câu cho đề');
  var THU_TU = { TN: 1, DS: 2, TLN: 3, TL: 4 };
  phan.sort(function (a, b) { return THU_TU[a.dang] - THU_TU[b.dang]; });
  // kiểm tra đủ câu
  phan.forEach(function (p) {
    var co = nh.filter(function (q) { return khopPhan_(q, p); }).length;
    if (co < p.so) throw new Error('Phần ' + DANG[p.dang] + (p.muc ? ' mức ' + p.muc : '') + (p.chuDe ? ' (' + p.chuDe + ')' : '') + ' cần ' + p.so + ' câu nhưng ngân hàng chỉ có ' + co + '.');
  });
  var ma = 'KT' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd') + uid_(3).toUpperCase();
  var cacDe = [], tongDiem = 0, soCau = 0;
  for (var e = 0; e < soDe; e++) {
    var chon = [], dsDe = [];
    phan.forEach(function (p) {
      var phanNay = [];
      for (var k = 0; k < p.so; k++) {
        var ung = shuffle_(nh.filter(function (q) { return khopPhan_(q, p) && chon.indexOf(q) < 0; }));
        // ưu tiên câu ít được dùng, rồi chủ đề còn ít trong đề này để đề phủ đều kiến thức
        ung.sort(function (a, b) { return (a.dung - b.dung) || (demCD_(chon, a.chuDe) - demCD_(chon, b.chuDe)); });
        var q = ung[0]; q.dung++; chon.push(q); phanNay.push(q);
      }
      if (d.tronCau) phanNay = shuffle_(phanNay); else phanNay.sort(function (a, b) { return String(a.muc).localeCompare(String(b.muc)); });
      phanNay.forEach(function (q) {
        var it = { id: q.id, diem: p.diem !== '' && p.diem != null && !isNaN(parseFloat(p.diem)) ? num_(p.diem) : q.diem };
        if (q.dang === 'TN' && d.tronDapAn && !/(^|\n)\s*(cả|tất cả)(\s|$)|(các|những) (phương án|ý|đáp án) trên/i.test(q.o)) it.p = shuffle_([0, 1, 2, 3]);
        dsDe.push(it);
      });
    });
    if (e === 0) { soCau = dsDe.length; tongDiem = round2_(dsDe.reduce(function (s, x) { return s + x.diem; }, 0)); }
    cacDe.push([ma, String(101 + e), JSON.stringify(dsDe), giao[e] ? giao[e].ma : '']);
  }
  var ctruc = { phan: phan, soCau: soCau, tongDiem: tongDiem, tronCau: !!d.tronCau, tronDapAn: !!d.tronDapAn, moiEmMotDe: !!d.moiEmMotDe };
  withLock_(function () {
    var sd = sh_('De');
    sd.getRange(sd.getLastRow() + 1, 1, cacDe.length, 4).setValues(cacDe);
    sh_('KyThi').appendRow([ma, str_(d.ten, 120) || 'Kỳ thi', bo, str_(d.lop, 200), num_(d.phut, 45), num_(d.soLan, 1), !!d.mo, !!d.hienDiem, soDe, JSON.stringify(ctruc), new Date()].concat(thuocTinhKT_(d)));
  });
  return { ok: true, ma: ma, soDe: soDe, soCau: soCau, tongDiem: tongDiem, moiEmMotDe: !!d.moiEmMotDe };
};
/* Cột "Giao cho (Mã HS)" có thể ghi nhiều mã, cách nhau bằng dấu phẩy */
function dsGiao_(v) { return String(v || '').split(/[,;\s]+/).map(chuanMa_).filter(String); }

/* Nhập các đề ghép sẵn (giữ nguyên câu, thứ tự câu và thứ tự phương án như bản Word).
   {ten, bo, lop, phut, soLan, mo, hienDiem, moiEmMotDe,
    cacDe:[{ma:'01', c:[[stt câu trong bộ (từ 0), dạng, 'hoán vị' (TN/ĐS, tuỳ chọn)], ...]}]} */
API.gv_nhapDe = function (d) {
  var bo = str_(d.bo, 60);
  var nh = rows_('NganHang').filter(function (r) { return r[0] && String(r[1]) === bo; });
  if (!nh.length) throw new Error('Bộ ngân hàng "' + bo + '" trống');
  var cacDe = (d.cacDe || []).filter(function (e) { return e && e.c && e.c.length; });
  if (!cacDe.length) throw new Error('Chưa có đề nào');
  var ma = 'KT' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd') + uid_(3).toUpperCase();
  var rows = cacDe.map(function (e) {
    var ds = e.c.map(function (c) {
      var r = nh[c[0]], dg = String(c[1]).toUpperCase();
      if (!r || String(r[2]).toUpperCase() !== dg) throw new Error('Đề ' + e.ma + ': câu số ' + (c[0] + 1) + ' trong bộ không khớp dạng ' + dg + '. Cô nạp lại bộ ngân hàng rồi nhập đề.');
      var it = { id: String(r[0]), diem: num_(r[11], DIEM_MAC_DINH[dg]) };
      if (c[2]) it.p = String(c[2]).split('').map(Number);
      return it;
    });
    return [ma, str_(e.ma, 20), JSON.stringify(ds), ''];
  });
  var giao = [];
  if (d.moiEmMotDe) {
    giao = dsHS_().filter(function (h) { return lopKhop_(d.lop, h.lop); });
    if (!giao.length) throw new Error('Không có học sinh nào thuộc lớp "' + (d.lop || '') + '".');
    giao.forEach(function (h, i) { var r = rows[i % rows.length]; r[3] = r[3] ? r[3] + ', ' + h.ma : h.ma; });
  }
  var mau = JSON.parse(rows[0][2]);
  var tongDiem = round2_(mau.reduce(function (s, x) { return s + x.diem; }, 0));
  var ctruc = { coDinh: true, soCau: mau.length, tongDiem: tongDiem, moiEmMotDe: !!d.moiEmMotDe };
  withLock_(function () {
    var sd = sh_('De');
    sd.getRange(sd.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
    sh_('KyThi').appendRow([ma, str_(d.ten, 120) || 'Kỳ thi', bo, str_(d.lop, 200), num_(d.phut, 45), num_(d.soLan, 1), !!d.mo, !!d.hienDiem, rows.length, JSON.stringify(ctruc), new Date()].concat(thuocTinhKT_(d)));
  });
  return { ok: true, ma: ma, soDe: rows.length, soCau: mau.length, tongDiem: tongDiem, soHS: giao.length };
};

/* Các cột mới của KyThi: Môn, Khối, Xem đúng/sai, Xem đáp án, Chấm Đ/S */
function thuocTinhKT_(d) {
  return [str_(d.mon, 60), str_(d.khoi, 20).replace(/^(khối|lớp)\s*/i, ''), d.xemDungSai == null ? true : !!d.xemDungSai, !!d.xemDapAn, d.chamDS === 'tuyen-tinh' ? 'tuyen-tinh' : ''];
}
function khopPhan_(q, p) {
  return q.dang === p.dang && (!p.muc || String(q.muc) === String(p.muc)) && (!p.chuDe || q.chuDe === p.chuDe);
}
function demCD_(chon, cd) { var n = 0; chon.forEach(function (q) { if (q.chuDe === cd) n++; }); return n; }

API.gv_dsKyThi = function () {
  var bai = rows_('KetQua');
  return { ok: true, ds: rows_('KyThi').filter(function (r) { return r[0]; }).map(function (r) {
    var ct = {}; try { ct = JSON.parse(r[9]); } catch (err) {}
    var b = bai.filter(function (x) { return String(x[1]) === String(r[0]); });
    return { ma: String(r[0]), ten: r[1], bo: r[2], lop: r[3], phut: r[4], soLan: r[5], mo: bool_(r[6]), hienDiem: bool_(r[7]), soDe: r[8], soCau: ct.soCau, tongDiem: ct.tongDiem,
      mon: String(r[11] || ''), khoi: khoiKT_(r), xemDungSai: bool_(r[13]), xemDapAn: bool_(r[14]), chamDS: String(r[15] || ''),
      soBai: b.length, dangLam: b.filter(function (x) { return x[14] === 'Đang làm'; }).length };
  }) };
};

/* {ma, mo?, hienDiem?, lop?, phut?, soLan?} */
API.gv_suaKyThi = function (d) {
  return withLock_(function () {
    var s = sh_('KyThi'), all = rows_('KyThi');
    for (var i = 0; i < all.length; i++) if (String(all[i][0]) === String(d.ma)) {
      var row = i + 2;
      if (d.mo != null) s.getRange(row, 7).setValue(!!d.mo);
      if (d.hienDiem != null) s.getRange(row, 8).setValue(!!d.hienDiem);
      if (d.lop != null) s.getRange(row, 4).setValue(str_(d.lop, 200));
      if (d.phut != null) s.getRange(row, 5).setValue(num_(d.phut, 45));
      if (d.soLan != null) s.getRange(row, 6).setValue(num_(d.soLan, 1));
      if (d.mon != null) s.getRange(row, 12).setValue(str_(d.mon, 60));
      if (d.khoi != null) s.getRange(row, 13).setValue(str_(d.khoi, 20).replace(/^(khối|lớp)\s*/i, ''));
      if (d.xemDungSai != null) s.getRange(row, 14).setValue(!!d.xemDungSai);
      if (d.xemDapAn != null) s.getRange(row, 15).setValue(!!d.xemDapAn);
      if (d.chamDS != null) s.getRange(row, 16).setValue(d.chamDS === 'tuyen-tinh' ? 'tuyen-tinh' : '');
      return { ok: true };
    }
    throw new Error('Không tìm thấy kỳ thi');
  });
};

/* Xem một đề kèm đáp án */
API.gv_xemDe = function (d) {
  var maDe = String(d.maDe || '');
  var dsMa = rows_('De').filter(function (x) { return String(x[0]) === String(d.ma); }).map(function (x) { return String(x[1]); });
  if (dsMa.indexOf(maDe) < 0) maDe = dsMa[0] || maDe; // mặc định: đề đầu tiên của kỳ thi
  var de = deDayDu_(d.ma, maDe);
  var bank = {}; rows_('NganHang').forEach(function (x) { bank[String(x[0])] = x; });
  var deKT = rows_('De').filter(function (x) { return String(x[0]) === String(d.ma); });
  var hs = {}; dsHS_().forEach(function (h) { hs[chuanMa_(h.ma)] = h; });
  var cacDe = deKT.map(function (x) { return { ma: String(x[1]), giao: dsGiao_(x[3]).map(function (m) { var h = hs[m]; return m + (h ? ' – ' + h.ten + ' (' + h.lop + ')' : ''); }).join('; ') }; });
  return { ok: true, maDe: maDe, cacDe: cacDe, cau: de.cau.map(function (q, i) {
    var k = de.khoa[i], x = bank[k.id] || [];
    var o = { so: q.so, dang: q.dang, nd: q.nd, diem: q.diem, o: q.o, y: q.y, id: k.id };
    if (q.dang === 'TN') o.dapAn = 'ABCD'.charAt(k.a);
    else if (q.dang === 'DS') o.dapAn = k.a.map(function (v) { return v ? 'Đ' : 'S'; }).join('');
    else if (q.dang === 'TLN') o.dapAn = k.a;
    else o.dapAn = k.hd;
    return o;
  }) };
};

API.gv_ketQua = function (d) {
  var ds = rows_('KetQua').filter(function (r) { return !d.ma || String(r[1]) === String(d.ma); }).map(function (r) {
    return { maBai: r[0], kyThi: r[1], maDe: r[2], email: /^(thu|ma):/.test(r[3]) ? '(chế độ thử)' : r[3], maHS: r[18], ten: r[4], lop: r[5], batDau: r[6] ? new Date(r[6]).getTime() : '', nop: r[7] ? new Date(r[7]).getTime() : '',
      phut: r[8], TN: r[9], DS: r[10], TLN: r[11], TL: r[12], tong: r[13], trangThai: r[14], roiTrang: r[15] };
  });
  return { ok: true, ds: ds, sheetUrl: ss_().getUrl() };
};

/* Sơ đồ chỗ ngồi của một lớp: 16 bàn (4 dãy × 4 hàng), lưu trong Thuộc tính dự án */
function khoaSoDo_(lop) { return 'soDo_' + chuanLop_(lop); }
API.gv_soDo = function (d) {
  var v = PropertiesService.getScriptProperties().getProperty(khoaSoDo_(d.lop));
  return { ok: true, soDo: v ? JSON.parse(v) : null };
};
API.gv_luuSoDo = function (d) {
  if (!chuanLop_(d.lop)) throw new Error('Chưa chọn lớp');
  var cho = (d.cho || []).slice(0, 60).map(function (m) { return chuanMa_(m); });
  PropertiesService.getScriptProperties().setProperty(khoaSoDo_(d.lop), JSON.stringify({ day: Math.max(1, Math.min(8, num_(d.day, 4))), cho: cho }));
  return { ok: true };
};

/* Cho một em làm lại: xoá bài đang dở hoặc đã nộp */
API.gv_xoaBai = function (d) {
  return withLock_(function () {
    var s = sh_('KetQua');
    var f = s.getRange('A:A').createTextFinder(String(d.maBai)).matchEntireCell(true).findNext();
    if (!f) throw new Error('Không tìm thấy bài');
    s.deleteRow(f.getRow());
    return { ok: true };
  });
};

/* ---- Danh sách học sinh ---- */
API.gv_dsHocSinh = function () {
  return { ok: true, ds: dsHS_().map(function (h) { return { ma: h.ma, ten: h.ten, lop: h.lop, email: h.email }; }) };
};
/* {ds:[{ma, ten, lop, email, gt}], thayThe}: cập nhật theo Mã HS, giữ email đã gắn nếu tệp mới không có email */
API.gv_luuHocSinh = function (d) {
  var moi = (d.ds || []).map(function (h) { return { ma: str_(h.ma, 30), ten: str_(h.ten, 80), lop: str_(h.lop, 30), email: str_(h.email, 120).toLowerCase(), gt: str_(h.gt, 10) }; })
    .filter(function (h) { return h.ma && h.ten; });
  if (!moi.length) throw new Error('Không có học sinh nào có mã và họ tên.');
  return withLock_(function () {
    var s = sh_('HocSinh'), cu = rows_('HocSinh'), viTri = {};
    cu.forEach(function (r, i) { if (r[0]) viTri[chuanMa_(r[0])] = i; });
    var them = 0, sua = 0;
    moi.forEach(function (h) {
      var i = viTri[chuanMa_(h.ma)];
      if (i == null) { cu.push([h.ma, h.ten, h.lop, h.email, h.gt, '']); viTri[chuanMa_(h.ma)] = cu.length - 1; them++; }
      else { var r = cu[i]; r[1] = h.ten; r[2] = h.lop; if (h.email) r[3] = h.email; if (h.gt) r[4] = h.gt; sua++; }
    });
    if (d.thayThe) { var giu = {}; moi.forEach(function (h) { giu[chuanMa_(h.ma)] = 1; }); cu = cu.filter(function (r) { return giu[chuanMa_(r[0])]; }); }
    if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, COT.HocSinh.length).clearContent();
    if (cu.length) s.getRange(2, 1, cu.length, COT.HocSinh.length).setValues(cu);
    return { ok: true, them: them, sua: sua, tong: cu.length };
  });
};
/* Bỏ gắn email của một em (khi em đăng nhập nhầm tài khoản) */
API.gv_boGan = function (d) {
  var h = dsHS_().filter(function (x) { return chuanMa_(x.ma) === chuanMa_(d.ma); })[0];
  if (!h) throw new Error('Không tìm thấy mã ' + d.ma);
  sh_('HocSinh').getRange(h.row, 4).setValue('');
  return { ok: true };
};

/* Chạy hàm này một lần trong trình soạn thảo để tạo sẵn các trang tính và cấp quyền */
function caiDat() {
  ['HocSinh', 'NganHang', 'KyThi', 'De', 'KetQua'].forEach(sh_);
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true });
  Logger.log('Xong. Bây giờ hãy Triển khai > Tuỳ chọn triển khai mới > Ứng dụng web.');
}
