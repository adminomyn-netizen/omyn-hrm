"use server";

import { dbHr } from "@/lib/hr-db";
import { cauLoi } from "@/lib/dat-hang-nha-may";
import { HINH_THUC_DAO_TAO, TRANG_THAI_BUOI, kiemTraBuoi, kiemTraThamDu } from "@/lib/dao-tao-dai-ly";
import { docChu, docCo, docNgay, docUuid, ghiNhatKy, lamMoi, laUuid, nguoiDuocNhap } from "@/lib/nhat-ky";

export type KetQua = { loi?: string; ok?: boolean; id?: string };
const NHOM = "Kinh doanh";
const KHONG_QUYEN: KetQua = { loi: "Bạn không có quyền nhập ở mục Kinh doanh." };
const DUONG = "/kinh-doanh/dao-tao-dai-ly";
const lamMoiBuoi = (id?: string) => lamMoi(DUONG, ...(id ? [`${DUONG}/${id}`] : []));

type DongBuoi = { id: string; trang_thai: string };

export async function luuBuoi(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM);
  if (!nd) return KHONG_QUYEN;
  const id = String(fd.get("id") ?? "");
  if (id && !laUuid(id)) return { loi: "Buổi không hợp lệ." };
  const chu_de = docChu(fd, "chu_de", 300), hinh_thuc = String(fd.get("hinh_thuc") ?? ""), trang_thai = String(fd.get("trang_thai") ?? "Dự kiến");
  const ngay = docNgay(fd, "ngay"), ngay_duyet = docNgay(fd, "ngay_duyet_tai_lieu");
  const nguoi_dao_tao_id = docUuid(fd, "nguoi_dao_tao_id"), nguoi_duyet = docUuid(fd, "nguoi_duyet_tai_lieu_id");
  const link = docChu(fd, "link_tai_lieu", 500);
  if (!chu_de) return { loi: "Nhập chủ đề." };
  if (!(HINH_THUC_DAO_TAO as readonly string[]).includes(hinh_thuc)) return { loi: "Chọn hình thức đào tạo." };
  if (!(TRANG_THAI_BUOI as readonly string[]).includes(trang_thai)) return { loi: "Trạng thái không hợp lệ." };
  if (!ngay || ngay === "loi") return { loi: "Nhập ngày đào tạo." };
  if (ngay_duyet === "loi" || nguoi_dao_tao_id === "loi" || nguoi_duyet === "loi") return { loi: "Có ô không hợp lệ, kiểm tra lại." };
  if (link && !/^https?:\/\/\S+$/i.test(link)) return { loi: "Link tài liệu phải bắt đầu bằng http:// hoặc https://." };
  const dong = {
    chu_de, hinh_thuc, ngay, trang_thai, dia_diem: docChu(fd, "dia_diem", 300), nguoi_dao_tao_id, nguoi_dao_tao_ngoai: docChu(fd, "nguoi_dao_tao_ngoai", 200),
    link_tai_lieu: link, tai_lieu_da_duyet: docCo(fd, "tai_lieu_da_duyet"), nguoi_duyet_tai_lieu_id: nguoi_duyet, ngay_duyet_tai_lieu: ngay_duyet, ghi_chu: docChu(fd, "ghi_chu", 2000),
  };
  const loi = kiemTraBuoi({ trangThai: trang_thai, taiLieuDaDuyet: dong.tai_lieu_da_duyet, nguoiDuyetTaiLieuId: nguoi_duyet, ngayDuyetTaiLieu: ngay_duyet, nguoiDaoTaoId: nguoi_dao_tao_id, nguoiDaoTaoNgoai: dong.nguoi_dao_tao_ngoai });
  if (loi.length) return { loi: cauLoi(loi) };
  const db = dbHr();
  if (!id) {
    const { data, error } = await db.from("kd_dao_tao_dai_ly").insert(dong).select("id").single();
    if (error || !data) return { loi: "Chưa lưu được buổi đào tạo." };
    const moi = (data as { id: string }).id;
    await ghiNhatKy({ nguoi: nd, bang: "kd_dao_tao_dai_ly", hanhDong: "THEM", banGhi: moi, truoc: null, sau: dong });
    lamMoiBuoi(moi);
    return { ok: true, id: moi };
  }
  const { data: cu } = await db.from("kd_dao_tao_dai_ly").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy buổi." };
  if (trang_thai !== "Đã diễn ra") {
    const { data: daDu } = await db.from("kd_dao_tao_dai_ly_tham_du").select("id").eq("buoi_id", id).in("trang_thai", ["Đã tham dự", "Vắng"]).limit(1);
    if (daDu?.length) return { loi: "Buổi đã ghi đại lý tham dự hoặc vắng, không đổi khỏi Đã diễn ra được. Sửa danh sách tham dự trước." };
  }
  const { error } = await db.from("kd_dao_tao_dai_ly").update(dong).eq("id", id);
  if (error) return { loi: "Chưa lưu được buổi đào tạo." };
  await ghiNhatKy({ nguoi: nd, bang: "kd_dao_tao_dai_ly", hanhDong: "SUA", banGhi: id, truoc: cu, sau: dong });
  lamMoiBuoi(id);
  return { ok: true, id };
}

/** Mời thêm đại lý vào buổi (đại lý đã có trong danh sách thì bỏ qua). */
export async function moiDaiLy(buoiId: string, daiLyIds: string[]): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(buoiId) || !daiLyIds.length || daiLyIds.length > 500 || !daiLyIds.every(laUuid)) return { loi: "Chọn ít nhất một đại lý." };
  const db = dbHr();
  const { data: b } = await db.from("kd_dao_tao_dai_ly").select("id, trang_thai").eq("id", buoiId).maybeSingle();
  if (!b) return { loi: "Không tìm thấy buổi." };
  if ((b as DongBuoi).trang_thai === "Huỷ") return { loi: "Buổi đã huỷ." };
  const { data: co } = await db.from("kd_dao_tao_dai_ly_tham_du").select("dai_ly_id").eq("buoi_id", buoiId);
  const daCo = new Set(((co ?? []) as { dai_ly_id: string }[]).map((x) => x.dai_ly_id));
  const moi = [...new Set(daiLyIds)].filter((x) => !daCo.has(x)).map((dai_ly_id) => ({ buoi_id: buoiId, dai_ly_id }));
  if (!moi.length) return { ok: true };
  const { error } = await db.from("kd_dao_tao_dai_ly_tham_du").insert(moi);
  if (error) return { loi: "Chưa mời được. Kiểm tra lại danh sách đại lý." };
  await ghiNhatKy({ nguoi: nd, bang: "kd_dao_tao_dai_ly_tham_du", hanhDong: "MOI", banGhi: buoiId, truoc: null, sau: { dai_ly_ids: moi.map((m) => m.dai_ly_id) } });
  lamMoiBuoi(buoiId);
  return { ok: true };
}

/** Cập nhật xác nhận tham dự, điểm danh và phản hồi của một đại lý. */
export async function luuThamDu(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM);
  if (!nd) return KHONG_QUYEN;
  const id = String(fd.get("id") ?? "");
  if (!laUuid(id)) return { loi: "Dòng không hợp lệ." };
  const trang_thai = String(fd.get("trang_thai") ?? ""), phan_hoi = docChu(fd, "phan_hoi", 2000);
  const db = dbHr();
  const { data: cu } = await db.from("kd_dao_tao_dai_ly_tham_du").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy dòng." };
  const c = cu as { buoi_id: string; trang_thai: string; xac_nhan_luc: string | null };
  const { data: b } = await db.from("kd_dao_tao_dai_ly").select("id, trang_thai").eq("id", c.buoi_id).maybeSingle();
  if (!b) return { loi: "Không tìm thấy buổi." };
  const loi = kiemTraThamDu({ trangThaiBuoi: (b as DongBuoi).trang_thai, trangThai: trang_thai, phanHoi: phan_hoi });
  if (loi.length) return { loi: cauLoi(loi) };
  const sau = { trang_thai, phan_hoi, xac_nhan_luc: trang_thai === "Đã mời" ? null : c.xac_nhan_luc ?? new Date().toISOString() };
  const { error } = await db.from("kd_dao_tao_dai_ly_tham_du").update(sau).eq("id", id);
  if (error) return { loi: "Chưa lưu được." };
  await ghiNhatKy({ nguoi: nd, bang: "kd_dao_tao_dai_ly_tham_du", hanhDong: "SUA", banGhi: id, truoc: cu, sau });
  lamMoiBuoi(c.buoi_id);
  return { ok: true };
}

/** Bỏ một đại lý khỏi danh sách mời (chỉ khi còn ở trạng thái Đã mời). */
export async function boMoi(id: string): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(id)) return { loi: "Dòng không hợp lệ." };
  const db = dbHr();
  const { data: cu } = await db.from("kd_dao_tao_dai_ly_tham_du").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy dòng." };
  if ((cu as { trang_thai: string }).trang_thai !== "Đã mời") return { loi: "Đại lý đã xác nhận hoặc đã điểm danh, không bỏ được. Đổi trạng thái nếu ghi nhầm." };
  const { error } = await db.from("kd_dao_tao_dai_ly_tham_du").delete().eq("id", id).eq("trang_thai", "Đã mời");
  if (error) return { loi: "Chưa bỏ được." };
  await ghiNhatKy({ nguoi: nd, bang: "kd_dao_tao_dai_ly_tham_du", hanhDong: "XOA", banGhi: id, truoc: cu, sau: null });
  lamMoiBuoi((cu as { buoi_id: string }).buoi_id);
  return { ok: true };
}
