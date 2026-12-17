import { DUOI_TEP, kiemTep, duoiTep } from "@/lib/tep-dinh-kem";

/** Nội quy & chính sách: các nhóm tài liệu chung. Thứ tự hiển thị theo mảng này. */
export const LOAI_NOI_QUY = [
  { ma: "noi_quy", ten: "Nội quy lao động" },
  { ma: "thuong_phat", ten: "Quy chế thưởng phạt" },
  { ma: "hop_dong_mau", ten: "Mẫu hợp đồng (thử việc, hợp đồng lao động)" },
  { ma: "khac", ten: "Tài liệu khác" },
  { ma: "quy_che", ten: "Quy chế các bộ phận" },
  { ma: "bieu_mau", ten: "Biểu mẫu chung" },
  { ma: "quy_che_tai_chinh", ten: "Quy chế tài chính – kế toán" },
  { ma: "bieu_mau_tai_chinh", ten: "Biểu mẫu tài chính – kho" },
] as const;
export type LoaiNoiQuy = (typeof LOAI_NOI_QUY)[number]["ma"];

export const laLoaiNoiQuy = (v: string): v is LoaiNoiQuy => LOAI_NOI_QUY.some((l) => l.ma === v);
export const tenLoaiNoiQuy = (v: string) => LOAI_NOI_QUY.find((l) => l.ma === v)?.ten ?? v;

/** Hiển thị và tải lên theo nhóm (chị Phượng 16/11). Tài liệu cũ giữ `loai` cũ, tự rơi vào nhóm tương ứng.
 * 17/12 thêm quy chế, biểu mẫu (chị Nhài gửi): khối "hr" hiện ở /noi-quy, khối "tai_chinh" hiện ở /tai-chinh/quy-che-bieu-mau. */
export type KhoiNoiQuy = "hr" | "tai_chinh";
export const NHOM_NOI_QUY = [
  { ma: "co_che_noi_quy", ten: "Cơ chế & nội quy", loai: ["noi_quy", "thuong_phat", "khac"], luuLoai: "noi_quy", khoi: "hr" },
  { ma: "quy_che_bo_phan", ten: "Quy chế các bộ phận", loai: ["quy_che"], luuLoai: "quy_che", khoi: "hr" },
  { ma: "bieu_mau_chung", ten: "Biểu mẫu chung", loai: ["bieu_mau"], luuLoai: "bieu_mau", khoi: "hr" },
  { ma: "hop_dong_phu_luc", ten: "Hợp đồng & phụ lục", loai: ["hop_dong_mau"], luuLoai: "hop_dong_mau", khoi: "hr" },
  { ma: "quy_che_tai_chinh", ten: "Quy chế tài chính – kế toán", loai: ["quy_che_tai_chinh"], luuLoai: "quy_che_tai_chinh", khoi: "tai_chinh" },
  { ma: "bieu_mau_tai_chinh", ten: "Biểu mẫu tài chính – kho", loai: ["bieu_mau_tai_chinh"], luuLoai: "bieu_mau_tai_chinh", khoi: "tai_chinh" },
] as const;
export const nhomCuaKhoi = (khoi: KhoiNoiQuy) => NHOM_NOI_QUY.filter((n) => n.khoi === khoi);

/** Chỉ Quản trị và Kỹ thuật tải lên, thay, xoá. Người khác chỉ xem và tải. */
export const duocQuanLyNoiQuy = (vaiTro: string | null | undefined) => vaiTro === "admin" || vaiTro === "ky_thuat";

/** Đường dẫn trong kho: noi-quy/<uuid>.<đuôi>. Đuôi lấy từ tên tệp gốc. */
export const duongDanNoiQuy = (ma: string, tenTep: string) => `noi-quy/${ma}.${duoiTep(tenTep)}`;
export const duongDanNoiQuyHopLe = (duongDan: string) =>
  new RegExp(`^noi-quy/[0-9a-f-]{36}\\.(${DUOI_TEP.join("|")})$`).test(duongDan);

/** Kiểm tệp trước khi nhận: đuôi và dung lượng dùng chung với tệp đính kèm HR (tối đa 25 MB). */
export const kiemTepNoiQuy = (tenTep: string, kichThuoc: number) => kiemTep(tenTep, kichThuoc);

/** Ghi chú và tên hiển thị: bỏ khoảng trắng thừa, cắt theo giới hạn cột. */
export const chuanHoaChu = (s: string, toiDa: number) => s.replace(/\s+/g, " ").trim().slice(0, toiDa);
