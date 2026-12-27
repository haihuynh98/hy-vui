import type { ReactNode } from 'react';
import { Link } from '../lib/router';

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Hỷ Vui – trang chủ">
      <span className="logo-mark" aria-hidden="true">
        囍
      </span>
      <span className="logo-text">Hỷ Vui</span>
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
        <div className="footer-owner">
          <a href="https://hitechviet.vn" target="_blank" rel="noopener" aria-label="Hitechviet – hitechviet.vn">
            <img src="/brand/hitechviet-logo.svg" alt="Hitechviet" width={123} height={30} loading="lazy" />
          </a>
          <p className="muted small">
            © {new Date().getFullYear()} Hỷ Vui. Bản quyền và phát triển bởi{' '}
            <a href="https://hitechviet.vn" target="_blank" rel="noopener">
              hitechviet.vn
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
