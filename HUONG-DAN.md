# Cập nhật: một app thi duy nhất (chọn môn, khối)

Từ bản này chỉ còn **một app thi** cho mọi khối. Học sinh đăng nhập Google rồi chọn **môn → khối → bài thi**. Khối 1–5 tự dùng giao diện tiểu học (mỗi màn hình một câu, hình to, điểm làm tròn theo TT27); khối 6 trở lên dùng giao diện THCS. Địa chỉ cũ `tieu-hoc/` tự chuyển về trang chính.

**Thêm môn mới:** khi tạo kỳ thi ở mục *3. Tách đề, tạo kỳ thi*, cô ghi **Môn thi** (ví dụ Công nghệ, Tin học) và **Khối thi**. Môn nào có kỳ thi đang mở thì hiện ở màn chọn môn của học sinh; không cần sửa mã.

**Kỳ thi cũ** (chưa có môn, khối) vẫn chạy: app lấy khối từ cột *Lớp được thi*, môn hiện là "Chung". Cô có thể điền môn, khối bằng nút *Sửa lớp, giờ* ở mục *4. Kỳ thi*.

## Chấm tự động bằng từ khóa (câu trả lời ngắn, tự luận)

Ngân hàng có thêm cột **Từ khóa**. Mỗi **dòng** là một **tiêu chí**; điểm câu chia đều cho các tiêu chí (câu trả lời ngắn thường một dòng, tự luận ba dòng). Trong một dòng:

- dấu `;` ngăn các nhóm, bài làm phải có đủ mọi nhóm;
- dấu `|` ngăn các cách viết, khớp một cách là đủ;
- `2:a|b|c` nghĩa là cần ít nhất 2 ý khác nhau trong nhóm.

App bỏ dấu, không phân biệt hoa thường, khớp nguyên từ, và **bỏ các đoạn từ 7 từ trở lên chép nguyên từ đề**. Câu **chưa có từ khóa**: trả lời ngắn so khớp với *Đáp án*; tự luận để cô chấm (cột *TL (GV chấm)* trong trang KetQua). Từ khóa không bao giờ được gửi cho học sinh.

## Học sinh xem câu đúng, câu sai và đáp án

Mỗi kỳ thi có hai công tắc ở mục *4. Kỳ thi*: **Cho xem đúng/sai** (bật sẵn khi tạo kỳ thi mới) và **Cho xem đáp án**. Sau khi nộp, em thấy từng câu đúng, sai, một phần; khi bật đáp án thì thấy thêm phương án đúng và đáp án gợi ý. Em mở lại được bằng nút *Xem kết quả* ở danh sách bài thi. Cả hai chỉ hoạt động khi kỳ thi đang cho xem điểm.

Khi tạo kỳ thi, ô **Đúng/Sai chấm tuyến tính** cho mỗi ý đúng được điểm câu ÷ 4. Nếu không chọn, app chấm Đúng/Sai theo bậc thang CV 7991 như trước.

## Cập nhật máy chủ

Dán lại toàn bộ `apps-script/Code.gs` (giữ nguyên mật khẩu và Client ID cô đã đặt), rồi **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản mới**. Các trang tính cũ giữ nguyên dữ liệu; app tự thêm cột *Từ khóa* (NganHang) và các cột *Môn, Khối, Xem đúng/sai, Xem đáp án, Chấm Đ/S* (KyThi).

---

# App thi online – Hướng dẫn cài đặt và sử dụng

App gồm hai trang:

- **Trang học sinh** (`index.html`): em đăng nhập bằng tài khoản Google (email). Lần đầu, em nhập **mã học sinh**; app gắn email với mã và tự lấy họ tên, lớp từ danh sách cô đã tải lên. Em chọn bài thi đang mở cho lớp mình rồi làm bài. Trên đầu trang có đồng hồ đếm ngược. Hết giờ thì bài tự nộp.
- **Trang giáo viên** (`giao-vien.html`): cô tải ngân hàng đề lên, app tách thành nhiều đề tương đương, cô mở hoặc đóng kỳ thi và xem kết quả.

Mọi dữ liệu (danh sách học sinh, ngân hàng đề, các đề, bài làm, điểm) nằm trong **một Google Sheet của cô**. Cách lưu này giống các app ôn tập trước.

---

## Bước 1. Tạo Google Sheet và máy chủ (khoảng 10 phút)

1. Vào <https://sheets.new> để tạo một Google Sheet mới, đặt tên, ví dụ *Thi online – THCS …*.
2. Trên thanh menu chọn **Tiện ích mở rộng → Apps Script**.
3. Xoá hết chữ có sẵn, rồi dán toàn bộ nội dung tệp `apps-script/Code.gs` vào.
4. Sửa dòng `MAT_KHAU_GV: 'doi-mat-khau-nay'` thành mật khẩu riêng của cô (giữ nguyên hai dấu nháy).
5. Bấm **Lưu** (biểu tượng đĩa mềm).
6. Ở ô chọn hàm phía trên, chọn **caiDat** rồi bấm **Chạy**. Google sẽ hỏi quyền: chọn tài khoản của cô, bấm **Nâng cao → Đi tới … (không an toàn)**, rồi bấm **Cho phép**. Màn hình hiện cảnh báo này vì đây là mã do cô tự cài, không phải ứng dụng đã được Google duyệt.
7. Bấm **Triển khai → Tuỳ chọn triển khai mới**, bấm bánh răng và chọn **Ứng dụng web**:
   - *Thực thi với tư cách*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai**
8. Bấm **Triển khai** rồi sao chép **URL ứng dụng web**. Địa chỉ này kết thúc bằng `/exec`.
9. Mở tệp `cau-hinh.js` và dán địa chỉ vừa sao chép vào dòng `SHEET_URL = '…'`. Ở dòng `TEN_TRUONG` cô ghi tên trường.

> Mỗi lần sửa `Code.gs`, cô phải vào **Triển khai → Quản lý các bản triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai** thì thay đổi mới có tác dụng. Địa chỉ `/exec` giữ nguyên.

## Bước 2. Đưa trang lên mạng

Cô làm giống các app ôn tập trước: tạo một kho trên GitHub, tải toàn bộ thư mục `thi-online` lên (trừ thư mục `apps-script`), rồi bật **Settings → Pages**. Địa chỉ có dạng:

- Trang học sinh: `https://<tên-cô>.github.io/<tên-kho>/`
- Trang giáo viên: `https://<tên-cô>.github.io/<tên-kho>/giao-vien.html`

Lúc này app đã dùng được ở **chế độ thử**: học sinh chỉ cần nhập mã học sinh (hoặc ghi họ tên, nếu cô chưa tải danh sách), chưa phải đăng nhập Google. Cô nên thi thử một lần ở chế độ này.

## Bước 3. Bật đăng nhập bằng Google (khoảng 10 phút, chỉ làm một lần)

Muốn học sinh đăng nhập bằng tài khoản Google, cô cần lấy một **Client ID** miễn phí từ Google:

1. Vào <https://console.cloud.google.com>, đăng nhập bằng tài khoản Google của cô, rồi tạo một **dự án mới** (ví dụ *thi-online*).
2. Vào **API và dịch vụ → Màn hình xin phép OAuth** (OAuth consent screen). Chọn **Bên ngoài** (External), điền tên app và email của cô, rồi lưu. Sau đó bấm **Xuất bản ứng dụng** (Publish app) để mọi tài khoản đăng nhập được. App chỉ xin tên và email nên Google không yêu cầu duyệt.
3. Vào **API và dịch vụ → Thông tin xác thực → Tạo thông tin xác thực → Mã ứng dụng khách OAuth** (OAuth client ID):
   - *Loại ứng dụng*: **Ứng dụng web**
   - *Nguồn gốc JavaScript được phép*: `https://<tên-cô>.github.io` (chỉ phần tên miền, không có dấu `/` ở cuối)
4. Sao chép **Client ID** (đuôi `.apps.googleusercontent.com`) và dán vào **hai chỗ**:
   - dòng `GOOGLE_CLIENT_ID` trong `cau-hinh.js` (rồi tải lại tệp này lên GitHub),
   - dòng `GOOGLE_CLIENT_ID` trong `Code.gs` (rồi **triển khai phiên bản mới** như hướng dẫn ở Bước 1).

Từ đây, học sinh phải đăng nhập Google mới vào thi được. Máy chủ tự kiểm tra tài khoản với Google, nên các em không giả mạo được email. Mỗi email chỉ làm được số lần cô cho phép.

---

## Sử dụng hằng ngày

### 1. Tải danh sách học sinh

Ở trang giáo viên, cô chọn **1. Học sinh** rồi kéo tệp Excel danh sách vào. App đọc được:

- bảng có cột **Mã học sinh** và **Họ và tên**, có thể thêm cột **Lớp** và **Email**;
- danh sách toàn trường chia theo trang tính "KHỐI 1", "KHỐI 6"… và theo dòng "LỚP 6G1", như tệp *Danh sách HS toàn trường NH 26-27*. Thử với tệp này, app đọc được 105 em có mã. 1 em chưa có mã (Nguyễn Thảo Nguyên, Khối 3) được báo riêng để cô bổ sung.

Lớp của mỗi em lấy theo dòng "LỚP …" (ví dụ **6G1**). Nếu trang tính không có dòng này thì app ghi lớp là tên khối (ví dụ **Khối 7**). Cô sửa được cột Lớp trong trang tính **HocSinh** nếu muốn tách lớp chi tiết hơn.

Cách học sinh đăng nhập:

1. Em bấm **Đăng nhập bằng Google** và chọn tài khoản email của mình.
2. **Lần đầu**, em nhập **mã học sinh** (ví dụ `G2015072`). App ghi email của em vào trang tính HocSinh, bên cạnh mã đó.
3. Những lần sau, app tự nhận ra em qua email, các em không phải nhập lại mã hay họ tên, lớp.

Mỗi mã chỉ gắn được với một email. Nếu một bạn khác thử dùng mã của em, app sẽ từ chối. Khi em gắn nhầm tài khoản, cô bấm **Bỏ gắn email** ở dòng của em đó. Nếu cô đã có sẵn email của các em, cô ghi vào cột Email trong tệp; các em chỉ cần đăng nhập, không phải nhập mã.

Khi chưa có danh sách, app vẫn chạy: học sinh tự ghi họ tên và lớp.

### 2. Tải ngân hàng đề

Vào trang giáo viên, chọn **2. Ngân hàng đề**, rồi kéo tệp vào. App đọc được các loại tệp sau:

| Loại tệp | Cách ghi |
|---|---|
| **Excel / CSV** (dễ nhất) | Mỗi dòng một câu, gồm các cột: **Dạng, Chủ đề, Mức, Nội dung, A, B, C, D, Đáp án, Điểm, Hướng dẫn chấm**. Xem tệp mẫu `mau/ngan-hang-mau.csv` (239 câu Công nghệ 6). |
| **Word (.docx) / văn bản dán** | Ghi theo mẫu ở ngay bên dưới bảng này. |
| **.json** | Tệp `cn6_ngan_hang_de.json` (30 đề Công nghệ 6) đọc được trực tiếp. App gộp lại và bỏ các câu trùng. |

Cách ghi từng dạng câu theo CV 7991:

- **Dạng** ghi `TN` (nhiều lựa chọn), `DS` (đúng/sai), `TLN` (trả lời ngắn) hoặc `TL` (tự luận). Cũng có thể ghi đầy đủ, ví dụ "Nhiều lựa chọn".
- **Mức** ghi 1 (Biết), 2 (Hiểu) hoặc 3 (Vận dụng).
- **TN**: điền 4 phương án vào cột A–D. Cột Đáp án ghi `A`, `B`, `C` hoặc `D`.
- **DS**: điền 4 ý a), b), c), d) vào cột A–D. Cột Đáp án ghi ví dụ `Đ,S,S,Đ`. Chấm theo CV 7991: đúng 1 ý được 0,1; đúng 2 ý được 0,25; đúng 3 ý được 0,5; đúng cả 4 ý được trọn điểm câu.
- **TLN**: cột Đáp án ghi câu trả lời đúng. Nếu có nhiều cách ghi đúng thì ngăn cách bằng `|`, ví dụ `Móng nhà|Móng`. Máy không phân biệt chữ hoa, chữ thường, dấu cách hay dấu chấm cuối câu. Với đáp án là số, `20` và `20,0` được tính như nhau.
- **TL**: cột Hướng dẫn chấm ghi đáp án và biểu điểm. Học sinh gõ bài vào ô trống, cô chấm sau.

Mẫu văn bản (dùng khi dán từ Word):

```
PHẦN I. Trắc nghiệm nhiều lựa chọn
[Mức 1] [Chủ đề: Bài 1]
Câu 1. Nhà ở là gì?
A. Nơi bán hàng
*B. Nơi để ở, sinh hoạt của gia đình      (dấu * đánh dấu đáp án đúng)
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
Đáp án: 20

PHẦN IV. Tự luận
Câu 1 (1,5 điểm). Kể tên các phương pháp …
Hướng dẫn chấm: …
```

Trước khi lưu, app hiện bảng xem trước và liệt kê các câu thiếu đáp án. Sau khi lưu, cô vẫn sửa được từng câu ngay trong Google Sheet, ở trang tính **NganHang**.

### 3. Tách đề, tạo kỳ thi

Chọn **3. Tách đề, tạo kỳ thi**, rồi điền:

- tên kỳ thi, các lớp được thi (ví dụ `6G1, 6G2`, `Khối 7`, hoặc `6` để chọn cả khối 6), thời gian làm bài, số đề cần tách, số lần mỗi em được làm;
- **cấu trúc mỗi đề**: số câu cần lấy cho từng dạng và từng mức. Bảng có sẵn cấu trúc gợi ý theo CV 7991: 12 câu nhiều lựa chọn, 2 câu đúng/sai, 4 câu trả lời ngắn và 2 câu tự luận, tổng 10 điểm.

App chọn câu ngẫu nhiên. Câu nào ít được dùng thì được ưu tiên, và các chủ đề được rải đều trong từng đề. Nhờ vậy các đề khác nhau nhưng tương đương. Nếu cô chọn trộn, thứ tự câu và thứ tự phương án A–D cũng được đảo. **Mỗi học sinh một đề riêng:** nếu cô đánh dấu ô này, app tách số đề đúng bằng số học sinh của các lớp được thi và giao cố định mỗi em một đề. Ví dụ lớp 6G1 có 15 em thì app tách 15 đề, mã đề 101–115. Mỗi em chỉ được làm một lần, và có tải lại trang hay đổi máy thì em vẫn nhận đúng đề của mình. Ở **Xem đề, đáp án**, cô thấy đề nào giao cho em nào.

Nếu không đánh dấu ô này, app tách đúng số đề cô ghi và giao lần lượt theo thứ tự vào thi, nên hai bạn ngồi cạnh nhau ít khi trùng đề.

### 4. Mở kỳ thi

Ở mục **4. Kỳ thi**, cô bấm **Mở cho học sinh** khi đến giờ thi và **Đóng kỳ thi** khi xong. Bấm **Xem đề, đáp án** để xem hoặc in từng mã đề kèm đáp án.

### 5. Kết quả và chấm tự luận

- Máy chấm ngay phần nhiều lựa chọn, đúng/sai và trả lời ngắn.
- Bài tự luận của học sinh nằm ở cột **Bài tự luận** trong trang tính **KetQua**. Cô nhập điểm vào cột **TL (GV chấm)**, cột **Tổng** tự cộng.
- Cột **Số lần rời trang** đếm số lần em chuyển sang ứng dụng hoặc thẻ khác trong lúc làm bài, để cô tham khảo.
- Nút **Cho làm lại** xoá bài của một em để em làm lại, ví dụ khi máy hỏng giữa giờ.
- Nút **Tải về Excel** tải bảng điểm về máy.

## Một số điều cần biết

- **Đồng hồ** tính theo giờ của máy chủ. Nếu học sinh tải lại trang hoặc mở lại máy, em vẫn vào lại đúng đề cũ, các câu đã làm vẫn còn, và thời gian vẫn tiếp tục chạy. Bài nộp sau khi hết giờ quá 2 phút bị ghi là **Nộp muộn**.
- **Đáp án không gửi xuống máy học sinh.** Máy chủ chỉ gửi câu hỏi, còn việc chấm làm trên máy chủ.
- **Số em thi cùng lúc:** Google Apps Script xử lý tốt khoảng 30 yêu cầu cùng một lúc. Một lớp 40–45 em vào thi gần như cùng lúc vẫn ổn: nếu em nào gặp thông báo lỗi kết nối, em bấm thử lại. Nếu nhiều lớp thi cùng giờ, cô nên cho các lớp bắt đầu lệch nhau vài phút.
- **Ngân hàng đủ lớn:** muốn mỗi em một đề riêng mà các đề ít trùng câu, ngân hàng cần nhiều câu. Ví dụ với 239 câu Công nghệ 6, 15 đề cho lớp 6G1 không trùng nhau hoàn toàn đề nào. Khi tách cho cả trường (105 đề), các đề vẫn khác nhau, nhưng sẽ dùng lại nhiều câu.
- **Nhiều môn:** mỗi môn hoặc mỗi khối là một **bộ ngân hàng** riêng (đặt tên khi lưu), dùng chung một Sheet. Thầy cô khác muốn dùng riêng thì làm lại từ Bước 1 với Sheet của mình.
- Câu hỏi hiện có chữ, chưa có hình ảnh hay công thức.
