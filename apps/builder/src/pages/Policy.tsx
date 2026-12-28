import { SiteFooter, SiteHeader } from '../components/SiteHeader';

/**
 * Chính sách quyền riêng tư (tóm lược theo Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân).
 * Bản giai đoạn 1 – master/pháp lý nên rà lại trước khi ra mắt chính thức.
 */
export default function Policy() {
  return (
    <>
      <SiteHeader />
      <main className="narrow prose">
        <p className="eyebrow">Hỷ Vui</p>
        <h1 className="display">Chính sách quyền riêng tư</h1>
        <p className="muted small">Cập nhật: 09/12/2026 · Áp dụng cho hyvui.com và các thiệp *.hyvui.com</p>

        <p>
          Hỷ Vui tôn trọng dữ liệu cá nhân của bạn và xử lý dữ liệu theo Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.
          Khi bấm “Tạo thiệp online”, bạn đồng ý với các nội dung dưới đây.
        </p>

        <h2>1. Dữ liệu chúng tôi thu thập</h2>
        <ul>
          <li>Thông tin bạn nhập vào thiệp: họ tên cô dâu, chú rể, bố mẹ hai bên, địa chỉ, ngày cưới, lịch trình, địa điểm.</li>
          <li>Ảnh và nhạc bạn tải lên (ảnh được nén ngay trên máy bạn trước khi gửi).</li>
          <li>Thông tin tài khoản nhận mừng cưới: ngân hàng, số tài khoản, tên chủ tài khoản.</li>
          <li>Email để gửi mã xác minh (OTP) và link quản lý thiệp.</li>
          <li>Dữ liệu kỹ thuật tối thiểu: địa chỉ IP (chống spam, giới hạn tần suất), lượt xem thiệp ở dạng thống kê.</li>
        </ul>

        <h2>2. Mục đích xử lý</h2>
        <ul>
          <li>Tạo và hiển thị trang thiệp cưới tại địa chỉ riêng của bạn.</li>
          <li>Xác minh người tạo thiệp, chống lạm dụng và lừa đảo.</li>
          <li>Thống kê lượt xem để bạn theo dõi; cải thiện dịch vụ.</li>
        </ul>
        <p>Chúng tôi không bán dữ liệu cá nhân và không dùng thông tin trên thiệp cho mục đích quảng cáo nhắm mục tiêu.</p>

        <h2>3. Ai xem được thiệp</h2>
        <p>
          Bất kỳ ai có đường link đều xem được thiệp. Thiệp được gắn thẻ <code>noindex</code> nên không xuất hiện trên công cụ
          tìm kiếm. Hãy cân nhắc trước khi đưa thông tin nhạy cảm (số tài khoản, địa chỉ) lên thiệp.
        </p>

        <h2>4. Lưu trữ và tự động xoá</h2>
        <ul>
          <li>Bản nháp chưa xuất bản được giữ tối đa 30 ngày kể từ lần sửa cuối.</li>
          <li>
            Thiệp đã xuất bản hiển thị đến ngày hết hạn (gói miễn phí: 10 ngày). Sau khi hết hạn khoảng <b>30 ngày</b>, toàn bộ
            dữ liệu thiệp, ảnh và nhạc sẽ được <b>tự động xoá vĩnh viễn</b>.
          </li>
          <li>Nhật ký kỹ thuật (IP, thời điểm truy cập) được giữ ngắn hạn phục vụ bảo mật.</li>
        </ul>

        <h2>5. Bên xử lý dữ liệu</h2>
        <p>
          Dữ liệu được lưu trên hạ tầng Cloudflare (Workers, D1, R2). Email OTP được gửi qua nhà cung cấp dịch vụ email. Thiệp
          gói miễn phí và một số trang của Hỷ Vui (bước tạo thiệp, màn thiệp đã sẵn sàng) có hiển thị quảng cáo Google
          AdSense; nền tảng dùng Google Analytics để thống kê ẩn danh.
        </p>

        <h2>6. Quyền của bạn</h2>
        <p>
          Bạn có quyền được biết, truy cập, chỉnh sửa, yêu cầu xoá dữ liệu, rút lại sự đồng ý và khiếu nại theo Điều 9 Nghị định
          13/2023/NĐ-CP. Rút lại sự đồng ý đồng nghĩa với việc gỡ thiệp. Liên hệ: <a href="mailto:hotro@hyvui.com">hotro@hyvui.com</a>.
          Chúng tôi phản hồi trong vòng 72 giờ.
        </p>

        <h2>7. Bảo mật</h2>
        <p>
          Link sửa thiệp chứa mã bí mật – đừng chia sẻ link này. Kết nối luôn được mã hoá (HTTPS). Chúng tôi chỉ lưu dạng băm
          (SHA-256) của mã bí mật.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
