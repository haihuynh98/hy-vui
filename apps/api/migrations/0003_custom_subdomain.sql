-- Gói trả phí: tên miền thiệp đặt theo tên cô dâu chú rể (ví dụ `minh-lan`).
-- `code` (ngẫu nhiên) vẫn là khoá chính cho media, link sửa, thống kê; `slug` là subdomain thứ hai
-- trỏ về cùng thiệp. API đảm bảo không slug nào trùng một code đang có và ngược lại.
ALTER TABLE invitations ADD COLUMN slug TEXT;
CREATE UNIQUE INDEX idx_invitations_slug ON invitations (slug) WHERE slug IS NOT NULL;
