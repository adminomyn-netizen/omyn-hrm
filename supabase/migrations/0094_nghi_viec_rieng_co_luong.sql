-- 0094 — NGHỈ VIỆC RIÊNG CÓ LƯƠNG (Nội quy Omyn từ 01/12/2026): bản thân kết hôn 04 ngày; con đẻ, con nuôi kết hôn 01 ngày;
-- cha, mẹ (hai bên), vợ/chồng, con chết 03 ngày. Có lương, không trừ phép năm; lý do ghi đầu cột ly_do.
-- Chỉ NỚI ràng buộc loại đơn (giữ đủ 11 giá trị hiện có từ 0007 + thêm 1), không đổi dữ liệu.
alter table public.don_tu drop constraint if exists don_tu_loai_check;
alter table public.don_tu add constraint don_tu_loai_check check (loai in (
  'Đi trễ', 'Về sớm', 'Nghỉ phép năm', 'Nghỉ không lương', 'Nghỉ ốm', 'Nghỉ chế độ',
  'Giải trình công', 'Làm remote', 'Công tác', 'Chấm công ngoài công ty', 'Tạm ứng lương',
  'Nghỉ việc riêng có lương'
));
