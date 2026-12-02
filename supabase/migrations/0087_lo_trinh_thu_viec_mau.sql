-- 0087: LỘ TRÌNH THỬ VIỆC SỬA ĐƯỢC. Trước đây 15 việc mẫu viết cứng trong mã nguồn nên Nhân sự không sửa được.
-- Thêm bảng việc mẫu (sửa ở màn "Lộ trình thử việc mẫu"), người mới thêm sau này lấy theo bảng này; việc của từng người sửa/xoá được ngay trên trang người đó.
-- Thêm nhật ký thay đổi cho việc của từng người (trước đây chưa có). Không đổi dữ liệu cũ.
create table public.onb_nhiem_vu_mau (
  id uuid primary key default gen_random_uuid(),
  giai_doan text not null check (giai_doan in ('Trước ngày 1', 'Tuần 1', 'Ngày 30', 'Ngày 60')),
  noi_dung text not null check (length(btrim(noi_dung)) > 0),
  thu_tu int not null default 0,
  hoat_dong boolean not null default true,
  tao_luc timestamptz not null default now()
);
alter table public.onb_nhiem_vu_mau enable row level security;
alter table public.onb_nhiem_vu_mau force row level security;
create policy onb_nhiem_vu_mau_chi_may_chu on public.onb_nhiem_vu_mau for select to authenticated using (false);
create trigger nk_onb_nhiem_vu_mau after insert or update or delete on public.onb_nhiem_vu_mau
  for each row execute function private.ghi_nhat_ky();
create trigger nk_onb_nhiem_vu after insert or update or delete on public.onb_nhiem_vu
  for each row execute function private.ghi_nhat_ky();

insert into public.onb_nhiem_vu_mau (giai_doan, noi_dung, thu_tu) values
  ('Trước ngày 1', 'Gửi form thông tin cá nhân và danh sách giấy tờ cần nộp', 0),
  ('Trước ngày 1', 'Tạo tài khoản Omyn, email công ty và quyền hệ thống', 1),
  ('Trước ngày 1', 'Chuẩn bị chỗ ngồi, thiết bị và gửi lịch ngày đầu tiên', 2),
  ('Tuần 1', 'Chào mừng, giới thiệu công ty, văn hoá và nội quy', 3),
  ('Tuần 1', 'Giới thiệu đội ngũ và mentor kèm cặp', 4),
  ('Tuần 1', 'Ký hợp đồng thử việc và cam kết bảo mật (NDA)', 5),
  ('Tuần 1', 'Đào tạo quy trình, phần mềm và bàn giao thiết bị', 6),
  ('Tuần 1', 'Thống nhất mục tiêu 30 ngày đầu với quản lý', 7),
  ('Ngày 30', 'Mentor đánh giá 30 ngày', 8),
  ('Ngày 30', 'Nhân sự trao đổi 1-1: khó khăn, điều cần hỗ trợ', 9),
  ('Ngày 30', 'Thống nhất mục tiêu 30 ngày tiếp theo', 10),
  ('Ngày 60', 'Mentor đánh giá 60 ngày', 11),
  ('Ngày 60', 'Quản lý và Nhân sự đánh giá cuối thử việc', 12),
  ('Ngày 60', 'Quyết định lên chính thức hoặc kết thúc thử việc', 13),
  ('Ngày 60', 'Ký hợp đồng chính thức và cập nhật hồ sơ nhân sự', 14);
