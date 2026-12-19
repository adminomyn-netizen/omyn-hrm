import { describe, expect, it } from "vitest";
import { congBoHopLe, kiemTraChuyenBuoc, kiemTraGhiMoc, kiemTraXacNhanNhapKho, soNgayGiua, tinhChungTu, MOC_SAN_XUAT, CHUNG_TU_NHAP_KHAU, type CongBo, type DonDatHang } from "@/lib/dat-hang-nha-may";
import { kiemTraBuoi, kiemTraThamDu, HINH_THUC_DAO_TAO } from "@/lib/dao-tao-dai-ly";

const HOM_NAY = "2026-12-19";
const cb = (o: Partial<CongBo> = {}): CongBo => ({ soCongBo: "123/25/CBMP-QLD", ngayHetHan: "2027-06-30", trangThai: "Còn hiệu lực", ...o });
const don = (o: Partial<DonDatHang> = {}): DonDatHang => ({ loaiDon: "Thương mại", nhapKhau: true, buoc: "Lập kế hoạch", eta: "2027-03-01", daXacNhanDongTien: true, ...o });
const nguon = (ds: { nguon: string }[]) => ds.map((l) => l.nguon).join(" | ");

describe("công bố hợp lệ", () => {
  it("cần số tiếp nhận, ngày hết hạn, trạng thái Còn hiệu lực, chưa quá hạn; lấy dòng hết hạn muộn nhất", () => {
    expect(congBoHopLe([cb({ soCongBo: null })], HOM_NAY)).toBeNull();
    expect(congBoHopLe([cb({ soCongBo: "  " })], HOM_NAY)).toBeNull();
    expect(congBoHopLe([cb({ ngayHetHan: null })], HOM_NAY)).toBeNull();
    expect(congBoHopLe([cb({ trangThai: "Đã nộp" })], HOM_NAY)).toBeNull();
    expect(congBoHopLe([cb({ ngayHetHan: "2026-12-18" })], HOM_NAY)).toBeNull();
    expect(congBoHopLe([cb({ ngayHetHan: "2027-01-01" }), cb({ soCongBo: "B", ngayHetHan: "2031-01-06" })], HOM_NAY)?.soCongBo).toBe("B");
  });
  it("đếm ngày theo lịch", () => {
    expect(soNgayGiua("2027-01-01", "2027-04-01")).toBe(90);
    expect(soNgayGiua("2026-12-31", "2027-01-01")).toBe(1);
  });
});

describe("cổng Trình duyệt (QC-VHSP Điều 10.2): trên 90 ngày tính đến ETA", () => {
  const chuyen = (d: DonDatHang, c: CongBo[]) => kiemTraChuyenBuoc({ don: d, den: "Trình duyệt", congBo: c, homNay: HOM_NAY, coBienBanDaXacNhan: false });
  it("đúng 90 ngày bị chặn, 91 ngày qua", () => {
    expect(chuyen(don({ eta: "2027-01-01" }), [cb({ ngayHetHan: "2027-04-01" })])).toHaveLength(1);
    expect(nguon(chuyen(don({ eta: "2027-01-01" }), [cb({ ngayHetHan: "2027-04-01" })]))).toContain("QC-VHSP-2026 Điều 10.2");
    expect(chuyen(don({ eta: "2027-01-01" }), [cb({ ngayHetHan: "2027-04-02" })])).toEqual([]);
  });
  it("thiếu ETA, thiếu số công bố, chưa xác nhận dòng tiền đều bị chặn", () => {
    expect(chuyen(don({ eta: null }), [cb()]).map((l) => l.loi).join()).toContain("ETA");
    expect(chuyen(don(), [cb({ soCongBo: null })]).map((l) => l.loi).join()).toContain("chưa ghi số tiếp nhận");
    expect(chuyen(don(), [])).toHaveLength(1);
    expect(chuyen(don({ daXacNhanDongTien: false }), [cb()]).map((l) => l.loi).join()).toContain("dòng tiền");
  });
  it("mẫu thử R&D phi mậu dịch không cần công bố nhưng vẫn cần xác nhận dòng tiền", () => {
    expect(chuyen(don({ loaiDon: "Mẫu thử R&D phi mậu dịch", eta: null }), [])).toEqual([]);
    expect(chuyen(don({ loaiDon: "Mẫu thử R&D phi mậu dịch", daXacNhanDongTien: false }), [])).toHaveLength(1);
  });
});

describe("cổng đặt cọc và mở tờ khai (QC-VHSP Điều 10.3, QT.01.01 B9)", () => {
  it("đặt cọc khi công bố hết hiệu lực bị chặn; nhảy cóc từ Lập kế hoạch cũng bị kiểm", () => {
    const r = kiemTraChuyenBuoc({ don: don({ buoc: "Trình duyệt" }), den: "Đặt cọc sản xuất", congBo: [cb({ trangThai: "Hết hiệu lực" })], homNay: HOM_NAY, coBienBanDaXacNhan: false });
    expect(nguon(r)).toContain("QC-VHSP-2026 Điều 10.3");
    const nhay = kiemTraChuyenBuoc({ don: don(), den: "Đang sản xuất", congBo: [], homNay: HOM_NAY, coBienBanDaXacNhan: false });
    expect(nguon(nhay)).toContain("Điều 10.2");
    expect(nguon(nhay)).toContain("Điều 10.3");
  });
  it("mở tờ khai hàng nhập khẩu cần số tiếp nhận; hàng không nhập khẩu không xét tờ khai", () => {
    const r = kiemTraChuyenBuoc({ don: don({ buoc: "Đã xuất hàng" }), den: "Mở tờ khai, thông quan", congBo: [cb({ soCongBo: null })], homNay: HOM_NAY, coBienBanDaXacNhan: false });
    expect(nguon(r)).toContain("QT.01.01 B9");
    expect(kiemTraChuyenBuoc({ don: don({ buoc: "Đã xuất hàng", nhapKhau: false }), den: "Mở tờ khai, thông quan", congBo: [], homNay: HOM_NAY, coBienBanDaXacNhan: false })).toEqual([]);
  });
  it("công bố hợp lệ thì qua; lùi bước và huỷ không cần cổng; đơn đã về kho không đổi được", () => {
    expect(kiemTraChuyenBuoc({ don: don({ buoc: "Trình duyệt" }), den: "Đặt cọc sản xuất", congBo: [cb()], homNay: HOM_NAY, coBienBanDaXacNhan: false })).toEqual([]);
    expect(kiemTraChuyenBuoc({ don: don({ buoc: "Đang sản xuất" }), den: "Trình duyệt", congBo: [], homNay: HOM_NAY, coBienBanDaXacNhan: false })).toEqual([]);
    expect(kiemTraChuyenBuoc({ don: don({ buoc: "Đang sản xuất" }), den: "Huỷ", congBo: [], homNay: HOM_NAY, coBienBanDaXacNhan: false })).toEqual([]);
    expect(kiemTraChuyenBuoc({ don: don({ buoc: "Đã về kho" }), den: "Huỷ", congBo: [], homNay: HOM_NAY, coBienBanDaXacNhan: true })).toHaveLength(1);
  });
  it("Đã về kho chỉ khi có biên bản kiểm nhận đã xác nhận", () => {
    const d = don({ buoc: "Mở tờ khai, thông quan" });
    expect(kiemTraChuyenBuoc({ don: d, den: "Đã về kho", congBo: [cb()], homNay: HOM_NAY, coBienBanDaXacNhan: false })).toHaveLength(1);
    expect(kiemTraChuyenBuoc({ don: d, den: "Đã về kho", congBo: [cb()], homNay: HOM_NAY, coBienBanDaXacNhan: true })).toEqual([]);
  });
  it("ghi ngày thực tế mốc Đặt cọc cũng qua cổng Điều 10.3; mốc khác thì không", () => {
    expect(nguon(kiemTraGhiMoc({ don: don(), moc: "Đặt cọc", ngayThucTe: "2026-12-20", congBo: [], homNay: HOM_NAY }))).toContain("Điều 10.3");
    expect(kiemTraGhiMoc({ don: don(), moc: "Đặt cọc", ngayThucTe: null, congBo: [], homNay: HOM_NAY })).toEqual([]);
    expect(kiemTraGhiMoc({ don: don(), moc: "Chiết rót", ngayThucTe: "2026-12-20", congBo: [], homNay: HOM_NAY })).toEqual([]);
    expect(kiemTraGhiMoc({ don: don(), moc: "Dán tem", ngayThucTe: null, congBo: [], homNay: HOM_NAY })).toHaveLength(1);
  });
});

describe("xác nhận Biên bản kiểm nhận", () => {
  const bb = { soLo: "L2412", ngaySanXuat: "2026-11-01", hanDung: "2029-11-01", soCoa: "COA-01", linkVideo: "https://drive.google.com/x", thucNhan: 1000, trangThai: "Nháp" };
  const d = don({ buoc: "Mở tờ khai, thông quan" });
  it("đủ thì qua", () => expect(kiemTraXacNhanNhapKho({ don: d, bb, congBo: [cb()], homNay: HOM_NAY })).toEqual([]));
  it("hàng nhập khẩu thiếu video (hoặc không phải link) bị chặn, dẫn QC-VHSP 11.3 và QC-TCKT 4.2", () => {
    for (const linkVideo of [null, "", "video trong máy"]) {
      const r = kiemTraXacNhanNhapKho({ don: d, bb: { ...bb, linkVideo }, congBo: [cb()], homNay: HOM_NAY });
      expect(nguon(r)).toContain("QC-VHSP-2026 Điều 11.3");
      expect(nguon(r)).toContain("QC-TCKT-2026 Điều 4.2");
    }
    expect(kiemTraXacNhanNhapKho({ don: { ...d, nhapKhau: false }, bb: { ...bb, linkVideo: null }, congBo: [cb()], homNay: HOM_NAY })).toEqual([]);
  });
  it("thiếu số lô / NSX / HSD / COA bị chặn theo QT.06.06", () => {
    const r = kiemTraXacNhanNhapKho({ don: d, bb: { ...bb, soLo: " ", ngaySanXuat: null, hanDung: null, soCoa: null }, congBo: [cb()], homNay: HOM_NAY });
    expect(r).toHaveLength(4);
    expect(nguon(r)).toContain("QT.06.06");
  });
  it("hàng thương mại chưa có số công bố không nhập kho được (QT.01.01 B9); mẫu thử R&D được miễn", () => {
    expect(nguon(kiemTraXacNhanNhapKho({ don: d, bb, congBo: [cb({ soCongBo: null })], homNay: HOM_NAY }))).toContain("QT.01.01 B9");
    expect(kiemTraXacNhanNhapKho({ don: { ...d, loaiDon: "Mẫu thử R&D phi mậu dịch" }, bb, congBo: [], homNay: HOM_NAY })).toEqual([]);
  });
  it("hàng nhập khẩu phải qua bước Mở tờ khai, thông quan trước khi nhập kho; hàng không nhập khẩu chỉ cần Đã xuất hàng", () => {
    expect(nguon(kiemTraXacNhanNhapKho({ don: don({ buoc: "Đã xuất hàng" }), bb, congBo: [cb()], homNay: HOM_NAY }))).toContain("QT.01.01 B9");
    expect(kiemTraXacNhanNhapKho({ don: don({ buoc: "Đã xuất hàng", nhapKhau: false }), bb, congBo: [cb()], homNay: HOM_NAY })).toEqual([]);
  });
  it("đơn chưa xuất hàng hoặc biên bản đã xác nhận thì không xác nhận được", () => {
    expect(kiemTraXacNhanNhapKho({ don: don({ buoc: "Đang sản xuất" }), bb, congBo: [cb()], homNay: HOM_NAY })).toHaveLength(1);
    expect(kiemTraXacNhanNhapKho({ don: d, bb: { ...bb, trangThai: "Đã xác nhận" }, congBo: [cb()], homNay: HOM_NAY })).toHaveLength(1);
  });
});

describe("danh mục theo nguồn", () => {
  it("đúng 5 mốc và 5 chứng từ của QC-VHSP Điều 11.2", () => {
    expect(MOC_SAN_XUAT).toHaveLength(5);
    expect(CHUNG_TU_NHAP_KHAU.map((c) => c.nhan)).toEqual(["Invoice", "Packing List", "Bill of Lading", "C/O", "Phiếu công bố"]);
    expect(tinhChungTu(["Hoá đơn", "Vận đơn", "Tờ khai"]).thieu).toEqual(["Packing List", "C/O", "Phiếu công bố"]);
  });
});

describe("đào tạo đại lý", () => {
  const b = { trangThai: "Đã diễn ra", taiLieuDaDuyet: true, nguoiDuyetTaiLieuId: "x", ngayDuyetTaiLieu: "2026-12-01", nguoiDaoTaoId: "y", nguoiDaoTaoNgoai: null };
  it("hai hình thức theo QC-KD Điều 5.3", () => expect(HINH_THUC_DAO_TAO).toEqual(["Online qua Zoom", "Offline tại cơ sở đối tác"]));
  it("chưa duyệt tài liệu thì không ghi Đã diễn ra (QC-OMYN Điều 10.1)", () => {
    expect(kiemTraBuoi(b)).toEqual([]);
    expect(nguon(kiemTraBuoi({ ...b, taiLieuDaDuyet: false }))).toContain("QC-OMYN-2026 Điều 10.1");
    expect(kiemTraBuoi({ ...b, taiLieuDaDuyet: false, trangThai: "Dự kiến" })).toEqual([]);
  });
  it("đã duyệt thì phải có người duyệt, ngày duyệt; phải có người đào tạo", () => {
    expect(kiemTraBuoi({ ...b, nguoiDuyetTaiLieuId: null })).toHaveLength(1);
    expect(kiemTraBuoi({ ...b, nguoiDaoTaoId: null, nguoiDaoTaoNgoai: "Chuyên gia nhà máy" })).toEqual([]);
    expect(kiemTraBuoi({ ...b, nguoiDaoTaoId: null })).toHaveLength(1);
  });
  it("tham dự: Đã tham dự/Vắng chỉ khi buổi đã diễn ra; phản hồi chỉ khi đã tham dự", () => {
    expect(kiemTraThamDu({ trangThaiBuoi: "Đã chốt lịch", trangThai: "Đã xác nhận tham dự", phanHoi: null })).toEqual([]);
    expect(kiemTraThamDu({ trangThaiBuoi: "Đã chốt lịch", trangThai: "Đã tham dự", phanHoi: null })).toHaveLength(1);
    expect(kiemTraThamDu({ trangThaiBuoi: "Đã diễn ra", trangThai: "Đã tham dự", phanHoi: "Dễ hiểu" })).toEqual([]);
    expect(kiemTraThamDu({ trangThaiBuoi: "Đã diễn ra", trangThai: "Vắng", phanHoi: "x" })).toHaveLength(1);
  });
});
