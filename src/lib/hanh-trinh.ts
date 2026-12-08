/** Hành trình nhân sự (CV → Phỏng vấn → Offer → Thử việc → Hợp đồng → KPI): phần thuần, không chạm DB. */

/** Tên để so khớp: chuẩn dựng sẵn, chữ thường, gộp khoảng trắng. */
export const chuanTen = (s: string | null | undefined) => (s ?? "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
/** Số điện thoại chỉ giữ chữ số, đổi đầu +84/84 về 0 để so khớp. */
export function chuanSdt(s: string | null | undefined): string {
  const so = (s ?? "").replace(/\D/g, "");
  return so.startsWith("84") && so.length >= 11 ? `0${so.slice(2)}` : so;
}

export type UngVienKhop = { id: string; ho_ten: string; email: string | null; dien_thoai: string | null; trang_thai: string };
export type NhanVienKhop = { hoTen: string; email: string | null; dienThoai: string | null };
export type GoiY<T> = T & { diem: number; lyDo: string[] };

/** Điểm khớp một ứng viên với một nhân viên: tên 3, email 4, SĐT 4, đã "Nhận việc" thêm 1. 0 = không khớp gì. */
export function diemKhop(nv: NhanVienKhop, uv: UngVienKhop): { diem: number; lyDo: string[] } {
  const lyDo: string[] = [];
  let diem = 0;
  if (chuanTen(nv.hoTen) && chuanTen(nv.hoTen) === chuanTen(uv.ho_ten)) { diem += 3; lyDo.push("tên"); }
  if (nv.email && uv.email && chuanTen(nv.email) === chuanTen(uv.email)) { diem += 4; lyDo.push("email"); }
  const a = chuanSdt(nv.dienThoai), b = chuanSdt(uv.dien_thoai);
  if (a.length >= 9 && a === b) { diem += 4; lyDo.push("số điện thoại"); }
  if (diem > 0 && uv.trang_thai === "Nhận việc") diem += 1;
  return { diem, lyDo };
}

/** Ứng viên khớp với nhân viên, khớp nhiều nhất trước (chỉ người có ít nhất một điểm khớp). */
export function goiYUngVien<T extends UngVienKhop>(nv: NhanVienKhop, ds: readonly T[]): GoiY<T>[] {
  return ds
    .map((u) => ({ ...u, ...diemKhop(nv, u) }))
    .filter((u) => u.diem > 0)
    .sort((x, y) => y.diem - x.diem || x.ho_ten.localeCompare(y.ho_ten, "vi"));
}

/** Danh sách lựa chọn cho ô chọn ứng viên: gợi ý lên đầu (kèm lý do khớp), phần còn lại theo tên. */
export function luaChonUngVien(nv: NhanVienKhop, ds: readonly (UngVienKhop & { vi_tri?: string | null })[]): { gia_tri: string; nhan: string }[] {
  const goiY = goiYUngVien(nv, ds);
  const daGoiY = new Set(goiY.map((g) => g.id));
  const nhan = (u: UngVienKhop & { vi_tri?: string | null }) => [u.ho_ten, u.vi_tri, u.trang_thai].filter(Boolean).join(" · ");
  return [
    ...goiY.map((g) => ({ gia_tri: g.id, nhan: `Gợi ý: ${nhan(g)} (khớp ${g.lyDo.join(", ")})` })),
    ...[...ds].filter((u) => !daGoiY.has(u.id)).sort((x, y) => x.ho_ten.localeCompare(y.ho_ten, "vi")).map((u) => ({ gia_tri: u.id, nhan: nhan(u) })),
  ];
}

/** Lộ trình thử việc: số nhiệm vụ xong / tổng và phần trăm (0 nhiệm vụ = null). */
export function tienDoLoTrinh(ds: readonly { xong: boolean }[]): { xong: number; tong: number; phanTram: number | null } {
  const xong = ds.filter((d) => d.xong).length;
  return { xong, tong: ds.length, phanTram: ds.length ? Math.round((xong / ds.length) * 100) : null };
}

/** Ngày kết thúc thử việc (ngày cuối cùng còn thử việc) từ ngày bắt đầu và số ngày. */
export function ngayHetThuViec(batDau: string, soNgay: number): string {
  return new Date(Date.parse(`${batDau}T00:00:00Z`) + (soNgay - 1) * 86_400_000).toISOString().slice(0, 10);
}
