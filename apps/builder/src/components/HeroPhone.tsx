/** Điện thoại minh hoạ ở hero trang chủ (chỉ máy tính): thiệp thật dựng từ dữ liệu mẫu. */
import { useMemo } from 'react';
import { render } from '@wedding/templates';
import { demoData } from '../lib/demo';
import { PhoneFrame } from './PhoneFrame';

export default function HeroPhone() {
  const html = useMemo(() => render(demoData('truyen-thong'), { preview: true, skipCover: true }), []);
  return <PhoneFrame html={html} inert screenHeight={720} title="Thiệp mẫu Truyền thống" sandbox="allow-scripts" />;
}
