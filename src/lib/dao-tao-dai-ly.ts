/** Phần thuần của Đào tạo đại lý: hình thức theo QC-KD-2026 Điều 5.3, cổng "tài liệu đã được Vận hành duyệt" theo QC-OMYN-2026 Điều 10.1. */
import { NGUON_DAO_TAO } from "@/lib/quy-trinh-nguon";
import type { LoiCong } from "@/lib/dat-hang-nha-may";

/** Hai hình thức nêu ở QC-KD-2026 Điều 5.3: Online qua Zoom, Offline tại cơ sở của đối tác. */
export const HINH_THUC_DAO_TAO = ["Online qua Zoom", "Offline tại cơ sở đối tác"] as const;
export const TRANG_THAI_BUOI = ["Dự kiến", "Đã chốt lịch", "Đã diễn ra", "Huỷ"] as const;
export const TRANG_THAI_THAM_DU = ["Đã mời", "Đã xác nhận tham dự", "Đã tham dự", "Vắng"] as const;

export type BuoiDaoTao = { trangThai: string; taiLieuDaDuyet: boolean; nguoiDuyetTaiLieuId: string | null; ngayDuyetTaiLieu: string | null; nguoiDaoTaoId: string | null; nguoiDaoTaoNgoai: string | null };

const NGUON = `${NGUON_DAO_TAO.omyn10_1.ma} · ${NGUON_DAO_TAO.vhsp8_1.ma}`;

/** Kiểm một buổi trước khi lưu. Tài liệu đào tạo bán hàng phải được Vận hành kiểm tra trước khi dùng, nên buổi chỉ ghi Đã diễn ra khi tài liệu đã duyệt. */
export function kiemTraBuoi(b: BuoiDaoTao): LoiCong[] {
  const loi: LoiCong[] = [];
  if (!(TRANG_THAI_BUOI as readonly string[]).includes(b.trangThai)) loi.push({ loi: "Trạng thái không hợp lệ.", nguon: "" });
  if (b.taiLieuDaDuyet && (!b.nguoiDuyetTaiLieuId || !b.ngayDuyetTaiLieu))
    loi.push({ loi: "Đánh dấu tài liệu đã duyệt thì cần ghi người duyệt (Bộ phận Vận hành) và ngày duyệt.", nguon: NGUON });
  if (b.trangThai === "Đã diễn ra" && !b.taiLieuDaDuyet)
    loi.push({ loi: "Chưa ghi được Đã diễn ra: tài liệu đào tạo chưa được Bộ phận Vận hành duyệt.", nguon: NGUON });
  if (!b.nguoiDaoTaoId && !(b.nguoiDaoTaoNgoai ?? "").trim()) loi.push({ loi: "Cần ghi người đào tạo (nhân sự công ty hoặc chuyên gia bên ngoài).", nguon: "" });
  return loi;
}

/** Ghi "Đã tham dự" / "Vắng" chỉ khi buổi đã diễn ra; phản hồi của đại lý chỉ ghi khi đã tham dự. */
export function kiemTraThamDu(v: { trangThaiBuoi: string; trangThai: string; phanHoi: string | null }): LoiCong[] {
  const loi: LoiCong[] = [];
  if (!(TRANG_THAI_THAM_DU as readonly string[]).includes(v.trangThai)) loi.push({ loi: "Trạng thái tham dự không hợp lệ.", nguon: "" });
  if (v.trangThaiBuoi === "Huỷ") loi.push({ loi: "Buổi đã huỷ.", nguon: "" });
  if ((v.trangThai === "Đã tham dự" || v.trangThai === "Vắng") && v.trangThaiBuoi !== "Đã diễn ra") loi.push({ loi: "Chỉ ghi Đã tham dự hoặc Vắng khi buổi đã diễn ra.", nguon: "" });
  if ((v.phanHoi ?? "").trim() && v.trangThai !== "Đã tham dự") loi.push({ loi: "Phản hồi chỉ ghi cho đại lý đã tham dự.", nguon: "" });
  return loi;
}
