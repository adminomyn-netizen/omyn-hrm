import { describe, expect, it } from "vitest";
import { boDau } from "@/lib/luong/lenh-chuyen-khoan";

describe("boDau", () => {
  it("bỏ dấu và chữ đ", () => {
    expect(boDau("Nguyễn Thị Nhài")).toBe("Nguyen Thi Nhai");
    expect(boDau("Đặng Văn Đức")).toBe("Dang Van Duc");
  });
  it("giữ số và dấu gạch chéo, gộp khoảng trắng", () => {
    expect(boDau("Omyn tra luong T11/2026   Lê  Phượng")).toBe("Omyn tra luong T11/2026 Le Phuong");
  });
});
