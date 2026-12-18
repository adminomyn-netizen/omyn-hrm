-- Chấm công bằng mạng wifi văn phòng (18/12/2026): GPS máy tính/điện thoại trong nhà lệch thất thường (72 m hôm nay, 1.500 m hôm sau),
-- nên thêm cách thứ hai ổn định: đang dùng mạng văn phòng (địa chỉ IP công cộng của văn phòng) thì chấm được, không cần GPS.
-- Lưu "khoá mạng": IPv4 nguyên địa chỉ, IPv6 lấy dải /64 (mỗi máy trong cùng wifi có IPv6 riêng nhưng chung dải /64).
alter table public.vi_tri_cham_cong add column if not exists mang_van_phong text[] not null default '{}';
alter table public.cham_cong_lan_loi add column if not exists mang text;
