import { Link } from 'react-router-dom';

export default function Terms() {
  return <div className="site-page mx-auto max-w-4xl">
    <article className="prose prose-invert max-w-none site-card glass rounded-xl">
      <h1 className="site-title">Điều khoản mua hàng và sử dụng</h1>
      <p>Phiên bản <time dateTime="2026-12-14">14/12/2026</time></p>
      <p>Cửa hàng số trên nguyenquangson.id.vn do Nguyễn Quang Sơn vận hành. Liên hệ hỗ trợ qua <a href="mailto:Quangsonnguyen2807@gmail.com">Quangsonnguyen2807@gmail.com</a> hoặc <Link to="/lien-he">trang Liên hệ</Link>.</p>

      <h2>Xác nhận đơn và thanh toán</h2>
      <p>Bạn chọn sản phẩm hoặc gói dịch vụ, nhập thông tin nhận hàng, rồi kiểm tra số lượng, thông tin đích và tổng tiền bằng VND ở màn hình xác nhận. Bạn có thể quay lại chỉnh sửa trước khi tạo mã QR hoặc thanh toán bằng quỹ nội bộ. Tạo mã QR là bước lấy thông tin chuyển khoản. Website xác nhận thanh toán sau khi đối soát giao dịch. Thanh toán bằng quỹ sử dụng số dư trong tài khoản.</p>

      <h2>Giao hàng và theo dõi đơn</h2>
      <p>Sản phẩm số được giao theo thông tin trên trang sản phẩm. Mã hoặc thông tin nhận hàng có thể được gửi qua email hoặc hiển thị trong chi tiết đơn. Với dịch vụ thực hiện cho một tài khoản, số điện thoại hoặc đường dẫn, hãy kiểm tra thông tin đích trước khi thanh toán. Thời gian thực hiện tùy sản phẩm và nhà cung cấp.</p>
      <p>Lưu mã đơn để <Link to="/cua-hang/tra-cuu">tra cứu trạng thái</Link>. Các đơn thanh toán bằng quỹ cũng xuất hiện trong <Link to="/tai-khoan?muc=don-hang">lịch sử mua hàng</Link>.</p>

      <h2>Hủy đơn, giao lại và hoàn tiền</h2>
      <p>Nếu cần hủy đơn, đã chuyển khoản nhưng chưa thấy xác nhận, chưa nhận hàng, nhận sai sản phẩm hoặc mã không dùng được, hãy liên hệ hỗ trợ và nêu mã đơn. Cửa hàng sẽ kiểm tra trạng thái thanh toán và giao hàng, sau đó phản hồi về việc hủy, giao lại, khắc phục hoặc hoàn tiền theo tình trạng đơn và quyền của người tiêu dùng theo pháp luật.</p>

      <h2>Khiếu nại và dữ liệu cá nhân</h2>
      <p>Gửi mã đơn, email nhận hàng và mô tả vấn đề qua kênh hỗ trợ để cửa hàng kiểm tra. Hạn chế gửi chứng từ có dữ liệu ngân hàng không cần thiết. Bạn có thể xem cách xử lý dữ liệu và gửi yêu cầu về quyền riêng tư trong <Link to="/bao-mat">Chính sách bảo vệ dữ liệu cá nhân</Link>.</p>

      <h2>Sử dụng website</h2>
      <p>Sử dụng dịch vụ đúng mục đích và theo điều kiện của từng sản phẩm. Việc sử dụng phần mềm hoặc nội dung trên website tuân theo giấy phép được công bố cùng phần mềm hoặc nội dung đó.</p>
    </article>
  </div>;
}
