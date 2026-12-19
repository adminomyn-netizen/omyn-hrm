/** Phần thuần (không chạm DB) của luồng Đặt hàng nhà máy → sản xuất → hàng về kho: các bước, mốc, chứng từ và CỔNG CHẶN.
 * Máy chủ gọi các hàm kiemTra… trước khi ghi; giao diện gọi cùng hàm để hiện trước lý do bị chặn. Mỗi lỗi kèm mã nguồn văn bản. */
import { NGUON_DAT_HANG as N } from "@/lib/quy-trinh-nguon";

export const BUOC_DON = ["Lập kế hoạch", "Trình duyệt", "Đặt cọc sản xuất", "Đang sản xuất", "Đã xuất hàng", "Mở tờ khai, thông quan", "Đã về kho"] as const;
export const HUY = "Huỷ";
/** Căn cứ của từng bước (hiện cạnh tên bước). */
export const NGUON_BUOC: Record<(typeof BUOC_DON)[number], string> = {
  "Lập kế hoạch": "QC-VHSP 10.1",
  "Trình duyệt": "QC-VHSP 10.2",
  "Đặt cọc sản xuất": "QC-VHSP 10.3 · 11.2",
  "Đang sản xuất": "QC-VHSP 11.2",
  "Đã xuất hàng": "QC-VHSP 11.2 (Pre-shipment Inspection)",
  "Mở tờ khai, thông quan": "QC-VHSP 10.3 · 11.2 · QT.01.01 B9",
  "Đã về kho": "QC-VHSP 11.3 · QC-TCKT 4.2",
};
export type BuocDon = (typeof BUOC_DON)[number] | typeof HUY;
export const laBuoc = (v: string): v is BuocDon => v === HUY || (BUOC_DON as readonly string[]).includes(v);

export const LOAI_DON = ["Thương mại", "Mẫu thử R&D phi mậu dịch"] as const;
export const laMauThu = (loai: string) => loai === LOAI_DON[1];

/** Đúng 5 mốc của QC-VHSP-2026 Điều 11.2 gạch 1, theo thứ tự trong văn bản. */
export const MOC_SAN_XUAT = ["Đặt cọc", "In bao bì", "Chiết rót", "Đóng thùng", "Kiểm tra trước xuất hàng (Pre-shipment Inspection)"] as const;

/** Bộ chứng từ QC-VHSP-2026 Điều 11.2 gạch 2 → loại tương ứng trong sổ Chứng từ xuất nhập khẩu (tc_chung_tu_xnk). */
export const CHUNG_TU_NHAP_KHAU = [
  { loai: "Hoá đơn", nhan: "Invoice" },
  { loai: "Packing list", nhan: "Packing List" },
  { loai: "Vận đơn", nhan: "Bill of Lading" },
  { loai: "C/O", nhan: "C/O" },
  { loai: "Phiếu công bố", nhan: "Phiếu công bố" },
] as const;

/** Số ngày công bố phải còn hiệu lực TRÊN mức này, tính đến ngày dự kiến hàng cập cảng (QC-VHSP-2026 Điều 10.2). */
export const NGAY_CONG_BO_TOI_THIEU = 90;

export type LoiCong = { loi: string; nguon: string };
export type CongBo = { soCongBo: string | null; ngayHetHan: string | null; trangThai: string };
export type DonDatHang = { loaiDon: string; nhapKhau: boolean; buoc: string; eta: string | null; daXacNhanDongTien: boolean };
export type BienBan = { soLo: string | null; ngaySanXuat: string | null; hanDung: string | null; soCoa: string | null; linkVideo: string | null; thucNhan: number; trangThai: string };

const NGAY = /^\d{4}-\d{2}-\d{2}$/;
/** Số ngày từ a đến b (b − a), theo lịch, không lệch múi giờ. */
export function soNgayGiua(a: string, b: string): number {
  return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86_400_000);
}
const ngayVn = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

/** Phiếu công bố dùng được cho một sản phẩm: có SỐ tiếp nhận, có ngày hết hạn, trạng thái "Còn hiệu lực", chưa quá hạn hôm nay. Nhiều dòng thì lấy dòng hết hạn muộn nhất. */
export function congBoHopLe(ds: readonly CongBo[], homNay: string): (CongBo & { soCongBo: string; ngayHetHan: string }) | null {
  let tot: (CongBo & { soCongBo: string; ngayHetHan: string }) | null = null;
  for (const c of ds) {
    const so = (c.soCongBo ?? "").trim();
    if (!so || !c.ngayHetHan || !NGAY.test(c.ngayHetHan) || c.trangThai !== "Còn hiệu lực" || c.ngayHetHan < homNay) continue;
    if (!tot || c.ngayHetHan > tot.ngayHetHan) tot = { ...c, soCongBo: so, ngayHetHan: c.ngayHetHan };
  }
  return tot;
}

/** Lý do chưa có công bố hợp lệ, nói rõ để người dùng biết phải sửa gì ở Sổ công bố. */
function lyDoKhongCoCongBo(ds: readonly CongBo[], homNay: string): string {
  if (!ds.length) return "Sản phẩm chưa có dòng nào ở Sổ công bố sản phẩm.";
  if (ds.every((c) => !(c.soCongBo ?? "").trim())) return "Sổ công bố của sản phẩm chưa ghi số tiếp nhận Phiếu công bố.";
  if (ds.every((c) => !c.ngayHetHan)) return "Sổ công bố của sản phẩm chưa ghi ngày hết hạn.";
  if (ds.every((c) => c.trangThai !== "Còn hiệu lực")) return "Phiếu công bố của sản phẩm chưa ở trạng thái Còn hiệu lực.";
  if (ds.every((c) => !c.ngayHetHan || c.ngayHetHan < homNay)) return "Phiếu công bố của sản phẩm đã hết hạn.";
  return "Sản phẩm chưa có Phiếu công bố hợp lệ (cần có số tiếp nhận, ngày hết hạn, trạng thái Còn hiệu lực).";
}

/** Cổng QC-VHSP Điều 10.2: công bố còn hiệu lực TRÊN 90 ngày tính đến ETA; đã xác nhận dòng tiền. */
export function congTrinhDuyet(don: DonDatHang, congBo: readonly CongBo[], homNay: string): LoiCong[] {
  const loi: LoiCong[] = [];
  if (!don.daXacNhanDongTien) loi.push({ loi: "Chưa có xác nhận của Phòng Tài chính – Kế toán về khả năng cân đối dòng tiền thanh toán.", nguon: N.dieu10_2.ma });
  if (laMauThu(don.loaiDon)) return loi;
  const cb = congBoHopLe(congBo, homNay);
  if (!cb) loi.push({ loi: `Không trình duyệt được: ${lyDoKhongCoCongBo(congBo, homNay)}`, nguon: N.dieu10_2.ma });
  else if (!don.eta || !NGAY.test(don.eta)) loi.push({ loi: "Cần ghi ngày dự kiến hàng cập cảng (ETA) để kiểm thời hạn còn lại của Phiếu công bố.", nguon: N.dieu10_2.ma });
  else {
    const con = soNgayGiua(don.eta, cb.ngayHetHan);
    if (con <= NGAY_CONG_BO_TOI_THIEU)
      loi.push({ loi: `Phiếu công bố ${cb.soCongBo} hết hạn ${ngayVn(cb.ngayHetHan)}, chỉ còn ${con} ngày tính đến ETA ${ngayVn(don.eta)}; cần còn trên ${NGAY_CONG_BO_TOI_THIEU} ngày.`, nguon: N.dieu10_2.ma });
  }
  return loi;
}

/** Cổng QC-VHSP Điều 10.3 (+ QT.01.01 B9 với tờ khai): đặt cọc sản xuất / mở tờ khai hàng thương mại cần Phiếu công bố còn hiệu lực. Mẫu thử R&D phi mậu dịch được miễn. */
export function congCongBoConHieuLuc(viec: "đặt cọc sản xuất" | "mở tờ khai nhập khẩu", don: DonDatHang, congBo: readonly CongBo[], homNay: string): LoiCong[] {
  if (laMauThu(don.loaiDon)) return [];
  if (congBoHopLe(congBo, homNay)) return [];
  const loi = { loi: `Không được ${viec} hàng thương mại: ${lyDoKhongCoCongBo(congBo, homNay)}`, nguon: N.dieu10_3.ma };
  return viec === "mở tờ khai nhập khẩu" ? [loi, { loi: "Chỉ được mở tờ khai nhập khẩu khi mã sản phẩm đã có số tiếp nhận Phiếu công bố.", nguon: N.qt0101_b9.ma }] : [loi];
}

const viTri = (b: string) => (BUOC_DON as readonly string[]).indexOf(b);

/** Kiểm chuyển đơn từ bước hiện tại sang `den`. Cổng của một bước áp dụng khi đơn VƯỢT QUA bước đó (đi tới hoặc nhảy qua), nên không lách được bằng cách nhảy cóc.
 * Lùi bước (sửa nhầm) không cần cổng. Đã về kho chỉ đặt được bằng xác nhận Biên bản kiểm nhận. */
export function kiemTraChuyenBuoc(v: { don: DonDatHang; den: string; congBo: readonly CongBo[]; homNay: string; coBienBanDaXacNhan: boolean }): LoiCong[] {
  const { don, den } = v;
  if (!laBuoc(den)) return [{ loi: "Bước không hợp lệ.", nguon: "" }];
  if (den === don.buoc) return [{ loi: "Đơn đang ở bước này rồi.", nguon: "" }];
  if (don.buoc === HUY || don.buoc === "Đã về kho") return [{ loi: `Đơn đã ${don.buoc === HUY ? "huỷ" : "về kho"}, không chuyển bước được nữa.`, nguon: "" }];
  if (den === HUY) return [];
  const tu = viTri(don.buoc), toi = viTri(den);
  if (toi < tu) return [];
  const qua = (b: (typeof BUOC_DON)[number]) => tu < viTri(b) && viTri(b) <= toi;
  const loi: LoiCong[] = [];
  if (qua("Trình duyệt")) loi.push(...congTrinhDuyet(don, v.congBo, v.homNay));
  if (qua("Đặt cọc sản xuất")) loi.push(...congCongBoConHieuLuc("đặt cọc sản xuất", don, v.congBo, v.homNay));
  if (qua("Mở tờ khai, thông quan") && don.nhapKhau) loi.push(...congCongBoConHieuLuc("mở tờ khai nhập khẩu", don, v.congBo, v.homNay));
  if (qua("Đã về kho") && !v.coBienBanDaXacNhan)
    loi.push({ loi: "Đơn chỉ chuyển sang Đã về kho khi có Biên bản kiểm nhận đã xác nhận.", nguon: N.tckt4_2.ma });
  return gopTrung(loi);
}

/** Ghi ngày thực tế cho mốc "Đặt cọc" = đã đặt cọc sản xuất: cùng cổng Điều 10.3. */
export function kiemTraGhiMoc(v: { don: DonDatHang; moc: string; ngayThucTe: string | null; congBo: readonly CongBo[]; homNay: string }): LoiCong[] {
  if (!(MOC_SAN_XUAT as readonly string[]).includes(v.moc)) return [{ loi: "Mốc không hợp lệ.", nguon: "" }];
  if (v.moc === "Đặt cọc" && v.ngayThucTe) return congCongBoConHieuLuc("đặt cọc sản xuất", v.don, v.congBo, v.homNay);
  return [];
}

const laLink = (s: string | null) => !!s && /^https?:\/\/\S+$/i.test(s.trim());

/** Cổng xác nhận Biên bản kiểm nhận: video mở kiện (hàng nhập khẩu), số lô, NSX, HSD, số COA, và Phiếu công bố có số tiếp nhận (hàng thương mại). */
export function kiemTraXacNhanNhapKho(v: { don: DonDatHang; bb: BienBan; congBo: readonly CongBo[]; homNay: string }): LoiCong[] {
  const { don, bb } = v;
  const loi: LoiCong[] = [];
  if (bb.trangThai === "Đã xác nhận") return [{ loi: "Biên bản này đã xác nhận rồi.", nguon: "" }];
  if (don.buoc === HUY) return [{ loi: "Đơn đã huỷ, không nhập kho được.", nguon: "" }];
  const buocToiThieu = don.nhapKhau ? "Mở tờ khai, thông quan" : "Đã xuất hàng";
  if (viTri(don.buoc) < viTri(buocToiThieu))
    loi.push(don.nhapKhau
      ? { loi: `Đơn đang ở bước ${don.buoc}; hàng nhập khẩu chỉ nhập kho sau bước Mở tờ khai, thông quan.`, nguon: N.qt0101_b9.ma }
      : { loi: `Đơn đang ở bước ${don.buoc}; chỉ nhập kho khi nhà máy đã xuất hàng.`, nguon: "" });
  if (don.nhapKhau && !laLink(bb.linkVideo))
    loi.push({ loi: "Hàng nhập khẩu: cần link video quay liên tục (không cắt ghép) quá trình kiểm tra niêm phong và mở kiện.", nguon: `${N.dieu11_3.ma} · ${N.tckt4_2.ma}` });
  if (!(bb.soLo ?? "").trim()) loi.push({ loi: "Cần ghi số lô. Phiếu nhập không có số lô là phiếu không hợp lệ.", nguon: N.qt0606_3.ma });
  if (!bb.ngaySanXuat) loi.push({ loi: "Cần ghi ngày sản xuất của lô.", nguon: N.qt0606_b1.ma });
  if (!bb.hanDung) loi.push({ loi: "Cần ghi hạn dùng của lô.", nguon: N.qt0606_b1.ma });
  if (!(bb.soCoa ?? "").trim()) loi.push({ loi: "Cần ghi số COA tương ứng với lô.", nguon: N.qt0606_b1.ma });
  if (!(bb.thucNhan > 0)) loi.push({ loi: "Số thực nhận phải lớn hơn 0 để ghi vào sổ lô.", nguon: "" });
  if (!laMauThu(don.loaiDon) && !congBoHopLe(v.congBo, v.homNay))
    loi.push({ loi: `Chưa nhập kho được: ${lyDoKhongCoCongBo(v.congBo, v.homNay)}`, nguon: N.qt0101_b9.ma });
  return loi;
}

/** Bộ chứng từ của đơn: loại nào đã có ít nhất một chứng từ gắn vào đơn. */
export function tinhChungTu(daCo: readonly string[]) {
  const co = new Set(daCo);
  const ds = CHUNG_TU_NHAP_KHAU.map((c) => ({ ...c, co: co.has(c.loai) }));
  return { ds, thieu: ds.filter((c) => !c.co).map((c) => c.nhan) };
}

/** Cảnh báo (không chặn): số lượng dưới MOQ đã ghi. */
export const duoiMoq = (soLuong: number, moq: number | null) => moq != null && soLuong < moq;

function gopTrung(ds: LoiCong[]): LoiCong[] {
  const thay = new Set<string>();
  return ds.filter((l) => (thay.has(l.loi) ? false : (thay.add(l.loi), true)));
}

/** Câu lỗi gộp để trả về từ Server Action: mỗi ý một dòng, kèm mã nguồn. */
export const cauLoi = (ds: readonly LoiCong[]) => ds.map((l) => (l.nguon ? `${l.loi} (${l.nguon})` : l.loi)).join("\n");
