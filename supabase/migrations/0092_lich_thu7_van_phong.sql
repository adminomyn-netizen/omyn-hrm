-- 0092: LỊCH THỨ BẢY ĐI LÀM CỦA KHỐI VĂN PHÒNG (Nội quy + Quy chế lương Omyn, hiệu lực 01/12/2026).
-- Công chuẩn văn phòng = thứ Hai–thứ Sáu + số thứ Bảy được bố trí đi làm trong tháng. Nhân sự tick các thứ Bảy đi làm từng tháng.
-- Tháng chưa có dòng ở bảng này thì giữ cách cũ (trừ cố định `t7_nghi_moi_thang` thứ Bảy), nên các kỳ cũ không đổi.
create table public.lich_thu7_thang (
  nam int not null check (nam between 2024 and 2100),
  thang int not null check (thang between 1 and 12),
  ngay_lam date[] not null default '{}',
  cap_nhat_luc timestamptz not null default now(),
  primary key (nam, thang)
);
alter table public.lich_thu7_thang enable row level security;
alter table public.lich_thu7_thang force row level security;
create policy lich_thu7_thang_chi_may_chu on public.lich_thu7_thang for select to authenticated using (false);
create trigger nk_lich_thu7_thang after insert or update or delete on public.lich_thu7_thang
  for each row execute function private.ghi_nhat_ky();
