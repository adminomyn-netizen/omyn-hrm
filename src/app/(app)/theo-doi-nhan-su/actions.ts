"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { cotDoi, ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";
import { TRANG_THAI_BAO, ngaySangThang, thangSangNgay } from "@/lib/theo-doi-nhan-su";

export type KetQuaBhxh = { loi?: string; ok?: boolean };
const chuoi = (fd: FormData, k: string, toiDa: number) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const NHAN_COT: Record<string, string> = { dong_tu_thang: "đóng từ tháng", luong_dong_bh: "lương đóng BH", trang_thai_bao: "trạng thái báo", ghi_chu: "ghi chú" };

/** Có lương đóng bảo hiểm nên chỉ Quản trị/Kỹ thuật (đã đổi mật khẩu tạm). */
async function quanTri() {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau || !(nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat")) return null;
  return nd;
}

/** Lưu 4 cột BHXH của một người (thêm mới nếu chưa có); có thay đổi thì ghi lịch sử trước/sau. */
export async function luuBhxhNhanVien(fd: FormData): Promise<KetQuaBhxh> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới sửa được thông tin BHXH." };
  const nhanVienId = chuoi(fd, "nhan_vien_id", 40);
  if (!nhanVienId) return { loi: "Thiếu nhân viên." };
  const thang = thangSangNgay(chuoi(fd, "dong_tu_thang", 10));
  if (thang === undefined) return { loi: "Tháng bắt đầu đóng ghi theo dạng MM/YYYY, ví dụ 12/2026." };
  const luongNhap = chuoi(fd, "luong_dong_bh", 20).replace(/\D/g, "");
  const luong = luongNhap ? Number(luongNhap) : null;
  if (luong !== null && !(luong >= 0 && luong <= 1_000_000_000)) return { loi: "Lương đóng BH không hợp lệ." };
  const trangThai = chuoi(fd, "trang_thai_bao", 30);
  if (!(TRANG_THAI_BAO as readonly string[]).includes(trangThai)) return { loi: "Chọn trạng thái báo BHXH." };
  const ghiChu = chuoi(fd, "ghi_chu", 500) || null;

  const db = dbHr();
  const [{ data: nv }, { data: cu }] = await Promise.all([
    db.from("nhan_vien").select("id, ho_ten").eq("id", nhanVienId).maybeSingle(),
    db.from("bhxh_nhan_vien").select("dong_tu_thang, luong_dong_bh, trang_thai_bao, ghi_chu").eq("nhan_vien_id", nhanVienId).maybeSingle(),
  ]);
  if (!nv) return { loi: "Không tìm thấy nhân viên." };
  const truoc = cu ? { ...(cu as Record<string, unknown>), luong_dong_bh: (cu as { luong_dong_bh: unknown }).luong_dong_bh == null ? null : Number((cu as { luong_dong_bh: unknown }).luong_dong_bh) } : null;
  const sau = { dong_tu_thang: thang, luong_dong_bh: luong, trang_thai_bao: trangThai, ghi_chu: ghiChu };
  const doi = cotDoi(truoc, sau);
  if (truoc && doi.length === 0) return { ok: true };

  const { data: dong, error } = await db
    .from("bhxh_nhan_vien")
    .upsert({ nhan_vien_id: nhanVienId, ...sau, cap_nhat_luc: new Date().toISOString(), cap_nhat_boi: nd.id }, { onConflict: "nhan_vien_id" })
    .select("id")
    .single();
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  const tomTat = [sau.dong_tu_thang ? `đóng từ ${ngaySangThang(sau.dong_tu_thang)}` : null, sau.luong_dong_bh != null ? `lương đóng ${sau.luong_dong_bh.toLocaleString("vi-VN")} đ` : null, sau.trang_thai_bao].filter(Boolean).join(", ");
  await ghiLichSuNhanSu({
    nhanVienId,
    doiTuong: "BHXH nhân viên",
    doiTuongId: (dong as { id: string }).id,
    hanhDong: truoc ? "Sửa" : "Thêm",
    moTa: `${(nv as { ho_ten: string }).ho_ten}: ${truoc ? `sửa ${doi.map((k) => NHAN_COT[k] ?? k).join(", ")}` : "ghi thông tin BHXH"} (${tomTat})`,
    truoc,
    sau,
    nguoi: { id: nd.id, hoTen: nd.hoTen },
  });
  revalidatePath("/theo-doi-nhan-su");
  return { ok: true };
}
