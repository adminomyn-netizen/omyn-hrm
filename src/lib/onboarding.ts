/** Lộ trình 60 ngày mẫu cho người mới (theo app Onboarding Lark: gửi form hồ sơ → đào tạo → đánh giá mentor 30/60 ngày → quyết định lên chính thức). */
export const GIAI_DOAN = ["Trước ngày 1", "Tuần 1", "Ngày 30", "Ngày 60"] as const;
export type GiaiDoan = (typeof GIAI_DOAN)[number];

export const NHIEM_VU_MAU: { giaiDoan: GiaiDoan; noiDung: string }[] = [
  { giaiDoan: "Trước ngày 1", noiDung: "Gửi form thông tin cá nhân và danh sách giấy tờ cần nộp" },
  { giaiDoan: "Trước ngày 1", noiDung: "Tạo tài khoản Omyn, email công ty và quyền hệ thống" },
  { giaiDoan: "Trước ngày 1", noiDung: "Chuẩn bị chỗ ngồi, thiết bị và gửi lịch ngày đầu tiên" },
  { giaiDoan: "Tuần 1", noiDung: "Chào mừng, giới thiệu công ty, văn hoá và nội quy" },
  { giaiDoan: "Tuần 1", noiDung: "Giới thiệu đội ngũ và mentor kèm cặp" },
  { giaiDoan: "Tuần 1", noiDung: "Ký hợp đồng thử việc và cam kết bảo mật (NDA)" },
  { giaiDoan: "Tuần 1", noiDung: "Đào tạo quy trình, phần mềm và bàn giao thiết bị" },
  { giaiDoan: "Tuần 1", noiDung: "Thống nhất mục tiêu 30 ngày đầu với quản lý" },
  { giaiDoan: "Ngày 30", noiDung: "Mentor đánh giá 30 ngày" },
  { giaiDoan: "Ngày 30", noiDung: "Nhân sự trao đổi 1-1: khó khăn, điều cần hỗ trợ" },
  { giaiDoan: "Ngày 30", noiDung: "Thống nhất mục tiêu 30 ngày tiếp theo" },
  { giaiDoan: "Ngày 60", noiDung: "Mentor đánh giá 60 ngày" },
  { giaiDoan: "Ngày 60", noiDung: "Quản lý và Nhân sự đánh giá cuối thử việc" },
  { giaiDoan: "Ngày 60", noiDung: "Quyết định lên chính thức hoặc kết thúc thử việc" },
  { giaiDoan: "Ngày 60", noiDung: "Ký hợp đồng chính thức và cập nhật hồ sơ nhân sự" },
];

export const TINH_TRANG_ONB = ["Chuẩn bị", "Đang thử việc", "Đạt, lên chính thức", "Không đạt", "Nghỉ giữa chừng"] as const;
export const TT_HO_SO = ["Chưa gửi form", "Đã gửi form", "Đã điền", "Thiếu thông tin", "Đủ hồ sơ"] as const;

const NGAY_MS = 86400000;
export const cong = (iso: string, n: number) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + n * NGAY_MS).toISOString().slice(0, 10);

/** Hạn của một giai đoạn tính từ ngày bắt đầu. */
export function hanGiaiDoan(gd: GiaiDoan, batDau: string, soNgay: number): string {
  return gd === "Trước ngày 1" ? cong(batDau, -2) : gd === "Tuần 1" ? cong(batDau, 7) : gd === "Ngày 30" ? cong(batDau, Math.min(30, soNgay)) : cong(batDau, soNgay);
}

/** Ngày thứ mấy của thử việc (1-based) tính theo giờ Việt Nam; âm/0 = chưa tới ngày bắt đầu. */
export function ngayThuViec(batDau: string, homNay: string): number {
  return Math.round((new Date(`${homNay}T00:00:00Z`).getTime() - new Date(`${batDau}T00:00:00Z`).getTime()) / NGAY_MS) + 1;
}
/** Dòng "đang ở ngày ..." ở đầu lộ trình. Lộ trình theo bộ vị trí (việc có Ngày thứ) đếm như sheet: ngày làm việc,
 * tức Ngày thứ lớn nhất của việc có hạn đến hôm nay, trên Ngày thứ cuối của bộ. Không có thì đếm ngày lịch như cũ. */
export function dongNgayThu(nv: { ngayThu: number | null; han: string | null }[], ngayLich: number, soNgay: number, homNay: string): string {
  if (ngayLich < 1) return "chưa tới ngày bắt đầu";
  const coSo = nv.filter((n) => n.ngayThu && n.han) as { ngayThu: number; han: string }[];
  if (!coSo.length) return `đang ở ngày ${Math.min(ngayLich, soNgay)}/${soNgay}`;
  const tong = Math.max(...coSo.map((n) => n.ngayThu));
  const toi = coSo.filter((n) => n.han <= homNay).map((n) => n.ngayThu);
  return `đang ở ngày thứ ${toi.length ? Math.max(...toi) : 1}/${tong} (ngày làm việc)`;
}
export const homNayVN = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

/** Chuẩn hoá để so vị trí: bỏ dấu, đ → d, chữ thường, gộp khoảng trắng. */
export const chuanHoaViTri = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();

export type BoLoTrinhGon = { id: string; ten: string; tuKhoa: string[]; thuTu: number };

/** Chọn bộ lộ trình theo vị trí của người mới: bộ có từ khoá (hoặc cả tên bộ) nằm trong vị trí.
 * Nhiều bộ khớp thì lấy bộ có từ khoá dài nhất, bằng nhau thì bộ đứng trước. Không khớp thì null (dùng mẫu chung).
 * Chỉ truyền vào các bộ đang dùng. */
export function chonBoLoTrinh<T extends BoLoTrinhGon>(viTri: string | null | undefined, bo: T[]): T | null {
  const vt = chuanHoaViTri(viTri ?? "");
  if (!vt) return null;
  let tot: { b: T; diem: number } | null = null;
  for (const b of bo) {
    const khoa = [...b.tuKhoa, b.ten].map(chuanHoaViTri).filter((k) => k && vt.includes(k));
    const diem = Math.max(0, ...khoa.map((k) => k.length));
    if (diem > 0 && (!tot || diem > tot.diem || (diem === tot.diem && b.thuTu < tot.b.thuTu))) tot = { b, diem };
  }
  return tot?.b ?? null;
}

/** Giai đoạn theo số ngày tính từ ngày bắt đầu (khi thêm việc vào bộ mà không chọn giai đoạn). */
export const giaiDoanTheoHan = (hanNgay: number): GiaiDoan =>
  hanNgay < 0 ? "Trước ngày 1" : hanNgay < 7 ? "Tuần 1" : hanNgay <= 30 ? "Ngày 30" : "Ngày 60";
