import type { ReactNode } from 'react';
import { Link } from '../lib/router';

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Song Hỷ – trang chủ">
      <span className="logo-mark" aria-hidden="true">
        囍
      </span>
      <span className="logo-text">Song Hỷ</span>
    </Link>
  );
}

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Logo />
        <nav className="site-nav">
          {children ?? (
            <>
              <a href="/#mau" className="nav-link hide-sm">
                Mẫu thiệp
              </a>
              <a href="/#bang-gia" className="nav-link hide-sm">
                Bảng giá
              </a>
              <Link href="/tao" className="btn btn-primary btn-sm">
                Tạo thiệp
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <Logo />
          <p className="muted small">Thiệp cưới online – gửi một đường link, trọn niềm vui.</p>
        </div>
        <nav className="footer-links">
          <Link href="/tao">Tạo thiệp</Link>
          <Link href="/chinh-sach">Chính sách quyền riêng tư</Link>
        </nav>
        <p className="muted small">© {new Date().getFullYear()} Song Hỷ · hitechviet.vn</p>
      </div>
    </footer>
  );
}
