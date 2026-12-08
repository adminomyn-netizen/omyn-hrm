import { describe, expect, it } from "vitest";
import { chuanSdt, chuanTen, diemKhop, goiYUngVien, luaChonUngVien, ngayHetThuViec, tienDoLoTrinh } from "@/lib/hanh-trinh";

const uv = (id: string, ho_ten: string, x: Partial<{ email: string; dien_thoai: string; trang_thai: string; vi_tri: string }> = {}) => ({
  id, ho_ten, email: x.email ?? null, dien_thoai: x.dien_thoai ?? null, trang_thai: x.trang_thai ?? "Mới nộp", vi_tri: x.vi_tri ?? null,
});

describe("hành trình nhân sự: khớp ứng viên", () => {
  it("chuẩn hoá tên và số điện thoại", () => {
    expect(chuanTen("  Nguyễn   Thị Nhài ")).toBe("nguyễn thị nhài");
    expect(chuanTen("Nguyễn")).toBe(chuanTen("Nguyễn"));
    expect(chuanSdt("+84 912.345.678")).toBe("0912345678");
    expect(chuanSdt("0912 345 678")).toBe("0912345678");
  });

  it("chấm điểm theo tên, email, SĐT; Nhận việc được cộng thêm", () => {
    const nv = { hoTen: "Nguyễn Thị Nhài", email: "nhai@omyn.vn", dienThoai: "0912345678" };
    expect(diemKhop(nv, uv("1", "nguyễn thị nhài")).diem).toBe(3);
    expect(diemKhop(nv, uv("1", "Khác", { email: "NHAI@omyn.vn" })).lyDo).toEqual(["email"]);
    expect(diemKhop(nv, uv("1", "Nguyễn Thị Nhài", { dien_thoai: "+84912345678", trang_thai: "Nhận việc" })).diem).toBe(8);
    expect(diemKhop(nv, uv("1", "Người lạ", { trang_thai: "Nhận việc" })).diem).toBe(0);
  });

  it("gợi ý xếp người khớp nhiều nhất lên đầu, bỏ người không khớp", () => {
    const nv = { hoTen: "Nguyễn Thu Trang", email: null, dienThoai: "0988000111" };
    const ds = [uv("a", "Nguyễn Thu Trang"), uv("b", "Lê Văn A"), uv("c", "Nguyễn Thu Trang", { dien_thoai: "0988000111" })];
    expect(goiYUngVien(nv, ds).map((g) => g.id)).toEqual(["c", "a"]);
    const lc = luaChonUngVien(nv, ds);
    expect(lc.map((l) => l.gia_tri)).toEqual(["c", "a", "b"]);
    expect(lc[0].nhan).toMatch(/^Gợi ý: /);
    expect(lc[2].nhan).not.toMatch(/Gợi ý/);
  });
});

describe("hành trình nhân sự: thử việc", () => {
  it("tiến độ lộ trình", () => {
    expect(tienDoLoTrinh([])).toEqual({ xong: 0, tong: 0, phanTram: null });
    expect(tienDoLoTrinh([{ xong: true }, { xong: false }, { xong: true }])).toEqual({ xong: 2, tong: 3, phanTram: 67 });
  });
  it("ngày kết thúc thử việc tính cả ngày đầu", () => {
    expect(ngayHetThuViec("2026-11-01", 60)).toBe("2026-12-30");
    expect(ngayHetThuViec("2026-12-01", 1)).toBe("2026-12-01");
  });
});
