-- Giai đoạn 2: thanh toán gói trả phí bằng chuyển khoản VietQR, SePay báo qua webhook.
-- Tiền luôn là INTEGER VND; thời gian là epoch milliseconds (UTC).

-- Đơn hàng. `code` = mã thanh toán (nội dung chuyển khoản), ví dụ `HVK7M2Q9XA`.
-- kind: `new` = publish thiệp mới gói trả phí; `renew` = gia hạn / nâng cấp thiệp đang có (giữ link).
CREATE TABLE orders (
  code             TEXT PRIMARY KEY,
  invitation_code  TEXT NOT NULL,
  kind             TEXT NOT NULL CHECK (kind IN ('new', 'renew')),
  days             INTEGER NOT NULL,
  amount           INTEGER NOT NULL,
  -- Tổng tiền đã nhận (cộng dồn các lần chuyển thiếu).
  paid_amount      INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'paid', 'cancelled')),
  -- Số ngày cộng thêm do chuyển dư (tính lúc chuyển sang `paid`).
  bonus_days       INTEGER NOT NULL DEFAULT 0,
  created_at       INTEGER NOT NULL,
  -- Hạn chuyển khoản; sau mốc này tiền đến được ghi `unmatched` để duyệt tay.
  expires_at       INTEGER NOT NULL,
  paid_at          INTEGER,
  -- Thời điểm đã cộng ngày vào thiệp (đảm bảo chỉ cộng một lần).
  applied_at       INTEGER,
  -- `webhook` | `admin`
  paid_via         TEXT,
  -- Giao dịch SePay gần nhất đã cộng tiền vào đơn (để xác định giao dịch nào thắng trong một batch).
  last_event_id    INTEGER
);
CREATE INDEX idx_orders_invitation ON orders (invitation_code, status);

-- Mỗi giao dịch SePay gửi tới (khoá chống trùng = id giao dịch SePay, ổn định qua retry/replay).
-- `raw_json` là bản ghi đối soát (chứa nội dung CK, tên người chuyển) – không in ra log.
CREATE TABLE sepay_events (
  id               INTEGER PRIMARY KEY,
  received_at      INTEGER NOT NULL,
  gateway          TEXT,
  account_number   TEXT,
  sub_account      TEXT,
  code             TEXT,
  transfer_type    TEXT,
  amount           INTEGER NOT NULL DEFAULT 0,
  reference_code   TEXT,
  transaction_date TEXT,
  -- Đơn khớp được (nếu có).
  order_code       TEXT,
  -- paid | partial | unmatched (chi tiết ở `note`)
  verdict          TEXT NOT NULL,
  -- Phản hồi `success` đã trả cho SePay lần đầu (replay trả lại y nguyên).
  success          INTEGER NOT NULL,
  note             TEXT,
  raw_json         TEXT NOT NULL
);
CREATE INDEX idx_sepay_events_order ON sepay_events (order_code);
CREATE INDEX idx_sepay_events_verdict ON sepay_events (verdict, received_at);
