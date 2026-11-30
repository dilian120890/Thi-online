# Hướng dẫn cài đặt app thi Công nghệ 6, 7, 8

## Cài đặt (một lần)

1. Vào https://sheets.new để tạo Google Sheets mới, đặt tên ví dụ "Thi Công nghệ".
2. Chọn **Tiện ích mở rộng → Apps Script** (dự án Apps Script mới).
3. Tạo các tệp và dán nội dung tương ứng:

| Tệp trong Apps Script | Loại | Lấy từ |
|---|---|---|
| `Code` | Tập lệnh | `Code.gs` (thay toàn bộ mã có sẵn) |
| `GiaoVien` | Tập lệnh | `GiaoVien.gs` |
| `CauHoiMau` | Tập lệnh | `CauHoiMau.gs` |
| `Index` | HTML | `Index.html` |

4. Vào **Cài đặt dự án** (bánh răng), bật "Hiển thị tệp kê khai appsscript.json", rồi thay nội dung tệp đó bằng `appsscript.json`.
5. Lưu, chọn hàm **caiDat** trên thanh công cụ, bấm **Chạy** và cấp quyền cho chính tài khoản của thầy/cô.
6. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**. Thực thi với tư cách: *Tôi*. Người có quyền truy cập: *Bất kỳ ai*.
7. Gửi đường link kết thúc bằng `/exec` cho học sinh.

Tài khoản trường học (Google Workspace) có thể không cho chọn "Bất kỳ ai". Khi đó hãy nhờ quản trị viên hoặc dùng tài khoản được phép.

Mỗi lần sửa mã: **Triển khai → Quản lý các tùy chọn triển khai → Sửa → Phiên bản mới**, link giữ nguyên.

## Sử dụng

Tải lại Google Sheets để thấy menu **Thi Công nghệ**.

**Học sinh (trang `HocSinh`)**
- Xóa 3 học sinh mẫu, dán danh sách: `MaHS`, `HoTen`, `Lop` (bắt đầu bằng 6, 7 hoặc 8, ví dụ 7A2).
- Mỗi mã học sinh phải khác nhau, không đổi trong năm học và **bắt đầu bằng chữ** (ví dụ HS7001), để Sheets không làm mất số 0 ở đầu.
- Chạy menu **Tạo PIN cho học sinh chưa có**, rồi phát mã riêng cho từng em.
- Gõ `KHOA` vào cột `TrangThai` để khóa tài khoản.

**Câu hỏi (trang `CauHoi`)**
- Mỗi dòng một câu: khối, chủ đề, câu hỏi, A, B, C, D, đáp án đúng (A/B/C/D).
- Thứ tự câu và phương án được xáo trộn, nên tránh phương án kiểu "Cả A và B".
- Dòng thiếu đáp án hợp lệ sẽ bị bỏ qua.
- 60 câu có sẵn chỉ là câu mẫu. Hãy đối chiếu với sách giáo khoa và kế hoạch dạy trước khi kiểm tra lấy điểm.

**Đề thi (trang `CauHinh`)**

| Cột | Ý nghĩa | Mặc định |
|---|---|---|
| `SoCau` | Số câu rút ngẫu nhiên | 15 |
| `SoPhut` | Thời gian làm bài | 15 |
| `SoLanToiDa` | Số lượt thi mỗi em | 1 |
| `TrangThai` | `MO` hoặc `DONG` | MO |
| `XemDapAn` | `CO` để học sinh xem đáp án sau khi nộp | KHONG |

**Kết quả**
- `KetQua`: mỗi lượt nộp một dòng, thang điểm 10.
- `BangDiem`: chạy menu **Cập nhật bảng điểm từng học sinh** (số lần thi, điểm cao nhất, điểm gần nhất).
- `BaiThi`: đề và câu trả lời của từng lượt (dữ liệu hệ thống, không sửa hay xóa khi đang thi). Cột `De` có đáp án, **không chia sẻ Sheets này cho học sinh**.
- Cho thi lại: bấm vào dòng ở `KetQua`, chọn menu **Cho thi lại**.

## Khi thi

- Đồng hồ tính theo máy chủ. Tải lại trang thì đăng nhập lại và làm tiếp, đồng hồ không được cộng thêm.
- Câu trả lời tự lưu khoảng 8-12 giây một lần. Hết giờ thì tự nộp.
- Nộp trễ quá 60 giây chỉ được chấm phần đã tự lưu.
- Em nào bỏ dở sẽ được tự chốt điểm sau khi hết giờ (kiểm tra 5 phút/lần).

## Giới hạn cần biết

- Apps Script giới hạn khoảng 30 lượt chạy đồng thời. **Hãy thử với một lớp trước khi thi lấy điểm**, và nên cho các lớp thi lệch giờ.
- Nhiều học sinh bấm bắt đầu cùng giây có thể phải chờ hoặc bấm lại.
- App không ngăn được việc mở tab khác hay dùng điện thoại tra cứu. Vẫn cần giáo viên coi thi.
