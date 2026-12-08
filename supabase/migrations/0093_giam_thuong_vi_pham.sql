-- 0093: GIẢM THƯỞNG THEO LỖI VI PHẠM (Quy chế khen thưởng và xử lý vi phạm Omyn, mục III.2; Quy chế lương Điều 4.3; hiệu lực 01/12/2026).
-- Mỗi lỗi giảm trừ vào Lương KPI của tháng phát sinh (không phải tiền phạt; không trừ lương chức danh, phụ cấp, hoa hồng).
-- Lương KPI sau giảm trừ thấp nhất bằng 0. Khoản bị giảm trừ được trích vào Quỹ phúc lợi do Công đoàn quản lý.
-- Phần mềm tự đề xuất lỗi đi muộn/về sớm/quên chấm công từ dữ liệu chấm công (trạng thái chờ xác nhận); Nhân sự xác nhận mới tính vào lương.
create table public.vi_pham_danh_muc (
  ma text primary key,
  stt int not null,
  ten text not null check (length(btrim(ten)) > 0),
  muc_tien bigint not null check (muc_tien >= 0),
  thu_tu int not null default 0,
  hoat_dong boolean not null default true
);
alter table public.vi_pham_danh_muc enable row level security;
alter table public.vi_pham_danh_muc force row level security;
create policy vi_pham_danh_muc_chi_may_chu on public.vi_pham_danh_muc for select to authenticated using (false);
create trigger nk_vi_pham_danh_muc after insert or update or delete on public.vi_pham_danh_muc
  for each row execute function private.ghi_nhat_ky();

-- Nguyên văn bảng "Mức giảm thưởng theo lỗi" (27 dòng); dòng có nhiều mức tách thành nhiều mã.
insert into public.vi_pham_danh_muc (ma, stt, ten, muc_tien, thu_tu) values
  ('muon_som_1_10', 1, 'Đi muộn/về sớm không phép: 1–10 phút', 100000, 10),
  ('muon_som_11_20', 1, 'Đi muộn/về sớm không phép: 11–20 phút', 200000, 11),
  ('muon_som_21_30', 1, 'Đi muộn/về sớm không phép: 21–30 phút', 300000, 12),
  ('quen_cham_cong', 2, 'Quên chấm công mà không giải trình trên phần mềm quản lý nhân sự', 100000, 20),
  ('roi_vi_tri', 3, 'Ra ngoài, rời vị trí, check-in rồi bỏ đi khi chưa được phép', 100000, 30),
  ('viec_rieng', 4, 'Làm việc riêng trong giờ (đã bị nhắc nhở)', 100000, 40),
  ('ngu_trong_gio', 5, 'Ngủ trong giờ làm việc', 50000, 50),
  ('hop_muon_quan_ly', 6, 'Họp muộn: họp do quản lý chủ trì', 100000, 60),
  ('hop_muon_noi_bo', 6, 'Họp muộn: họp nội bộ', 50000, 61),
  ('dien_thoai_truoc_khach', 7, 'Dùng điện thoại riêng trước mặt khách', 100000, 70),
  ('on_ao_khi_co_khach', 8, 'Nói chuyện phiếm, kêu ca, đùa giỡn, gọi to khi có khách', 100000, 80),
  ('cai_nhau', 9, 'Cãi nhau, la hét với đồng nghiệp', 200000, 90),
  ('trang_phuc', 10, 'Trang phục không lịch sự, mặc đồ ở nhà (đồ ngủ, áo ba lỗ…), quần đùi, váy hoặc quần quá ngắn, áo hở bụng, hở lưng, trang phục in hình hoặc chữ phản cảm', 100000, 100),
  ('choi_game_mxh', 11, 'Chơi game, xem phim, lướt mạng xã hội trong giờ làm', 50000, 110),
  ('ve_sinh', 12, 'Không vệ sinh khu vực, thiết bị; vứt rác bừa, không đổ rác cuối ca', 100000, 120),
  ('khoa_cua', 13, 'Không đóng, khóa văn phòng và cửa kho', 100000, 130),
  ('tat_thiet_bi', 14, 'Không tắt thiết bị khi không dùng hoặc khi hết giờ', 100000, 140),
  ('thiet_bi_qua_dem', 15, 'Để thiết bị chạy qua đêm, ngày nghỉ', 500000, 150),
  ('xa_nuoc', 16, 'Xả nước lãng phí', 50000, 160),
  ('tester_sai_muc_dich', 17, 'Dùng tester, hàng mẫu, quà khuyến mại sai mục đích', 100000, 170),
  ('bao_cao_bsc', 18, 'Không làm báo cáo công việc/BSC', 100000, 180),
  ('ke_hoach_ngay', 19, 'Không điền báo cáo kế hoạch ngày', 30000, 190),
  ('email', 20, 'Không trả lời email trong 24 giờ; email thiếu chữ ký', 100000, 200),
  ('sai_quy_trinh', 21, 'Sai quy trình kho, lên đơn, đối soát (chưa gây thiệt hại)', 100000, 210),
  ('thieu_thong_tin_kh', 22, 'Thiếu thông tin khách hàng, đơn hàng trên hệ thống', 50000, 220),
  ('nuoc_cho_khach', 23, 'Không chuẩn bị nước khi có khách (người được phân công)', 100000, 230),
  ('tra_loi_cham_hc', 24, 'Bán online: trả lời khách chậm quá 5 phút (giờ hành chính)', 100000, 240),
  ('tra_loi_cham_toi', 24, 'Bán online: trả lời khách chậm quá 15 phút (trong ca trực tối được phân công và duyệt tăng ca)', 100000, 241),
  ('khach_nhan_cuoi', 25, 'Bán online: để khách nhắn cuối; không gắn tag; không điền báo cáo lead, doanh thu ngày', 50000, 250),
  ('bao_gia_sai', 26, 'Báo giá thấp hơn chính sách; trả lời sai thông tin sản phẩm', 100000, 260),
  ('coc_loc', 27, 'Trả lời khách cộc lốc, thiếu tôn trọng', 500000, 270),
  -- Không có trong bảng mức: dùng khi đi muộn/về sớm quá 30 phút (Nội quy: khiển trách bằng văn bản). Mức 0, Nhân sự tự nhập nếu Ban lãnh đạo quyết.
  ('muon_som_tren_30', 1, 'Đi muộn/về sớm không phép quá 30 phút (Nội quy: xem xét khiển trách bằng văn bản)', 0, 13);

create table public.vi_pham (
  id uuid primary key default gen_random_uuid(),
  nhan_vien_id uuid not null references public.nhan_vien(id) on delete cascade,
  ngay date not null,
  ma text not null references public.vi_pham_danh_muc(ma),
  so_tien bigint not null check (so_tien >= 0),
  nguon text not null default 'thu_cong' check (nguon in ('tu_dong', 'thu_cong')),
  trang_thai text not null default 'cho_xac_nhan' check (trang_thai in ('cho_xac_nhan', 'da_xac_nhan', 'huy')),
  can_cu text,
  ghi_chu text,
  -- Khoá chống đề xuất trùng cho lỗi tự phát hiện (vd "muon:<nhân viên>:<ngày>"). Đã huỷ thì không đề xuất lại.
  khoa_tu_dong text unique,
  tao_boi uuid,
  tao_luc timestamptz not null default now(),
  xu_ly_boi uuid,
  xu_ly_luc timestamptz
);
create index vi_pham_nv_ngay on public.vi_pham (nhan_vien_id, ngay);
alter table public.vi_pham enable row level security;
alter table public.vi_pham force row level security;
create policy vi_pham_chi_may_chu on public.vi_pham for select to authenticated using (false);
create trigger nk_vi_pham after insert or update or delete on public.vi_pham
  for each row execute function private.ghi_nhat_ky();

-- Tổng giảm thưởng đã xác nhận của tháng, trừ vào Lương KPI (kỳ cũ = 0 nên không đổi).
alter table public.bang_luong add column giam_tru_kpi bigint not null default 0 check (giam_tru_kpi >= 0);
