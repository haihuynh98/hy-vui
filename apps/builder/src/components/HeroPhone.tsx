/** Điện thoại minh hoạ ở hero trang chủ (chỉ máy tính): thiệp thật dựng từ dữ liệu mẫu. */
import { useMemo } from 'react';
import { render, sampleData } from '@wedding/templates';
import { PhoneFrame } from './PhoneFrame';

export default function HeroPhone() {
  const html = useMemo(() => render(sampleData('truyen-thong'), { preview: true, skipCover: true }), []);
  return <PhoneFrame html={html} inert screenHeight={720} title="Thiệp mẫu Truyền thống" sandbox="allow-scripts" />;
}
