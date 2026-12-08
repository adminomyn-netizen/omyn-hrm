"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { quyenTrenSo } from "@/lib/quyen-nghiep-vu";
import { GIAI_DOAN, giaiDoanTheoHan } from "@/lib/onboarding";

type KQ = { loi?: string; ok?: boolean; id?: string };
const KHONG_QUYEN: KQ = { loi: "Bạn không có quyền thực hiện thao tác này." };
const chuoi = (fd: FormData, k: string, toiDa = 200) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const soNguyen = (s: string) => (/^-?\d{1,4}$/.test(s) ? Number(s) : null);

/** Cùng quyền với màn cũ (sổ "Tuyển dụng"): Quản trị/Kỹ thuật, hoặc nhân viên có quyền nhập sổ này; xoá cần quyền xoá. */
async function nguoiSua(xoa = false) {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau) return null;
  if (nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat") return nd;
  if (nd.vaiTro !== "nhan_vien") return null;
  const q = await quyenTrenSo(nd, "Tuyển dụng");
  return q.muc === "nhap" && (!xoa || q.xoa) ? nd : null;
}
const lamMoi = () => {
  revalidatePath("/hr/lo-trinh-thu-viec-mau");
  revalidatePath("/hr/onboarding");
};

/** Thêm hoặc sửa một bộ lộ trình theo vị trí. Từ khoá cách nhau bằng dấu phẩy, dùng để ghép với ô Vị trí của người mới. */
export async function luuBo(fd: FormData): Promise<KQ> {
  if (!(await nguoiSua())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  const ten = chuoi(fd, "ten");
  if (id && !uuid(id)) return { loi: "Dữ liệu chưa hợp lệ." };
  if (!ten) return { loi: "Nhập tên vị trí." };
  const soNgay = soNguyen(chuoi(fd, "so_ngay", 4)) ?? 60;
  if (soNgay < 1 || soNgay > 180) return { loi: "Số ngày thử việc từ 1 đến 180." };
  const dong = {
    ten,
    tu_khoa: chuoi(fd, "tu_khoa", 500).split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20),
    bo_phan: chuoi(fd, "bo_phan") || null,
    nguoi_kem: chuoi(fd, "nguoi_kem") || null,
    huong_dan: chuoi(fd, "huong_dan", 3000) || null,
    so_ngay: soNgay,
    hoat_dong: fd.get("hoat_dong") !== "0",
  };
  const db = dbHr();
  const { data, error } = id
    ? await db.from("onb_bo_lo_trinh").update(dong).eq("id", id).select("id").single()
    : await db.from("onb_bo_lo_trinh").insert({ ...dong, thu_tu: 100 }).select("id").single();
  if (error || !data) return { loi: error?.code === "23505" ? "Đã có bộ trùng tên vị trí này." : "Chưa lưu được." };
  lamMoi();
  return { ok: true, id: data.id };
}

/** Thêm hoặc sửa một việc trong bộ. Giai đoạn để trống thì tự theo số ngày. */
export async function luuViecBo(fd: FormData): Promise<KQ> {
  if (!(await nguoiSua())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  const boId = chuoi(fd, "bo_id", 40);
  const noiDung = chuoi(fd, "noi_dung", 1000);
  const hanNgay = soNguyen(chuoi(fd, "han_ngay", 5));
  const ngayThuS = chuoi(fd, "ngay_thu", 4);
  const ngayThu = ngayThuS ? soNguyen(ngayThuS) : null;
  const gdS = chuoi(fd, "giai_doan");
  if ((id && !uuid(id)) || !uuid(boId)) return { loi: "Dữ liệu chưa hợp lệ." };
  if (!noiDung) return { loi: "Nhập việc trong ngày." };
  if (hanNgay === null || hanNgay < -30 || hanNgay > 366) return { loi: "Hạn (số ngày sau ngày bắt đầu) từ -30 đến 366." };
  if (ngayThuS && (ngayThu === null || ngayThu < 1 || ngayThu > 366)) return { loi: "Ngày thứ từ 1 đến 366." };
  if (gdS && !(GIAI_DOAN as readonly string[]).includes(gdS)) return { loi: "Giai đoạn chưa hợp lệ." };
  const dong = {
    bo_id: boId,
    noi_dung: noiDung,
    han_ngay: hanNgay,
    ngay_thu: ngayThu,
    giai_doan: gdS || giaiDoanTheoHan(hanNgay),
    ket_qua_nop: chuoi(fd, "ket_qua_nop", 1000) || null,
    tieu_chi_dat: chuoi(fd, "tieu_chi_dat", 1000) || null,
    lam_cung: chuoi(fd, "lam_cung") || null,
    chang: chuoi(fd, "chang") || null,
    thu_tu: soNguyen(chuoi(fd, "thu_tu", 5)) ?? (ngayThu ?? 999),
    hoat_dong: fd.get("hoat_dong") !== "0",
  };
  const db = dbHr();
  const { error } = id ? await db.from("onb_bo_viec").update(dong).eq("id", id).eq("bo_id", boId) : await db.from("onb_bo_viec").insert(dong);
  if (error) return { loi: "Chưa lưu được." };
  lamMoi();
  return { ok: true };
}

/** Xoá một việc khỏi bộ (người đã nhận việc này vẫn giữ việc của họ). */
export async function xoaViecBo(boId: string, id: string): Promise<KQ> {
  if (!(await nguoiSua(true)) || !uuid(boId) || !uuid(id)) return KHONG_QUYEN;
  const { error } = await dbHr().from("onb_bo_viec").delete().eq("id", id).eq("bo_id", boId);
  if (error) return { loi: "Chưa xoá được." };
  lamMoi();
  return { ok: true };
}
