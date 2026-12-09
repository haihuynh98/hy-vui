/**
 * Khung điện thoại chứa iframe srcdoc rộng đúng 390px (khổ thiết kế của template),
 * tự thu nhỏ theo chiều rộng khung chứa.
 */
import { forwardRef, useEffect, useRef, useState, type IframeHTMLAttributes } from 'react';

export const PHONE_WIDTH = 390;

interface Props extends Omit<IframeHTMLAttributes<HTMLIFrameElement>, 'srcDoc'> {
  html: string;
  /** Chiều cao "màn hình" theo px của thiết kế (trước khi thu nhỏ). */
  screenHeight?: number;
  /** Thumbnail: không cuộn/bấm được. */
  inert?: boolean;
  className?: string;
}

export const PhoneFrame = forwardRef<HTMLIFrameElement, Props>(function PhoneFrame(
  { html, screenHeight = 780, inert = false, className = '', title, ...rest },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width ?? PHONE_WIDTH;
      setScale(Math.min(1, w / PHONE_WIDTH));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={`phone ${className}`}>
      <div className="phone-notch" aria-hidden="true" />
      <div ref={box} className="phone-screen" style={{ height: screenHeight * scale }}>
        <iframe
          ref={ref}
          title={title}
          srcDoc={html}
          tabIndex={inert ? -1 : undefined}
          scrolling={inert ? "no" : undefined}
          aria-hidden={inert || undefined}
          style={{
            width: PHONE_WIDTH,
            height: screenHeight,
            transform: `scale(${scale})`,
            pointerEvents: inert ? 'none' : undefined,
          }}
          {...rest}
        />
      </div>
    </div>
  );
});
