-- 0104: Đặt hàng nhà máy → sản xuất → hàng về kho, và Đào tạo đại lý (19/12/2026). Chỉ tạo bảng/cột, không nạp số liệu.
-- Nguồn: QC-VHSP-2026 Điều 10 (QT13), Điều 11.2–11.3 (QT03); QC-TCKT-2026 Điều 4.2; QT.01.01 B9; QT.06.06 B1; QC-KD-2026 Điều 5.3; QC-OMYN-2026 Điều 10.1.
-- Cổng chặn (công bố, video mở kiện, tài liệu đào tạo đã duyệt) kiểm ở máy chủ (src/lib/dat-hang-nha-may.ts, src/lib/dao-tao-dai-ly.ts); bảng chỉ giữ ràng buộc dữ liệu.

-- 1) Đơn đặt hàng gửi nhà máy (nhà cung cấp OEM/ODM).
create table public.kho_don_dat_hang (
  id uuid primary key default gen_random_uuid(),
  ma_don text not null check (length(btrim(ma_don)) > 0),
  nha_cung_cap_id uuid not null references public.tc_nha_cung_cap (id) on delete restrict,
  san_pham_id uuid not null references public.sp_san_pham (id) on delete restrict,
  -- QC-VHSP Điều 10.3: chỉ mẫu thử phi mậu dịch phục vụ R&D được miễn điều kiện Phiếu công bố.
  loai_don text not null default 'Thương mại' check (loai_don in ('Thương mại', 'Mẫu thử R&D phi mậu dịch')),
  -- Hàng nhập khẩu thì bắt buộc video mở kiện khi nhập kho (QC-TCKT Điều 4.2).
  nhap_khau boolean not null default true,
  so_luong int not null check (so_luong > 0),
  moq int check (moq is null or moq > 0),
  etd date,
  eta date,
  nguoi_phu_trach_id uuid references public.nhan_vien (id) on delete set null,
  -- QC-VHSP Điều 10.2 gạch 2: đã phối hợp Phòng TC–KT xác nhận khả năng cân đối dòng tiền.
  da_xac_nhan_dong_tien boolean not null default false,
  buoc text not null default 'Lập kế hoạch' check (buoc in ('Lập kế hoạch', 'Trình duyệt', 'Đặt cọc sản xuất', 'Đang sản xuất', 'Đã xuất hàng', 'Mở tờ khai, thông quan', 'Đã về kho', 'Huỷ')),
  ghi_chu text,
  tao_luc timestamptz not null default now(),
  check (eta is null or etd is null or eta >= etd)
);
create unique index kho_don_dat_hang_ma_idx on public.kho_don_dat_hang (ma_don);
create index kho_don_dat_hang_sp_idx on public.kho_don_dat_hang (san_pham_id);

-- 2) Mốc sản xuất tại nhà máy: đúng 5 mốc của QC-VHSP Điều 11.2 gạch 1.
create table public.kho_don_dat_hang_moc (
  id uuid primary key default gen_random_uuid(),
  don_id uuid not null references public.kho_don_dat_hang (id) on delete cascade,
  thu_tu int not null check (thu_tu between 1 and 5),
  moc text not null check (moc in ('Đặt cọc', 'In bao bì', 'Chiết rót', 'Đóng thùng', 'Kiểm tra trước xuất hàng (Pre-shipment Inspection)')),
  ngay_ke_hoach date,
  ngay_thuc_te date,
  ghi_chu text,
  unique (don_id, moc)
);

-- 3) Bộ chứng từ nhập khẩu: mở rộng sổ chứng từ xuất nhập khẩu có sẵn, gắn vào đơn đặt hàng.
-- QC-VHSP Điều 11.2 gạch 2 kể: Invoice, Packing List, Bill of Lading, C/O, Phiếu công bố. Sổ cũ đã có Hoá đơn, Packing list, Vận đơn; thêm C/O và Phiếu công bố.
alter table public.tc_chung_tu_xnk add column don_dat_hang_id uuid references public.kho_don_dat_hang (id) on delete set null;
create index tc_chung_tu_xnk_don_idx on public.tc_chung_tu_xnk (don_dat_hang_id) where don_dat_hang_id is not null;
alter table public.tc_chung_tu_xnk drop constraint if exists tc_chung_tu_xnk_loai_check;
alter table public.tc_chung_tu_xnk add constraint tc_chung_tu_xnk_loai_check check (loai in ('Tờ khai', 'Hoá đơn', 'Vận đơn', 'Packing list', 'C/O', 'Phiếu công bố', 'Khác'));

-- 4) Biên bản kiểm nhận (BM07, QC-TCKT Điều 4.2): mỗi số lô một dòng. Đã xác nhận thì tạo dòng ở Sổ lô hàng (kho_lo_hang).
create table public.kho_bien_ban_kiem_nhan (
  id uuid primary key default gen_random_uuid(),
  don_id uuid not null references public.kho_don_dat_hang (id) on delete restrict,
  ngay date not null,
  so_theo_chung_tu int not null check (so_theo_chung_tu >= 0),
  thuc_nhan int not null check (thuc_nhan >= 0),
  chenh_lech int generated always as (thuc_nhan - so_theo_chung_tu) stored,
  so_lo text,
  ngay_san_xuat date,
  han_dung date,
  so_coa text,
  bao_bi text,
  link_video text,
  nguoi_kiem_id uuid references public.nhan_vien (id) on delete set null,
  trang_thai text not null default 'Nháp' check (trang_thai in ('Nháp', 'Đã xác nhận')),
  lo_hang_id uuid references public.kho_lo_hang (id) on delete set null,
  ghi_chu text,
  tao_luc timestamptz not null default now(),
  check (han_dung is null or ngay_san_xuat is null or han_dung > ngay_san_xuat)
);
create index kho_bien_ban_kiem_nhan_don_idx on public.kho_bien_ban_kiem_nhan (don_id);

-- QT.06.06 B1: ghi từng số lô kèm ngày sản xuất, hạn dùng, số lượng và số COA tương ứng. Sổ lô hàng chưa có cột COA.
alter table public.kho_lo_hang add column so_coa text;

-- 5) Đào tạo đại lý (QC-KD-2026 Điều 5.3): buổi đào tạo và người tham dự theo từng đại lý.
create table public.kd_dao_tao_dai_ly (
  id uuid primary key default gen_random_uuid(),
  chu_de text not null check (length(btrim(chu_de)) > 0),
  hinh_thuc text not null check (hinh_thuc in ('Online qua Zoom', 'Offline tại cơ sở đối tác')),
  ngay date not null,
  dia_diem text,
  nguoi_dao_tao_id uuid references public.nhan_vien (id) on delete set null,
  nguoi_dao_tao_ngoai text,
  link_tai_lieu text,
  -- QC-OMYN-2026 Điều 10.1: tài liệu đào tạo bán hàng phải được Bộ phận Vận hành kiểm tra trước khi xuất bản.
  tai_lieu_da_duyet boolean not null default false,
  nguoi_duyet_tai_lieu_id uuid references public.nhan_vien (id) on delete set null,
  ngay_duyet_tai_lieu date,
  trang_thai text not null default 'Dự kiến' check (trang_thai in ('Dự kiến', 'Đã chốt lịch', 'Đã diễn ra', 'Huỷ')),
  ghi_chu text,
  tao_luc timestamptz not null default now()
);
create index kd_dao_tao_dai_ly_ngay_idx on public.kd_dao_tao_dai_ly (ngay desc);

create table public.kd_dao_tao_dai_ly_tham_du (
  id uuid primary key default gen_random_uuid(),
  buoi_id uuid not null references public.kd_dao_tao_dai_ly (id) on delete cascade,
  dai_ly_id uuid not null references public.kd_dai_ly (id) on delete restrict,
  trang_thai text not null default 'Đã mời' check (trang_thai in ('Đã mời', 'Đã xác nhận tham dự', 'Đã tham dự', 'Vắng')),
  xac_nhan_luc timestamptz,
  phan_hoi text,
  tao_luc timestamptz not null default now(),
  unique (buoi_id, dai_ly_id)
);

-- Chỉ máy chủ (service role) đọc/ghi, giống các sổ nghiệp vụ khác (0037, 0038).
do $$
declare t text;
begin
  foreach t in array array['kho_don_dat_hang', 'kho_don_dat_hang_moc', 'kho_bien_ban_kiem_nhan', 'kd_dao_tao_dai_ly', 'kd_dao_tao_dai_ly_tham_du'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_chi_may_chu', t);
    execute format('create policy %I on public.%I for select to authenticated using (false)', t || '_chi_may_chu', t);
  end loop;
end $$;
