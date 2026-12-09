import { lazy, Suspense, useSyncExternalStore } from 'react';
import { Link } from '../lib/router';
import { SiteFooter, SiteHeader } from '../components/SiteHeader';

const TemplateGallery = lazy(() => import('../components/TemplateGallery'));
const HeroPhone = lazy(() => import('../components/HeroPhone'));

const WIDE = '(min-width: 960px)';
function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(WIDE).matches,
  );
}

const FEATURES = [
  { icon: '⏳', title: 'Đếm ngược tới ngày cưới', text: 'Khách thấy ngay còn bao nhiêu ngày, kèm lịch âm.' },
  { icon: '📍', title: 'Chỉ đường một chạm', text: 'Nút Google Maps và thêm vào lịch cho từng lễ.' },
  { icon: '🎁', title: 'QR mừng cưới an toàn', text: 'Mã VietQR sinh từ số tài khoản bạn nhập – không nhận ảnh QR tải lên.' },
  { icon: '🎵', title: 'Nhạc nền nhẹ nhàng', text: 'Chỉ phát sau khi khách bấm “Mở thiệp”.' },
  { icon: '📱', title: 'Đẹp trên mọi điện thoại', text: 'Tối ưu cho Zalo, Messenger, Safari và Chrome.' },
  { icon: '🔒', title: 'Riêng tư', text: 'Thiệp không hiện trên Google, dữ liệu tự xoá sau khi hết hạn.' },
];

export function Home() {
  const wide = useWide();
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-inner">
            <p className="eyebrow">Thiệp cưới online</p>
            <h1 className="display hero-title">
              Trọn niềm vui,
              <br />
              <em>gửi trong một đường link</em>
            </h1>
            <p className="hero-lead">
              Chọn mẫu, điền tên hai bạn và ngày lành – Song Hỷ dựng ngay một trang thiệp cưới tinh tế để gửi qua Zalo,
              Messenger. Có đếm ngược, chỉ đường, album ảnh và hộp mừng cưới.
            </p>
            <div className="hero-actions">
              <Link href="/tao" className="btn btn-primary btn-lg">
                Tạo thiệp miễn phí
              </Link>
              <a href="#mau" className="btn btn-ghost btn-lg">
                Xem mẫu thiệp
              </a>
            </div>
            <p className="muted small">Không cần tài khoản · Xong trong khoảng 10 phút</p>
          </div>
          {wide && (
            <div className="hero-phone" aria-hidden="true">
              <Suspense fallback={null}>
                <HeroPhone />
              </Suspense>
            </div>
          )}
          <div className="hero-ornament" aria-hidden="true">
            <span>囍</span>
          </div>
        </section>

        <section className="section steps-strip">
          <ol className="how">
            <li>
              <span className="how-num">1</span>
              <div>
                <h3>Chọn mẫu</h3>
                <p className="muted small">Tối giản, truyền thống hay hoa pastel – mỗi mẫu có nhiều bảng màu.</p>
              </div>
            </li>
            <li>
              <span className="how-num">2</span>
              <div>
                <h3>Điền thông tin</h3>
                <p className="muted small">Tên, lịch trình, ảnh cưới, tài khoản mừng cưới. Xem trước ngay khi gõ.</p>
              </div>
            </li>
            <li>
              <span className="how-num">3</span>
              <div>
                <h3>Gửi link</h3>
                <p className="muted small">Nhận link riêng dạng <b>tên-thiệp.hitechviet.vn</b> và mã QR để chia sẻ.</p>
              </div>
            </li>
          </ol>
        </section>

        <section className="section" id="mau">
          <div className="section-head">
            <p className="eyebrow">Mẫu thiệp</p>
            <h2 className="display">Ba phong cách, một tấm lòng</h2>
            <p className="muted">Đây là trang thiệp thật, dựng từ dữ liệu mẫu. Bấm vào mẫu để bắt đầu.</p>
          </div>
          <Suspense fallback={<div className="template-grid skeleton-grid" aria-busy="true" />}>
            <TemplateGallery />
          </Suspense>
        </section>

        <section className="section" id="bang-gia">
          <div className="section-head">
            <p className="eyebrow">Bảng giá</p>
            <h2 className="display">Bắt đầu miễn phí</h2>
          </div>
          <div className="plans">
            <article className="plan plan-featured">
              <h3>Miễn phí</h3>
              <p className="plan-price">
                0 đ <span>/ 10 ngày</span>
              </p>
              <ul className="ticks">
                <li>Đầy đủ tính năng thiệp</li>
                <li>Tối đa 30 ảnh, nhạc nền</li>
                <li>Link riêng và mã QR chia sẻ</li>
                <li className="minus">Có hiển thị quảng cáo</li>
              </ul>
              <Link href="/tao" className="btn btn-primary">
                Tạo thiệp miễn phí
              </Link>
            </article>
            <article className="plan">
              <span className="badge">Sắp có</span>
              <h3>Trả phí</h3>
              <p className="plan-price">
                1.000 đ <span>/ ngày</span>
              </p>
              <ul className="ticks">
                <li>Không quảng cáo</li>
                <li>Chọn số ngày tuỳ ý (gợi ý từ 30 ngày)</li>
                <li>Thanh toán bằng chuyển khoản QR</li>
                <li>Gia hạn bất cứ lúc nào</li>
              </ul>
              <button className="btn btn-ghost" disabled>
                Sắp ra mắt
              </button>
            </article>
          </div>
        </section>

        <section className="section">
          <div className="features">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature">
                <span className="feature-icon" aria-hidden="true">
                  {f.icon}
                </span>
                <h3>{f.title}</h3>
                <p className="muted small">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-band">
          <h2 className="display">Ngày vui đã định, thiệp đẹp có ngay</h2>
          <Link href="/tao" className="btn btn-light btn-lg">
            Bắt đầu tạo thiệp
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
