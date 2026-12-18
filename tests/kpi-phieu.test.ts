import { describe, expect, it } from "vitest";
import { docSoNgay, docSoViec, goiYNgayTuDongLuong, kpiThucNhan, tinhPhieu, tyLeDatDong, tyLeHtKpiChoLuong, tyLeHuongTuTong, type DongPhieuVao } from "@/lib/kpi-phieu";
import { DAU_VAO_TRONG, THAM_SO_MAC_DINH, tinhLuong, type DauVaoLuong } from "@/lib/luong/tinh-luong";

const d = (tyTrong: number, phaiLam: number | null, dat: number | null, khongPhatSinh = false): DongPhieuVao => ({ tyTrong, phaiLam, dat, khongPhatSinh });
// Điều 7, QĐ 0112/2026: 25 / 20 / 15 / 18 / 13,8 → 91,8%.
const VI_DU = [d(25, 8, 8), d(25, 5, 4), d(15, 3, 3), d(20, 10, 9), d(15, 13, 12)];

describe("tỷ lệ đạt từng chỉ tiêu (Điều 5.1, 5.4)", () => {
  it("tỷ trọng × việc đạt ÷ việc phải làm, làm tròn 1 số lẻ", () => {
    expect(VI_DU.map(tyLeDatDong)).toEqual([25, 20, 15, 18, 13.8]);
    expect(tyLeDatDong(d(15, 13, 12))).toBe(13.8); // 13,846…
    expect(tyLeDatDong(d(25, 3, 1))).toBe(8.3);
    expect(tyLeDatDong(d(20, 3, 2))).toBe(13.3);
    expect(tyLeDatDong(d(15, 4, 0))).toBe(0);
  });
  it("không phát sinh việc + người chấm xác nhận = đủ tỷ trọng (Điều 2.3)", () => {
    expect(tyLeDatDong(d(15, 0, 0, true))).toBe(15);
    expect(tyLeDatDong(d(15, null, null, true))).toBe(15);
  });
  it("0 việc mà chưa xác nhận, hoặc thiếu số = chưa chấm xong (không tính 0)", () => {
    expect(tyLeDatDong(d(15, 0, 0))).toBeNull();
    expect(tyLeDatDong(d(15, null, 3))).toBeNull();
    expect(tyLeDatDong(d(15, 3, null))).toBeNull();
  });
});

describe("tỷ lệ hưởng (Điều 4)", () => {
  it("bằng tổng tỷ lệ đạt", () => {
    const r = tinhPhieu(VI_DU, { luong: null, quyPt: 5, nguong: 50 });
    expect(r.tong).toBe(91.8);
    expect(r.du).toBe(true);
    expect(r.tyLeHuong).toBe(91.8);
  });
  it("dưới 50% = 0%, đúng 50% vẫn hưởng 50%, tối đa 100%", () => {
    expect(tyLeHuongTuTong(49.9)).toBe(0);
    expect(tyLeHuongTuTong(50)).toBe(50);
    expect(tyLeHuongTuTong(78)).toBe(78);
    expect(tyLeHuongTuTong(100.04)).toBe(100);
    expect(tyLeHuongTuTong(60, 70)).toBe(0);
  });
  it("còn chỉ tiêu chưa chấm thì phiếu chưa đủ", () => {
    const r = tinhPhieu([d(25, 8, 8), d(25, 0, 0), d(15, 3, 3), d(20, 10, 9), d(15, 13, 12)], { luong: 10_000_000, quyPt: 5, nguong: 50 });
    expect(r.du).toBe(false);
    expect(r.dong[1]).toEqual({ tyLeDat: null, xong: false });
    expect(r.tong).toBe(71.8);
  });
  it("tháng không phát sinh việc ở một chỉ tiêu", () => {
    const r = tinhPhieu([d(25, 8, 8), d(25, 5, 4), d(15, 0, 0, true), d(20, 10, 9), d(15, 13, 12)], { luong: 10_000_000, quyPt: 5, nguong: 50 });
    expect(r.du).toBe(true);
    expect(r.tong).toBe(91.8);
  });
});

describe("KPI thực nhận (Điều 5.3, 6.1, ví dụ Điều 7)", () => {
  it("10.000.000 × 5% × 91,8% = 459.000", () => {
    expect(kpiThucNhan(10_000_000, 5, 91.8)).toBe(459_000);
    expect(tinhPhieu(VI_DU, { luong: 10_000_000, quyPt: 5, nguong: 50 }).kpiThucNhan).toBe(459_000);
  });
  it("tổng 78% → 390.000", () => {
    expect(kpiThucNhan(10_000_000, 5, 78)).toBe(390_000);
  });
  it("làm 20/26 ngày, 91,8% → ≈ 353.000", () => {
    expect(kpiThucNhan(10_000_000, 5, 91.8, 20, 26)).toBe(353_000);
    const r = tinhPhieu(VI_DU, { luong: 10_000_000, quyPt: 5, nguong: 50, thucTe: 20, chuan: 26 });
    expect(r.kpiThucNhan).toBe(353_000);
    expect(r.quyKpi).toBe(384_615);
  });
  it("dưới ngưỡng thì 0 đồng; thiếu số ngày coi là đủ tháng; quỹ KPI 500.000", () => {
    expect(kpiThucNhan(10_000_000, 5, tyLeHuongTuTong(49))).toBe(0);
    const r = tinhPhieu(VI_DU, { luong: 10_000_000, quyPt: 5, nguong: 50, thucTe: null, chuan: 26 });
    expect(r.tyLeNgay).toBe(1);
    expect(r.quyKpi).toBe(500_000);
  });
  it("làm tròn đến hàng nghìn", () => {
    expect(kpiThucNhan(9_500_000, 5, 87.3)).toBe(415_000); // 414.675
    expect(kpiThucNhan(10_000_000, 5, 91.8, 0, 23)).toBe(0);
  });
});

describe("đưa vào dòng lương", () => {
  const nen: DauVaoLuong = { ...DAU_VAO_TRONG, luongThoaThuan: 10_000_000, tyLeKpi: 5, thuViec: false, congChuan: 26, congHuong: 26, ngayLam: 26, tyLeHtKpi: 100, dongBh: true };
  it("tháng đủ: phiếu lương khớp phiếu KPI (lệch dưới 1.000đ)", () => {
    const pt = tyLeHtKpiChoLuong(91.8, 26, 26, false);
    expect(pt).toBe(91.8);
    expect(Math.abs(tinhLuong({ ...nen, tyLeHtKpi: pt }, THAM_SO_MAC_DINH).luongKpi - 459_000)).toBeLessThan(1000);
  });
  it("làm 20/26 ngày: % hoàn thành gồm cả tỷ lệ ngày, lệch dưới 1.000đ", () => {
    const pt = tyLeHtKpiChoLuong(91.8, 20, 26, false);
    expect(pt).toBe(70.62);
    const r = tinhLuong({ ...nen, congHuong: 20, ngayLam: 20, tyLeHtKpi: pt }, THAM_SO_MAC_DINH);
    expect(Math.abs(r.luongKpi - 353_000)).toBeLessThan(1000);
  });
  it("tháng tách thử việc/chính thức: bảng lương đã tự nhân công chính thức nên không nhân hai lần", () => {
    // Chị Phượng T11/2026: 23 công chuẩn, 21 thử việc + 2 chính thức.
    const g = goiYNgayTuDongLuong({ cong_huong: 23, cong_chuan: 23, cong_thu_viec: 21, thu_viec: false });
    expect(g).toEqual({ thucTe: 2, chuan: 23 });
    const pt = tyLeHtKpiChoLuong(91.8, g!.thucTe, g!.chuan, true);
    expect(pt).toBe(91.8);
    const r = tinhLuong({ ...nen, congChuan: 23, congHuong: 23, congThuViec: 21, tyLeHtKpi: pt }, THAM_SO_MAC_DINH);
    const phieu = kpiThucNhan(10_000_000, 5, 91.8, 2, 23);
    expect(phieu).toBe(40_000);
    expect(Math.abs(r.luongKpi - phieu)).toBeLessThan(1000);
  });
});

describe("gợi ý ngày và đọc ô nhập", () => {
  it("cả tháng thử việc = 0 ngày; công hưởng vượt chuẩn bị kẹp", () => {
    expect(goiYNgayTuDongLuong({ cong_huong: 22, cong_chuan: 23, thu_viec: true })).toEqual({ thucTe: 0, chuan: 23 });
    expect(goiYNgayTuDongLuong({ cong_huong: "24.5", cong_chuan: "24", cong_thu_viec: null })).toEqual({ thucTe: 24, chuan: 24 });
    expect(goiYNgayTuDongLuong(null)).toBeNull();
  });
  it("ô số việc và ô số ngày", () => {
    expect(docSoViec("")).toBeNull();
    expect(docSoViec(" 12 ")).toBe(12);
    expect(docSoViec("1.5")).toBeNaN();
    expect(docSoViec("-1")).toBeNaN();
    expect(docSoNgay("20,5")).toBe(20.5);
    expect(docSoNgay("20.3")).toBeNaN();
    expect(docSoNgay("32")).toBeNaN();
    expect(docSoNgay("")).toBeNull();
  });
});
