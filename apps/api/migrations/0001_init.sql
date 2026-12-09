-- Giai đoạn 1: schema D1 `songhy-db` (dùng chung cho songhy-api và songhy-site).
-- Mọi mốc thời gian là INTEGER = epoch milliseconds (UTC).

-- Thiệp (bản nháp + đã publish). `code` = subdomain.
CREATE TABLE invitations (
  code              TEXT PRIMARY KEY,
  status            TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'building', 'active', 'pending_payment', 'expired', 'failed')),
  plan              TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'paid')),
  template          TEXT NOT NULL,
  -- Dữ liệu người dùng (Partial<InvitationData>, KHÔNG gồm invitationCode/plan/expiresAt).
  data_json         TEXT NOT NULL DEFAULT '{}',
  -- SHA-256 (hex) của editToken. Không bao giờ lưu token gốc.
  edit_token_hash   TEXT NOT NULL,
  -- Email ĐÃ xác minh OTP (null khi chưa xác minh).
  email             TEXT,
  -- Email chuẩn hoá (chữ thường, bỏ +tag) – dùng cho hạn mức 3 thiệp free / email / 30 ngày.
  email_norm        TEXT,
  email_verified_at INTEGER,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  -- Thời điểm bấm publish (tính hạn mức theo email).
  submitted_at      INTEGER,
  -- Thời điểm build xong lần đầu thành công.
  published_at      INTEGER,
  expires_at        INTEGER,
  build_error       TEXT
);
CREATE INDEX idx_invitations_email_submitted ON invitations (email_norm, submitted_at);
CREATE INDEX idx_invitations_status_expires ON invitations (status, expires_at);

-- OTP xác minh email: mỗi bản nháp tối đa một mã đang hiệu lực.
CREATE TABLE otp_codes (
  code          TEXT PRIMARY KEY REFERENCES invitations (code) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  -- HMAC-SHA256(OTP_PEPPER, "<mã thiệp>:<email>:<otp>") dạng hex.
  otp_hash      TEXT NOT NULL,
  expires_at    INTEGER NOT NULL,
  attempts      INTEGER NOT NULL DEFAULT 0,
  last_sent_at  INTEGER NOT NULL
);

-- Rate limit cửa sổ cố định: key ví dụ "drafts:ip:1.2.3.4".
CREATE TABLE rate_limits (
  key           TEXT NOT NULL,
  window_start  INTEGER NOT NULL,
  count         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
) WITHOUT ROWID;
CREATE INDEX idx_rate_limits_window ON rate_limits (window_start);

-- File đã upload lên R2 (`media/<code>/<name>`).
CREATE TABLE media (
  code          TEXT NOT NULL REFERENCES invitations (code) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  size          INTEGER NOT NULL,
  content_type  TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  PRIMARY KEY (code, name)
);
