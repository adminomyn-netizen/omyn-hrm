import "server-only";
import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { quyenTrenSo } from "@/lib/quyen-nghiep-vu";

/** Ghi một dòng vào nhat_ky (ai, bảng nào, làm gì, bản ghi nào, trước/sau) giống cham-cong, luong, noi-quy. Lỗi ghi lịch sử không làm hỏng thao tác chính nhưng có in ra log. */
export async function ghiNhatKy(v: { nguoi: { id: string; hoTen: string }; bang: string; hanhDong: string; banGhi: string; truoc: unknown; sau: unknown }) {
  const sau = v.sau && typeof v.sau === "object" ? { ...(v.sau as Record<string, unknown>), nguoi: v.nguoi.hoTen } : { gia_tri: v.sau ?? null, nguoi: v.nguoi.hoTen };
  const { error } = await dbHr().from("nhat_ky").insert({ nguoi_thuc_hien: v.nguoi.id, bang: v.bang, hanh_dong: v.hanhDong, ban_ghi: v.banGhi, truoc: v.truoc ?? null, sau });
  if (error) console.error("[nhat_ky] lỗi", error.message);
}

/** Người được NHẬP ở một mảng nghiệp vụ (Quản trị/Kỹ thuật luôn được; nhân viên theo quyền khối). Server Action phải gọi trước khi ghi. */
export async function nguoiDuocNhap(nhom: string): Promise<{ id: string; hoTen: string } | null> {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau) return null;
  if (nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat") return nd;
  if (nd.vaiTro !== "nhan_vien") return null;
  return (await quyenTrenSo(nd, nhom)).muc === "nhap" ? nd : null;
}

export const lamMoi = (...duong: string[]) => duong.forEach((d) => revalidatePath(d));

/** Đọc ô biểu mẫu: chữ (cắt độ dài), số nguyên, ngày YYYY-MM-DD, uuid. Trả null khi trống. */
export const docChu = (fd: FormData, k: string, toiDa = 200) => { const s = String(fd.get(k) ?? "").trim(); return s ? s.slice(0, toiDa) : null; };
export const docSo = (fd: FormData, k: string): number | null | "loi" => { const s = String(fd.get(k) ?? "").replace(/[.\s]/g, ""); if (!s) return null; return /^\d{1,9}$/.test(s) ? Number(s) : "loi"; };
export const docNgay = (fd: FormData, k: string): string | null | "loi" => { const s = String(fd.get(k) ?? "").trim(); if (!s) return null; return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : "loi"; };
export const laUuid = (s: string | null | undefined) => !!s && /^[0-9a-f-]{36}$/i.test(s);
export const docUuid = (fd: FormData, k: string): string | null | "loi" => { const s = String(fd.get(k) ?? "").trim(); if (!s) return null; return laUuid(s) ? s : "loi"; };
export const docCo = (fd: FormData, k: string) => ["1", "on", "true"].includes(String(fd.get(k) ?? ""));
