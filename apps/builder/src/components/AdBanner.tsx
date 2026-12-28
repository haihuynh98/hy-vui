import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, loadAdSense } from '../lib/ads';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Banner AdSense responsive. Google không trả quảng cáo (unfilled) → CSS ẩn cả khối. */
export function AdBanner({ slot }: { slot: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    loadAdSense();
    const el = ref.current;
    if (!el || el.getAttribute('data-adsbygoogle-status')) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* chặn quảng cáo / lỗi mạng: bỏ qua */
    }
  }, []);
  return (
    <aside className="ad-banner" aria-label="Quảng cáo">
      <p className="ad-banner-label">Quảng cáo</p>
      {import.meta.env.PROD ? (
        <ins
          ref={ref}
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="ad-banner-dev">Banner quảng cáo Google (chỉ hiện trên production)</div>
      )}
    </aside>
  );
}
