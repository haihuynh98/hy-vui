import type { InvitationData } from '@wedding/shared';
import { describe, expect, it } from 'vitest';
import { escapeHtml, html, jsonForScript } from '../src/lib/html';
import { sanitizeLinkUrl, sanitizeMediaUrl } from '../src/lib/url';
import { listTemplates, render, sampleData } from '../src/index';

const IDS = listTemplates().map((t) => t.id);
const SCRIPT = '<script>alert(1)</script>';
const ATTR = '" onerror="alert(1)" x="';
const IMG = '<img src=x onerror=alert(1)>';

/** Dữ liệu độc: mọi trường văn bản chứa payload XSS, mọi URL là javascript:/data:. */
function evil(template: string): InvitationData {
  const d = sampleData(template);
  d.couple.groom = { fullName: SCRIPT, shortName: `${SCRIPT}${ATTR}`, father: IMG, mother: ATTR, address: SCRIPT };
  d.couple.bride = { fullName: ATTR, shortName: IMG, father: SCRIPT, mother: IMG, address: ATTR };
  d.couple.lunarDate = SCRIPT;
  d.events = d.events.map((e) => ({
    ...e,
    id: `x"><script>alert(1)</script>`,
    title: SCRIPT,
    venueName: ATTR,
    address: IMG,
    mapsUrl: 'javascript:alert(1)',
  }));
  d.media.hero = { key: 'k', url: 'javascript:alert(1)', alt: ATTR };
  d.media.sessions = [
    {
      title: SCRIPT,
      description: ATTR,
      images: [
        { key: 'k', url: 'data:text/html,<script>alert(1)</script>' },
        { key: 'k', url: `https://ok.example.com/a.jpg${ATTR}` },
        { key: 'k', url: 'https://ok.example.com/b.jpg', alt: SCRIPT },
      ],
    },
  ];
  d.media.gallery = [
    { key: 'k', url: 'JaVaScRiPt:alert(1)' },
    { key: 'k', url: '//evil.example.com/x.jpg' },
    { key: 'k', url: '/media/../../etc/passwd' },
    { key: 'k', url: 'https://ok.example.com/c.jpg', alt: ATTR },
  ];
  d.gift = {
    groom: { bankBin: '970436', bankName: SCRIPT, accountNumber: '0123456789', accountName: ATTR },
    bride: { bankBin: '970436"><script>', bankName: 'x', accountNumber: '1"onclick="alert(1)', accountName: 'y' },
  };
  d.thanks = `${SCRIPT}\n${IMG}`;
  d.music = { url: 'javascript:alert(1)', source: 'upload', title: SCRIPT };
  d.invitationCode = '</script><script>alert(1)</script>';
  d.ga4MeasurementId = "G-1');alert(1);//";
  return d;
}

describe('XSS – escape và sanitize', () => {
  it.each(IDS)('mẫu %s không sinh thẻ hay thuộc tính nguy hiểm', (id) => {
    for (const opts of [{}, { preview: true }]) {
      const doc = render(evil(id), { ...opts, baseUrl: 'https://a.hitechviet.vn' });
      // Chỉ đúng 2 thẻ <script> do engine sinh: JSON data + runtime (không gtag vì id sai định dạng).
      expect(doc.match(/<script/gi)?.length).toBe(2);
      expect(doc).not.toContain('<script>alert');
      // Bỏ mọi giá trị attribute trong nháy kép (đã escape nên không thể chứa `"` thô),
      // phần còn lại không được có attribute sự kiện on*=… nào.
      const tags = (doc.split('<script>(function(){')[0]!.match(/<[a-z][^>]*>/gi) ?? []).map((t) => t.replace(/="[^"]*"/g, '=""'));
      expect(tags.filter((t) => /\son[a-z]+\s*=/i.test(t))).toEqual([]);
      expect(doc).not.toMatch(/<img[^>]*src="?x/i);
      expect(doc.toLowerCase()).not.toContain('javascript:');
      expect(doc).not.toContain('data:text/html');
      expect(doc).not.toContain('evil.example.com');
      expect(doc).not.toContain('/media/../');
      expect(doc).not.toContain('googletagmanager');
      // Payload hiển thị dưới dạng chữ đã escape.
      expect(doc).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(doc).toContain('&quot; onerror=&quot;alert(1)&quot; x=&quot;');
      // Ảnh hợp lệ vẫn hiện, ảnh chứa ký tự lạ bị loại.
      expect(doc).toContain('src="https://ok.example.com/c.jpg"');
      expect(doc).not.toContain('ok.example.com/a.jpg');
      // Tài khoản sai định dạng bị bỏ qua, tài khoản đúng vẫn hiện.
      expect(doc).toContain('data-sh-copy="0123456789"');
      expect(doc).not.toContain('onclick');
      // JSON nhúng không đóng được thẻ script.
      const json = doc.split('<script type="application/json" id="sh-data">')[1]!.split('</script>')[0]!;
      expect(json).not.toContain('<');
      expect(() => JSON.parse(json)).not.toThrow();
      expect(JSON.parse(json).code).toBe('</script><script>alert(1)</script>');
    }
  });

  it('escapeHtml thoát & < > " \' `', () => {
    expect(escapeHtml(`<a href="x" title='y'>&\`</a>`)).toBe('&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&#96;&lt;/a&gt;');
  });

  it('html`` tự escape giá trị, giữ nguyên SafeHtml lồng nhau', () => {
    const inner = html`<b>${SCRIPT}</b>`;
    expect(html`<p title="${ATTR}">${inner}${[SCRIPT, 1]}</p>`.value).toBe(
      '<p title="&quot; onerror=&quot;alert(1)&quot; x=&quot;"><b>&lt;script&gt;alert(1)&lt;/script&gt;</b>&lt;script&gt;alert(1)&lt;/script&gt;1</p>',
    );
  });

  it('jsonForScript không chứa < > & thô', () => {
    const s = jsonForScript({ a: '</script><!--&\u2028' });
    expect(s).not.toMatch(/[<>&\u2028]/);
    expect(JSON.parse(s)).toEqual({ a: '</script><!--&\u2028' });
  });

  it.each([
    'javascript:alert(1)',
    ' javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'vbscript:x',
    'data:text/html;base64,PHNjcmlwdD4=',
    'http://insecure.example.com/a.jpg',
    '//evil.example.com/a.jpg',
    '/etc/passwd',
    '/media/../x',
    'https://a.example.com/x"onerror="1',
    'https://a.example.com/x y',
  ])('sanitizeMediaUrl chặn %s', (u) => {
    expect(sanitizeMediaUrl(u)).toBeNull();
    expect(sanitizeMediaUrl(u, { preview: true })).toBeNull();
  });

  it('sanitizeMediaUrl cho phép https, /media/, và blob:/data:image chỉ ở preview', () => {
    expect(sanitizeMediaUrl('https://cdn.example.com/a.webp')).toBe('https://cdn.example.com/a.webp');
    expect(sanitizeMediaUrl('/media/minh-lan/hero.webp')).toBe('/media/minh-lan/hero.webp');
    expect(sanitizeMediaUrl('blob:https://songhy.hitechviet.vn/abc-123')).toBeNull();
    expect(sanitizeMediaUrl('blob:https://songhy.hitechviet.vn/abc-123', { preview: true })).toBe('blob:https://songhy.hitechviet.vn/abc-123');
    expect(sanitizeMediaUrl('data:image/webp;base64,AAAA', { preview: true })).toBe('data:image/webp;base64,AAAA');
    expect(sanitizeMediaUrl('data:image/svg+xml;base64,AAAA', { preview: true })).toBeNull();
  });

  it('sanitizeLinkUrl chỉ nhận https', () => {
    expect(sanitizeLinkUrl('https://maps.app.goo.gl/abc')).toBe('https://maps.app.goo.gl/abc');
    expect(sanitizeLinkUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeLinkUrl('http://maps.google.com')).toBeNull();
  });
});
