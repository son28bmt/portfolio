import { Link } from 'react-router-dom';
import contactPrivacy from '../../../shared/contact-privacy.json';

const supportEmail = 'Quangsonnguyen2807@gmail.com';

export default function Privacy() {
  return <div className="site-page mx-auto max-w-4xl">
    <article className="prose prose-invert max-w-none site-card glass rounded-xl">
      <h1 className="site-title">Chính sách bảo vệ dữ liệu cá nhân</h1>
      <p>Phiên bản <time dateTime={contactPrivacy.version}>14/12/2026</time></p>
      <p>Nguyễn Quang Sơn vận hành nguyenquangson.id.vn. Bạn có thể liên hệ qua email <a href={`mailto:${supportEmail}`}>{supportEmail}</a> hoặc <Link to="/lien-he">trang Liên hệ</Link>.</p>

      <h2>Dữ liệu và mục đích sử dụng</h2>
      <ul>
        <li><strong>Tài khoản:</strong> tên, tên đăng nhập, email và thông tin hồ sơ để quản lý tài khoản, xác thực và hỗ trợ. Nếu đăng nhập bằng Google, website nhận thông tin tài khoản theo luồng đăng nhập Google.</li>
        <li><strong>Liên hệ và hỗ trợ:</strong> tên, email, nội dung và thông tin bạn gửi để tiếp nhận, phản hồi và theo dõi yêu cầu. Với form liên hệ, website lưu nội dung, phiên bản và thời điểm đồng ý cùng tin nhắn.</li>
        <li><strong>Mua hàng, nạp quỹ và ủng hộ:</strong> email nhận hàng, thông tin đơn, mã và trạng thái giao dịch để xử lý, giao hàng, đối soát và hỗ trợ. Một số dịch vụ cần đường dẫn, số điện thoại hoặc thông tin tài khoản đích để thực hiện yêu cầu.</li>
        <li><strong>Trợ lý AI và Playground:</strong> văn bản, ảnh hoặc tệp bạn chọn gửi được xử lý để trả kết quả. Nội dung có thể được chuyển đến nhà cung cấp AI theo cấu hình của tính năng. Hãy loại bỏ dữ liệu cá nhân, thông tin ngân hàng và nội dung mật trước khi gửi.</li>
        <li><strong>Vận hành:</strong> máy chủ có thể xử lý địa chỉ IP và dữ liệu kỹ thuật của yêu cầu để chẩn đoán lỗi, chống spam và hạn chế lạm dụng.</li>
      </ul>
      <p>Ngoài thông tin cơ bản như tên và email, nội dung tự do và dữ liệu giao dịch có thể chứa thông tin nhạy cảm, chẳng hạn thông tin tài khoản ngân hàng. Chỉ cung cấp thông tin cần cho tính năng bạn sử dụng.</p>

      <h2>Nhà cung cấp tham gia xử lý</h2>
      <p>Tùy tính năng, dữ liệu cần thiết có thể được xử lý bởi Google khi đăng nhập, Cloudflare Turnstile để chống bot, SePay và ngân hàng để đối soát thanh toán, dịch vụ email để giao hàng, nhà cung cấp sản phẩm hoặc dịch vụ để thực hiện đơn, nhà cung cấp AI để tạo phản hồi, và Telegram khi thông báo vận hành được bật. Website cũng sử dụng dịch vụ lưu trữ nội dung và hạ tầng. Một số dịch vụ có thể xử lý dữ liệu ở ngoài Việt Nam, tùy nhà cung cấp và cấu hình.</p>

      <h2>Lưu trữ dữ liệu</h2>
      <p>Hồ sơ tài khoản phục vụ thời gian sử dụng tài khoản. Tin nhắn hỗ trợ được lưu để xử lý yêu cầu. Đơn hàng và giao dịch được lưu để giao hàng, đối soát, xử lý tranh chấp và đáp ứng nghĩa vụ lưu trữ nếu áp dụng. Thời gian lưu cụ thể phụ thuộc vào loại dữ liệu và nghĩa vụ liên quan. Bạn có thể hỏi về thời gian lưu của hồ sơ cụ thể qua kênh liên hệ trên.</p>
      <p>Trình duyệt lưu thông tin phiên đăng nhập, mã phiên hỗ trợ và lịch sử trợ lý AI tùy tính năng. Bạn có thể đăng xuất, xóa lịch sử trong cửa sổ AI hoặc xóa dữ liệu của website từ cài đặt trình duyệt. Việc xóa tại trình duyệt chỉ tác động đến bản lưu trên thiết bị đó.</p>

      <h2 id="ung-dung">Ứng dụng Portfolio</h2>
      <p>Ứng dụng Portfolio tải bài viết, dự án và hình ảnh từ các dịch vụ nội dung. Máy chủ nhận dữ liệu kỹ thuật cần để trả nội dung, như địa chỉ IP của yêu cầu. Khi mở một liên kết ngoài, trang đích có chính sách riêng.</p>

      <h2>Quyền và yêu cầu về dữ liệu</h2>
      <p>Bạn có thể yêu cầu được biết, xem, nhận bản sao, chỉnh sửa, xóa, hạn chế hoặc phản đối xử lý dữ liệu, rút lại sự đồng ý và khiếu nại theo Luật số 91/2025/QH15. Gửi email với tiêu đề “Yêu cầu về dữ liệu cá nhân”, mô tả yêu cầu và cung cấp thông tin đủ để xác định tài khoản hoặc hồ sơ. Website có thể xác minh danh tính trước khi cung cấp hoặc thay đổi dữ liệu.</p>
      <p>Việc tiếp nhận, hướng dẫn và xử lý yêu cầu áp dụng thời hạn tại Điều 5 Nghị định 356/2025/NĐ-CP, gồm phản hồi và hướng dẫn trong 2 ngày làm việc. Các yêu cầu thực hiện quyền được xử lý theo thời hạn tương ứng và trường hợp ngoại lệ do pháp luật quy định.</p>
    </article>
  </div>;
}
