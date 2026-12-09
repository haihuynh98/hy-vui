import type { ImageRef, InvitationData } from '@wedding/shared';

/**
 * Ảnh minh hoạ cho bản mẫu: picsum.photos (ảnh từ Unsplash, giấy phép Unsplash – dùng tự do).
 * CHỈ dùng cho xem trước/test; thiệp thật dùng ảnh người dùng upload lên R2 (`/media/...`).
 */
function pic(id: number, w: number, h: number, alt: string): ImageRef {
  return { key: `sample/picsum-${id}.jpg`, url: `https://picsum.photos/id/${id}/${w}/${h}`, width: w, height: h, alt };
}

/**
 * Dữ liệu thiệp mẫu đầy đủ mọi khối – dùng cho wizard (xem trước khi chưa nhập gì),
 * `npm run render:sample` và test. Trả bản mới mỗi lần gọi (an toàn để sửa).
 */
export function sampleData(template = 'toi-gian'): InvitationData {
  return {
    template,
    couple: {
      groom: {
        fullName: 'Trần Đức Minh',
        shortName: 'Minh',
        father: 'Trần Văn Hùng',
        mother: 'Lê Thị Hoa',
        address: '12 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội',
      },
      bride: {
        fullName: 'Nguyễn Ngọc Lan',
        shortName: 'Lan',
        father: 'Nguyễn Văn Bình',
        mother: 'Phạm Thị Mai',
        address: '45 Trần Phú, Hà Đông, Hà Nội',
      },
      weddingDate: '2027-01-16',
      lunarDate: '09 tháng Chạp năm Bính Ngọ',
    },
    events: [
      {
        id: 'gia-tien',
        kind: 'gia_tien',
        title: 'Lễ gia tiên',
        startsAt: '2027-01-16T08:00:00+07:00',
        venueName: 'Tư gia nhà gái',
        address: '45 Trần Phú, Hà Đông, Hà Nội',
        lat: 20.9714,
        lng: 105.7787,
      },
      {
        id: 'thanh-hon',
        kind: 'thanh_hon',
        title: 'Lễ thành hôn',
        startsAt: '2027-01-16T10:30:00+07:00',
        venueName: 'Tư gia nhà trai',
        address: '12 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội',
      },
      {
        id: 'tiec-cuoi',
        kind: 'tiec_cuoi',
        title: 'Tiệc cưới',
        startsAt: '2027-01-16T18:00:00+07:00',
        endsAt: '2027-01-16T21:00:00+07:00',
        venueName: 'Trung tâm tiệc cưới Hoa Sen',
        address: '88 Láng Hạ, Đống Đa, Hà Nội',
        mapsUrl: 'https://maps.google.com/?q=88+L%C3%A1ng+H%E1%BA%A1,+%C4%90%E1%BB%91ng+%C4%90a,+H%C3%A0+N%E1%BB%99i',
      },
    ],
    media: {
      hero: pic(1011, 1200, 900, 'Minh và Lan'),
      sessions: [
        {
          title: 'Lễ ăn hỏi',
          description: 'Buổi sáng mùa thu, hai gia đình lần đầu ngồi chung một mâm.',
          images: [pic(1027, 800, 1000, 'Lễ ăn hỏi'), pic(1005, 800, 1000, 'Lễ ăn hỏi'), pic(1012, 800, 1000, 'Lễ ăn hỏi')],
        },
        {
          title: 'Pre-wedding',
          description: 'Một ngày dạo Đà Lạt, chụp vội giữa những cơn mưa phùn.',
          images: [pic(1018, 800, 1000, 'Pre-wedding')],
        },
      ],
      gallery: [1015, 1016, 1019, 1036, 1039, 1043, 1050, 1062].map((id, i) => pic(id, 800, 800, `Ảnh cưới ${i + 1}`)),
    },
    gift: {
      groom: { bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0011004455667', accountName: 'TRAN DUC MINH' },
      bride: { bankBin: '970407', bankName: 'Techcombank', accountNumber: '19035566778899', accountName: 'NGUYEN NGOC LAN' },
    },
    thanks:
      'Cảm ơn bạn đã dành thời gian đọc tấm thiệp này.\nSự có mặt và lời chúc của bạn là món quà quý nhất với chúng mình.',
    music: {
      // Wikimedia Commons, giấy phép CC BY 3.0 – ghi công trong title.
      url: 'https://upload.wikimedia.org/wikipedia/commons/c/c6/Canon_in_D_Major_%28ISRC_USUAN1100301%29.mp3',
      title: 'Canon in D Major – Kevin MacLeod (incompetech.com), CC BY 3.0',
      source: 'library',
    },
    plan: 'free',
    expiresAt: '2027-01-26T00:00:00+07:00',
    invitationCode: 'minh-lan',
  };
}

/** Dữ liệu tối thiểu: chỉ hai tên và ngày cưới (cùng các trường hệ thống). */
export function minimalData(template = 'toi-gian'): InvitationData {
  return {
    template,
    couple: {
      groom: { fullName: 'Trần Đức Minh', shortName: 'Minh' },
      bride: { fullName: 'Nguyễn Ngọc Lan', shortName: 'Lan' },
      weddingDate: '2027-01-16',
    },
    events: [],
    media: { sessions: [], gallery: [] },
    gift: {},
    plan: 'free',
    expiresAt: '2027-01-26T00:00:00+07:00',
    invitationCode: 'minh-lan',
  };
}
