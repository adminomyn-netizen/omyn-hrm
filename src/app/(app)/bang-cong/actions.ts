"use server";

import { revalidatePath } from "next/cache";
import { coQuyenCongLuong } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { dbHr } from "@/lib/hr-db";

export type KetQuaNgayLe = { loi?: string; ok?: boolean };
const KHONG_QUYEN: KetQuaNgayLe = { loi: "Chỉ Quản trị và Kỹ thuật mới sửa được ngày lễ." };
const chuoi = (fd: FormData, k: string, toiDa: number) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const lamMoi = () => {
  revalidatePath("/bang-cong");
  revalidatePath("/luong");
};

/** Thêm một ngày lễ (hoặc đổi tên nếu ngày đó đã có). Tết Nguyên đán, Giỗ Tổ, ngày nghỉ bù do Hành chính nhân sự nhập theo thông báo của Nhà nước. */
export async function themNgayLe(fd: FormData): Promise<KetQuaNgayLe> {
  if (!(await coQuyenCongLuong())) return KHONG_QUYEN;
  const ngay = chuoi(fd, "ngay", 10);
  const ten = chuoi(fd, "ten", 80);
  if (!NGAY.test(ngay) || Number.isNaN(Date.parse(ngay))) return { loi: "Chọn ngày nghỉ lễ." };
  if (ten.length < 2) return { loi: "Nhập tên ngày lễ (ví dụ: Tết Nguyên đán, Giỗ Tổ Hùng Vương, nghỉ bù)." };
  const { error } = await createAdminClient().from("ngay_le").upsert({ ngay, ten });
  if (error) return { loi: "Chưa lưu được ngày lễ. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

export async function xoaNgayLe(fd: FormData): Promise<KetQuaNgayLe> {
  if (!(await coQuyenCongLuong())) return KHONG_QUYEN;
  const ngay = chuoi(fd, "ngay", 10);
  if (!NGAY.test(ngay)) return { loi: "Thiếu ngày." };
  const { error } = await createAdminClient().from("ngay_le").delete().eq("ngay", ngay);
  if (error) return { loi: "Chưa xoá được ngày lễ. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

/** Lưu các thứ Bảy khối văn phòng đi làm trong tháng (Nội quy Omyn: thứ Bảy cách tuần theo lịch công ty thông báo). Công chuẩn văn phòng = thứ Hai–thứ Sáu + số thứ Bảy này.
 *  Bỏ tick hết vẫn lưu (tháng không làm thứ Bảy nào). "Bỏ lịch" (xoa=1) quay về cách cũ: trừ cố định số thứ Bảy nghỉ. */
export async function luuThu7Lam(fd: FormData): Promise<KetQuaNgayLe> {
  if (!(await coQuyenCongLuong())) return { loi: "Chỉ Quản trị, Kỹ thuật hoặc người được mở quyền công lương mới sửa được lịch thứ Bảy." };
  const nam = Number(fd.get("nam")), thang = Number(fd.get("thang"));
  if (!(nam >= 2024 && nam <= 2100 && thang >= 1 && thang <= 12)) return { loi: "Thiếu tháng/năm." };
  const db = dbHr();
  if (fd.get("xoa") === "1") {
    const { error } = await db.from("lich_thu7_thang").delete().eq("nam", nam).eq("thang", thang);
    if (error) return { loi: "Chưa bỏ được lịch. Thử lại sau." };
    lamMoi();
    return { ok: true };
  }
  const tienTo = `${nam}-${String(thang).padStart(2, "0")}-`;
  const ngay = [...new Set(fd.getAll("ngay").map(String))].filter((d) => NGAY.test(d) && d.startsWith(tienTo) && new Date(`${d}T00:00:00Z`).getUTCDay() === 6).sort();
  const { error } = await db.from("lich_thu7_thang").upsert({ nam, thang, ngay_lam: ngay, cap_nhat_luc: new Date().toISOString() });
  if (error) return { loi: "Chưa lưu được lịch thứ Bảy. Thử lại sau." };
  lamMoi();
  return { ok: true };
}
