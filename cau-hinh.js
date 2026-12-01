/* Cấu hình của app thi online. Cô chỉ cần dán 2 thứ vào giữa hai dấu nháy:
   1) Địa chỉ ứng dụng web của Google Apps Script (kết thúc bằng /exec).
   2) Client ID của nút "Đăng nhập bằng Google" (kết thúc bằng .apps.googleusercontent.com).
      Client ID này phải giống hệt dòng GOOGLE_CLIENT_ID trong Code.gs. Để trống cả hai nơi = chế độ thử (không cần Google). */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbyOYXyS1tW19RPVjgVJGC80xSCRfvJX7LOQ6yspiV8PDWslY6laK8TeX7AyRRrr_SY_/exec';
const GOOGLE_CLIENT_ID = '7524992284-gdjdg8qqmsld5ifbdhtp9ufj3nbbcro8.apps.googleusercontent.com';
const TEN_TRUONG = 'Trường TH & THCS Tây Hà Nội';
