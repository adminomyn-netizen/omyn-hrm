import { describe, expect, it } from "vitest";
import { DAU_VAO_TRONG, THAM_SO_MAC_DINH, tinhLuong, type DauVaoLuong } from "@/lib/luong/tinh-luong";

// Chị Phượng T11/2026: công chuẩn 23, đủ 23 công (24/11 nghỉ lễ), 21 công thử việc + 2 công chính thức từ 28/11. Lương thỏa thuận 10tr, KPI nền 5%, thử việc 85%.
const phuong: DauVaoLuong = { ...DAU_VAO_TRONG, luongThoaThuan: 10_000_000, tyLeKpi: 5, thuViec: false, congChuan: 23, congHuong: 23, ngayLam: 22, tyLeHtKpi: 100, anCa: true, dongBh: true, phuCap: 0, soNguoiPhuThuoc: 0 };

describe("tháng đổi từ thử việc sang chính thức", () => {
  it("tách 21 công thử việc + 2 công chính thức", () => {
    const r = tinhLuong({ ...phuong, congThuViec: 21 }, THAM_SO_MAC_DINH);
    expect(r.luongChucDanh).toBe(7_760_870 + 826_087); // 8,5tr×21/23 + 9,5tr×2/23
    expect(r.luongKpi).toBe(43_478); // KPI nền 500k theo 2/23 công
    expect(r.thueTncn).toBe(776_087); // 10% trên phần thử việc, phần chính thức dưới giảm trừ
    expect(r.bhXh + r.bhYt + r.bhTn + r.bhCty).toBe(0);
    expect(r.thucLinh).toBe(r.tongThuNhap - r.thueTncn);
  });
  it("không đặt công thử việc thì giữ nguyên cách tính cũ", () => {
    expect(tinhLuong({ ...phuong, congThuViec: null }, THAM_SO_MAC_DINH)).toEqual(tinhLuong({ ...phuong }, THAM_SO_MAC_DINH));
    expect(tinhLuong({ ...phuong, congThuViec: 0 }, THAM_SO_MAC_DINH)).toEqual(tinhLuong({ ...phuong }, THAM_SO_MAC_DINH));
  });
  it("công thử việc ≥ công hưởng = cả tháng thử việc", () => {
    const tach = tinhLuong({ ...phuong, congThuViec: 23 }, THAM_SO_MAC_DINH);
    const tv = tinhLuong({ ...phuong, thuViec: true, congThuViec: null }, THAM_SO_MAC_DINH);
    expect(tach).toEqual(tv);
  });
});
