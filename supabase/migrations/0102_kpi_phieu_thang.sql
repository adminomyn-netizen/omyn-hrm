-- 0102: Phiếu chấm KPI tháng theo SỐ VIỆC (Quyết định 0112/2026/QĐ-OMYN "Cơ chế KPI vị trí Hành chính nhân sự", 01/12/2026).
--   - Cơ chế KPI có thêm cách tính: 'ty_le' (như cũ: Ban lãnh đạo chấm % hoàn thành từng nhóm, mức hưởng theo thang điểm)
--     hoặc 'so_viec' (người lao động tự kê số việc phải làm / việc đạt, người chấm đối chiếu và chốt; tỷ lệ hưởng = tổng tỷ lệ đạt, dưới ngưỡng = 0).
--   - quy_kpi_pt: quỹ KPI = lương thỏa thuận × quy_kpi_pt %; nguong_huong_pt: tổng đạt dưới ngưỡng thì hưởng 0%.
--   - Hai bảng mới: kpi_phieu_thang (một phiếu / người / tháng) và kpi_phieu_dong (một dòng / chỉ tiêu).
--   - bang_luong.ty_le_ht_kpi đổi int → numeric(5,2) để % hoàn thành KPI giữ được số lẻ (91,8% hay 70,62% khi làm không đủ tháng);
--     làm tròn về số nguyên thì phiếu lương lệch phiếu KPI tới vài nghìn đồng. Giá trị cũ (số nguyên) giữ nguyên.
-- Không đụng dữ liệu lương / thỏa thuận lương của ai. Không đổi tỷ trọng, tên các chỉ tiêu đã nhập.

-- ───────── 1. Cơ chế: cách tính, quỹ KPI, ngưỡng hưởng ─────────
alter table public.kpi_co_che_vi_tri
  add column if not exists cach_tinh text not null default 'ty_le' check (cach_tinh in ('ty_le', 'so_viec')),
  add column if not exists quy_kpi_pt numeric(5,2) not null default 5 check (quy_kpi_pt >= 0 and quy_kpi_pt <= 100),
  add column if not exists nguong_huong_pt numeric(5,2) not null default 50 check (nguong_huong_pt >= 0 and nguong_huong_pt <= 100);

-- Cơ chế "hành chính nhân sự" (riêng chị Phạm Thị Phượng) theo QĐ 0112/2026/QĐ-OMYN.
update public.kpi_co_che_vi_tri set cach_tinh = 'so_viec', quy_kpi_pt = 5, nguong_huong_pt = 50
  where id = 'b05946ea-0bcc-4c69-9825-d4293581a139';

-- Nguyên tắc (Điều 2, 4, 5, 6) và quy trình (Điều 8): chỉ điền khi đang trống, không ghi đè chữ đã có.
update public.kpi_co_che_vi_tri set nguyen_tac = $nt$Theo Quyết định 0112/2026/QĐ-OMYN. Áp dụng cho người lao động đã ký hợp đồng lao động chính thức; không áp dụng trong thời gian thử việc.

Nguyên tắc đánh giá (Điều 2)
1. Kết quả công việc được lượng hóa thành tỷ lệ hoàn thành trên thang 100%, phân bổ cho 05 chỉ tiêu theo tỷ trọng.
2. Kết quả từng chỉ tiêu = số công việc hoàn thành đạt yêu cầu ÷ số công việc phải thực hiện trong tháng. Công việc không đáp ứng tiêu chí của chỉ tiêu thì không được tính vào số việc đạt.
3. Tháng không phát sinh công việc thuộc một chỉ tiêu và được Phó Giám đốc xác nhận thì chỉ tiêu đó được tính đủ tỷ trọng.
4. Quỹ KPI hằng tháng bằng 5% mức lương thỏa thuận; KPI thực nhận bằng quỹ KPI nhân với tỷ lệ hưởng.

Tỷ lệ hưởng (Điều 4)
Tỷ lệ hưởng KPI = tổng tỷ lệ đạt của 05 chỉ tiêu (ví dụ tổng đạt 91,8% thì hưởng 91,8% quỹ KPI). Tổng đạt dưới 50% thì tỷ lệ hưởng là 0%.

Công thức (Điều 5)
1. Tỷ lệ đạt của chỉ tiêu = Tỷ trọng × (Số công việc đạt ÷ Số công việc phải thực hiện).
2. Tỷ lệ hưởng = Tổng tỷ lệ đạt của 05 chỉ tiêu (tối đa 100%; bằng 0% nếu dưới 50%).
3. KPI thực nhận = Lương thỏa thuận × 5% × Tỷ lệ hưởng (tháng làm việc đủ).
4. Tỷ lệ đạt từng chỉ tiêu làm tròn một chữ số thập phân; KPI thực nhận làm tròn đến hàng nghìn đồng.

Làm việc không đủ tháng (Điều 6)
1. Quỹ KPI = Lương thỏa thuận × 5% × (Số ngày làm việc thực tế ÷ Số ngày làm việc tiêu chuẩn của tháng) — áp dụng khi vào làm giữa tháng, nghỉ việc giữa tháng, nghỉ không lương, nghỉ ốm hưởng BHXH…
2. Ngày nghỉ lễ, nghỉ phép năm và các ngày nghỉ khác được hưởng nguyên lương được tính là ngày làm việc thực tế.
3. Chỉ đánh giá các công việc phát sinh trong thời gian làm việc thực tế.
4. Chuyển từ thử việc sang chính thức trong tháng: KPI chỉ tính cho các ngày làm việc chính thức; ngày thử việc không tính vào ngày làm việc thực tế.
5. Nghỉ việc giữa tháng: đánh giá và chi trả KPI theo số ngày làm việc thực tế cùng kỳ quyết toán tiền lương.$nt$
  where id = 'b05946ea-0bcc-4c69-9825-d4293581a139' and (nguyen_tac is null or btrim(nguyen_tac) = '');

update public.kpi_co_che_vi_tri set quy_trinh = $qt$Quy trình đánh giá và chi trả (Điều 8, QĐ 0112/2026/QĐ-OMYN)
1. Ngày 01 hằng tháng: người lao động tự đánh giá kết quả công việc của tháng liền trước và nộp Phiếu chấm KPI (KPI → Phiếu chấm KPI tháng).
2. Từ ngày 01 đến ngày 02: Phó Giám đốc kiểm tra, đối chiếu và chấm kết quả.
3. Ngày 03: hai bên thống nhất và chốt kết quả; không thống nhất thì kết quả do Phó Tổng Giám đốc quyết định và báo cáo Tổng Giám đốc khi cần.
4. Từ ngày 05 đến ngày 10: Công ty chi trả KPI của tháng được đánh giá cùng kỳ thanh toán lương.

Trách nhiệm (Điều 9): người lao động kê khai trung thực, đầy đủ và lưu giữ minh chứng; Phó Tổng Giám đốc đánh giá khách quan, công bằng, đúng thời hạn và chịu trách nhiệm về kết quả.$qt$
  where id = 'b05946ea-0bcc-4c69-9825-d4293581a139' and (quy_trinh is null or btrim(quy_trinh) = '');

-- ───────── 2. Phiếu chấm KPI tháng ─────────
create table public.kpi_phieu_thang (
  id uuid primary key default gen_random_uuid(),
  nhan_vien_id uuid not null references public.nhan_vien (id) on delete cascade,
  co_che_id uuid not null references public.kpi_co_che_vi_tri (id) on delete restrict,
  thang date not null check (extract(day from thang) = 1),                        -- ngày đầu tháng được đánh giá
  trang_thai text not null default 'nhap' check (trang_thai in ('nhap', 'da_nop', 'da_cham', 'da_chot')),
  ngay_thuc_te numeric(4,1) check (ngay_thuc_te is null or ngay_thuc_te >= 0),    -- ngày làm việc chính thức thực tế (phép, lễ hưởng lương tính là làm)
  ngay_chuan numeric(4,1) check (ngay_chuan is null or (ngay_chuan > 0 and ngay_chuan <= 31)),
  luong_thoa_thuan numeric(14,0) check (luong_thoa_thuan is null or luong_thoa_thuan >= 0), -- chụp lại lúc chấm/chốt
  quy_kpi_pt numeric(5,2) check (quy_kpi_pt is null or (quy_kpi_pt >= 0 and quy_kpi_pt <= 100)),
  ty_le_huong numeric(5,1) check (ty_le_huong is null or (ty_le_huong >= 0 and ty_le_huong <= 100)),
  kpi_thuc_nhan numeric(14,0) check (kpi_thuc_nhan is null or kpi_thuc_nhan >= 0),
  ghi_chu_nv text check (ghi_chu_nv is null or length(ghi_chu_nv) <= 2000),
  ghi_chu_nguoi_cham text check (ghi_chu_nguoi_cham is null or length(ghi_chu_nguoi_cham) <= 2000),
  nop_luc timestamptz,
  cham_luc timestamptz,
  chot_luc timestamptz,
  nguoi_cham uuid references auth.users (id) on delete set null,
  nguoi_chot uuid references auth.users (id) on delete set null,
  tao_luc timestamptz not null default now(),
  cap_nhat_luc timestamptz not null default now(),
  unique (nhan_vien_id, thang),
  check (ngay_thuc_te is null or ngay_chuan is null or ngay_thuc_te <= ngay_chuan)
);
create index kpi_phieu_thang_thang_idx on public.kpi_phieu_thang (thang, trang_thai);

create table public.kpi_phieu_dong (
  id uuid primary key default gen_random_uuid(),
  phieu_id uuid not null references public.kpi_phieu_thang (id) on delete cascade,
  nhom_id uuid not null references public.kpi_co_che_nhom (id) on delete restrict,
  ty_trong numeric(5,2) not null check (ty_trong > 0 and ty_trong <= 100),        -- tỷ trọng tại lúc lập phiếu
  -- Người lao động tự kê
  tu_phai_lam int check (tu_phai_lam is null or tu_phai_lam between 0 and 9999),
  tu_dat int check (tu_dat is null or tu_dat between 0 and 9999),
  tu_khong_phat_sinh boolean not null default false,
  minh_chung text check (minh_chung is null or length(minh_chung) <= 2000),
  -- Người chấm đối chiếu (số chính thức)
  phai_lam int check (phai_lam is null or phai_lam between 0 and 9999),
  dat int check (dat is null or dat between 0 and 9999),
  khong_phat_sinh boolean not null default false,                                 -- người chấm xác nhận tháng không phát sinh việc
  ty_le_dat numeric(5,1) check (ty_le_dat is null or (ty_le_dat >= 0 and ty_le_dat <= 100)),
  cap_nhat_luc timestamptz not null default now(),
  unique (phieu_id, nhom_id),
  check (tu_dat is null or tu_phai_lam is null or tu_dat <= tu_phai_lam),
  check (dat is null or phai_lam is null or dat <= phai_lam),
  check (not khong_phat_sinh or coalesce(phai_lam, 0) = 0),
  check (not tu_khong_phat_sinh or coalesce(tu_phai_lam, 0) = 0)
);
create index kpi_phieu_dong_phieu_idx on public.kpi_phieu_dong (phieu_id);

do $$
declare t text;
begin
  foreach t in array array['kpi_phieu_thang', 'kpi_phieu_dong'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_chi_may_chu', t);
    execute format('create policy %I on public.%I for select to authenticated using (false)', t || '_chi_may_chu', t);
  end loop;
end $$;

-- Phiếu có lương thỏa thuận và số tiền KPI: nhật ký chỉ ghi mã dòng (như hồ sơ cá nhân, 0012), không ghi số tiền.
create trigger nk_kpi_phieu_thang after insert or update or delete on public.kpi_phieu_thang
  for each row execute function private.ghi_nhat_ky_an();
create trigger nk_kpi_phieu_dong after insert or update or delete on public.kpi_phieu_dong
  for each row execute function private.ghi_nhat_ky();

-- ───────── 3. % hoàn thành KPI trong dòng lương giữ được 2 số lẻ ─────────
alter table public.bang_luong alter column ty_le_ht_kpi type numeric(5,2) using ty_le_ht_kpi::numeric(5,2);
