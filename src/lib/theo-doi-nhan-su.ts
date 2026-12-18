/** Hàm thuần cho màn "Theo dõi nhân sự & BHXH" và "Nhật ký biến động" (không đọc DB để kiểm thử được). */

export const TRANG_THAI_BAO = ["Chưa báo tăng", "Đã báo tăng", "Đã báo giảm", "Không đóng"] as const;
export type TrangThaiBao = (typeof TRANG_THAI_BAO)[number];

export const LOAI_BIEN_DONG = ["Tuyển mới", "Ký HĐLĐ", "Chuyển chính thức", "Điều chuyển", "Thay đổi lương", "Nghỉ việc", "Khác"] as const;
export type LoaiBienDong = (typeof LOAI_BIEN_DONG)[number];

/** Trạng thái trong hồ sơ là "Đang làm", bảng của Nhân sự gọi là "Chính thức". Chỉ đổi nhãn, không đổi dữ liệu. */
export function nhanTrangThai(trangThai: string | null | undefined): string {
  if (trangThai === "Đang làm") return "Chính thức";
  return trangThai || "Chưa rõ";
}

/** Dòng tóm tắt: người đã nghỉ không tính vào tổng đang làm, chỉ đếm riêng. */
export function demTongQuan(ds: { trang_thai: string | null }[]) {
  let chinhThuc = 0, thuViec = 0, daNghi = 0;
  for (const n of ds) {
    if (n.trang_thai === "Đã nghỉ") daNghi++;
    else if (n.trang_thai === "Thử việc") thuViec++;
    else chinhThuc++;
  }
  return { dangLam: chinhThuc + thuViec, chinhThuc, thuViec, daNghi };
}

/** Ngày ký HĐLĐ = ngày bắt đầu của hợp đồng lao động gần nhất không phải thử việc. Hợp đồng còn "Chờ ký" chưa có ngày ký nên bỏ qua. Không có thì null. */
export function ngayKyHdld(hopDong: { loai: string; tu_ngay: string | null; trang_thai?: string | null }[]): string | null {
  let moiNhat: string | null = null;
  for (const h of hopDong) {
    if (h.loai === "Thử việc" || h.trang_thai === "Chờ ký" || !h.tu_ngay) continue;
    if (!moiNhat || h.tu_ngay > moiNhat) moiNhat = h.tu_ngay;
  }
  return moiNhat;
}

/** "MM/YYYY" (hoặc "M/YYYY") → "YYYY-MM-01" để lưu; chuỗi rỗng → null; sai định dạng → undefined. */
export function thangSangNgay(chuoi: string): string | null | undefined {
  const s = chuoi.trim();
  if (!s) return null;
  const m = /^(\d{1,2})\s*[/.-]\s*(\d{4})$/.exec(s);
  if (!m) return undefined;
  const thang = Number(m[1]), nam = Number(m[2]);
  if (thang < 1 || thang > 12 || nam < 2000 || nam > 2100) return undefined;
  return `${nam}-${String(thang).padStart(2, "0")}-01`;
}

/** "YYYY-MM-DD" → "MM/YYYY" để hiện; null → "". */
export function ngaySangThang(ngay: string | null | undefined): string {
  if (!ngay || !/^\d{4}-\d{2}/.test(ngay)) return "";
  return `${ngay.slice(5, 7)}/${ngay.slice(0, 4)}`;
}

/** "YYYY-MM-DD" → "DD/MM/YYYY"; null → "". */
export function ngayVN(ngay: string | null | undefined): string {
  if (!ngay || !/^\d{4}-\d{2}-\d{2}/.test(ngay)) return "";
  return ngay.slice(0, 10).split("-").reverse().join("/");
}
