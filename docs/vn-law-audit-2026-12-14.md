# Rà soát dự án nguyenquangson.id.vn ngày 14/12/2026

🤖 Báo cáo do AI tạo từ mã nguồn, chỉ để tham khảo, không phải ý kiến pháp lý. Phần lớn mục 🔴 là chỉnh sửa nhỏ trong code, làm được trong vài giờ, không cần quá lo. Việc gì quan trọng thì hỏi lại người làm luật.

## Phạm vi và phân loại

Cửa hàng bán hàng số trực tiếp, mức 2 theo `vn-law-check`. Có tài khoản web, thanh toán QR và quỹ nội bộ, liên hệ, chat hỗ trợ và AI. Kiểm tra app Expo trong workspace riêng ở phần ứng dụng. Quét `scan.sh` và đối chiếu mã nguồn theo luồng chạy. Tín hiệu SDK `amplitude` trong tài liệu FFmpeg là trùng từ khóa. Chưa thấy mã tích hợp Google Analytics hoặc pixel trên web đã xem. Căn cứ phân loại cửa hàng là khoản 2 và 3 Điều 3 Luật 122/2025/QH15, hiệu lực 01/07/2026. [Bộ Công Thương về Luật 122/2025/QH15 và Nghị định 248/2026/NĐ-CP](https://moit.gov.vn/tin-tuc/bo-cong-thuong-pho-bien-luat-thuong-mai-dien-tu-va-nghi-dinh-so-248-2026-nd-cp.html)

## Phát hiện và thay đổi

| Mức | Hạng mục | Bằng chứng và kết quả | Căn cứ |
| --- | --- | --- | --- |
| 🔴 | Chính sách và sự đồng ý của form liên hệ | Chính sách cũ nêu Google Analytics và cam kết không chia sẻ, trong khi mã có các nhà cung cấp thanh toán, xác thực, email và AI. Form gửi thông tin mà thiếu xác nhận riêng. Đã cập nhật `client/src/pages/Privacy.jsx` và thêm xác nhận mặc định bỏ trống tại `client/src/pages/Contact.jsx`. API kiểm tra xác nhận và lưu phiên bản, nội dung, mục đích và thời điểm cùng tin nhắn tại `server/src/routes/contact.routes.js`. | Điều 4, 9 Luật 91/2025/QH15 và Điều 5, 6 NĐ 356/2025/NĐ-CP, hiệu lực 01/01/2026. [Luật 91](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160) · [NĐ 356](https://vanban.chinhphu.vn/?docid=216387&pageid=27160&typegroupid=4) |
| 🔴 | Giao hàng, hoàn tiền và thông tin trước khi đặt | Điều khoản cũ khái quát mọi sản phẩm đều giao qua email và dùng một ngoại lệ hoàn tiền hẹp. Đã mô tả các kênh giao hàng hiện có, cách tra cứu và cách yêu cầu hỗ trợ về hủy, giao lại hoặc hoàn tiền. Bước xác nhận liên kết đến điều khoản và chính sách. | Điều 21, 25 và 37 Luật 19/2023/QH15, hiệu lực 01/07/2024. Điều 13, 14 NĐ 248/2026/NĐ-CP, hiệu lực 01/07/2026. [Luật 19](https://vanban.chinhphu.vn/?docid=208363&pageid=27160) · [NĐ 248](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-248-2026-nd-cp-469983.htm) |
| 🟢 | Xem lại đơn trước thanh toán | `client/src/pages/StorefrontCheckout.jsx` có bước xem lại tổng tiền, sửa dữ liệu trước khi thanh toán và thông tin tra cứu sau khi tạo đơn. Dữ liệu đơn được lưu trong `server/src/models/Order.js`. | Điều 37, 38 Luật 19/2023/QH15 và Điều 13 Luật 20/2023/QH15, hiệu lực 01/07/2024. [Luật 19](https://vanban.chinhphu.vn/?docid=208363&pageid=27160) · [Luật 20](https://vanban.chinhphu.vn/?classid=1&docid=208421&orggroupid=1&pageid=27160) |
| 🟢 | Nhận diện chatbot AI | Tab AI đã có nhãn. `FloatingChat.jsx` được bổ sung giải thích ngay cạnh ô nhập về nội dung gửi đến nhà cung cấp và nút xóa lịch sử AI trên thiết bị. Cần xác định bài tự động nào đã công khai và cần nhãn theo tính chất nội dung. | Điều 11 Luật 134/2025/QH15 và Điều 18 NĐ 142/2026/NĐ-CP, hiệu lực 01/05/2026 đối với nghị định. [Luật 134](https://congbao.chinhphu.vn/van-ban/luat-so-134-2025-qh15-468694.htm) · [NĐ 142](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-142-2026-nd-cp-469480.htm) |
| 🟡 | Quyền dữ liệu và các luồng thu khác | Chính sách có địa chỉ tiếp nhận yêu cầu. Đăng ký và thanh toán đã có thông báo hoặc liên kết. Chưa xác minh căn cứ và bằng chứng riêng cho Google đăng nhập, checkout, donate, hỏi đáp và từng tính năng AI. Cần xác định thời hạn lưu, người tiếp nhận và cách xử lý yêu cầu rút đồng ý, hạn chế hoặc xóa. | Điều 4, 9, 10, 14, 19 Luật 91/2025/QH15 và Điều 5, 6 NĐ 356/2025/NĐ-CP. [Luật 91](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160) · [NĐ 356](https://vanban.chinhphu.vn/?docid=216387&pageid=27160&typegroupid=4) |
| 🟡 | Tra cứu và lưu trữ giao dịch | API tra cứu công khai trả thông tin theo mã đơn. Cần xác minh phạm vi dữ liệu nên hiển thị khi tra cứu, cơ chế xác thực để hiện dữ liệu nhận hàng, thời hạn lưu nhật ký và nơi lưu dữ liệu triển khai. | Điều 4, 7 và 19 Luật 91/2025/QH15, Điều 25 Luật 116/2025/QH15 và Điều 19–22 NĐ 333/2026/NĐ-CP, hiệu lực 19/08/2026 đối với nghị định. [Luật 91](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160) · [Luật 116](https://xaydungchinhsach.chinhphu.vn/nhung-noi-dung-moi-trong-luat-an-ninh-mang-so-116-2025-qh15-119260629145615168.htm) · [NĐ 333](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-333-2026-nd-cp-470335.htm) |
| 🟡 | Ứng dụng Portfolio | `portfolioApp/src/api/api.ts` tải bài viết và dự án. Đã thêm liên kết chính sách ở màn Giới thiệu trong workspace. `portfolioApp` thuộc `.gitignore`. Chưa xác minh APK thực tế, SDK được đóng gói và khai báo trên kho ứng dụng. | Điều 4, 9 Luật 91/2025/QH15 và Điều 4–6 NĐ 356/2025/NĐ-CP. [Luật 91](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160) · [NĐ 356](https://vanban.chinhphu.vn/?docid=216387&pageid=27160&typegroupid=4) |
| ⚪ | Quảng cáo và bán hàng trung gian | Chưa thấy mạng quảng cáo, SDK quảng cáo, luồng người bán bên thứ ba hoặc livestream bán hàng trong mã đã xem. Nội dung sản phẩm đang chạy do admin quản lý cần rà riêng nếu dùng tuyên bố tuyệt đối hoặc có tài trợ. | Khoản 11 Điều 8 Luật Quảng cáo được sửa đổi bởi Luật 75/2025/QH15, hiệu lực 01/01/2026. Điều 3, 22–26 Luật 122/2025/QH15. [Luật 75](https://congbao.chinhphu.vn/van-ban/luat-so-75-2025-qh15-45566.htm) · [Bộ Công Thương](https://moit.gov.vn/tin-tuc/bo-cong-thuong-pho-bien-luat-thuong-mai-dien-tu-va-nghi-dinh-so-248-2026-nd-cp.html) |

### Prompt sửa dùng khi rà lại

```text
Kiểm tra client/src/pages/Contact.jsx:195 và server/src/routes/contact.routes.js:45. Dùng ô đồng ý bỏ trống mặc định, nêu mục đích và dẫn đến chính sách. API lưu phiên bản, nội dung đồng ý và thời điểm trong cùng bản ghi tin nhắn. Không sửa chỗ khác.
```

```text
Đối chiếu client/src/pages/Terms.jsx:12 với các phương thức giao của cửa hàng. Mô tả cách xử lý yêu cầu hủy, giao lại và hoàn tiền theo quyền người tiêu dùng. Đặt liên kết chính sách ở bước xác nhận đơn. Không sửa chỗ khác.
```

## Thông tin chủ site cần xác nhận

- 🟡 Tên pháp lý của chủ thể bán hàng, địa chỉ và thông tin công bố đã xác minh, kèm tình trạng thông báo TMĐT và hồ sơ chuyển tiếp nếu có. Căn cứ Điều 11, 14, 41 Luật 122/2025/QH15 và Điều 4, 45, 53 NĐ 248/2026/NĐ-CP. [NĐ 248](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-248-2026-nd-cp-469983.htm)
- 🟡 Vị trí máy chủ, cơ sở dữ liệu, nhà cung cấp AI, email và các dịch vụ đang bật trong production. Dùng dữ liệu này để xác định có phát sinh chuyển dữ liệu xuyên biên giới, đánh giá tác động hoặc chỉ định đầu mối hay không. Căn cứ Điều 20–22, 33, 38 Luật 91/2025/QH15 và Điều 41 NĐ 356/2025/NĐ-CP. [Luật 91](https://vanban.chinhphu.vn/?classid=1&docid=214590&orggroupid=1&pageid=27160) · [NĐ 356](https://vanban.chinhphu.vn/?docid=216387&pageid=27160&typegroupid=4)
- 🟡 Mốc lưu dữ liệu theo từng mục đích và thời gian giao hàng, xử lý khiếu nại, hoàn tiền thực tế theo nhóm sản phẩm. Căn cứ Điều 3, 4 Luật 91/2025/QH15, Điều 31, 37 Luật 19/2023/QH15 và Điều 13, 14 NĐ 248/2026/NĐ-CP. [Luật 19](https://vanban.chinhphu.vn/?docid=208363&pageid=27160) · [NĐ 248](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-248-2026-nd-cp-469983.htm)

## Giới hạn & Khuyến nghị

Rà soát dựa trên mã nguồn và cấu hình trong workspace. Dữ liệu production, nhà cung cấp đang bật, giấy tờ kinh doanh và APK phân phối cần được kiểm chứng riêng. Trước khi chốt chính sách vận hành và thủ tục, xác minh văn bản còn hiệu lực tại Cơ sở dữ liệu quốc gia và tham vấn luật sư Việt Nam. [Cơ sở dữ liệu quốc gia về văn bản pháp luật](https://vbpl.vn/)
