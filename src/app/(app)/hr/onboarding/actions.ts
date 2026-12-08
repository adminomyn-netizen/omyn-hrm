"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";
import { apBoChoNguoi, docBoLoTrinh, ghepBo, viTriDeGhep } from "@/lib/lo-trinh-bo";
import {
  GIAI_DOAN,
  NHIEM_VU_MAU,
  TINH_TRANG_ONB,
  TT_HO_SO,
  hanGiaiDoan,
  type GiaiDoan,
} from "@/lib/onboarding";

type KQ = { loi?: string; ok?: boolean; id?: string };
const KHONG_QUYEN: KQ = { loi: "Bạn không có quyền thực hiện thao tác này." };
const chuoi = (fd: FormData, k: string, toiDa = 200) =>
  String(fd.get(k) ?? "")
    .trim()
    .slice(0, toiDa);
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const ngay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const hoac = (s: string) => (uuid(s) ? s : null);
async function quanTri() {
  const nd = await layNguoiDungHienTai();
  return nd && (nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat") ? nd : null;
}
const lamMoi = (id?: string) => {
  revalidatePath("/hr/onboarding");
  revalidatePath("/hr");
  if (id) revalidatePath(`/hr/onboarding/${id}`);
};

export async function themNguoiMoi(fd: FormData): Promise<KQ> {
  if (!(await quanTri())) return KHONG_QUYEN;
  const hoTen = chuoi(fd, "ho_ten");
  const batDau = chuoi(fd, "ngay_bat_dau");
  if (!hoTen) return { loi: "Nhập họ tên người mới." };
  if (!ngay(batDau)) return { loi: "Chọn ngày bắt đầu." };
  const soNgay = Math.min(
    180,
    Math.max(1, Number(chuoi(fd, "so_ngay_thu_viec", 4)) || 60),
  );
  const db = dbHr();
  const { data, error } = await db
    .from("theo_doi_onboarding")
    .insert({
      ho_ten: hoTen,
      vi_tri: chuoi(fd, "vi_tri") || null,
      email: chuoi(fd, "email") || null,
      dien_thoai: chuoi(fd, "dien_thoai", 30) || null,
      khoi_id: hoac(chuoi(fd, "khoi_id", 40)),
      quan_ly_id: hoac(chuoi(fd, "quan_ly_id", 40)),
      mentor_id: hoac(chuoi(fd, "mentor_id", 40)),
      ngay_bat_dau: batDau,
      so_ngay_thu_viec: soNgay,
      tinh_trang: "Chuẩn bị",
    })
    .select("id")
    .single();
  if (error || !data) return { loi: "Chưa tạo được. Thử lại sau." };
  // Vị trí khớp một bộ lộ trình (màn "Lộ trình thử việc mẫu") thì lấy việc của bộ đó, hạn = ngày bắt đầu + số ngày của từng việc.
  const bo = await ghepBo(db, chuoi(fd, "vi_tri") || null);
  if (bo) {
    await apBoChoNguoi(db, { onbId: data.id, boId: bo.id, batDau });
    lamMoi();
    return { ok: true, id: data.id };
  }
  // Việc mẫu lấy ở màn "Lộ trình thử việc mẫu" (Nhân sự sửa được); bảng trống hoặc lỗi đọc thì dùng bản mặc định trong mã.
  const { data: mauDb } = await db
    .from("onb_nhiem_vu_mau")
    .select("giai_doan, noi_dung, thu_tu")
    .eq("hoat_dong", true);
  const mau: { giaiDoan: GiaiDoan; noiDung: string }[] = mauDb?.length
    ? [...mauDb]
        .sort(
          (a, b) =>
            GIAI_DOAN.indexOf(a.giai_doan as GiaiDoan) - GIAI_DOAN.indexOf(b.giai_doan as GiaiDoan) ||
            (a.thu_tu as number) - (b.thu_tu as number),
        )
        .map((m) => ({ giaiDoan: m.giai_doan as GiaiDoan, noiDung: m.noi_dung as string }))
    : NHIEM_VU_MAU;
  const nv = mau.map((n, i) => ({
    onb_id: data.id,
    giai_doan: n.giaiDoan,
    noi_dung: n.noiDung,
    han: hanGiaiDoan(n.giaiDoan, batDau, soNgay),
    thu_tu: i,
  }));
  await db.from("onb_nhiem_vu").insert(nv);
  lamMoi();
  return { ok: true, id: data.id };
}

export async function doiNhiemVu(
  onbId: string,
  nhiemVuId: string,
  xong: boolean,
): Promise<KQ> {
  if (!(await quanTri()) || !uuid(onbId) || !uuid(nhiemVuId))
    return KHONG_QUYEN;
  const { error } = await dbHr()
    .from("onb_nhiem_vu")
    .update({ xong, xong_luc: xong ? new Date().toISOString() : null })
    .eq("id", nhiemVuId)
    .eq("onb_id", onbId);
  if (error) return { loi: "Chưa lưu được." };
  lamMoi(onbId);
  return { ok: true };
}

export async function themNhiemVu(fd: FormData): Promise<KQ> {
  if (!(await quanTri())) return KHONG_QUYEN;
  const onbId = chuoi(fd, "onb_id", 40);
  const gd = chuoi(fd, "giai_doan");
  const nd = chuoi(fd, "noi_dung", 1000);
  const han = chuoi(fd, "han");
  if (!uuid(onbId) || !(GIAI_DOAN as readonly string[]).includes(gd))
    return { loi: "Dữ liệu chưa hợp lệ." };
  if (!nd) return { loi: "Nhập nội dung việc cần làm." };
  const { error } = await dbHr()
    .from("onb_nhiem_vu")
    .insert({
      onb_id: onbId,
      giai_doan: gd,
      noi_dung: nd,
      han: ngay(han) ? han : null,
      chang: chuoi(fd, "chang") || null,
      thu_tu: 1000 + (Date.now() % 100000),
    });
  if (error) return { loi: "Chưa thêm được." };
  lamMoi(onbId);
  return { ok: true };
}

/** Sửa nội dung, giai đoạn, hạn của một việc trong lộ trình của một người. Ghi lịch sử. */
export async function suaNhiemVu(fd: FormData): Promise<KQ> {
  const nd = await quanTri();
  if (!nd) return KHONG_QUYEN;
  const onbId = chuoi(fd, "onb_id", 40);
  const id = chuoi(fd, "id", 40);
  const gd = chuoi(fd, "giai_doan");
  const noiDung = chuoi(fd, "noi_dung", 1000);
  const han = chuoi(fd, "han");
  if (!uuid(onbId) || !uuid(id) || !(GIAI_DOAN as readonly string[]).includes(gd)) return { loi: "Dữ liệu chưa hợp lệ." };
  if (!noiDung) return { loi: "Nhập nội dung việc cần làm." };
  if (han && !ngay(han)) return { loi: "Hạn chưa đúng ngày." };
  const db = dbHr();
  const diem = chuoi(fd, "diem_nguoi_kem", 2);
  if (diem && !/^[1-5]$/.test(diem)) return { loi: "Điểm người kèm chấm từ 1 đến 5." };
  const { data: truoc } = await db.from("onb_nhiem_vu").select("giai_doan, noi_dung, han, ket_qua_nop, tieu_chi_dat, lam_cung, link_ket_qua, da_bao_cao, diem_nguoi_kem, nhan_xet_nguoi_kem").eq("id", id).eq("onb_id", onbId).maybeSingle();
  if (!truoc) return { loi: "Không tìm thấy việc này." };
  // Các cột theo dõi như sheet (kết quả nộp, đã báo cáo 17h, điểm và nhận xét người kèm): chỉ đổi khi biểu mẫu có gửi.
  const them: Record<string, string | number | boolean | null> = {};
  for (const k of ["ket_qua_nop", "tieu_chi_dat", "lam_cung", "link_ket_qua", "nhan_xet_nguoi_kem"] as const) if (fd.has(k)) them[k] = chuoi(fd, k, 1000) || null;
  if (fd.has("da_bao_cao")) them.da_bao_cao = fd.get("da_bao_cao") === "1";
  if (fd.has("diem_nguoi_kem")) them.diem_nguoi_kem = diem ? Number(diem) : null;
  const sau = { giai_doan: gd, noi_dung: noiDung, han: han || null, ...them };
  const { error } = await db.from("onb_nhiem_vu").update(sau).eq("id", id).eq("onb_id", onbId);
  if (error) return { loi: "Chưa lưu được." };
  await ghiLichSuNhanSu({ nhanVienId: null, doiTuong: "Lộ trình thử việc", doiTuongId: id, hanhDong: "Sửa", moTa: `Sửa việc “${noiDung}”`, truoc, sau, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi(onbId);
  return { ok: true };
}

/** "Áp lộ trình theo vị trí": thêm vào lộ trình của người này các việc còn thiếu của bộ khớp vị trí (hoặc bộ chọn tay).
 * Không xoá việc đã tick xong. Tuỳ chọn bỏ các việc CHƯA xong không thuộc bộ (vd 15 việc mẫu chung). Ghi lịch sử. */
export async function apLoTrinhTheoViTri(fd: FormData): Promise<KQ & { them?: number }> {
  const nd = await quanTri();
  if (!nd) return KHONG_QUYEN;
  const onbId = chuoi(fd, "onb_id", 40);
  const chon = chuoi(fd, "bo_id", 40);
  if (!uuid(onbId) || (chon && !uuid(chon))) return { loi: "Dữ liệu chưa hợp lệ." };
  const db = dbHr();
  const { data: o } = await db.from("theo_doi_onboarding").select("id, ho_ten, vi_tri, nhan_vien_id, ngay_bat_dau, bo_id").eq("id", onbId).maybeSingle();
  if (!o) return { loi: "Không tìm thấy người này." };
  const viTri = await viTriDeGhep(db, o);
  const bo = chon ? (await docBoLoTrinh(db, true)).find((b) => b.id === chon) ?? null : await ghepBo(db, viTri);
  if (!bo) return { loi: `Chưa có bộ lộ trình nào khớp vị trí “${viTri ?? "trống"}”. Chọn bộ bằng tay hoặc thêm từ khoá cho bộ ở màn Lộ trình thử việc mẫu.` };
  const kq = await apBoChoNguoi(db, { onbId, boId: bo.id, batDau: o.ngay_bat_dau as string, boViecChuaXongKhac: fd.get("bo_viec_khac") === "1" });
  if ("loi" in kq) return { loi: kq.loi };
  await ghiLichSuNhanSu({
    nhanVienId: (o.nhan_vien_id as string | null) ?? null, doiTuong: "Lộ trình thử việc", doiTuongId: onbId, hanhDong: "Thêm",
    moTa: `Áp lộ trình “${bo.ten}” cho ${o.ho_ten as string}: thêm ${kq.them} việc, giữ ${kq.giu} việc đã có${kq.boDi.length ? `, bỏ ${kq.boDi.length} việc chưa làm không thuộc bộ` : ""}`,
    truoc: { bo_id: o.bo_id, vi_tri: viTri }, sau: { bo_id: bo.id, them: kq.them, bo_di: kq.boDi }, nguoi: { id: nd.id, hoTen: nd.hoTen },
  });
  lamMoi(onbId);
  return { ok: true, them: kq.them };
}

/** Xoá một việc khỏi lộ trình của một người (không ảnh hưởng người khác hay bảng mẫu). Ghi lịch sử. */
export async function xoaNhiemVu(onbId: string, id: string): Promise<KQ> {
  const nd = await quanTri();
  if (!nd || !uuid(onbId) || !uuid(id)) return KHONG_QUYEN;
  const db = dbHr();
  const { data: truoc } = await db.from("onb_nhiem_vu").select("giai_doan, noi_dung, han, xong").eq("id", id).eq("onb_id", onbId).maybeSingle();
  if (!truoc) return { loi: "Không tìm thấy việc này." };
  const { error } = await db.from("onb_nhiem_vu").delete().eq("id", id).eq("onb_id", onbId);
  if (error) return { loi: "Chưa xoá được." };
  await ghiLichSuNhanSu({ nhanVienId: null, doiTuong: "Lộ trình thử việc", doiTuongId: id, hanhDong: "Xoá", moTa: `Xoá việc “${truoc.noi_dung as string}”`, truoc, sau: null, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi(onbId);
  return { ok: true };
}

export async function luuDanhGiaThuViec(fd: FormData): Promise<KQ> {
  if (!(await quanTri())) return KHONG_QUYEN;
  const onbId = chuoi(fd, "onb_id", 40);
  const moc = chuoi(fd, "moc");
  const ai = chuoi(fd, "nguoi_danh_gia");
  const kq = chuoi(fd, "ket_qua");
  const diem = Number(chuoi(fd, "diem", 2));
  if (
    !uuid(onbId) ||
    !["30 ngày", "60 ngày"].includes(moc) ||
    !["Mentor", "Quản lý", "Nhân sự"].includes(ai) ||
    !["Chờ", "Đạt", "Cần theo dõi", "Không đạt"].includes(kq)
  )
    return { loi: "Dữ liệu chưa hợp lệ." };
  if (!(diem >= 1 && diem <= 5)) return { loi: "Chấm điểm từ 1 đến 5." };
  const { error } = await dbHr()
    .from("danh_gia_thu_viec")
    .insert({
      onb_id: onbId,
      moc,
      nguoi_danh_gia: ai,
      ket_qua: kq,
      diem,
      diem_manh: chuoi(fd, "diem_manh", 1000) || null,
      can_cai_thien: chuoi(fd, "can_cai_thien", 1000) || null,
    });
  if (error) return { loi: "Chưa lưu được đánh giá." };
  lamMoi(onbId);
  return { ok: true };
}

export async function capNhatOnb(fd: FormData): Promise<KQ> {
  if (!(await quanTri())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  const tt = chuoi(fd, "tinh_trang");
  const hs = chuoi(fd, "trang_thai_ho_so");
  if (
    !uuid(id) ||
    !(TINH_TRANG_ONB as readonly string[]).includes(tt) ||
    !(TT_HO_SO as readonly string[]).includes(hs)
  )
    return { loi: "Dữ liệu chưa hợp lệ." };
  const xongThu =
    tt === "Đạt, lên chính thức" ||
    tt === "Không đạt" ||
    tt === "Nghỉ giữa chừng";
  const { error } = await dbHr()
    .from("theo_doi_onboarding")
    .update({
      tinh_trang: tt,
      trang_thai_ho_so: hs,
      thong_tin_con_thieu: chuoi(fd, "thong_tin_con_thieu", 500) || null,
      tk_lark_da_tao: fd.get("tk_lark_da_tao") === "1",
      da_gioi_thieu_cong_ty: fd.get("da_gioi_thieu_cong_ty") === "1",
      mentor_id: hoac(chuoi(fd, "mentor_id", 40)),
      quan_ly_id: hoac(chuoi(fd, "quan_ly_id", 40)),
      ...(fd.has("nhan_vien_id") ? { nhan_vien_id: hoac(chuoi(fd, "nhan_vien_id", 40)) } : {}),
      ghi_chu: chuoi(fd, "ghi_chu", 1000) || null,
      ngay_hoan_tat: xongThu
        ? new Date().toLocaleDateString("sv-SE", {
            timeZone: "Asia/Ho_Chi_Minh",
          })
        : null,
    })
    .eq("id", id);
  if (error) return { loi: "Chưa lưu được." };
  lamMoi(id);
  return { ok: true };
}

export async function xoaOnb(id: string): Promise<KQ> {
  if (!(await quanTri()) || !uuid(id)) return KHONG_QUYEN;
  const { error } = await dbHr()
    .from("theo_doi_onboarding")
    .delete()
    .eq("id", id);
  if (error) return { loi: "Chưa xoá được." };
  lamMoi();
  return { ok: true };
}
