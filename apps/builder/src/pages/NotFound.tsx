import { Link } from '../lib/router';
import { SiteHeader } from '../components/SiteHeader';

export function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="narrow center-page">
        <p className="eyebrow">404</p>
        <h1 className="display">Không tìm thấy trang</h1>
        <p className="muted">Đường dẫn có thể đã thay đổi hoặc bị gõ nhầm.</p>
        <Link href="/" className="btn btn-primary">
          Về trang chủ
        </Link>
      </main>
    </>
  );
}
