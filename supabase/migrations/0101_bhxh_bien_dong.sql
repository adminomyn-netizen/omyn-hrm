-- 0101 — Đưa hai bảng tính của chị Phượng vào phần mềm (18/12/2026):
--   A) "Theo dõi nhân sự 2026": chỉ lưu 4 cột riêng của BHXH (đóng từ tháng, lương đóng BH, trạng thái báo, ghi chú).
--      Họ tên, khối, chức vụ, ngày vào, trạng thái, ngày ký HĐLĐ đọc thẳng từ nhan_vien + hop_dong_lao_dong, không chép lại.
--   B) "Biến động nhân sự 2026": nhật ký từng biến động (tuyển mới, ký HĐLĐ…), xoá mềm, mọi thay đổi ghi vào nhan_su_lich_su.
-- Chỉ thêm bảng mới (không đụng bảng cũ). FORCE RLS, chỉ máy chủ (khoá service) đọc/ghi, như các sổ HR khác (0022, 0067).

create table public.bhxh_nhan_vien (
  id uuid primary key default gen_random_uuid(),
  nhan_vien_id uuid not null unique references public.nhan_vien (id) on delete cascade,
  -- Luôn là ngày mùng 1 của tháng bắt đầu đóng; giao diện hiện MM/YYYY.
  dong_tu_thang date check (dong_tu_thang is null or extract(day from dong_tu_thang) = 1),
  luong_dong_bh numeric(14, 0) check (luong_dong_bh is null or luong_dong_bh >= 0),
  trang_thai_bao text not null default 'Chưa báo tăng' check (trang_thai_bao in ('Chưa báo tăng', 'Đã báo tăng', 'Đã báo giảm', 'Không đóng')),
  ghi_chu text check (ghi_chu is null or char_length(ghi_chu) <= 500),
  cap_nhat_luc timestamptz not null default now(),
  cap_nhat_boi uuid
);

create table public.bien_dong_nhan_su (
  id uuid primary key default gen_random_uuid(),
  ngay date not null,
  nhan_vien_id uuid not null references public.nhan_vien (id) on delete cascade,
  loai text not null check (loai in ('Tuyển mới', 'Ký HĐLĐ', 'Chuyển chính thức', 'Điều chuyển', 'Thay đổi lương', 'Nghỉ việc', 'Khác')),
  noi_dung text check (noi_dung is null or char_length(noi_dung) <= 500),
  bao_bhxh text check (bao_bhxh is null or char_length(bao_bhxh) <= 120),
  ghi_chu text check (ghi_chu is null or char_length(ghi_chu) <= 500),
  tao_luc timestamptz not null default now(),
  tao_boi uuid,
  sua_luc timestamptz,
  sua_boi uuid,
  -- Xoá mềm: dòng vẫn còn để tra lại, chỉ ẩn khỏi nhật ký.
  xoa_luc timestamptz,
  xoa_boi uuid
);
create index bien_dong_nhan_su_ngay_idx on public.bien_dong_nhan_su (ngay desc, tao_luc desc) where xoa_luc is null;
create index bien_dong_nhan_su_nv_idx on public.bien_dong_nhan_su (nhan_vien_id);

do $$
declare t text;
begin
  foreach t in array array['bhxh_nhan_vien', 'bien_dong_nhan_su'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_chi_may_chu', t);
    execute format('create policy %I on public.%I for select to authenticated using (false)', t || '_chi_may_chu', t);
  end loop;
end $$;
