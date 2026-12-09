import { describe, expect, it } from "vitest";
import { luongChucDanhIn, mauHopDong, ngayGach, ngayThangNam, soHopDongIn, soNgayThuViec, soThangHopDong, soTienIn } from "@/lib/hop-dong-in";

describe("bản in theo mẫu Omyn 01/12/2026", () => {
  it("chọn mẫu theo loại", () => {
    expect(mauHopDong("Thử việc")).toBe("hdtv");
    for (const l of ["Xác định thời hạn", "Không xác định thời hạn", "Cộng tác viên", "Khác", null]) expect(mauHopDong(l)).toBe("hdld");
  });
  it("số hợp đồng: có thì dùng, trống thì chừa chỗ theo năm bắt đầu", () => {
    expect(soHopDongIn(" 12/2026/HĐLĐ-OMYN ", "Xác định thời hạn", "2026-12-01")).toBe("12/2026/HĐLĐ-OMYN");
    expect(soHopDongIn(null, "Xác định thời hạn", "2027-01-05")).toBe("……/2027/HĐLĐ-OMYN");
    expect(soHopDongIn("", "Thử việc", "2026-12-01")).toBe("……../2026/HĐTV-OMYN");
  });
  it("ngày tháng năm", () => {
    expect(ngayThangNam("2026-12-01", "Ngày")).toBe("Ngày 01 tháng 12 năm 2026");
    expect(ngayThangNam(null)).toBe("ngày … tháng … năm 2026");
    expect(ngayGach("2026-12-01")).toBe("01/12/2026");
    expect(ngayGach(null)).toBeNull();
  });
  it("số tháng tròn của hợp đồng xác định thời hạn", () => {
    expect(soThangHopDong("2026-12-01", "2027-11-30")).toBe(12);
    expect(soThangHopDong("2026-12-15", "2027-12-14")).toBe(12);
    expect(soThangHopDong("2026-12-01", "2027-05-31")).toBe(6);
    expect(soThangHopDong("2026-12-01", "2027-11-20")).toBeNull();
    expect(soThangHopDong("2026-12-01", null)).toBeNull();
  });
  it("số ngày thử việc tính cả hai đầu", () => {
    expect(soNgayThuViec("2026-12-01", "2027-01-29")).toBe(60);
    expect(soNgayThuViec("2026-12-01", "2026-12-01")).toBe(1);
    expect(soNgayThuViec("2026-12-01", null)).toBeNull();
  });
  it("lương chức danh ưu tiên mức lương điền trên hợp đồng, hợp đồng chưa điền mới lấy thỏa thuận − KPI nền", () => {
    expect(luongChucDanhIn({ luong_thoa_thuan: 6_333_333, ty_le_kpi: 10 }, null)).toBe(6_333_333 - 633_333);
    expect(luongChucDanhIn({ luong_thoa_thuan: "8000000", ty_le_kpi: 0 }, 5_000_000)).toBe(5_000_000);
    expect(luongChucDanhIn({ luong_thoa_thuan: 10_000_000, ty_le_kpi: 5 }, 5_700_000)).toBe(5_700_000);
    expect(luongChucDanhIn(null, 5_700_000)).toBe(5_700_000);
    expect(luongChucDanhIn(null, null)).toBeNull();
    expect(soTienIn(5_700_000)).toBe("5.700.000");
  });
});
