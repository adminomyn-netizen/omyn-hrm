-- 0095: Hồ sơ nhân sự gắn với ứng viên đã tuyển (hành trình CV → phỏng vấn → offer → thử việc → hợp đồng → KPI trên hồ sơ từng người).
-- Chỉ THÊM một cột có thể trống; không đổi/mất dữ liệu có sẵn. Không cấp quyền cột cho trình duyệt: chỉ máy chủ đọc/ghi (Quản trị/Kỹ thuật gắn trên hồ sơ).
-- Xoá ứng viên thì hồ sơ chỉ mất liên kết (set null). Mỗi ứng viên gắn với tối đa một nhân viên.
alter table public.nhan_vien
  add column if not exists ung_vien_id uuid references public.ung_vien (id) on delete set null;

create unique index if not exists nhan_vien_ung_vien_uq on public.nhan_vien (ung_vien_id) where ung_vien_id is not null;

comment on column public.nhan_vien.ung_vien_id is 'Ứng viên (tuyển dụng) mà nhân viên này được tuyển từ đó; gắn trên hồ sơ nhân sự.';
