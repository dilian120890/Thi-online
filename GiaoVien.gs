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
  if (!coTrigger) ScriptApp.newTrigger('chotBaiQuaGio').timeBased().everyMinutes(5).create();
}

/** Trigger 5 phút/lần. Chỉ chốt bài đã quá giờ nên ai gọi cũng vô hại. */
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
  voiKhoa_(() => huyBai_(String(r.MaBai), dong));
}

function huyBai_(maBai, dongKQ) {
  const bai = timBai_(maBai);
  if (bai) sheet_(SHEET.BAI).getRange(bai.dong, 6).setValue('HUY');
  sheet_(SHEET.KQ).getRange(dongKQ, 13).setValue('HUY');
}

function taoPIN_() {
  return String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
}
