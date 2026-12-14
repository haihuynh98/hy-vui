-- Giai đoạn 3: bộ đếm sự kiện nội bộ cho từng thiệp (lượt xem hiện cho chủ thiệp).
-- Mỗi dòng = một khách (ẩn danh) × một sự kiện × một ngày (giờ Việt Nam) của một thiệp.
-- `visitor` = SHA-256(ngày | mã thiệp | IP | User-Agent | muối), cắt 32 ký tự hex:
-- không lưu IP, không nối được khách qua các ngày hay các thiệp.
-- `n` = số lần trong ngày, chặn trần ở Worker để một khách không thổi phồng số liệu.
CREATE TABLE event_hits (
  code     TEXT NOT NULL REFERENCES invitations (code) ON DELETE CASCADE,
  day      TEXT NOT NULL,            -- 'YYYY-MM-DD' theo giờ Việt Nam (UTC+7)
  event    TEXT NOT NULL,
  visitor  TEXT NOT NULL,
  n        INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (code, day, event, visitor)
) WITHOUT ROWID;
