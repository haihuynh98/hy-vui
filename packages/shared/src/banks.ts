/**
 * Danh sách ngân hàng hỗ trợ VietQR (Napas 247) hay dùng nhất.
 *
 * `bin` là mã BIN 6 số dùng trong URL ảnh VietQR (`img.vietqr.io/image/<bin>-<stk>-...`).
 * Đã đối chiếu với https://api.vietqr.io/v2/banks (09/12/2026).
 * Thứ tự: 20 ngân hàng phổ biến nhất trước, sau đó các ngân hàng/ngân hàng số khác.
 * Validator không bắt buộc BIN phải nằm trong danh sách này (chỉ cần đúng 6 chữ số),
 * để người dùng ngân hàng ít phổ biến vẫn dùng được nếu wizard cho nhập tay.
 */
export interface VietQrBank {
  /** Mã BIN 6 số. */
  bin: string;
  /** Tên ngắn hiển thị trên thiệp và trong dropdown của wizard. */
  shortName: string;
  /** Tên đầy đủ (dùng cho tooltip / tìm kiếm). */
  name: string;
}

export const VIETQR_BANKS: readonly VietQrBank[] = [
  { bin: '970436', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam' },
  { bin: '970415', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam' },
  { bin: '970418', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
  { bin: '970405', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam' },
  { bin: '970407', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  { bin: '970422', shortName: 'MB', name: 'Ngân hàng TMCP Quân đội' },
  { bin: '970416', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
  { bin: '970432', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
  { bin: '970423', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong' },
  { bin: '970403', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
  { bin: '970441', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { bin: '970437', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP. Hồ Chí Minh' },
  { bin: '970443', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn – Hà Nội' },
  { bin: '970448', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông' },
  { bin: '970426', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải' },
  { bin: '970440', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á' },
  { bin: '970449', shortName: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam' },
  { bin: '970428', shortName: 'Nam A Bank', name: 'Ngân hàng TMCP Nam Á' },
  { bin: '970431', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
  { bin: '970409', shortName: 'Bac A Bank', name: 'Ngân hàng TMCP Bắc Á' },
  // Các ngân hàng khác
  { bin: '970454', shortName: 'BVBank', name: 'Ngân hàng TMCP Bản Việt' },
  { bin: '963388', shortName: 'Timo', name: 'Ngân hàng số Timo by Bản Việt' },
  { bin: '546034', shortName: 'Cake', name: 'Ngân hàng số Cake by VPBank' },
  { bin: '546035', shortName: 'Ubank', name: 'Ngân hàng số Ubank by VPBank' },
  { bin: '970412', shortName: 'PVcomBank', name: 'Ngân hàng TMCP Đại Chúng Việt Nam' },
  { bin: '970425', shortName: 'ABBANK', name: 'Ngân hàng TMCP An Bình' },
  { bin: '970433', shortName: 'VietBank', name: 'Ngân hàng TMCP Việt Nam Thương Tín' },
  { bin: '970452', shortName: 'KienlongBank', name: 'Ngân hàng TMCP Kiên Long' },
  { bin: '970419', shortName: 'NCB', name: 'Ngân hàng TMCP Quốc Dân' },
  { bin: '970438', shortName: 'BaoViet Bank', name: 'Ngân hàng TMCP Bảo Việt' },
  { bin: '970427', shortName: 'VietABank', name: 'Ngân hàng TMCP Việt Á' },
  { bin: '970430', shortName: 'PGBank', name: 'Ngân hàng TMCP Thịnh vượng và Phát triển' },
  { bin: '970400', shortName: 'Saigonbank', name: 'Ngân hàng TMCP Sài Gòn Công Thương' },
  { bin: '970429', shortName: 'SCB', name: 'Ngân hàng TMCP Sài Gòn' },
  { bin: '970414', shortName: 'MBV', name: 'Ngân hàng TNHH MTV Việt Nam Hiện Đại' },
  { bin: '970406', shortName: 'Vikki', name: 'Ngân hàng TNHH MTV số Vikki' },
  { bin: '970444', shortName: 'CBBank', name: 'Ngân hàng TNHH MTV Ngoại thương Công nghệ số' },
  { bin: '970408', shortName: 'GPBank', name: 'Ngân hàng TNHH MTV Dầu Khí Toàn Cầu' },
  { bin: '970424', shortName: 'Shinhan Bank', name: 'Ngân hàng TNHH MTV Shinhan Việt Nam' },
  { bin: '970457', shortName: 'Woori', name: 'Ngân hàng TNHH MTV Woori Việt Nam' },
  { bin: '458761', shortName: 'HSBC', name: 'Ngân hàng TNHH MTV HSBC (Việt Nam)' },
  { bin: '422589', shortName: 'CIMB', name: 'Ngân hàng TNHH MTV CIMB Việt Nam' },
  { bin: '970410', shortName: 'Standard Chartered', name: 'Ngân hàng TNHH MTV Standard Chartered Việt Nam' },
  { bin: '970458', shortName: 'UOB', name: 'Ngân hàng United Overseas – CN TP. Hồ Chí Minh' },
  { bin: '970439', shortName: 'Public Bank', name: 'Ngân hàng TNHH MTV Public Việt Nam' },
] as const;

const BANK_BY_BIN: ReadonlyMap<string, VietQrBank> = new Map(VIETQR_BANKS.map((b) => [b.bin, b]));

/** Tra ngân hàng theo BIN, `undefined` nếu không có trong danh sách. */
export function findBankByBin(bin: string): VietQrBank | undefined {
  return BANK_BY_BIN.get(bin);
}

/**
 * URL ảnh QR VietQR (dịch vụ img.vietqr.io, mẫu `compact2`: có logo Napas/ngân hàng,
 * số tài khoản và tên chủ tài khoản in dưới mã). Không kèm số tiền, để khách tự nhập.
 *
 * `bin` phải là 6 chữ số và `accountNumber` chỉ gồm chữ số (validator đã đảm bảo);
 * hàm vẫn lọc lại để chắc chắn URL không bị chèn ký tự lạ.
 */
export function buildVietQrImageUrl(account: {
  bankBin: string;
  accountNumber: string;
  accountName?: string;
}): string {
  const bin = account.bankBin.replace(/\D/g, '');
  const acc = account.accountNumber.replace(/\D/g, '');
  let url = `https://img.vietqr.io/image/${bin}-${acc}-compact2.png`;
  const name = account.accountName?.trim();
  if (name) url += `?accountName=${encodeURIComponent(name)}`;
  return url;
}
