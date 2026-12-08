-- Người thử việc tự ghi chú / dẫn chứng cho từng việc (nhiều kết quả không gắn được link).
alter table public.onb_nhiem_vu add column if not exists ghi_chu_nguoi_lam text;
