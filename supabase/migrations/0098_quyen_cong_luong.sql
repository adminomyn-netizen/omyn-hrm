-- Chị Lâm 11/12/2026: cho kế toán Nhài vào phần công lương (bảng công, lương, phiếu lương, BHXH/phụ cấp,
-- vi phạm, quỹ phép, chi phí, báo cáo công lương, tăng ca, thưởng/hoa hồng, ngân sách quỹ lương, tạm ứng)
-- mà KHÔNG thành Quản trị (Quản trị thấy cả hồ sơ, hợp đồng, phê duyệt...).
-- Bật cờ này cho nhân viên nào thì người đó (vai trò nhan_vien, chưa nghỉ) được xem và nhập các màn công lương.
-- Duyệt bảng lương, đặt khấu trừ 10% và duyệt đơn từ vẫn giữ nguyên như cũ (không mở theo cờ này).
alter table public.nhan_vien add column if not exists quyen_cong_luong boolean not null default false;

comment on column public.nhan_vien.quyen_cong_luong is
  'Được vào phần công lương mà không phải Quản trị (chị Lâm 11/12/2026, cho kế toán Nhài).';

-- Bật cho kế toán Nguyễn Thị Nhài (khối Tài chính - Kế toán).
update public.nhan_vien set quyen_cong_luong = true where id = '33fc589d-5672-46e7-98f5-976797a81ead';
