/**
 * Công cụ cho giáo viên (menu "Thi Công nghệ" trên Google Sheets).
 * Các hàm menu đều gọi SpreadsheetApp.getUi() đầu tiên: lệnh này báo lỗi khi
 * gọi từ web app, nên học sinh không thể kích hoạt từ trình duyệt.
 */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Thi Công nghệ')
    .addItem('Tạo PIN cho học sinh chưa có', 'menuTaoPIN')
    .addItem('Cập nhật bảng điểm từng học sinh', 'menuBangDiem')
    .addItem('Cho thi lại (chọn dòng ở KetQua)', 'menuChoThiLai')
    .addItem('Tính điểm câu mở đã chấm (ChamBai)', 'menuTinhDiemMo')
    .addItem('Nâng cấp cấu trúc bảng (chạy 1 lần)', 'menuNangCap')
    .addItem('Kiểm tra ngân hàng và ma trận', 'menuKiemTra')
    .addSeparator()
    .addItem('Thực hành: kiểm tra thẻ và tổ hợp', 'menuKiemTraTH')
    .addItem('Thực hành: giao tổ hợp và tạo phiếu chấm', 'menuGiaoTH')
    .addItem('Tính điểm thực hành và CKI', 'menuTinhCKI')
    .addItem('Bảng giám sát (coi thi)', 'menuGiamSat')
    .addItem('Ghi sự cố', 'menuGhiSuCo')
    .addSeparator()
    .addItem('Tạo đề sẵn cho học sinh (cả 3 khối)', 'menuTaoDeSan')
    .addToUi();
}

/** CHẠY MỘT LẦN sau khi dán mã. Chạy lại không ghi đè dữ liệu đã có. */
function caiDat() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const moi = {};
  Object.keys(TIEU_DE).forEach(ten => {
    let sh = ss.getSheetByName(ten);
    if (sh) return;
    sh = ss.insertSheet(ten);
    const head = TIEU_DE[ten];
    sh.getRange(1, 1, 1, head.length).setValues([head])
      .setFontWeight('bold').setBackground('#d9ead3');
    sh.setFrozenRows(1);
    moi[ten] = sh;
  });

  // Định dạng văn bản để giữ số 0 ở đầu mã PIN và không đổi chữ thành ngày tháng
  if (moi.HocSinh) {
    moi.HocSinh.getRange('A:E').setNumberFormat('@');
    const mau = [
      ['HS6001', 'Học sinh mẫu Sáu', '6A1', taoPIN_(), ''],
      ['HS7001', 'Học sinh mẫu Bảy', '7A1', taoPIN_(), ''],
      ['HS8001', 'Học sinh mẫu Tám', '8A1', taoPIN_(), '']
    ];
    moi.HocSinh.getRange(2, 1, mau.length, 5).setValues(mau);
  }
  if (moi.CauHoi) {
    moi.CauHoi.getRange('A:H').setNumberFormat('@');
    const rows = cauHoiMau_();
    moi.CauHoi.getRange(2, 1, rows.length, 8).setValues(rows);
    moi.CauHoi.setColumnWidth(3, 420);
  }
  if (moi.CauHinh) {
    moi.CauHinh.getRange(2, 1, 3, 7).setValues([6, 7, 8].map(k =>
      [String(k), 'Công nghệ ' + k, 15, 15, 1, 'MO', 'KHONG']));
  }

  const coTrigger = ScriptApp.getProjectTriggers()
    .some(t => t.getHandlerFunction() === 'chotBaiQuaGio');
  if (!coTrigger) ScriptApp.newTrigger('chotBaiQuaGio').timeBased().everyMinutes(1).create();
}

/** Trigger 1 phút/lần (spec: tự nộp trong vòng 60 giây sau hạn). Chỉ chốt bài đã quá giờ nên ai gọi cũng vô hại. */
function chotBaiQuaGio() {
  chotBaiHetHan_();
}

function menuTaoPIN() {
  const ui = SpreadsheetApp.getUi();
  const sh = sheet_(SHEET.HS);
  let n = 0;
  docBang_(SHEET.HS).forEach(r => {
    if (String(r.MaHS).trim() && !String(r.MaPIN).trim()) {
      sh.getRange(r._dong, 4).setNumberFormat('@').setValue(taoPIN_());
      n++;
    }
  });
  const dem = {};
  docBang_(SHEET.HS).forEach(r => {
    const ma = String(r.MaHS).trim().toUpperCase();
    if (ma) dem[ma] = (dem[ma] || 0) + 1;
  });
  const trung = Object.keys(dem).filter(k => dem[k] > 1);
  ui.alert('Đã tạo ' + n + ' mã PIN.' +
    (trung.length ? '\nCẢNH BÁO - mã học sinh bị trùng: ' + trung.join(', ') : ''));
}

function menuBangDiem() {
  SpreadsheetApp.getUi();
  chotBaiHetHan_();
  taoBangDiem_();
}

function taoBangDiem_() {
  const kq = docBang_(SHEET.KQ).filter(r => String(r.GhiChu) !== 'HUY');
  const rows = docBang_(SHEET.HS)
    .filter(h => String(h.MaHS).trim())
    .map(h => {
      const ma = String(h.MaHS).trim().toUpperCase();
      const cua = kq.filter(r => String(r.MaHS) === ma);
      const diem = cua.map(r => Number(r.Diem));
      return [ma, anToan_(h.HoTen), anToan_(h.Lop), cua.length,
        diem.length ? Math.max.apply(null, diem) : '',
        diem.length ? diem[diem.length - 1] : ''];
    })
    .sort((a, b) => String(a[2]).localeCompare(String(b[2])) || a[0].localeCompare(b[0]));

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET.TH) || ss.insertSheet(SHEET.TH);
  sh.clearContents();
  const bang = [['MaHS', 'HoTen', 'Lop', 'SoLanThi', 'DiemCaoNhat', 'DiemGanNhat']].concat(rows);
  sh.getRange(1, 1, bang.length, 6).setValues(bang);
  sh.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#cfe2f3');
  sh.setFrozenRows(1);
}

function menuChoThiLai() {
  const ui = SpreadsheetApp.getUi();
  const sh = SpreadsheetApp.getActiveSheet();
  const dong = sh.getActiveCell().getRow();
  if (sh.getName() !== SHEET.KQ || dong < 2) {
    ui.alert('Hãy mở trang KetQua và bấm vào dòng bài thi cần cho thi lại.');
    return;
  }
  const r = docBang_(SHEET.KQ).find(x => x._dong === dong);
  if (!r || !r.MaBai) return;
  const traLoi = ui.alert('Cho ' + r.HoTen + ' (' + r.MaHS + ') thi lại?',
    'Bài đã chọn sẽ được đánh dấu HUY và không tính điểm.', ui.ButtonSet.YES_NO);
  if (traLoi !== ui.Button.YES) return;
  const ly = ui.prompt('Lý do cho thi lại (ghi vào trang SuCo):');
  if (ly.getSelectedButton() !== ui.Button.OK) return;
  voiKhoa_(() => { huyBai_(String(r.MaBai), dong); ghiSuCo_(r.MaHS, 'THI_LAI', ly.getResponseText(), 'Hủy bài ' + r.MaBai); });
}

function huyBai_(maBai, dongKQ) {
  const bai = timBai_(maBai);
  if (bai) sheet_(SHEET.BAI).getRange(bai.dong, 6).setValue('HUY');
  sheet_(SHEET.KQ).getRange(dongKQ, 13).setValue('HUY');
}

function taoPIN_() {
  return String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
}

function menuTinhDiemMo() {
  const ui = SpreadsheetApp.getUi();
  const n = voiKhoa_(() => tinhLaiDiemMo_());
  ui.alert('Đã cập nhật điểm cho ' + n + ' bài. Dòng nào ghi LỖI ở cột GhiChu thì sửa rồi chạy lại.');
}

/** Thêm cột còn thiếu vào các trang tính cũ. Không xóa, không ghi đè dữ liệu. Chạy lại vô hại. */
function menuNangCap() {
  const ui = SpreadsheetApp.getUi();
  nangCapCauTruc_();
  ui.alert('Đã nâng cấp cấu trúc bảng.');
}

function nangCapCauTruc_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TIEU_DE).forEach(ten => {
    const head = TIEU_DE[ten];
    let sh = ss.getSheetByName(ten);
    if (!sh) {
      sh = ss.insertSheet(ten);
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
      sh.setFrozenRows(1);
      return;
    }
    const cu = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(x => String(x).trim());
    head.filter(h => cu.indexOf(h) < 0).forEach((h, i) => {
      sh.getRange(1, cu.length + i + 1).setValue(h).setFontWeight('bold');
    });
  });
}

function menuKiemTra() {
  const ui = SpreadsheetApp.getUi();
  const bc = kiemTraNganHang_();
  const dong = ['6', '7', '8'].map(k => {
    const o = bc.khoi[k];
    return 'Khối ' + k + ': ' + o.soCauMoiDe + ' câu/đề, ' + o.K + ' bộ đề có thể rút, ' + o.soHS + ' học sinh';
  });
  ui.alert('KIỂM TRA NGÂN HÀNG\n' + dong.join('\n') +
    '\n\nLỖI (' + bc.loi.length + '):\n' + (bc.loi.slice(0, 15).join('\n') || 'không có') +
    '\n\nLƯU Ý (' + bc.canhBao.length + '):\n' + (bc.canhBao.slice(0, 15).join('\n') || 'không có'));
}

function menuTaoDeSan() {
  const ui = SpreadsheetApp.getUi();
  const bc = kiemTraNganHang_();
  if (bc.loi.length) { ui.alert('Còn lỗi, hãy chạy "Kiểm tra ngân hàng và ma trận" và sửa trước.'); return; }
  const tong = voiKhoa_(() => ['6', '7', '8'].reduce((n, k) => n + (docMaTran_(k).length ? taoDeSan_(k) : 0), 0));
  ui.alert('Đã tạo sẵn ' + tong + ' đề mới. Đề đã tạo hoặc đã dùng không bị thay đổi.');
}

function menuKiemTraTH() {
  const ui = SpreadsheetApp.getUi();
  const bc = kiemTraTH_();
  ui.alert('THỰC HÀNH\nSố tổ hợp đã duyệt: ' + JSON.stringify(bc.soToHop) +
    '\nLỖI (' + bc.loi.length + '):\n' + (bc.loi.slice(0, 15).join('\n') || 'không có'));
}

function menuGiaoTH() {
  const ui = SpreadsheetApp.getUi();
  const bc = kiemTraTH_();
  if (bc.loi.length) { ui.alert('Còn lỗi ở thẻ/tổ hợp thực hành, hãy chạy mục kiểm tra và sửa trước.'); return; }
  const r = voiKhoa_(() => [giaoToHop_(), taoPhieuTH_()]);
  ui.alert('Đã giao tổ hợp cho ' + r[0] + ' học sinh và tạo ' + r[1] + ' dòng phiếu chấm (trang ChamTH). Điền cột Diem: 0, 0,25 hoặc 0,5.');
}

function menuTinhCKI() {
  const ui = SpreadsheetApp.getUi();
  const n = voiKhoa_(() => { tinhLaiDiemMo_(); return tinhCKIHocSinh_(); });
  ui.alert('Đã tính CKI cho ' + n + ' học sinh (trang DiemCKI). Dòng thiếu điểm có ghi chú lý do.');
}

function menuGiamSat() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Đã cập nhật ' + capNhatGiamSat_() + ' học sinh ở trang GiamSat. Bấm lại menu này để làm mới.');
}

function menuGhiSuCo() {
  const ui = SpreadsheetApp.getUi();
  const ma = ui.prompt('Mã học sinh gặp sự cố:'); if (ma.getSelectedButton() !== ui.Button.OK) return;
  const loai = ui.prompt('Loại sự cố (MAT_MANG / MAY_HONG / MAT_DIEN / KHAC):'); if (loai.getSelectedButton() !== ui.Button.OK) return;
  const mo = ui.prompt('Mô tả và cách xử lý:'); if (mo.getSelectedButton() !== ui.Button.OK) return;
  ghiSuCo_(ma.getResponseText().trim().toUpperCase(), loai.getResponseText().trim().toUpperCase(), mo.getResponseText(), '');
  ui.alert('Đã ghi sự cố vào trang SuCo.');
}
