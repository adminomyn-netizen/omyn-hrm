import { describe, expect, it } from "vitest";
import { demTongQuan, ngayKyHdld, ngaySangThang, ngayVN, nhanTrangThai, thangSangNgay } from "@/lib/theo-doi-nhan-su";

describe("theo dõi nhân sự & BHXH", () => {
  it("'Đang làm' hiện là 'Chính thức', các trạng thái khác giữ nguyên", () => {
    expect(nhanTrangThai("Đang làm")).toBe("Chính thức");
    expect(nhanTrangThai("Thử việc")).toBe("Thử việc");
    expect(nhanTrangThai("Đã nghỉ")).toBe("Đã nghỉ");
    expect(nhanTrangThai(null)).toBe("Chưa rõ");
  });
  it("đếm tổng đang làm không tính người đã nghỉ", () => {
    const kq = demTongQuan([{ trang_thai: "Đang làm" }, { trang_thai: "Đang làm" }, { trang_thai: "Thử việc" }, { trang_thai: "Đã nghỉ" }]);
    expect(kq).toEqual({ dangLam: 3, chinhThuc: 2, thuViec: 1, daNghi: 1 });
    expect(demTongQuan([])).toEqual({ dangLam: 0, chinhThuc: 0, thuViec: 0, daNghi: 0 });
  });
  it("ngày ký HĐLĐ lấy hợp đồng mới nhất không phải thử việc, bỏ hợp đồng chờ ký", () => {
    expect(ngayKyHdld([])).toBeNull();
    expect(ngayKyHdld([{ loai: "Thử việc", tu_ngay: "2026-01-01" }])).toBeNull();
    expect(
      ngayKyHdld([
        { loai: "Thử việc", tu_ngay: "2026-01-01", trang_thai: "Đã hết hạn" },
        { loai: "Xác định thời hạn", tu_ngay: "2026-03-01", trang_thai: "Đã hết hạn" },
        { loai: "Xác định thời hạn", tu_ngay: "2027-03-01", trang_thai: "Đang hiệu lực" },
        { loai: "Không xác định thời hạn", tu_ngay: "2028-03-01", trang_thai: "Chờ ký" },
      ]),
    ).toBe("2027-03-01");
  });
  it("đổi tháng MM/YYYY qua lại ngày mùng 1", () => {
    expect(thangSangNgay("12/2026")).toBe("2026-12-01");
    expect(thangSangNgay("3/2027")).toBe("2027-03-01");
    expect(thangSangNgay("")).toBeNull();
    expect(thangSangNgay("13/2026")).toBeUndefined();
    expect(thangSangNgay("tháng 12")).toBeUndefined();
    expect(ngaySangThang("2026-12-01")).toBe("12/2026");
    expect(ngaySangThang(null)).toBe("");
    expect(ngayVN("2026-12-18")).toBe("18/12/2026");
  });
});
