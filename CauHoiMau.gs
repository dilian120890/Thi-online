/**
 * Câu hỏi mẫu (20 câu/khối) để chạy thử. Giáo viên nên rà soát, rồi sửa hoặc
 * bổ sung trực tiếp ở trang CauHoi. Định dạng: [chủ đề, câu hỏi, ĐÚNG, sai, sai, sai]
 */
function cauHoiMau_() {
  const NH = {
    '6': [
      ['Nhà ở', 'Vai trò chính của nhà ở đối với con người là gì?', 'Bảo vệ con người trước tác động xấu của thiên nhiên, xã hội và phục vụ sinh hoạt', 'Chỉ để cất giữ đồ đạc', 'Chỉ để trang trí đường phố', 'Chỉ để kinh doanh, buôn bán'],
      ['Nhà ở', 'Phần nào của ngôi nhà nằm dưới cùng, đỡ toàn bộ ngôi nhà?', 'Móng nhà', 'Mái nhà', 'Sàn gác', 'Tường nhà'],
      ['Nhà ở', 'Kiểu nhà nào phù hợp với vùng thường xuyên ngập nước?', 'Nhà sàn, nhà nổi', 'Nhà ba gian', 'Nhà liền kề', 'Nhà biệt thự trệt'],
      ['Xây dựng nhà ở', 'Vật liệu nào sau đây có sẵn trong tự nhiên?', 'Cát, đá, gỗ', 'Xi măng', 'Thép', 'Kính'],
      ['Xây dựng nhà ở', 'Trình tự chính khi xây dựng một ngôi nhà là gì?', 'Thiết kế, thi công thô, hoàn thiện', 'Thi công thô, thiết kế, hoàn thiện', 'Hoàn thiện, thiết kế, thi công thô', 'Thiết kế, hoàn thiện, thi công thô'],
      ['Năng lượng', 'Việc làm nào giúp tiết kiệm điện?', 'Tắt đèn, quạt khi ra khỏi phòng', 'Mở cửa tủ lạnh thật lâu', 'Bật điều hòa khi mở toang cửa', 'Để ti vi chạy khi không ai xem'],
      ['Ngôi nhà thông minh', 'Đặc điểm nào là của ngôi nhà thông minh?', 'Tiện ích, an toàn, tiết kiệm năng lượng', 'Phải có thật nhiều tầng', 'Không sử dụng điện', 'Chỉ xây bằng gỗ'],
      ['Thực phẩm', 'Thực phẩm nào giàu chất đạm?', 'Thịt, cá, trứng', 'Rau muống, cải xanh', 'Mỡ lợn, dầu ăn', 'Đường, bánh kẹo'],
      ['Thực phẩm', 'Chất dinh dưỡng nào là nguồn cung cấp năng lượng chủ yếu cho cơ thể?', 'Chất đường, bột', 'Vitamin', 'Chất khoáng', 'Nước'],
      ['Thực phẩm', 'Vitamin A có vai trò nổi bật nào?', 'Giúp mắt sáng', 'Cầm máu vết thương là chính', 'Cung cấp nhiều năng lượng', 'Thay thế nước uống'],
      ['Bảo quản và chế biến', 'Phương pháp nào là bảo quản thực phẩm ở nhiệt độ thấp?', 'Ướp lạnh, đông lạnh', 'Phơi nắng', 'Sấy khô', 'Hun khói'],
      ['Bảo quản và chế biến', 'Món nào được chế biến KHÔNG sử dụng nhiệt?', 'Trộn hỗn hợp (nộm)', 'Luộc rau', 'Rán cá', 'Nướng thịt'],
      ['Bảo quản và chế biến', 'Làm chín thực phẩm bằng hơi nước gọi là gì?', 'Hấp', 'Kho', 'Rang', 'Nướng'],
      ['Trang phục', 'Vai trò của trang phục là gì?', 'Che chở, bảo vệ cơ thể và làm đẹp cho con người', 'Chỉ để phân biệt giàu nghèo', 'Thay thế thức ăn', 'Chỉ dùng trong ngày lễ'],
      ['Trang phục', 'Vải sợi bông thuộc loại vải nào?', 'Vải sợi thiên nhiên', 'Vải sợi tổng hợp', 'Vải sợi nhân tạo', 'Vải không dệt từ nhựa'],
      ['Trang phục', 'Người muốn tạo cảm giác cao, gầy hơn nên chọn trang phục nào?', 'Màu tối, kẻ sọc dọc', 'Màu sáng, kẻ sọc ngang', 'Hoa to, vải dày xốp', 'Rộng thùng thình, nhiều bèo nhún'],
      ['Thời trang', 'Phong cách thời trang nào đơn giản, thoải mái, thường mặc hằng ngày?', 'Phong cách thể thao', 'Phong cách dạ hội', 'Phong cách cổ điển cung đình', 'Phong cách cưới'],
      ['Đồ dùng điện', 'Thông số "220 V - 60 W" trên bóng đèn cho biết điều gì?', 'Điện áp định mức 220 V, công suất định mức 60 W', 'Dòng điện 220 A, điện trở 60 Ω', 'Công suất 220 W, điện áp 60 V', 'Khối lượng và kích thước bóng'],
      ['Đồ dùng điện', 'Bộ phận phát sáng của bóng đèn sợi đốt là gì?', 'Sợi đốt', 'Đuôi đèn', 'Bóng thủy tinh', 'Dây nguồn'],
      ['Đồ dùng điện', 'Việc nào an toàn khi dùng đồ điện?', 'Lau khô tay trước khi cắm, rút phích điện', 'Dùng dây điện bị hở vỏ', 'Chạm tay ướt vào ổ cắm', 'Sửa đồ điện khi đang cắm điện']
    ],
    '7': [
      ['Trồng trọt', 'Vai trò nào sau đây là của trồng trọt?', 'Cung cấp lương thực, thực phẩm và nguyên liệu cho công nghiệp', 'Khai thác dầu mỏ', 'Sản xuất máy móc', 'Cung cấp than đá'],
      ['Trồng trọt', 'Cây nào là cây lương thực?', 'Lúa', 'Cà phê', 'Hoa hồng', 'Cao su'],
      ['Làm đất, bón phân', 'Mục đích chính của làm đất trồng cây là gì?', 'Làm đất tơi xốp, diệt cỏ dại, tạo điều kiện cho cây phát triển', 'Làm đất cứng lại', 'Giữ nguyên mầm sâu bệnh', 'Làm mất hết chất dinh dưỡng'],
      ['Làm đất, bón phân', 'Bón lót được thực hiện khi nào?', 'Trước khi gieo trồng', 'Khi cây đang ra hoa', 'Sau khi thu hoạch quả đợt cuối', 'Khi cây đã già cỗi'],
      ['Chăm sóc cây trồng', 'Công việc nào thuộc chăm sóc cây trồng?', 'Tỉa, dặm cây; làm cỏ, vun xới', 'Cày đất trước vụ', 'Chế biến nông sản', 'Chọn nơi bán sản phẩm'],
      ['Phòng trừ sâu bệnh', 'Biện pháp dùng ong mắt đỏ diệt sâu hại là biện pháp gì?', 'Sinh học', 'Hóa học', 'Thủ công', 'Canh tác'],
      ['Thu hoạch', 'Cây lúa thường được thu hoạch bằng phương pháp nào?', 'Cắt', 'Đào', 'Nhổ', 'Bẻ cành'],
      ['Nhân giống', 'Phương pháp nào là nhân giống vô tính?', 'Giâm cành', 'Gieo hạt lúa', 'Gieo hạt ngô', 'Gieo hạt đậu'],
      ['Lâm nghiệp', 'Vai trò của rừng đối với môi trường là gì?', 'Điều hòa không khí, chống xói mòn, hạn chế lũ lụt', 'Làm tăng khí thải', 'Làm đất bạc màu', 'Gây ô nhiễm nguồn nước'],
      ['Lâm nghiệp', 'Rừng được trồng để chắn gió, chắn cát ven biển là loại rừng nào?', 'Rừng phòng hộ', 'Rừng sản xuất', 'Rừng đặc dụng', 'Rừng lấy nguyên liệu giấy'],
      ['Lâm nghiệp', 'Hành động nào góp phần bảo vệ rừng?', 'Phòng cháy, ngăn chặn chặt phá rừng trái phép', 'Đốt rừng làm nương', 'Săn bắt động vật rừng', 'Khai thác gỗ bừa bãi'],
      ['Chăn nuôi', 'Sản phẩm nào là của ngành chăn nuôi?', 'Thịt, trứng, sữa', 'Gạo, ngô', 'Gỗ, nhựa thông', 'Muối, cát'],
      ['Chăn nuôi', 'Giống vật nuôi nào sau đây là giống bản địa của Việt Nam?', 'Lợn Móng Cái', 'Bò Hà Lan', 'Lợn Landrace', 'Lợn Yorkshire'],
      ['Chăn nuôi', 'Phương thức chăn nuôi để vật nuôi tự do kiếm ăn gọi là gì?', 'Chăn thả tự do', 'Nuôi nhốt công nghiệp', 'Nuôi chuồng kín', 'Nuôi lồng'],
      ['Chăn nuôi', 'Biện pháp nào giúp phòng bệnh cho vật nuôi?', 'Tiêm phòng vaccine đầy đủ, vệ sinh chuồng trại', 'Cho ăn thức ăn ôi thiu', 'Để chuồng ẩm thấp', 'Nhốt chung con ốm với con khỏe'],
      ['Chăn nuôi', 'Gà con mới nở cần được chú ý điều gì nhất?', 'Sưởi ấm, giữ đủ nhiệt độ', 'Cho phơi nắng gắt cả ngày', 'Cho ăn thức ăn của gà đẻ', 'Thả ra ngoài trời mưa'],
      ['Thủy sản', 'Loài nào là thủy sản xuất khẩu chủ lực của Việt Nam?', 'Tôm, cá tra', 'Cá cảnh nhỏ', 'Ốc sên', 'Ếch cây'],
      ['Thủy sản', 'Nhiệt độ, độ trong thuộc nhóm tính chất nào của nước nuôi?', 'Tính chất vật lí', 'Tính chất hóa học', 'Tính chất sinh học', 'Tính chất kinh tế'],
      ['Thủy sản', 'Nên cho cá ăn vào thời điểm nào là phù hợp?', 'Buổi sáng sớm và chiều mát', 'Giữa trưa nắng gắt', 'Nửa đêm', 'Khi đang mưa bão'],
      ['Thủy sản', 'Việc nào gây hại cho nguồn lợi thủy sản?', 'Đánh bắt bằng điện, chất nổ', 'Thả cá giống ra sông, hồ', 'Xử lí nước thải trước khi xả', 'Cấm đánh bắt mùa sinh sản']
    ],
    '8': [
      ['Vẽ kĩ thuật', 'Khổ giấy A4 có kích thước bao nhiêu (mm)?', '297 x 210', '420 x 297', '594 x 420', '210 x 148'],
      ['Vẽ kĩ thuật', 'Nét liền đậm trong bản vẽ kĩ thuật dùng để vẽ gì?', 'Cạnh thấy, đường bao thấy', 'Cạnh khuất', 'Đường tâm', 'Đường kích thước'],
      ['Vẽ kĩ thuật', 'Nét đứt mảnh dùng để vẽ gì?', 'Cạnh khuất, đường bao khuất', 'Cạnh thấy', 'Đường trục đối xứng', 'Đường gióng'],
      ['Hình chiếu', 'Hình chiếu đứng thu được khi nhìn vật thể theo hướng nào?', 'Từ trước tới', 'Từ trên xuống', 'Từ trái sang', 'Từ dưới lên'],
      ['Hình chiếu', 'Hình chiếu đứng của hình trụ đặt đáy song song mặt phẳng chiếu bằng là hình gì?', 'Hình chữ nhật', 'Hình tròn', 'Hình tam giác', 'Hình thang'],
      ['Bản vẽ', 'Bản vẽ chi tiết dùng để làm gì?', 'Chế tạo và kiểm tra chi tiết máy', 'Thiết kế quần áo', 'Chỉ đường đi', 'Tính tiền điện'],
      ['Bản vẽ', 'Trên bản vẽ nhà, hình biểu diễn nào thể hiện vị trí, kích thước tường, cửa, đồ đạc theo mặt cắt ngang?', 'Mặt bằng', 'Mặt đứng', 'Khung tên', 'Bảng kê'],
      ['Cơ khí', 'Kim loại nào là kim loại màu?', 'Đồng', 'Gang', 'Thép carbon', 'Thép hợp kim'],
      ['Cơ khí', 'Dụng cụ nào dùng để đo kích thước với độ chính xác cao?', 'Thước cặp', 'Búa', 'Cưa tay', 'Đục'],
      ['Cơ khí', 'Dụng cụ nào dùng để cắt kim loại?', 'Cưa tay', 'Thước lá', 'Ê tô', 'Mỏ lết'],
      ['Truyền chuyển động', 'Bộ truyền động nào là truyền động ăn khớp?', 'Truyền động bánh răng', 'Truyền động đai', 'Truyền động bằng ma sát giữa hai bánh trơn', 'Truyền động bằng dòng khí'],
      ['Truyền chuyển động', 'Cơ cấu tay quay - con trượt biến chuyển động quay thành chuyển động nào?', 'Tịnh tiến', 'Lắc', 'Quay tròn đều', 'Xoắn ốc'],
      ['An toàn điện', 'Việc đầu tiên khi cứu người bị điện giật là gì?', 'Ngắt nguồn điện hoặc tách nạn nhân khỏi nguồn điện an toàn', 'Dùng tay không kéo nạn nhân', 'Đổ nước lên người nạn nhân', 'Chờ nạn nhân tự thoát'],
      ['An toàn điện', 'Vật nào cách điện tốt?', 'Thanh gỗ khô', 'Thanh sắt', 'Dây đồng', 'Thanh nhôm'],
      ['Kĩ thuật điện', 'Thiết bị nào dùng để đóng, cắt và bảo vệ mạch điện khi quá tải, ngắn mạch?', 'Aptomat', 'Ổ cắm', 'Bóng đèn', 'Phích cắm'],
      ['Kĩ thuật điện', 'Cấu trúc chung của mạch điện gồm những gì?', 'Nguồn điện; truyền dẫn, đóng cắt, bảo vệ; tải tiêu thụ', 'Chỉ có nguồn điện', 'Chỉ có dây dẫn và công tắc', 'Chỉ có tải tiêu thụ'],
      ['Kĩ thuật điện', 'Trong mạch điều khiển tự động, bộ phận nào tiếp nhận tín hiệu từ môi trường?', 'Cảm biến', 'Tải', 'Dây dẫn', 'Vỏ hộp'],
      ['Thiết kế kĩ thuật', 'Bước đầu tiên của thiết kế kĩ thuật thường là gì?', 'Xác định vấn đề, nhu cầu cần giải quyết', 'Sản xuất hàng loạt', 'Bán sản phẩm', 'Đóng gói'],
      ['Thiết kế kĩ thuật', 'Chế tạo mẫu thử nhằm mục đích gì?', 'Thử nghiệm, đánh giá và điều chỉnh giải pháp thiết kế', 'Bỏ qua việc kiểm tra', 'Tăng giá bán', 'Thay cho việc tìm hiểu vấn đề'],
      ['Nghề nghiệp', 'Công việc nào gắn với ngành cơ khí?', 'Thợ hàn, thợ tiện', 'Thợ may', 'Đầu bếp', 'Thủ thư']
    ]
  };

  const rows = [];
  Object.keys(NH).forEach(khoi => {
    NH[khoi].forEach((q, i) => {
      const viTri = (i * 3 + 1) % 4; // rải đáp án đúng đều A-D
      const pa = q.slice(3);
      pa.splice(viTri, 0, q[2]);
      rows.push([khoi, q[0], q[1], pa[0], pa[1], pa[2], pa[3], 'ABCD'[viTri]]);
    });
  });
  return rows;
}
