/** Phần công lương (nhóm 7 menu Nhân sự) mở riêng cho người có cờ nhan_vien.quyen_cong_luong mà không phải Quản trị
 * (chị Lâm 11/12/2026: kế toán Nhài). Phần thuần, dùng được cả ở menu và ở máy chủ. */

/** Đường dẫn các màn công lương (trừ Chấm công và Đơn từ: ai cũng đã thấy; duyệt đơn vẫn chỉ Quản trị). */
export const DUONG_DAN_CONG_LUONG: readonly string[] = [
  "/bang-cong",
  "/bao-cao-cong-luong",
  "/quan-ly-chi-phi",
  "/bhxh-phu-cap",
  "/vi-pham",
  "/quy-phep",
  "/luong",
  "/hr/tang-ca",
  "/hr/thuong-hoa-hong",
  "/hr/doanh-thu-ngan-sach",
  "/hr/tam-ung",
];

/** Mã sổ /hr/<ma> thuộc công lương. Xét theo MÃ, không theo nhóm: "Số liệu báo cáo HR" còn có Định biên, Vị trí chủ chốt (không phải công lương). */
export const MA_HR_CONG_LUONG: readonly string[] = DUONG_DAN_CONG_LUONG.filter((d) => d.startsWith("/hr/")).map((d) => d.slice(4));

export const laSoCongLuong = (ma: string | null | undefined) => !!ma && MA_HR_CONG_LUONG.includes(ma);

/** Có quyền công lương không: Quản trị/Kỹ thuật luôn có; nhân viên thì cần cờ bật và chưa nghỉ; còn lại không. */
export function duocVaoCongLuong(
  vaiTro: string | null | undefined,
  hoSo: { quyen_cong_luong?: boolean | null; trang_thai?: string | null } | null | undefined,
): boolean {
  if (vaiTro === "admin" || vaiTro === "ky_thuat") return true;
  if (vaiTro !== "nhan_vien" || !hoSo) return false;
  return hoSo.quyen_cong_luong === true && hoSo.trang_thai !== "Đã nghỉ";
}
