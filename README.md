# Dino Xuyên Việt

Game khủng long chạy vô tận qua các địa danh Việt Nam. [Chơi bản mới nhất](https://dino-xuyen-viet-game-2026.dol-aca-7030.chatgpt.site).

**Phiên bản hiện tại: V47**

## Cập nhật

### V47 · 04/12/2026

- Sửa đoạn chơi lại giống nhau: bốn cấu hình mở đầu luân phiên, khác vật cản và thứ tự hai nhịp sau; không lặp cấu hình ở lượt kế tiếp.
- Đưa vật cản dưới đất, vật thể bay thấp và thiên thạch vào ba nhịp đầu trước boss, mỗi nhịp một nguy cơ và có khoảng nghỉ để né.
- Đổi thứ tự hai minh họa Hà Nội giữa các lượt để màn đầu có khác biệt ngay, vẫn giữ địa danh đúng tỉnh.

### V46 · 04/12/2026

- Tạo ma trận lộ trình theo từng lượt: đảo thứ tự vùng nóng, hang và đầm lầy; thay đổi vị trí trong từng đoạn thành phố.
- Mỗi vòng có đủ ba loại cảnh, tránh lặp cùng loại ở ranh giới và không lặp lại thứ tự của lượt chơi ngay trước đó.
- Giữ ba nhịp thử thách đầu dễ đọc; độ khó vật cản và cổng tiếp tục tăng theo điểm và số khu vực đã qua.

### V45 · 03/12/2026

- Thêm câu chết ngẫu nhiên theo địa danh hiện tại, ví dụ “Ngủm tại Hà Nội”.
- Thêm câu “Hưởng dương [điểm] tuổi”, lấy đúng điểm đạt được ở lượt chơi.

### V44 · 03/12/2026

- Đổi câu luân phiên ở màn chờ thành “Chờ điểm về, vi vu thôi”; giữ hiệu ứng text reveal hiện tại.

### V43 · 03/12/2026

- Thêm câu chết ngẫu nhiên: “Đăng xuất khỏi server”, “Trùng sinh tôi dean cuồn chạy”, “Chạy đi hẹo chi”.
- Luân phiên tên riêng cho hang, đầm lầy và vùng nóng ở mỗi lượt gặp lại; chỉnh câu thoại vào/ra khu vực cho phù hợp.

### V42 · 03/12/2026

- Đổi năm mốc biến hình theo điểm thành 500 → 2.000 → 6.000 → 12.000 → 40.000 theo mức đã chốt.
- Giữ điểm thưởng từ vật phẩm và trình tự biến hình từng dạng.

### V41 · 03/12/2026

- Giãn mốc biến hình theo điểm: 220 → 620 → 1.400 → 2.800 → 5.200; khoảng điểm cần đạt tăng dần qua mỗi dạng.
- Điểm từ vàng ×2, sét ×3 và kim cương ×4 vẫn tính vào tiến trình; bỏ điều kiện ẩn nhặt 10 vật phẩm ở dạng cuối.
- Chuyển từng dạng theo thứ tự để tránh bỏ qua hiệu ứng biến hình khi điểm tăng nhanh.

### V40 · 03/12/2026

- Giãn nhịp giữa hai cú đớp của Boss Song Đầu thêm 0,45 giây; cảnh báo riêng cú thứ hai kéo dài 1,05 giây.
- Thêm vật thể bay thẳng, lượn lên xuống và khóa hướng theo nhân vật trước khi lao tới.
- Tăng dần tốc độ, tần suất; mức khó cao phối hợp tối đa ba mối nguy trong một nhịp.

### V39 · 03/12/2026

- Lần đầu gặp boss, cú đớp đầu nhắm phía trên để hướng dẫn né.
- Những lần sau Boss 1 chọn ngẫu nhiên đớp trên hoặc dưới; Boss Song Đầu đảo ngẫu nhiên thứ tự hai đầu.
- Đồng bộ hoạt ảnh, vòng cảnh báo và vùng trúng đòn theo hướng đớp; lưu trạng thái hướng dẫn trên thiết bị.

### V38 · 03/12/2026

- Vật phẩm co nhỏ ngay khi nhặt, bay về điểm với kích thước cố định rồi tan ở cuối đường bay.
- Bỏ hào quang và sao lấp lánh khi ăn vật phẩm; giữ hiệu ứng khi nâng cấp và cất cánh.

### V37 · 03/12/2026

- Thêm hiệu ứng vàng, sét và kim cương bay cong về cụm điểm góc phải trên khi nhặt; vật phẩm thu nhỏ dần và điểm nảy nhẹ khi nhận.

### V36 · 03/12/2026

- Thêm hiệu ứng text reveal cho thông báo trong game: câu cũ trượt lên và biến mất khi câu mới trồi lên; tốc độ hiện có thể chỉnh bằng `--caption-reveal-ms`.

### V35 · 03/12/2026

- Thêm hai cụm chữ luân phiên dưới đường đất ở màn chờ: hướng dẫn chơi và “Chơi game, chờ chấm bài”. Mỗi cụm trượt lên, hiện rõ rồi nhường chỗ cho cụm kế tiếp.

### V34 · 03/12/2026

- Giảm 20% kích thước khủng long chạy ở màn chờ trước khi vào game; giữ chân nhân vật ở cùng đường đất.

### V33 · 02/12/2026

- Thêm mắt theo dõi khủng long con cho Boss 1 và cả hai đầu Boss Song Đầu; hướng nhìn chuyển mượt khi nhân vật bay lên hoặc hạ xuống.
- Đổi vật phẩm điểm: vàng ×2, sét ×3, kim cương ×4 trong 3 giây; tỉ lệ xuất hiện lần lượt 70% / 25% / 5%.
- Hoàn thiện Boss Song Đầu táp lần lượt; chỉnh chuyển động, khoảng cách và phần thân xuất hiện của boss.
- Thêm vật cản bay ở ba độ cao và thiên thạch rơi chéo hoặc thẳng; điều chỉnh nhịp độ khó.
- Thay nhà nền bằng địa danh Việt Nam; mở rộng vùng chạm mobile ra toàn màn hình, trừ nút âm thanh.

## Chạy từ source

Mở `dist/index.html` bằng máy chủ tĩnh để chơi. Toàn bộ asset cần thiết nằm trong `dist/`.

Các bản tiếp theo sẽ được ghi ở đầu mục **Cập nhật**; lịch sử cũ giữ bên dưới.
