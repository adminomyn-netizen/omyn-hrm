import { describe, expect, it } from "vitest";
import { DUONG_DAN_CONG_LUONG, MA_HR_CONG_LUONG, duocVaoCongLuong, laSoCongLuong } from "@/lib/cong-luong";
import { locMenuTheoVaiTro, menuChinh } from "@/lib/nav";
import { timMucHr } from "@/lib/hr-module";

describe("Quyền công lương (kế toán không phải Quản trị)", () => {
  it("Quản trị/Kỹ thuật luôn có; nhân viên cần cờ bật và chưa nghỉ", () => {
    expect(duocVaoCongLuong("admin", null)).toBe(true);
    expect(duocVaoCongLuong("ky_thuat", null)).toBe(true);
    expect(duocVaoCongLuong("nhan_vien", { quyen_cong_luong: true, trang_thai: "Chính thức" })).toBe(true);
    expect(duocVaoCongLuong("nhan_vien", { quyen_cong_luong: true, trang_thai: "Đã nghỉ" })).toBe(false);
    expect(duocVaoCongLuong("nhan_vien", { quyen_cong_luong: false, trang_thai: "Chính thức" })).toBe(false);
    expect(duocVaoCongLuong("nhan_vien", null)).toBe(false);
    expect(duocVaoCongLuong("cho_duyet", { quyen_cong_luong: true, trang_thai: "Chính thức" })).toBe(false);
  });

  it("danh sách màn công lương khớp nhóm 7 của menu (trừ Chấm công, Đơn từ)", () => {
    const nhom7 = menuChinh.filter((m) => m.phan === 7 && !["/cham-cong", "/don-tu"].includes(m.duong_dan)).map((m) => m.duong_dan);
    expect([...DUONG_DAN_CONG_LUONG].sort()).toEqual([...nhom7].sort());
  });

  it("sổ /hr công lương xét theo mã, không lan sang sổ khác cùng nhóm", () => {
    expect([...MA_HR_CONG_LUONG].sort()).toEqual(["doanh-thu-ngan-sach", "tam-ung", "tang-ca", "thuong-hoa-hong"]);
    for (const ma of MA_HR_CONG_LUONG) expect(timMucHr(ma)).toBeTruthy();
    expect(laSoCongLuong("dinh-bien")).toBe(false);
    expect(laSoCongLuong("vi-tri-chu-chot")).toBe(false);
    expect(laSoCongLuong(undefined)).toBe(false);
  });

  it("menu nhân viên được mở công lương thấy màn công lương, không thấy màn quản trị khác", () => {
    const thuong = locMenuTheoVaiTro("nhan_vien").map((m) => m.duong_dan);
    expect(thuong).not.toContain("/bang-cong");
    const coCo = locMenuTheoVaiTro("nhan_vien", false, DUONG_DAN_CONG_LUONG).map((m) => m.duong_dan);
    expect(coCo).toContain("/bang-cong");
    expect(coCo).toContain("/quy-phep");
    expect(coCo).toContain("/luong");
    expect(coCo).not.toContain("/hr");
    expect(coCo).not.toContain("/nhan-vien");
    expect(coCo.filter((d) => !thuong.includes(d)).every((d) => DUONG_DAN_CONG_LUONG.includes(d))).toBe(true);
  });
});
