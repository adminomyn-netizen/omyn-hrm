-- 0100: Nội quy & chính sách thêm nhóm quy chế các bộ phận, biểu mẫu chung, quy chế và biểu mẫu tài chính (chị Nhài gửi 17/12/2026).
alter table public.noi_quy_tai_lieu drop constraint if exists noi_quy_tai_lieu_loai_check;
alter table public.noi_quy_tai_lieu add constraint noi_quy_tai_lieu_loai_check
  check (loai in ('noi_quy', 'thuong_phat', 'hop_dong_mau', 'khac', 'quy_che', 'bieu_mau', 'quy_che_tai_chinh', 'bieu_mau_tai_chinh'));
