"use server";

import { revalidatePath } from "next/cache";
import { layNguoiDungHienTai } from "@/lib/auth";
import { layNhanVienIdTheoUser } from "@/lib/data";
import { dbHr } from "@/lib/hr-db";
import { ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";

type KQ = { loi?: string; ok?: boolean };
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

/** Người thử việc tự cập nhật việc CỦA CHÍNH MÌNH: tick xong, đã báo cáo 17h, link kết quả, ghi chú / dẫn chứng.
 * Chỉ sửa được việc thuộc lộ trình đã gắn đúng hồ sơ nhân viên của tài khoản đang đăng nhập.
 * Nội dung việc, hạn, điểm và nhận xét người kèm vẫn chỉ HCNS / quản lý sửa. Mọi lần đổi ghi lịch sử. */
export async function tuCapNhatViec(fd: FormData): Promise<KQ> {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.vaiTro === "cho_duyet") return { loi: "Bạn cần đăng nhập." };
  const id = String(fd.get("id") ?? "");
  if (!uuid(id)) return { loi: "Dữ liệu chưa hợp lệ." };
  const nvId = await layNhanVienIdTheoUser(nd.id);
  if (!nvId) return { loi: "Tài khoản chưa gắn hồ sơ nhân sự." };
  const db = dbHr();
  const { data: truoc } = await db.from("onb_nhiem_vu").select("id, onb_id, noi_dung, xong, da_bao_cao, link_ket_qua, ghi_chu_nguoi_lam").eq("id", id).maybeSingle();
  if (!truoc) return { loi: "Không tìm thấy việc này." };
  const { data: onb } = await db.from("theo_doi_onboarding").select("id, nhan_vien_id").eq("id", truoc.onb_id).maybeSingle();
  if (!onb || onb.nhan_vien_id !== nvId) return { loi: "Bạn chỉ tick được việc trong lộ trình của chính mình." };

  const sau: Record<string, string | boolean | null> = {};
  if (fd.has("xong")) {
    const x = fd.get("xong") === "1";
    sau.xong = x;
    sau.xong_luc = x ? new Date().toISOString() : null;
  }
  if (fd.has("da_bao_cao")) sau.da_bao_cao = fd.get("da_bao_cao") === "1";
  if (fd.has("link_ket_qua")) {
    const l = String(fd.get("link_ket_qua") ?? "").trim().slice(0, 1000);
    if (l && !/^https?:\/\//i.test(l)) return { loi: "Link kết quả cần bắt đầu bằng http:// hoặc https://" };
    sau.link_ket_qua = l || null;
  }
  if (fd.has("ghi_chu_nguoi_lam")) sau.ghi_chu_nguoi_lam = String(fd.get("ghi_chu_nguoi_lam") ?? "").trim().slice(0, 2000) || null;
  if (!Object.keys(sau).length) return { ok: true };
  const { error } = await db.from("onb_nhiem_vu").update(sau).eq("id", id).eq("onb_id", onb.id);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await ghiLichSuNhanSu({
    nhanVienId: nvId,
    doiTuong: "Lộ trình thử việc",
    doiTuongId: id,
    hanhDong: "Sửa",
    moTa: `Tự cập nhật việc “${truoc.noi_dung}”`,
    truoc: { xong: truoc.xong, da_bao_cao: truoc.da_bao_cao, link_ket_qua: truoc.link_ket_qua, ghi_chu_nguoi_lam: truoc.ghi_chu_nguoi_lam },
    sau,
    nguoi: { id: nd.id, hoTen: nd.hoTen },
  });
  revalidatePath("/lo-trinh-cua-toi");
  revalidatePath(`/hr/onboarding/${onb.id}`);
  revalidatePath("/hr/onboarding");
  return { ok: true };
}
