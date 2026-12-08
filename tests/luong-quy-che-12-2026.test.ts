import { describe, expect, it } from "vitest";
import { DAU_VAO_TRONG, THAM_SO_MAC_DINH, congChuanTheoKy, tinhLuong, type DauVaoLuong } from "@/lib/luong/tinh-luong";
import { congMotNgay } from "@/lib/cong";
import { maTheoPhut, phutMuon, phutSom } from "@/lib/vi-pham-quy-tac";

const p = THAM_SO_MAC_DINH;
const vp: DauVaoLuong = { ...DAU_VAO_TRONG, luongThoaThuan: 10_000_000, tyLeKpi: 5, congChuan: 23, congHuong: 23, ngayLam: 23, tyLeHtKpi: 100 };

describe("giảm thưởng vi phạm trừ vào Lương KPI", () => {
  it("không có giảm trừ thì giữ nguyên kết quả cũ", () => {
    const { giamTruKpiThuc: _a, ...cu } = tinhLuong(vp, p);
    const { giamTruKpiThuc: _b, ...moi } = tinhLuong({ ...vp, giamTruKpi: 0 }, p);
    expect(moi).toEqual(cu);
  });
  it("trừ đúng số tiền vào KPI, giảm tổng thu nhập tương ứng", () => {
    const goc = tinhLuong(vp, p);
    const r = tinhLuong({ ...vp, giamTruKpi: 200_000 }, p);
    expect(r.luongKpi).toBe(goc.luongKpi - 200_000);
    expect(r.giamTruKpiThuc).toBe(200_000);
    expect(r.luongChucDanh).toBe(goc.luongChucDanh);
    expect(r.tongThuNhap).toBe(goc.tongThuNhap - 200_000);
  });
  it("KPI thấp nhất bằng 0, phần vượt không trừ sang khoản khác", () => {
    const goc = tinhLuong(vp, p);
    const r = tinhLuong({ ...vp, giamTruKpi: 5_000_000 }, p);
    expect(r.luongKpi).toBe(0);
    expect(r.giamTruKpiThuc).toBe(goc.luongKpi);
    expect(r.luongChucDanh).toBe(goc.luongChucDanh);
  });
  it("tháng đổi thử việc → chính thức: chỉ trừ vào KPI phần chính thức", () => {
    const r = tinhLuong({ ...vp, congThuViec: 21, ngayLam: 22, giamTruKpi: 100_000 }, p);
    expect(r.luongKpi).toBe(0); // KPI 2/23 công = 43.478 < 100k
    expect(r.giamTruKpiThuc).toBe(43_478);
  });
});

describe("công chuẩn khối văn phòng theo lịch thứ Bảy", () => {
  it("chưa có lịch: giữ cách cũ (trừ cố định 2 thứ Bảy)", () => {
    expect(congChuanTheoKy("van_phong", 2026, 11, 2)).toBe(23);
    expect(congChuanTheoKy("van_phong", 2026, 11, 2, null)).toBe(23);
  });
  it("có lịch: thứ Hai–thứ Sáu + số thứ Bảy đi làm", () => {
    // 12/2026: 31 ngày, 4 Chủ nhật, 4 thứ Bảy → T2–T6 = 23
    expect(congChuanTheoKy("van_phong", 2026, 12, 2, 2)).toBe(25);
    expect(congChuanTheoKy("van_phong", 2026, 12, 2, 0)).toBe(23);
    expect(congChuanTheoKy("van_hanh", 2026, 12, 2, 2)).toBe(27);
  });
  it("thứ Bảy nghỉ của văn phòng không tính vắng", () => {
    const o = congMotNgay({ ngay: "2026-12-05", homNay: "2026-12-31", laNgayLe: false, coChamCong: false, don: [], nghiTuan: true });
    expect(o).toEqual({ ma: "", cong: 0, congLam: 0 });
  });
});

describe("mức đi muộn / về sớm", () => {
  it("phút và mức", () => {
    expect(phutMuon("08:00:59")).toBe(0);
    expect(phutMuon("08:01:00")).toBe(1);
    expect(phutMuon("08:25:10")).toBe(25);
    expect(phutSom("16:49:00")).toBe(11);
    expect(maTheoPhut(10)).toBe("muon_som_1_10");
    expect(maTheoPhut(11)).toBe("muon_som_11_20");
    expect(maTheoPhut(30)).toBe("muon_som_21_30");
    expect(maTheoPhut(31)).toBe("muon_som_tren_30");
  });
});
