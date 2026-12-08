"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";

const uuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** Gắn (hoặc bỏ gắn khi `ungVienId` rỗng) hồ sơ nhân viên với ứng viên đã tuyển. Chỉ Quản trị/Kỹ thuật. */
export async function ganUngVien(nhanVienId: string, ungVienId: string): Promise<{ loi?: string; ok?: boolean }> {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau || (nd.vaiTro !== "admin" && nd.vaiTro !== "ky_thuat")) return { loi: "Bạn không có quyền thực hiện thao tác này." };
  if (!uuid(nhanVienId) || (ungVienId && !uuid(ungVienId))) return { loi: "Dữ liệu chưa đúng." };
  const db = dbHr();
  const [nv, uv] = await Promise.all([
    db.from("nhan_vien").select("id, ho_ten, ung_vien_id").eq("id", nhanVienId).maybeSingle(),
    ungVienId ? db.from("ung_vien").select("id, ho_ten").eq("id", ungVienId).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  if (nv.error) return { loi: "Cơ sở dữ liệu chưa có cột liên kết ứng viên (cần chạy migration 0095)." };
  if (!nv.data) return { loi: "Không tìm thấy hồ sơ nhân viên." };
  if (ungVienId && !uv.data) return { loi: "Không tìm thấy ứng viên." };
  const { error } = await db.from("nhan_vien").update({ ung_vien_id: ungVienId || null }).eq("id", nhanVienId);
  if (error) return { loi: error.code === "23505" ? "Ứng viên này đã gắn với hồ sơ của một nhân viên khác." : "Chưa lưu được. Thử lại sau." };
  const tenUv = (uv.data as { ho_ten?: string } | null)?.ho_ten;
  await ghiLichSuNhanSu({
    nhanVienId, doiTuong: "Hồ sơ", doiTuongId: nhanVienId, hanhDong: "Sửa",
    moTa: ungVienId ? `Gắn hồ sơ với ứng viên ${tenUv ?? ""}`.trim() : "Bỏ gắn hồ sơ với ứng viên",
    truoc: { ung_vien_id: (nv.data as { ung_vien_id: string | null }).ung_vien_id }, sau: { ung_vien_id: ungVienId || null },
    nguoi: { id: nd.id, hoTen: nd.hoTen },
  });
  revalidatePath(`/nhan-su/${nhanVienId}`);
  revalidatePath("/ho-so-cua-toi");
  return { ok: true };
}
