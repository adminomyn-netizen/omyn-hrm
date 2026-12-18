/** Phiếu chấm KPI tháng theo SỐ VIỆC (QĐ 0112/2026/QĐ-OMYN, vị trí Hành chính nhân sự, 01/12/2026). Hàm thuần, không đụng DB.
 *
 *  - Tỷ lệ đạt chỉ tiêu = tỷ trọng × (việc đạt ÷ việc phải làm), làm tròn 1 chữ số thập phân.
 *    Tháng không phát sinh việc của chỉ tiêu VÀ người chấm xác nhận thì được đủ tỷ trọng.
 *    Việc phải làm = 0 mà chưa xác nhận "không phát sinh" thì chỉ tiêu CHƯA chấm xong (không tính 0, không cho chốt).
 *  - Tỷ lệ hưởng = tổng tỷ lệ đạt (tối đa 100); dưới ngưỡng (mặc định 50) thì 0. Đúng bằng ngưỡng vẫn được hưởng.
 *  - Quỹ KPI = lương thỏa thuận × quỹ% × (ngày thực tế ÷ ngày chuẩn). KPI thực nhận = quỹ KPI × tỷ lệ hưởng, làm tròn đến hàng nghìn đồng. */

export type CachTinhKpi = "ty_le" | "so_viec";
export type TrangThaiPhieu = "nhap" | "da_nop" | "da_cham" | "da_chot";

export const NHAN_TRANG_THAI_PHIEU: Record<TrangThaiPhieu, string> = {
  nhap: "Đang kê",
  da_nop: "Đã nộp, chờ chấm",
  da_cham: "Đã chấm, chờ chốt",
  da_chot: "Đã chốt",
};

export type DongPhieuVao = { tyTrong: number; phaiLam: number | null; dat: number | null; khongPhatSinh: boolean };
export type DongPhieuRa = { tyLeDat: number | null; xong: boolean };
export type KetQuaPhieu = {
  dong: DongPhieuRa[];
  /** Tổng tỷ lệ đạt các chỉ tiêu đã chấm (làm tròn 1 số lẻ). */
  tong: number;
  /** Đã chấm xong mọi chỉ tiêu. */
  du: boolean;
  /** Tỷ lệ hưởng % (0 nếu tổng dưới ngưỡng, tối đa 100). */
  tyLeHuong: number;
  /** Tỷ lệ ngày thực tế ÷ chuẩn (0..1); thiếu số ngày thì 1 (đủ tháng). */
  tyLeNgay: number;
  quyKpi: number | null;
  kpiThucNhan: number | null;
};

const lamTron1 = (n: number) => Math.round(n * 10 + 1e-9) / 10;
const lamTron2 = (n: number) => Math.round(n * 100 + 1e-9) / 100;

/** Tỷ lệ đạt một chỉ tiêu; null = chưa chấm xong (thiếu số, hoặc 0 việc mà chưa xác nhận không phát sinh). */
export function tyLeDatDong(d: DongPhieuVao): number | null {
  if (d.khongPhatSinh) return lamTron1(d.tyTrong);
  if (d.phaiLam == null || d.dat == null || !(d.phaiLam > 0) || d.dat < 0) return null;
  return lamTron1((d.tyTrong * Math.min(d.dat, d.phaiLam)) / d.phaiLam);
}

/** Tỷ lệ hưởng từ tổng tỷ lệ đạt: dưới ngưỡng = 0, tối đa 100. */
export function tyLeHuongTuTong(tong: number, nguong = 50): number {
  const t = lamTron1(tong);
  return t < nguong ? 0 : Math.min(100, t);
}

/** Ngày thực tế ÷ chuẩn, kẹp 0..1. Thiếu số (chưa nhập) thì coi là đủ tháng. */
export function tyLeNgayLam(thucTe: number | null | undefined, chuan: number | null | undefined): number {
  if (thucTe == null || chuan == null || !(chuan > 0)) return 1;
  return Math.min(1, Math.max(0, thucTe / chuan));
}

/** KPI thực nhận = lương × quỹ% × (thực tế ÷ chuẩn) × hưởng%, làm tròn đến hàng nghìn đồng. */
export function kpiThucNhan(luong: number, quyPt: number, tyLeHuong: number, thucTe: number | null = null, chuan: number | null = null): number {
  const coNgay = thucTe != null && chuan != null && chuan > 0;
  const tu = luong * quyPt * tyLeHuong * (coNgay ? Math.min(Math.max(0, thucTe), chuan) : 1);
  const mau = 100 * 100 * (coNgay ? chuan : 1);
  return Math.round(tu / mau / 1000) * 1000;
}

/** Tính cả phiếu. `luong` null = chưa biết lương thỏa thuận (chỉ tính tỷ lệ). */
export function tinhPhieu(dong: readonly DongPhieuVao[], tuy: { luong: number | null; quyPt: number; nguong: number; thucTe?: number | null; chuan?: number | null }): KetQuaPhieu {
  const ra = dong.map((d) => { const t = tyLeDatDong(d); return { tyLeDat: t, xong: t !== null }; });
  const tong = lamTron1(ra.reduce((a, d) => a + (d.tyLeDat ?? 0), 0));
  const du = ra.length > 0 && ra.every((d) => d.xong);
  const tyLeHuong = tyLeHuongTuTong(tong, tuy.nguong);
  const tyLeNgay = tyLeNgayLam(tuy.thucTe, tuy.chuan);
  const quyKpi = tuy.luong == null ? null : Math.round((tuy.luong * tuy.quyPt * tyLeNgay) / 100);
  const kpi = tuy.luong == null ? null : kpiThucNhan(tuy.luong, tuy.quyPt, tyLeHuong, tuy.thucTe ?? null, tuy.chuan ?? null);
  return { dong: ra, tong, du, tyLeHuong, tyLeNgay, quyKpi, kpiThucNhan: kpi };
}

/** "% hoàn thành KPI" ghi vào dòng lương (2 số lẻ). Tháng tách thử việc/chính thức thì bảng lương ĐÃ tự nhân phần KPI theo công chính thức
 * (tinh-luong.ts, kpiTheoCong) nên chỉ ghi tỷ lệ hưởng; tháng thường thì ghi tỷ lệ hưởng × (ngày thực tế ÷ chuẩn).
 * Phiếu lương làm tròn đến đồng, phiếu KPI làm tròn đến nghìn đồng nên hai số có thể lệch dưới 1.000đ. */
export function tyLeHtKpiChoLuong(tyLeHuong: number, thucTe: number | null, chuan: number | null, thangTachThuViec: boolean): number {
  return lamTron2(thangTachThuViec ? tyLeHuong : tyLeHuong * tyLeNgayLam(thucTe, chuan));
}

/** Gợi ý ngày thực tế / chuẩn từ dòng lương tháng đó: thực tế = công hưởng (đã gồm phép, lễ) trừ công thử việc; cả tháng thử việc = 0. */
export function goiYNgayTuDongLuong(d: { cong_huong: number | string; cong_chuan: number | string; cong_thu_viec?: number | string | null; thu_viec?: boolean } | null | undefined): { thucTe: number; chuan: number } | null {
  if (!d) return null;
  const chuan = Number(d.cong_chuan), huong = Number(d.cong_huong), tv = d.cong_thu_viec == null ? 0 : Number(d.cong_thu_viec);
  if (!(chuan > 0) || !Number.isFinite(huong)) return null;
  const thucTe = d.thu_viec && !(tv > 0) ? 0 : Math.max(0, Math.min(huong, chuan) - (tv > 0 ? tv : 0));
  return { thucTe: lamTron1(thucTe), chuan: lamTron1(chuan) };
}

/** Số nguyên không âm từ ô nhập ("" → null). Sai định dạng → NaN. */
export function docSoViec(s: string | null | undefined): number | null {
  const t = String(s ?? "").trim();
  if (t === "") return null;
  return /^\d{1,4}$/.test(t) ? Number(t) : Number.NaN;
}

/** Số ngày (bước 0,5) từ ô nhập ("" → null). Sai định dạng → NaN. */
export function docSoNgay(s: string | null | undefined): number | null {
  const t = String(s ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 31 && Math.round(n * 2) === n * 2 ? n : Number.NaN;
}
