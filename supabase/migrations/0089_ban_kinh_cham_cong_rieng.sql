-- 0089: BÁN KÍNH CHẤM CÔNG RIÊNG TỪNG NGƯỜI. Chị Lâm 2/12 cho riêng chị Nhài chấm công trong 1 km (máy chị ấy định vị lệch); mọi người khác giữ bán kính chung.
-- Cột trống = dùng bán kính chung. Có giá trị = bán kính (mét) áp riêng cho người đó, và độ chính xác GPS tối đa cũng nới tới mức đó.
alter table public.nhan_vien
  add column if not exists ban_kinh_cham_cong_rieng_m integer
  check (ban_kinh_cham_cong_rieng_m is null or ban_kinh_cham_cong_rieng_m between 1 and 5000);
