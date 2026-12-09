import { lazy, Suspense, useEffect } from 'react';
import { useHash, usePathname } from './lib/router';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';

const WizardApp = lazy(() => import('./wizard/WizardApp'));
const Policy = lazy(() => import('./pages/Policy'));

/** `/edit/*` là link bí mật: không index, không gửi referrer (kèm header trong public/_headers). */
function useRobotsMeta(noindex: boolean) {
  useEffect(() => {
    const metas: HTMLMetaElement[] = [];
    if (noindex) {
      for (const [name, content] of [
        ['robots', 'noindex, nofollow'],
        ['referrer', 'no-referrer'],
      ] as const) {
        const m = document.createElement('meta');
        m.name = name;
        m.content = content;
        document.head.appendChild(m);
        metas.push(m);
      }
    }
    return () => metas.forEach((m) => m.remove());
  }, [noindex]);
}

function Loading() {
  return (
    <div className="page-loading" role="status">
      <span className="spinner" /> Đang tải…
    </div>
  );
}

export function App() {
  const path = usePathname();
  const hash = useHash();
  const edit = /^\/edit\/([a-z0-9-]{3,32})\/?$/.exec(path);
  useRobotsMeta(path.startsWith('/edit/'));

  useEffect(() => {
    document.title = path.startsWith('/tao') || edit
      ? 'Tạo thiệp – Song Hỷ'
      : path.startsWith('/chinh-sach')
        ? 'Chính sách quyền riêng tư – Song Hỷ'
        : 'Song Hỷ – Tạo thiệp cưới online miễn phí';
  }, [path, edit]);

  let page;
  if (path === '/' || path === '') page = <Home />;
  else if (path === '/tao' || path === '/tao/') page = <WizardApp key="new" />;
  else if (edit) page = <WizardApp key={edit[1] + hash} editCode={edit[1]} />;
  else if (path === '/chinh-sach' || path === '/chinh-sach/') page = <Policy />;
  else page = <NotFound />;

  return <Suspense fallback={<Loading />}>{page}</Suspense>;
}
