/** Ba văn bản nghỉ việc theo mẫu Omyn (thư mục Drive "Nghỉ việc", chị Phượng gửi 19/12/2026). Tên công ty ghi đúng như mẫu. */
export const CONG_TY_NGHI_VIEC = "CÔNG TY TNHH OMYN COSMETICS";

export const MAU_NGHI_VIEC = {
  don: "Đơn xin nghỉ việc",
  "quyet-dinh": "Quyết định chấm dứt HĐLĐ",
  "bien-ban": "Biên bản bàn giao",
} as const;

export type MaMauNghiViec = keyof typeof MAU_NGHI_VIEC;
