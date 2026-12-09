import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** Mã QR dạng SVG (vẽ từ ma trận của qrcode-generator, không dùng innerHTML). */
export function QrCode({ text, size = 200, color = '#2B2321', label }: { text: string; size?: number; color?: string; label?: string }) {
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    let d = '';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    }
    return { n: count + 4, path: d };
  }, [text]);
  return (
    <svg
      className="qr"
      role="img"
      aria-label={label ?? `Mã QR: ${text}`}
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      shapeRendering="crispEdges"
    >
      <rect width={n} height={n} fill="#fff" />
      <path d={path} fill={color} />
    </svg>
  );
}

/** Tải mã QR thành ảnh PNG (để in hoặc gửi kèm). */
export function downloadQrPng(svg: SVGSVGElement, filename: string, px = 1024): void {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, px, px);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
}
