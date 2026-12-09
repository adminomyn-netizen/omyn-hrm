/** Dựng chữ cho bản in hợp đồng lao động từ dòng sổ hợp đồng (hàm thuần, có test). Không tự điền số hay điều khoản nào ngoài dữ liệu đã nhập. */
import { chiaTron } from "@/lib/luong/tinh-luong";

export type LoaiHd = "Thử việc" | "Xác định thời hạn" | "Không xác định thời hạn" | "Cộng tác viên" | "Khác" | string | null | undefined;

export const tieuDeHopDong = (loai: LoaiHd): string =>
  loai === "Thử việc" ? "HỢP ĐỒNG THỬ VIỆC" : loai === "Cộng tác viên" ? "HỢP ĐỒNG CỘNG TÁC VIÊN" : "HỢP ĐỒNG LAO ĐỘNG";

const ngay = (s: string | null | undefined) => (s ? s.slice(0, 10).split("-").reverse().join("/") : "");

/** Câu thời hạn hợp đồng theo loại và ngày. Thiếu ngày thì để chỗ trống (chuỗi rỗng ở phần chưa biết). */
export function thoiHanHopDong(loai: LoaiHd, tu: string | null | undefined, den: string | null | undefined, cho = "……………"): string {
  if (loai === "Không xác định thời hạn") return `Hợp đồng không xác định thời hạn, có hiệu lực từ ngày ${ngay(tu) || cho}.`;
  if (den) return `Từ ngày ${ngay(tu) || cho} đến ngày ${ngay(den)}.`;
  return `Từ ngày ${ngay(tu) || cho} đến ngày ${cho}.`;
}

export const gioiTinhChu = (g: string | null | undefined) => (g ? g : "");

// ───────── Mẫu Omyn áp dụng từ 01/12/2026 (HĐLĐ_Omyn.docx, Hợp_đồng_thử_việc_Omyn.docx) ─────────

/** 'Thử việc' dùng mẫu Hợp đồng thử việc; mọi loại khác dùng mẫu HĐLĐ. */
export const mauHopDong = (loai: LoaiHd): "hdtv" | "hdld" => (loai === "Thử việc" ? "hdtv" : "hdld");

const tachNgay = (s: string | null | undefined) => {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})/.exec(s) : null;
  return m ? { nam: m[1], thang: m[2], ngay: m[3] } : null;
};
const utc = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const MOT_NGAY = 86_400_000;

/** Năm ghi trên số hợp đồng và dòng ngày: theo ngày bắt đầu, không có thì năm in sẵn trên mẫu (2026). */
export const namHopDong = (tu: string | null | undefined) => tachNgay(tu)?.nam ?? "2026";

/** Số hợp đồng: đã nhập thì dùng nguyên, chưa thì để chỗ điền như mẫu. */
export function soHopDongIn(so: string | null | undefined, loai: LoaiHd, tu: string | null | undefined): string {
  if (so && so.trim()) return so.trim();
  return mauHopDong(loai) === "hdtv" ? `……../${namHopDong(tu)}/HĐTV-OMYN` : `……/${namHopDong(tu)}/HĐLĐ-OMYN`;
}

/** "<chữ ngày> dd tháng mm năm yyyy" (mẫu HĐLĐ viết hoa "Ngày" ở dòng đầu); thiếu ngày thì để chấm như mẫu. */
export function ngayThangNam(s: string | null | undefined, chuNgay = "ngày"): string {
  const d = tachNgay(s);
  return d ? `${chuNgay} ${d.ngay} tháng ${d.thang} năm ${d.nam}` : `${chuNgay} … tháng … năm 2026`;
}

/** Số tháng tròn của hợp đồng xác định thời hạn (từ ngày tu đến hết ngày den). Không tròn tháng hoặc thiếu ngày thì null. */
export function soThangHopDong(tu: string | null | undefined, den: string | null | undefined): number | null {
  const a = tachNgay(tu);
  if (!a || !tachNgay(den)) return null;
  const sau = new Date(utc(den!) + MOT_NGAY);
  const thang = (sau.getUTCFullYear() - +a.nam) * 12 + (sau.getUTCMonth() + 1 - +a.thang);
  if (thang <= 0) return null;
  return Date.UTC(+a.nam, +a.thang - 1 + thang, +a.ngay) === sau.getTime() ? thang : null;
}

/** Số ngày thử việc, tính cả ngày đầu và ngày cuối. */
export function soNgayThuViec(tu: string | null | undefined, den: string | null | undefined): number | null {
  if (!tachNgay(tu) || !tachNgay(den)) return null;
  const n = Math.round((utc(den!) - utc(tu!)) / MOT_NGAY) + 1;
  return n > 0 ? n : null;
}

/** dd/mm/yyyy, thiếu ngày thì null. */
export const ngayGach = (s: string | null | undefined): string | null => {
  const d = tachNgay(s);
  return d ? `${d.ngay}/${d.thang}/${d.nam}` : null;
};

/** Lương chức danh in trên hợp đồng: ưu tiên mức lương HCNS điền trên chính hợp đồng (chị Lâm 09/12/2026). Hợp đồng chưa điền mức lương thì mới tính từ lương thỏa thuận − KPI nền, làm tròn đúng như bảng lương (tinh-luong.ts). */
export function luongChucDanhIn(
  thoaThuan: { luong_thoa_thuan: number | string | null; ty_le_kpi: number | string | null } | null | undefined,
  mucLuongHd: number | string | null | undefined,
): number | null {
  if (mucLuongHd != null && mucLuongHd !== "" && Number(mucLuongHd) > 0) return Number(mucLuongHd);
  if (thoaThuan && thoaThuan.luong_thoa_thuan != null) {
    const x = Number(thoaThuan.luong_thoa_thuan);
    return x - chiaTron(x, Number(thoaThuan.ty_le_kpi ?? 0), 100);
  }
  return null;
}

/** Số tiền dạng 5.700.000, không kèm đơn vị (mẫu tự ghi "đồng/tháng" hoặc "VNĐ/tháng"). */
export const soTienIn = (n: number) => Math.round(n).toLocaleString("vi-VN");
