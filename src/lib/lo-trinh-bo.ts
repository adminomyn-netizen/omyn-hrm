import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { chonBoLoTrinh, cong, type BoLoTrinhGon } from "@/lib/onboarding";

export type BoLoTrinh = BoLoTrinhGon & { soNgay: number; hoatDong: boolean };

/** Các bộ lộ trình theo vị trí (mặc định chỉ bộ đang dùng), thứ tự như màn "Lộ trình thử việc mẫu". */
export async function docBoLoTrinh(db: SupabaseClient, caBoTat = false): Promise<BoLoTrinh[]> {
  let q = db.from("onb_bo_lo_trinh").select("id, ten, tu_khoa, so_ngay, hoat_dong, thu_tu").order("thu_tu").order("ten");
  if (!caBoTat) q = q.eq("hoat_dong", true);
  const { data } = await q;
  return (data ?? []).map((b) => ({ id: b.id as string, ten: b.ten as string, tuKhoa: (b.tu_khoa as string[]) ?? [], thuTu: b.thu_tu as number, soNgay: b.so_ngay as number, hoatDong: b.hoat_dong as boolean }));
}

/** Vị trí dùng để ghép bộ: ô Vị trí của hồ sơ onboarding; trống thì lấy chức danh trong hồ sơ nhân sự (nếu đã gắn). */
export async function viTriDeGhep(db: SupabaseClient, onb: { vi_tri: string | null; nhan_vien_id: string | null }): Promise<string | null> {
  if (onb.vi_tri?.trim()) return onb.vi_tri;
  if (!onb.nhan_vien_id) return null;
  const { data } = await db.from("nhan_vien").select("chuc_danh").eq("id", onb.nhan_vien_id).maybeSingle();
  return (data?.chuc_danh as string | null) ?? null;
}

export async function ghepBo(db: SupabaseClient, viTri: string | null): Promise<BoLoTrinh | null> {
  return chonBoLoTrinh(viTri, await docBoLoTrinh(db));
}

/** Thêm vào lộ trình của một người các việc của bộ mà người đó CHƯA có (so theo việc mẫu gốc). Không đụng việc đã có.
 * `boViecChuaXongKhac`: bỏ các việc CHƯA tick xong không thuộc bộ này (việc đã xong luôn giữ). Hạn = ngày bắt đầu + số ngày của việc. */
export async function apBoChoNguoi(db: SupabaseClient, v: { onbId: string; boId: string; batDau: string; boViecChuaXongKhac?: boolean }) {
  const [{ data: viec, error: e1 }, { data: daCo, error: e2 }] = await Promise.all([
    db.from("onb_bo_viec").select("id, giai_doan, ngay_thu, han_ngay, noi_dung, ket_qua_nop, tieu_chi_dat, lam_cung, chang, thu_tu").eq("bo_id", v.boId).eq("hoat_dong", true).order("thu_tu"),
    db.from("onb_nhiem_vu").select("id, bo_viec_id, xong, noi_dung").eq("onb_id", v.onbId),
  ]);
  if (e1 || e2) return { loi: "Chưa đọc được lộ trình." } as const;
  const idBo = new Set((viec ?? []).map((x) => x.id as string));
  const coRoi = new Set((daCo ?? []).map((x) => x.bo_viec_id as string | null).filter(Boolean));
  const moi = (viec ?? []).filter((x) => !coRoi.has(x.id as string)).map((x) => ({
    onb_id: v.onbId, bo_viec_id: x.id, giai_doan: x.giai_doan, noi_dung: x.noi_dung, han: cong(v.batDau, x.han_ngay as number),
    thu_tu: x.thu_tu, ngay_thu: x.ngay_thu, chang: x.chang, ket_qua_nop: x.ket_qua_nop, tieu_chi_dat: x.tieu_chi_dat, lam_cung: x.lam_cung,
  }));
  if (moi.length) {
    const { error } = await db.from("onb_nhiem_vu").upsert(moi, { onConflict: "onb_id,bo_viec_id", ignoreDuplicates: true });
    if (error) return { loi: "Chưa thêm được việc." } as const;
  }
  const boDi = v.boViecChuaXongKhac ? (daCo ?? []).filter((x) => !x.xong && !(x.bo_viec_id && idBo.has(x.bo_viec_id as string))) : [];
  if (boDi.length) {
    const { error } = await db.from("onb_nhiem_vu").delete().eq("onb_id", v.onbId).eq("xong", false).in("id", boDi.map((x) => x.id as string));
    if (error) return { loi: "Đã thêm việc nhưng chưa bỏ được việc cũ." } as const;
  }
  await db.from("theo_doi_onboarding").update({ bo_id: v.boId }).eq("id", v.onbId);
  return { them: moi.length, giu: (daCo ?? []).length - boDi.length, boDi: boDi.map((x) => x.noi_dung as string) } as const;
}
