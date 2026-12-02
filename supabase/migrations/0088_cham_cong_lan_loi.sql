-- 0088: GHI LẠI MỖI LẦN CHẤM CÔNG BỊ TỪ CHỐI. Trước đây lần chấm lỗi không để lại dấu vết nên không biết vì sao chị Nhài (2/12) không chấm được:
-- GPS bị chặn, GPS kém, hay thật sự ngoài phạm vi. Chỉ ghi lý do, khoảng cách, độ chính xác và loại thiết bị; KHÔNG lưu toạ độ.
create table public.cham_cong_lan_loi (
  id uuid primary key default gen_random_uuid(),
  nhan_vien_id uuid references public.nhan_vien(id) on delete cascade,
  loai text not null check (loai in ('vao', 'ra')),
  ly_do text not null,
  khoang_cach_m int,
  do_chinh_xac_m int,
  ban_kinh_m int,
  co_toa_do boolean not null default false,
  loi_gps text,
  thiet_bi text,
  tao_luc timestamptz not null default now()
);
create index cham_cong_lan_loi_nv_tao on public.cham_cong_lan_loi (nhan_vien_id, tao_luc desc);
alter table public.cham_cong_lan_loi enable row level security;
alter table public.cham_cong_lan_loi force row level security;
create policy cham_cong_lan_loi_chi_may_chu on public.cham_cong_lan_loi for select to authenticated using (false);
