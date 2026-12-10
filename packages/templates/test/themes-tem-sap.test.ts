import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu tem-sap', () => {
  it('đã đăng ký, kiểu mở seal, 2 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === 'tem-sap');
    expect(t?.cover.variant).toBe('seal');
    expect(t?.palettes.length).toBe(2);
  });

  it('render đủ khối riêng của mẫu', () => {
    const doc = render(sampleData('tem-sap'));
    expect(doc).toContain('sh-cover--seal');
    expect(doc).toContain('class="ts-seal"');
    expect(doc).toContain('ts-letter');
    expect(doc).toContain('Kính gửi quý khách');
    expect(doc).toContain('Mở phong bì');
    expect(doc).toContain('id="sh-gift"');
  });

  it('bảng màu thứ hai', () => {
    const doc = render({ ...sampleData('tem-sap'), palette: 'dem-dong' });
    expect(doc).toContain('--accent:#2F4A7A');
  });

  it('bản tối thiểu không vỡ, có khối ảnh thay thế', () => {
    const doc = render(minimalData('tem-sap'));
    expect(doc).toContain('sh-hero-media sh-ph');
    expect(doc).not.toContain('id="sh-gift"');
  });
});
