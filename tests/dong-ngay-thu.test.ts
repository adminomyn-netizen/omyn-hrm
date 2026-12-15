import { describe, expect, it } from "vitest";
import { dongNgayThu } from "@/lib/onboarding";

describe("dongNgayThu", () => {
  const nv = [
    { ngayThu: 12, han: "2026-12-14" },
    { ngayThu: 13, han: "2026-12-15" },
    { ngayThu: 14, han: "2026-12-16" },
    { ngayThu: 52, han: "2027-01-30" },
    { ngayThu: null, han: "2026-12-31" },
  ];
  it("đếm ngày làm việc như sheet khi lộ trình có Ngày thứ", () => {
    expect(dongNgayThu(nv, 15, 60, "2026-12-15")).toBe("đang ở ngày thứ 13/52 (ngày làm việc)");
    expect(dongNgayThu(nv, 13, 60, "2026-12-14")).toBe("đang ở ngày thứ 12/52 (ngày làm việc)");
  });
  it("không có Ngày thứ thì đếm ngày lịch như cũ", () => {
    expect(dongNgayThu([{ ngayThu: null, han: "2026-12-31" }], 15, 60, "2026-12-15")).toBe("đang ở ngày 15/60");
    expect(dongNgayThu(nv, 0, 60, "2026-11-30")).toBe("chưa tới ngày bắt đầu");
  });
});
