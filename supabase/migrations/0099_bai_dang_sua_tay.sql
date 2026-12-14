-- Chị Phượng 14/12/2026: sửa được nội dung bài đăng tuyển dụng (trước đây chỉ có bản tự soạn, chỉ đọc).
-- Trống = dùng bản tự soạn từ tin.
alter table public.tin_tuyen_dung add column if not exists bai_dang text;
comment on column public.tin_tuyen_dung.bai_dang is 'Nội dung bài đăng sửa tay; null = dùng bản tự soạn.';
