# Thi online GritSchools – Tiểu học (STEAM 2, 3, 4 · Công nghệ 3, 4)

**Trang thi của học sinh tiểu học:** https://dilian120890.github.io/Thi-online/tieu-hoc/

Trang này dùng chung máy chủ, Google Sheet, danh sách học sinh và **trang giáo viên** với app THCS (https://dilian120890.github.io/Thi-online/giao-vien.html). Cô không phải cài đặt gì thêm.

## Khác app THCS ở chỗ nào
- Mỗi màn hình một câu, chữ to, nút to. Có nút "Câu trước / Câu sau" và ô số để chuyển câu.
- Mọi câu đều có hình minh họa. Câu "Đâu là…?" hiện các phương án bằng hình.
- Học sinh làm đủ mọi câu mới nộp được (hết giờ thì bài tự nộp).
- Sau khi nộp, em thấy **điểm số nguyên** theo TT27 (0,5 làm tròn lên) và một lời động viên.

## Căn cứ và ma trận đề (TT 27/2020/TT-BGDĐT)
- Mỗi đề **10 câu trắc nghiệm, mỗi câu 1 điểm**, tổng 10 điểm. Điểm luôn là số nguyên, không có điểm thập phân.
- Ba mức theo TT27: **Mức 1 (Nhận biết) 5 câu – Mức 2 (Kết nối) 3 câu – Mức 3 (Vận dụng) 2 câu**, tỉ lệ 50 – 30 – 20, giống đề mẫu cuối HKI của các môn.
- Câu hỏi lấy từ nội dung đã học trong các app ôn tập HK1 (kể cả đề mẫu cuối HK1). Các dạng nối, xếp nhóm, sắp xếp, đúng/sai 4 ý được chuyển thành câu chọn đáp án để máy chấm được.
- Thời gian gợi ý: 35 phút.

## Ghép môn với nội dung
| Môn trên app thi | Nội dung (theo giáo án trong Drive) | Hình minh họa |
|---|---|---|
| STEAM 2 | Dự án TNXH lớp 2 (TXA K2) | Ảnh app ôn tập TNXH 2. Phần Trường học, Cộng đồng dùng hình biểu tượng như trong app ôn tập |
| STEAM 3 | Dự án TNXH lớp 3 (TXA K3) | Ảnh app ôn tập TNXH 3, một số câu dùng hình biểu tượng |
| STEAM 4 | Dự án Khoa học lớp 4 (KHO K4) | App ôn tập Khoa học 4 chỉ dùng hình biểu tượng, nên đề cũng dùng hình biểu tượng |
| Công nghệ 3 | Bài 1–6 Công nghệ 3 | Ảnh app ôn tập Công nghệ 3 |
| Công nghệ 4 | Bài 1–6 Công nghệ 4 | Ảnh app ôn tập Công nghệ 4 |

## Cách tạo kỳ thi (làm cho từng môn)
1. Vào **trang giáo viên → 2. Ngân hàng đề**, kéo tệp `ngan-hang-<môn>.csv` (trong thư mục project `thi-online-tieu-hoc/ngan-hang/`) vào. Đặt tên bộ, ví dụ **STEAM 2 – Cuối HK1**, rồi bấm Lưu.
2. Vào **3. Tách đề, tạo kỳ thi**:
   - Lớp được thi: ví dụ `2G1` (STEAM 2), `3G1` (STEAM 3, Công nghệ 3), `4G1` (STEAM 4, Công nghệ 4).
   - Thời gian: 35 phút. Đánh dấu **Mỗi học sinh một đề riêng**.
   - **Cấu trúc mỗi đề:** ở dòng **Nhiều lựa chọn** điền Mức 1 = **5**, Mức 2 = **3**, Mức 3 = **2**, và ô **Điểm mỗi câu = 1** (ô này mặc định 0,25 theo THCS, cô nhớ đổi). Dòng dưới bảng phải hiện "Mỗi đề: 10 câu · 10 điểm".
3. Gửi học sinh địa chỉ **…/Thi-online/tieu-hoc/**. Các em đăng nhập Google và nhập mã học sinh như học sinh THCS.
4. Xem kết quả ở mục **Kết quả** trong trang giáo viên. Cột Tổng là điểm bài, đã là số nguyên.

## Mã hình trong câu hỏi
Trong Google Sheet (trang tính NganHang), hình được ghi bằng mã:
- `[[anh:cn3/01_2_5]]` là ảnh `tieu-hoc/anh/cn3/01_2_5.jpg` trên GitHub.
- `[[hinh:💧]]` là hình biểu tượng.

Cô sửa câu hỏi trong Sheet thì giữ nguyên các mã này. Muốn đổi hình, cô thay mã bằng tên ảnh khác trong cùng thư mục.

