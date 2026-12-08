/** Quy tắc thuần (không gọi database) của giảm thưởng vi phạm: dùng được ở test và giao diện. */
import { CA_RA, CA_VAO } from "@/lib/don-tu";

/** Quy chế khen thưởng và xử lý vi phạm Omyn có hiệu lực từ ngày này: chỉ đề xuất / tính giảm thưởng cho ngày từ đây trở đi. */
export const NGAY_HIEU_LUC_VI_PHAM = "2026-12-01";

export type MucViPham = { ma: string; stt: number; ten: string; muc_tien: number; thu_tu: number; hoat_dong: boolean };
export type ViPham = {
  id: string; nhan_vien_id: string; ngay: string; ma: string; so_tien: number; nguon: "tu_dong" | "thu_cong"; trang_thai: "cho_xac_nhan" | "da_xac_nhan" | "huy";
  can_cu: string | null; ghi_chu: string | null; khoa_tu_dong: string | null; tao_luc: string; xu_ly_luc: string | null;
};

const giay = (hms: string) => {
  const [h, m, s] = hms.split(":").map(Number);
  return h * 3600 + m * 60 + (s || 0);
};
/** Số phút đi muộn so với đầu ca / về sớm so với cuối ca (làm tròn xuống: 08:00:59 chưa tính muộn). */
export const phutMuon = (gioVao: string) => Math.max(0, Math.floor((giay(gioVao) - giay(CA_VAO)) / 60));
export const phutSom = (gioRa: string) => Math.max(0, Math.floor((giay(CA_RA) - giay(gioRa)) / 60));
/** Mức trong bảng: 1–10 / 11–20 / 21–30 phút; quá 30 phút sang mã riêng (Nội quy: xem xét khiển trách, mức do Nhân sự nhập). */
export const maTheoPhut = (phut: number) => (phut <= 10 ? "muon_som_1_10" : phut <= 20 ? "muon_som_11_20" : phut <= 30 ? "muon_som_21_30" : "muon_som_tren_30");

