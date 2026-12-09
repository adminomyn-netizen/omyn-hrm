-- File hợp đồng (bản ký scan) gắn với đúng bản hợp đồng lao động của nhân viên. Null = file hợp đồng chưa gắn bản nào (hợp đồng giấy cũ).
alter table public.tai_lieu_nhan_vien add column if not exists hop_dong_id uuid references public.hop_dong_lao_dong (id) on delete set null;
create index if not exists tai_lieu_hop_dong_idx on public.tai_lieu_nhan_vien (hop_dong_id) where hop_dong_id is not null;
