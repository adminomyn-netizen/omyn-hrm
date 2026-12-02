-- 0090: THÁNG ĐỔI TỪ THỬ VIỆC SANG CHÍNH THỨC (chị Phượng 2/12): một tháng lương có cả công thử việc và công chính thức.
-- ngay_chinh_thuc = ngày bắt đầu chính thức trong kỳ; cong_thu_viec = số công hưởng trước ngày đó (tính theo mức thử việc). Trống = không tách.
-- Đồng bộ hồ sơ KHÔNG đụng hai cột này (chỉ nhân sự đặt trên dòng lương).
alter table public.bang_luong
  add column if not exists ngay_chinh_thuc date,
  add column if not exists cong_thu_viec numeric(4,1) check (cong_thu_viec is null or cong_thu_viec >= 0);
