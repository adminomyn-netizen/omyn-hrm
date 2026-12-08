// Tính lương theo Quy chế lương OMYN 2026 (plan Phụ lục D). HÀM THUẦN, số nguyên đồng, làm tròn NỬA LÊN ở từng khoản.
// Công tính theo NỬA CÔNG (số nguyên) để không dùng số thực cho phép chia. Mọi tham số lấy từ bảng tham_so_luong (đổi được, có xác nhận).
// KHÔNG import "server-only": dùng được cả ở máy chủ, trình duyệt và test.

export type ThamSo = Record<string, number>;

export type DauVaoLuong = {
  luongThoaThuan: number; // gộp: lương chức danh + KPI khoán
  tyLeKpi: number; // % KPI nền trong lương thỏa thuận (Ban điều hành = 0)
  thuViec: boolean;
  /** Tháng đổi từ thử việc sang chính thức: số công (trong công hưởng) tính theo mức THỬ VIỆC, phần còn lại theo mức chính thức. Bỏ trống/0 = không tách (dùng `thuViec` cho cả tháng). */
  congThuViec?: number | null;
  /** Công dùng để tính phụ cấp (mặc định = công hưởng); dùng khi tách thử việc/chính thức. */
  congTinhPhuCap?: number;
  /** KPI nền tính theo công hưởng (mặc định: không, KPI không theo công). Dùng cho phần chính thức khi tách. */
  kpiTheoCong?: boolean;
  /** Khấu trừ thuế 10% thay cho biểu lũy tiến (nhân sự bật riêng từng người, vd thử việc / chưa ký HĐ). Bỏ trống = tắt. */
  khauTru10?: boolean;
  congChuan: number; // ngày
  congHuong: number; // ngày (bước 0,5)
  ngayLam: number; // ngày đi làm thực tế (tính tiền ăn)
  tyLeHtKpi: number; // % hoàn thành KPI, tối đa 120
  phuCap: number;
  phuCapMienThue: boolean;
  anCa: boolean;
  dongBh: boolean;
  soNguoiPhuThuoc: number;
  gioOtThuong: number;
  gioOtNghiTuan: number;
  gioOtLe: number;
  hoaHong: number;
  thuongKhac: number;
  khauTruKhac: number;
  /** Tổng giảm thưởng vi phạm đã xác nhận trong tháng (Quy chế khen thưởng và xử lý vi phạm Omyn, từ 12/2026): trừ vào Lương KPI, Lương KPI thấp nhất bằng 0. */
  giamTruKpi?: number;
};

export type KetQuaLuong = {
  luongChucDanh: number;
  luongKpi: number;
  phuCapThuc: number;
  tienAn: number;
  tienOt: number;
  tongThuNhap: number;
  bhXh: number;
  bhYt: number;
  bhTn: number;
  giamTru: number;
  thuNhapTinhThue: number;
  thueTncn: number;
  thucLinh: number;
  /** Phần giảm thưởng vi phạm thực trừ được vào Lương KPI (≤ Lương KPI của tháng). */
  giamTruKpiThuc?: number;
  bhCty: number;
};

/** a × b ÷ c làm tròn nửa lên, toàn bộ bằng số nguyên (không qua số thực). */
export function chiaTron(a: number, b: number, c: number): number {
  if (c === 0) return 0;
  const tu = a * b;
  const dau = tu < 0 ? -1 : 1;
  return dau * Math.floor((2 * Math.abs(tu) + c) / (2 * c));
}

const nua = (ngay: number) => Math.round(ngay * 2); // ngày → nửa ngày (nguyên)
const bp = (phanTram: number) => Math.round(phanTram * 100); // % → điểm cơ bản (1,5% = 150)

function thueLuyTien(thuNhap: number, p: ThamSo): number {
  const bac = [p.thue_bac_1_den, p.thue_bac_2_den, p.thue_bac_3_den, p.thue_bac_4_den];
  const suat = [p.thue_ty_le_1, p.thue_ty_le_2, p.thue_ty_le_3, p.thue_ty_le_4, p.thue_ty_le_5];
  let con = thuNhap;
  let truoc = 0;
  let thue = 0;
  for (let i = 0; i < 5 && con > 0; i++) {
    const tran = i < 4 ? bac[i] - truoc : con;
    const phan = Math.min(con, tran);
    thue += chiaTron(phan, bp(suat[i]), 10000);
    con -= phan;
    truoc = i < 4 ? bac[i] : truoc;
  }
  return thue;
}

/** Thuế lũy tiến tách theo từng bậc (cùng phép chia tròn với `thueLuyTien`) để hiển thị: bậc nào chịu bao nhiêu thu nhập và bao nhiêu thuế. Chỉ trả các bậc có phát sinh. */
export type BacThue = { bac: number; tu: number; den: number | null; phan: number; suat: number; thue: number };
export function chiTietBacThue(thuNhap: number, p: ThamSo): BacThue[] {
  const bac = [p.thue_bac_1_den, p.thue_bac_2_den, p.thue_bac_3_den, p.thue_bac_4_den];
  const suat = [p.thue_ty_le_1, p.thue_ty_le_2, p.thue_ty_le_3, p.thue_ty_le_4, p.thue_ty_le_5];
  const ra: BacThue[] = [];
  let con = thuNhap;
  let truoc = 0;
  for (let i = 0; i < 5 && con > 0; i++) {
    const tran = i < 4 ? bac[i] - truoc : con;
    const phan = Math.min(con, tran);
    ra.push({ bac: i + 1, tu: truoc, den: i < 4 ? bac[i] : null, phan, suat: suat[i], thue: chiaTron(phan, bp(suat[i]), 10000) });
    con -= phan;
    truoc = i < 4 ? bac[i] : truoc;
  }
  return ra;
}

/** Tháng có đổi từ thử việc sang chính thức: tách làm hai phần rồi cộng.
 *  - Phần thử việc: lương thỏa thuận × tỷ lệ thử việc, không KPI nền, khấu trừ thuế 10% như người thử việc, chưa đóng bảo hiểm.
 *  - Phần chính thức: lương thỏa thuận đủ, có KPI nền (KPI tính theo công của phần này), thuế lũy tiến có giảm trừ, tháng đổi chưa đóng bảo hiểm (giả định, chờ chị Phượng/chị Linh xác nhận).
 *  - Phụ cấp, tiền ăn, tăng ca, hoa hồng, thưởng, khấu trừ khác tính một lần ở phần chính thức. */
function tinhLuongTach(v: DauVaoLuong, p: ThamSo, nuaTv: number, nuaCt: number): KetQuaLuong {
  const nuaHuong = nuaTv + nuaCt;
  const tv = tinhMotMuc(
    { ...v, thuViec: true, congThuViec: null, tyLeKpi: 0, giamTruKpi: 0, congHuong: nuaTv / 2, ngayLam: 0, anCa: false, phuCap: 0, gioOtThuong: 0, gioOtNghiTuan: 0, gioOtLe: 0, hoaHong: 0, thuongKhac: 0, khauTruKhac: 0, dongBh: false },
    p,
  );
  const ct = tinhMotMuc({ ...v, thuViec: false, congThuViec: null, congHuong: nuaCt / 2, congTinhPhuCap: nuaHuong / 2, kpiTheoCong: true, dongBh: false }, p);
  const cong = (k: Exclude<keyof KetQuaLuong, "giamTruKpiThuc">) => tv[k] + ct[k];
  return {
    luongChucDanh: cong("luongChucDanh"), luongKpi: cong("luongKpi"), phuCapThuc: cong("phuCapThuc"), tienAn: cong("tienAn"), tienOt: cong("tienOt"), tongThuNhap: cong("tongThuNhap"),
    bhXh: 0, bhYt: 0, bhTn: 0, giamTru: ct.giamTru, thuNhapTinhThue: cong("thuNhapTinhThue"), thueTncn: cong("thueTncn"),
    thucLinh: cong("thucLinh"), bhCty: 0, giamTruKpiThuc: ct.giamTruKpiThuc ?? 0,
  };
}

export function tinhLuong(v: DauVaoLuong, p: ThamSo): KetQuaLuong {
  if (v.congThuViec && v.congThuViec > 0) {
    const nuaChuan = Math.max(1, nua(v.congChuan));
    const nuaHuong = Math.min(Math.max(0, nua(v.congHuong)), nuaChuan);
    const nuaTv = Math.min(nua(v.congThuViec), nuaHuong);
    if (nuaTv >= nuaHuong) return tinhMotMuc({ ...v, thuViec: true, congThuViec: null }, p); // cả tháng còn thử việc
    return tinhLuongTach(v, p, nuaTv, nuaHuong - nuaTv);
  }
  return tinhMotMuc(v, p);
}

function tinhMotMuc(v: DauVaoLuong, p: ThamSo): KetQuaLuong {
  const nuaChuan = Math.max(1, nua(v.congChuan));
  const nuaHuong = Math.min(Math.max(0, nua(v.congHuong)), nuaChuan); // trần 100%

  // 1) Lương thỏa thuận sau thử việc, tách KPI nền và lương chức danh
  const thoaThuan = v.thuViec ? chiaTron(v.luongThoaThuan, bp(p.thu_viec_ty_le), 10000) : v.luongThoaThuan;
  const kpiNen = chiaTron(thoaThuan, v.tyLeKpi, 100);
  const lcd = thoaThuan - kpiNen;

  // 2) Các khoản thu nhập
  const luongChucDanh = chiaTron(lcd, nuaHuong, nuaChuan);
  const luongKpiDay = chiaTron(kpiNen, Math.min(Math.max(0, v.tyLeHtKpi), 120), 100);
  const luongKpiTruoc = v.kpiTheoCong ? chiaTron(luongKpiDay, nuaHuong, nuaChuan) : luongKpiDay;
  const giamTruKpiThuc = Math.min(luongKpiTruoc, Math.max(0, Math.round(v.giamTruKpi ?? 0)));
  const luongKpi = luongKpiTruoc - giamTruKpiThuc;
  const phuCapThuc = chiaTron(v.phuCap, v.congTinhPhuCap === undefined ? nuaHuong : Math.min(Math.max(0, nua(v.congTinhPhuCap)), nuaChuan), nuaChuan);
  const tienAn = v.anCa ? chiaTron(p.tien_an_ngay, nua(v.ngayLam), 2) : 0;

  // Tăng ca: LCD ÷ công chuẩn ÷ 8 × giờ × hệ số. Giờ tính theo nửa giờ để chia nguyên.
  const gh = [nua(v.gioOtThuong), nua(v.gioOtNghiTuan), nua(v.gioOtLe)];
  const he = [p.ot_thuong, p.ot_nghi_tuan, p.ot_le];
  const tongHeSo = gh.reduce((t, g, i) => t + g * he[i], 0);
  const tongGioThuong = gh.reduce((t, g) => t + g * 100, 0);
  const mau = 800 * nuaChuan;
  const tienOt = chiaTron(lcd, tongHeSo, mau);
  const otChiuThue = chiaTron(lcd, tongGioThuong, mau); // phần tương đương giờ thường; phần vượt (150/200/300% − 100%) được miễn thuế

  const tongThuNhap = luongChucDanh + luongKpi + phuCapThuc + tienAn + tienOt + v.hoaHong + v.thuongKhac;

  // 3) Bảo hiểm: trên lương chức danh trong HĐLĐ (không KPI/hoa hồng/ăn/phụ cấp); thử việc chưa đóng
  const coBh = v.dongBh && !v.thuViec;
  const nenXhYt = Math.min(lcd, p.tran_dong_bhxh_bhyt);
  const nenTn = Math.min(lcd, p.tran_dong_bhtn);
  const bhXh = coBh ? chiaTron(nenXhYt, bp(p.bhxh_nld), 10000) : 0;
  const bhYt = coBh ? chiaTron(nenXhYt, bp(p.bhyt_nld), 10000) : 0;
  const bhTn = coBh ? chiaTron(nenTn, bp(p.bhtn_nld), 10000) : 0;
  const bhCty = coBh
    ? chiaTron(nenXhYt, bp(p.bhxh_cty), 10000) + chiaTron(nenXhYt, bp(p.bhyt_cty), 10000) + chiaTron(nenTn, bp(p.bhtn_cty), 10000) + chiaTron(nenXhYt, bp(p.kpcd_cty), 10000)
    : 0;
  const bhNld = bhXh + bhYt + bhTn;

  // 4) Thuế TNCN
  const mienAn = Math.min(tienAn, p.mien_thue_tien_an);
  const mienPhuCap = v.phuCapMienThue ? phuCapThuc : 0;
  const mienOt = Math.max(0, tienOt - otChiuThue);
  const thuNhapChiuThue = Math.max(0, tongThuNhap - mienAn - mienPhuCap - mienOt);
  const giamTru = p.giam_tru_ban_than + p.giam_tru_phu_thuoc * v.soNguoiPhuThuoc;

  // Người đang THỬ VIỆC luôn khấu trừ 10% (chị Lâm 11/11); người đã chính thức mặc định lũy tiến (chịu thuế − bảo hiểm − giảm trừ),
  // trừ khi chị Lâm/chị Linh bật riêng ô "khấu trừ 10%". 10% tính trên thu nhập chịu thuế, không giảm trừ, khi từ ngưỡng (Quy chế Điều 15.4).
  let thuNhapTinhThue: number;
  let thueTncn: number;
  if (v.thuViec || v.khauTru10) {
    const nguong = p.khau_tru_vang_lai_nguong ?? 2_000_000;
    thuNhapTinhThue = thuNhapChiuThue;
    thueTncn = thuNhapChiuThue >= nguong ? chiaTron(thuNhapChiuThue, bp(p.khau_tru_vang_lai_ty_le ?? 10), 10000) : 0;
  } else {
    thuNhapTinhThue = Math.max(0, thuNhapChiuThue - bhNld - giamTru);
    thueTncn = thueLuyTien(thuNhapTinhThue, p);
  }

  const thucLinh = tongThuNhap - bhNld - thueTncn - v.khauTruKhac;
  return { luongChucDanh, luongKpi, phuCapThuc, tienAn, tienOt, tongThuNhap, bhXh, bhYt, bhTn, giamTru, thuNhapTinhThue, thueTncn, thucLinh, bhCty, giamTruKpiThuc };
}

/** Công chuẩn của một tháng, KHÔNG đặt cứng (chị Phượng + anh Nam 05/11): số ngày trong tháng trừ các Chủ nhật; riêng khối văn phòng trừ thêm số thứ Bảy nghỉ mỗi tháng (`t7Nghi`, tham số `t7_nghi_moi_thang`, hiện 2).
 *  Ví dụ T10/2026 văn phòng = 31 − 4 Chủ nhật − 2 thứ Bảy = 25. Khối vận hành làm cả thứ Bảy nên chỉ trừ Chủ nhật. */
export function congChuanTheoKy(kieu: "van_phong" | "van_hanh", nam: number, thang: number, t7Nghi = 0, soT7Lam: number | null = null): number {
  const soNgay = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  let chuNhat = 0, thu7 = 0;
  for (let d = 1; d <= soNgay; d++) {
    const t = new Date(Date.UTC(nam, thang - 1, d)).getUTCDay();
    if (t === 0) chuNhat++;
    if (t === 6) thu7++;
  }
  // Từ 12/2026 (Quy chế lương Omyn Điều 3): văn phòng = thứ Hai–thứ Sáu + số thứ Bảy được bố trí đi làm (Nhân sự tick theo tháng). Tháng chưa tick: trừ cố định `t7Nghi`.
  const t7NghiThang = soT7Lam == null ? Math.max(0, Math.round(t7Nghi)) : Math.max(0, thu7 - Math.min(thu7, Math.max(0, Math.round(soT7Lam))));
  return Math.max(1, soNgay - chuNhat - (kieu === "van_phong" ? t7NghiThang : 0));
}

/** Tham số mặc định (bản trong migration 0006) — dùng cho test và khi chưa đọc được từ database. */
export const THAM_SO_MAC_DINH: ThamSo = {
  cong_chuan_van_phong: 24, // không còn dùng để tính (công chuẩn tự tính theo tháng)
  t7_nghi_moi_thang: 2,
  tien_an_ngay: 25000,
  mien_thue_tien_an: 730000,
  thu_viec_ty_le: 85,
  khau_tru_vang_lai_ty_le: 10,
  khau_tru_vang_lai_nguong: 2000000,
  ot_thuong: 150,
  ot_nghi_tuan: 200,
  ot_le: 300,
  bhxh_nld: 8,
  bhyt_nld: 1.5,
  bhtn_nld: 1,
  bhxh_cty: 17.5,
  bhyt_cty: 3,
  bhtn_cty: 1,
  kpcd_cty: 2,
  tran_dong_bhxh_bhyt: 50600000,
  tran_dong_bhtn: 106200000,
  giam_tru_ban_than: 15500000,
  giam_tru_phu_thuoc: 6200000,
  thue_bac_1_den: 10000000,
  thue_bac_2_den: 30000000,
  thue_bac_3_den: 60000000,
  thue_bac_4_den: 100000000,
  thue_ty_le_1: 5,
  thue_ty_le_2: 10,
  thue_ty_le_3: 20,
  thue_ty_le_4: 30,
  thue_ty_le_5: 35,
};

export const DAU_VAO_TRONG: DauVaoLuong = {
  luongThoaThuan: 0,
  tyLeKpi: 10,
  thuViec: false,
  congChuan: 24,
  congHuong: 24,
  ngayLam: 24,
  tyLeHtKpi: 100,
  phuCap: 0,
  phuCapMienThue: true,
  anCa: true,
  dongBh: true,
  soNguoiPhuThuoc: 0,
  gioOtThuong: 0,
  gioOtNghiTuan: 0,
  gioOtLe: 0,
  hoaHong: 0,
  thuongKhac: 0,
  khauTruKhac: 0,
};
