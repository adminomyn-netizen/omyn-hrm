"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { cotDoi, ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";
import { LOAI_BIEN_DONG, ngayVN } from "@/lib/theo-doi-nhan-su";

export type KetQuaBienDong = { loi?: string; ok?: boolean };
const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const chuoi = (fd: FormData, k: string, toiDa: number) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const COT = "ngay, nhan_vien_id, loai, noi_dung, bao_bhxh, ghi_chu";
const NHAN_COT: Record<string, string> = { ngay: "ngày", nhan_vien_id: "người", loai: "loại", noi_dung: "nội dung", bao_bhxh: "báo BHXH", ghi_chu: "ghi chú" };
type Dong = { ngay: string; nhan_vien_id: string; loai: string; noi_dung: string | null; bao_bhxh: string | null; ghi_chu: string | null };

async function quanTri() {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau || !(nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat")) return null;
  return nd;
}

/** Đọc và kiểm dữ liệu biểu mẫu; sai thì trả câu báo lỗi. */
function docBieuMau(fd: FormData): Dong | string {
  const d: Dong = {
    ngay: chuoi(fd, "ngay", 10),
    nhan_vien_id: chuoi(fd, "nhan_vien_id", 40),
    loai: chuoi(fd, "loai", 40),
    noi_dung: chuoi(fd, "noi_dung", 500) || null,
    bao_bhxh: chuoi(fd, "bao_bhxh", 120) || null,
    ghi_chu: chuoi(fd, "ghi_chu", 500) || null,
  };
  if (!NGAY.test(d.ngay)) return "Chọn ngày biến động.";
  if (!d.nhan_vien_id) return "Chọn nhân viên.";
  if (!(LOAI_BIEN_DONG as readonly string[]).includes(d.loai)) return "Chọn loại biến động.";
  return d;
}

async function tenNhanVien(id: string) {
  const { data } = await dbHr().from("nhan_vien").select("ho_ten").eq("id", id).maybeSingle();
  return (data as { ho_ten: string } | null)?.ho_ten ?? null;
}

const moTa = (ten: string, d: Dong) => `${ngayVN(d.ngay)} · ${ten} · ${d.loai}${d.noi_dung ? `: ${d.noi_dung}` : ""}`;
const lamMoi = () => revalidatePath("/bien-dong-nhan-su");

export async function themBienDong(fd: FormData): Promise<KetQuaBienDong> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới ghi được biến động." };
  const d = docBieuMau(fd);
  if (typeof d === "string") return { loi: d };
  const ten = await tenNhanVien(d.nhan_vien_id);
  if (!ten) return { loi: "Không tìm thấy nhân viên." };
  const { data, error } = await dbHr().from("bien_dong_nhan_su").insert({ ...d, tao_boi: nd.id }).select("id").single();
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await ghiLichSuNhanSu({ nhanVienId: d.nhan_vien_id, doiTuong: "Biến động nhân sự", doiTuongId: (data as { id: string }).id, hanhDong: "Thêm", moTa: moTa(ten, d), sau: d, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi();
  return { ok: true };
}

export async function suaBienDong(fd: FormData): Promise<KetQuaBienDong> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới sửa được biến động." };
  const id = chuoi(fd, "id", 40);
  const d = docBieuMau(fd);
  if (typeof d === "string") return { loi: d };
  const db = dbHr();
  const { data: cu } = await db.from("bien_dong_nhan_su").select(COT).eq("id", id).is("xoa_luc", null).maybeSingle();
  if (!id || !cu) return { loi: "Không tìm thấy dòng biến động." };
  const doi = cotDoi(cu as Record<string, unknown>, d);
  if (doi.length === 0) return { ok: true };
  const ten = await tenNhanVien(d.nhan_vien_id);
  if (!ten) return { loi: "Không tìm thấy nhân viên." };
  const { error } = await db.from("bien_dong_nhan_su").update({ ...d, sua_luc: new Date().toISOString(), sua_boi: nd.id }).eq("id", id);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await ghiLichSuNhanSu({ nhanVienId: d.nhan_vien_id, doiTuong: "Biến động nhân sự", doiTuongId: id, hanhDong: "Sửa", moTa: `Sửa ${doi.map((k) => NHAN_COT[k] ?? k).join(", ")} — ${moTa(ten, d)}`, truoc: cu, sau: d, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi();
  return { ok: true };
}

/** Xoá mềm: dòng ẩn khỏi nhật ký nhưng vẫn còn trong cơ sở dữ liệu, kèm lịch sử ai xoá, lúc nào. */
export async function xoaBienDong(fd: FormData): Promise<KetQuaBienDong> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới xoá được biến động." };
  const id = chuoi(fd, "id", 40);
  const db = dbHr();
  const { data: cu } = await db.from("bien_dong_nhan_su").select(COT).eq("id", id).is("xoa_luc", null).maybeSingle();
  if (!id || !cu) return { loi: "Không tìm thấy dòng biến động." };
  const c = cu as Dong;
  const { error } = await db.from("bien_dong_nhan_su").update({ xoa_luc: new Date().toISOString(), xoa_boi: nd.id }).eq("id", id);
  if (error) return { loi: "Chưa xoá được. Thử lại sau." };
  const ten = (await tenNhanVien(c.nhan_vien_id)) ?? "?";
  await ghiLichSuNhanSu({ nhanVienId: c.nhan_vien_id, doiTuong: "Biến động nhân sự", doiTuongId: id, hanhDong: "Xoá", moTa: `Xoá — ${moTa(ten, c)}`, truoc: c, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi();
  return { ok: true };
}
