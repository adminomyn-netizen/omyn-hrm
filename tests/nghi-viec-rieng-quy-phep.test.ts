import { describe, expect, it } from "vitest";
import { congMotNgay, tongHopCong, type DauVaoCongNgay } from "@/lib/cong";
import { LOAI_DON, demNgayLamViecTruoc, kiemTraBaoTruoc, lyDoViecRieng } from "@/lib/don-tu";
import { phepCaNam, phepNamDuoc, phepTichLuy, soNgayTrongHanTon, tinhQuyPhep, xetXinPhep, type DonPhep } from "@/lib/quy-phep";

const nen = (o: Partial<DauVaoCongNgay>): DauVaoCongNgay => ({ ngay: "2026-12-08", homNay: "2026-12-12", laNgayLe: false, coChamCong: false, don: [], ...o });
const R = (tu: string, den: string) => ({ loai: "Nghỉ việc riêng có lương", tu_ngay: tu, den_ngay: den });

describe("Nghỉ việc riêng có lương (mã R)", () => {
  it("là loại đơn hợp lệ; lý do và số ngày tối đa theo Nội quy", () => {
    expect(LOAI_DON).toContain("Nghỉ việc riêng có lương");
    expect(lyDoViecRieng("ket_hon")?.toiDa).toBe(4);
    expect(lyDoViecRieng("con_ket_hon")?.toiDa).toBe(1);
    expect(lyDoViecRieng("tang")?.toiDa).toBe(3);
    expect(lyDoViecRieng("tang")?.canBaoTruoc).toBe(false);
    expect(lyDoViecRieng("bịa")).toBeUndefined();
  });
  it("ngày nghỉ R có lương 1 công, không tính công làm", () => {
    expect(congMotNgay(nen({ don: [R("2026-12-08", "2026-12-10")] }))).toEqual({ ma: "R", cong: 1, congLam: 0, ghiChu: "Nghỉ việc riêng có lương" });
  });
  it("tổng hợp đếm R và cộng vào công hưởng", () => {
    const don = [R("2026-12-08", "2026-12-09")];
    const t = tongHopCong([congMotNgay(nen({ ngay: "2026-12-08", don })), congMotNgay(nen({ ngay: "2026-12-09", don })), congMotNgay(nen({ ngay: "2026-12-10", coChamCong: true }))]);
    expect(t).toMatchObject({ R: 2, P: 0, X: 1, congHuong: 3, congLam: 1 });
  });
  it("tháng cũ không có đơn R thì không đổi (R = 0)", () => {
    expect(tongHopCong([congMotNgay(nen({ coChamCong: true }))]).R).toBe(0);
  });
});

const don = (tu: string, den: string, trang_thai = "Đã duyệt", gio?: [string, string]): DonPhep => ({ tu_ngay: tu, den_ngay: den, trang_thai, gio_tu: gio?.[0] ?? null, gio_den: gio?.[1] ?? null });

describe("phép năm tích luỹ theo tháng", () => {
  it("năm trước năm vào làm = 0; năm vào làm theo số tháng còn lại (vào sau ngày 15 tính từ tháng sau); năm sau 12 + thâm niên", () => {
    expect(phepCaNam("2026-03-01", 2025)).toBe(0);
    expect(phepCaNam("2026-03-01", 2026)).toBe(10);
    expect(phepCaNam("2026-03-20", 2026)).toBe(9);
    expect(phepCaNam("2026-03-01", 2027)).toBe(12);
    expect(phepCaNam("2021-03-01", 2026)).toBe(13);
    expect(phepCaNam(null, 2026)).toBe(12);
    // phepNamDuoc cũ giữ nguyên
    expect(phepNamDuoc("2026-03-01", 2026)).toBe(12);
  });
  it("tích luỹ đến nay: 1 ngày mỗi tháng (gồm tháng hiện tại), không quá cả năm", () => {
    expect(phepTichLuy("2020-05-10", 2027, "2027-03-15")).toBe(4); // 3 tháng + 1 ngày thâm niên (7 năm)
    expect(phepTichLuy("2026-03-01", 2026, "2026-12-08")).toBe(10);
    expect(phepTichLuy("2026-11-01", 2026, "2026-12-08")).toBe(2);
    expect(phepTichLuy("2026-03-01", 2027, "2027-01-05")).toBe(1);
    expect(phepTichLuy("2026-03-01", 2025, "2026-12-08")).toBe(0);
    expect(phepTichLuy("2026-03-01", 2028, "2026-12-08")).toBe(0);
  });
});

describe("phép tồn năm trước dùng đến 31/03", () => {
  const ngayVao = "2025-01-02";
  const donNamTruoc = [don("2026-06-01", "2026-06-06")]; // 6 ngày (T2–T7) → tồn 12 − 6 = 6
  it("ngày nghỉ đến 31/03 trừ vào tồn trước", () => {
    const q = tinhQuyPhep({ nam: 2027, homNay: "2027-02-10", ngayVao, donNamTruoc, donNam: [don("2027-01-04", "2027-01-07")] });
    expect(q).toMatchObject({ duoc: 12, ton: 6, tonDaDung: 4, tonConDung: 2, tonHetHan: 0, da: 4, conLai: 12 + 4 + 2 - 4 });
  });
  it("sau 31/03 phần tồn chưa dùng bị huỷ", () => {
    const q = tinhQuyPhep({ nam: 2027, homNay: "2027-04-01", ngayVao, donNamTruoc, donNam: [don("2027-01-04", "2027-01-07")] });
    expect(q).toMatchObject({ tonDaDung: 4, tonConDung: 0, tonHetHan: 2, conLai: 12 + 4 - 4 });
  });
  it("ngày nghỉ sau 31/03 không dùng được tồn", () => {
    const q = tinhQuyPhep({ nam: 2027, homNay: "2027-05-01", ngayVao, donNamTruoc, donNam: [don("2027-04-05", "2027-04-08")] });
    expect(q).toMatchObject({ tonDaDung: 0, tonHetHan: 6, conLai: 8 });
  });
  it("đơn vắt qua 31/03 chỉ phần đến 31/03 trừ tồn; nửa ngày tính 0,5", () => {
    expect(soNgayTrongHanTon({ tu_ngay: "2027-03-29", den_ngay: "2027-04-02" }, 2027)).toBe(3);
    expect(soNgayTrongHanTon({ tu_ngay: "2027-03-31", den_ngay: "2027-03-31", gio_tu: "08:00", gio_den: "12:00" }, 2027)).toBe(0.5);
    expect(soNgayTrongHanTon({ tu_ngay: "2027-04-01", den_ngay: "2027-04-02" }, 2027)).toBe(0);
  });
  it("tồn chỉ tính một năm: không tồn khi năm trước đã dùng hết hoặc chưa vào làm", () => {
    expect(tinhQuyPhep({ nam: 2027, homNay: "2027-01-05", ngayVao: "2027-01-02", donNamTruoc: [], donNam: [] }).ton).toBe(0);
    expect(tinhQuyPhep({ nam: 2027, homNay: "2027-01-05", ngayVao, donNamTruoc: [don("2026-01-05", "2026-01-17"), don("2026-02-02", "2026-02-03", "Chờ duyệt")], donNam: [] }).ton).toBe(0);
  });
  it("được ứng phép vượt phần tích luỹ, nhưng không quá cả năm + tồn dùng được", () => {
    const q = tinhQuyPhep({ nam: 2027, homNay: "2027-01-05", ngayVao, donNamTruoc, donNam: [] });
    expect(q.tichLuy).toBe(1);
    expect(xetXinPhep(q, 10, 0).ok).toBe(true); // ứng phép trong năm
    expect(xetXinPhep(q, 13, 0).ok).toBe(false); // ngày nghỉ sau 31/03 không dùng tồn: tối đa 12
    expect(xetXinPhep(q, 13, 3)).toMatchObject({ ok: true, toiDa: 15 }); // 3 ngày trong hạn dùng tồn
    expect(xetXinPhep(q, 19, 19)).toMatchObject({ ok: false, toiDa: 18 });
  });
});

describe("thời gian báo trước", () => {
  const le = new Set<string>();
  it("đếm ngày làm việc từ hôm nay tới trước ngày nghỉ, bỏ Chủ nhật và ngày lễ", () => {
    expect(demNgayLamViecTruoc("2026-12-08", "2026-12-10", le)).toBe(2); // T3, T4
    expect(demNgayLamViecTruoc("2026-12-12", "2026-12-15", le)).toBe(2); // T7, (CN), T2
    expect(demNgayLamViecTruoc("2026-12-08", "2026-12-10", new Set(["2026-12-09"]))).toBe(1);
    expect(demNgayLamViecTruoc("2026-12-10", "2026-12-08", le)).toBe(0);
  });
  it("nửa ngày cần 1 ngày làm việc, 1 ngày cần 2, 2 ngày cần 3", () => {
    expect(kiemTraBaoTruoc(0.5, "2026-12-08", "2026-12-08", le)).toEqual({ du: false, can: "1 ngày làm việc", moi: "0" });
    expect(kiemTraBaoTruoc(0.5, "2026-12-08", "2026-12-09", le).du).toBe(true);
    expect(kiemTraBaoTruoc(1, "2026-12-08", "2026-12-09", le)).toEqual({ du: false, can: "2 ngày làm việc", moi: "1" });
    expect(kiemTraBaoTruoc(1, "2026-12-08", "2026-12-10", le).du).toBe(true);
    expect(kiemTraBaoTruoc(2, "2026-12-08", "2026-12-10", le).du).toBe(false);
    expect(kiemTraBaoTruoc(2, "2026-12-08", "2026-12-11", le).du).toBe(true);
  });
  it("3 ngày cần 1 tuần, từ 4 ngày cần 2 tuần (ngày lịch)", () => {
    expect(kiemTraBaoTruoc(3, "2026-12-08", "2026-12-14", le)).toEqual({ du: false, can: "01 tuần", moi: "6 ngày" });
    expect(kiemTraBaoTruoc(3, "2026-12-08", "2026-12-15", le).du).toBe(true);
    expect(kiemTraBaoTruoc(4, "2026-12-08", "2026-12-21", le)).toEqual({ du: false, can: "02 tuần", moi: "13 ngày" });
    expect(kiemTraBaoTruoc(4, "2026-12-08", "2026-12-22", le).du).toBe(true);
  });
});
