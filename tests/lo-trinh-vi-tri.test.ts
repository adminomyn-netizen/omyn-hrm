import { describe, expect, it } from "vitest";
import { chonBoLoTrinh, cong, giaiDoanTheoHan } from "@/lib/onboarding";

const BO = [
  { id: "vhs", ten: "Vận hành sàn TMĐT + Ads", tuKhoa: ["vận hành sàn", "tmđt"], thuTu: 0 },
  { id: "kt", ten: "Kế toán nội bộ (gồm chứng từ xuất nhập khẩu)", tuKhoa: ["kế toán"], thuTu: 1 },
];

describe("chonBoLoTrinh", () => {
  it("ghép theo từ khoá, không phân biệt dấu và hoa thường", () => {
    expect(chonBoLoTrinh("Vận hành sàn", BO)?.id).toBe("vhs");
    expect(chonBoLoTrinh("van hanh SAN tmdt", BO)?.id).toBe("vhs");
    expect(chonBoLoTrinh("Kế toán nội bộ", BO)?.id).toBe("kt");
    expect(chonBoLoTrinh("Nhân viên kế toán", BO)?.id).toBe("kt");
  });
  it("không khớp thì null (dùng mẫu chung)", () => {
    expect(chonBoLoTrinh("hành chính nhân sự", BO)).toBeNull();
    expect(chonBoLoTrinh("Nhân viên", BO)).toBeNull();
    expect(chonBoLoTrinh("", BO)).toBeNull();
    expect(chonBoLoTrinh(null, BO)).toBeNull();
  });
  it("nhiều bộ khớp thì lấy từ khoá dài nhất", () => {
    const bo = [...BO, { id: "kt-kho", ten: "Kế toán kho", tuKhoa: ["kế toán kho"], thuTu: 5 }];
    expect(chonBoLoTrinh("Kế toán kho", bo)?.id).toBe("kt-kho");
    expect(chonBoLoTrinh("Kế toán nội bộ", bo)?.id).toBe("kt");
  });
});

describe("hạn theo bộ", () => {
  it("ngày bắt đầu 01/12/2026 + số ngày ra đúng cột Ngày của sheet", () => {
    expect(cong("2026-12-01", 0)).toBe("2026-12-01");
    expect(cong("2026-12-01", 30)).toBe("2026-12-31");
    expect(cong("2026-12-01", 32)).toBe("2027-01-02");
    expect(cong("2026-12-01", 60)).toBe("2027-01-30");
  });
  it("giai đoạn theo số ngày", () => {
    expect(giaiDoanTheoHan(0)).toBe("Tuần 1");
    expect(giaiDoanTheoHan(6)).toBe("Tuần 1");
    expect(giaiDoanTheoHan(7)).toBe("Ngày 30");
    expect(giaiDoanTheoHan(30)).toBe("Ngày 30");
    expect(giaiDoanTheoHan(31)).toBe("Ngày 60");
    expect(giaiDoanTheoHan(-2)).toBe("Trước ngày 1");
  });
});
