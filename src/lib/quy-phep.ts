import { demNgayPhep, soNgayNghi } from "@/lib/don-tu";

/** Quỹ phép năm: 12 ngày/năm, cứ đủ 5 năm làm việc thêm 1 ngày (Điều 113-114 BLLĐ 2019) — mốc này chờ kế toán/luật sư xác nhận.
 * Chỉ CỘNG thêm theo thâm niên, không cắt theo tỷ lệ tháng làm việc để không chặn nhầm người đang có đơn nghỉ. */
export const PHEP_CO_BAN = 12;
export const NAM_MOI_NGAY_THEM = 5;
export const GHI_CHU_QUY_PHEP = "Mỗi 5 năm làm việc tăng thêm 1 ngày phép (chờ kế toán/luật sư xác nhận).";

/** Số năm làm việc tròn tính tới 31/12 của `nam`. Không có ngày vào làm → 0. */
export function namLamViecDen(ngayVao: string | null | undefined, nam: number): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ngayVao ?? "");
  if (!m) return 0;
  return Math.max(0, nam - Number(m[1])); // tính theo năm lịch: vào làm bất kỳ ngày nào của năm X thì tới 31/12 năm X+5 là đủ 5 năm
}

export function phepNamDuoc(ngayVao: string | null | undefined, nam: number): number {
  return PHEP_CO_BAN + Math.floor(namLamViecDen(ngayVao, nam) / NAM_MOI_NGAY_THEM);
}

/* ── Quy chế Omyn từ 01/12/2026: mỗi tháng 01 ngày phép, không nghỉ thì cộng dồn; được ứng phép trong năm;
 *    phép năm trước dùng đến hết 31/03 năm sau, quá hạn bị huỷ; thử việc vẫn tích luỹ, dùng từ khi ký HĐ chính thức. ── */
export const GHI_CHU_QUY_PHEP_MOI =
  "Mỗi tháng 01 ngày phép, không nghỉ thì cộng dồn (được ứng trong năm); mỗi 5 năm làm việc thêm 1 ngày. Phép năm trước dùng đến hết 31/03, quá hạn bị huỷ. Thử việc vẫn tích luỹ, dùng từ khi ký HĐ chính thức.";

const ngayVaoHopLe = (ngayVao: string | null | undefined) => (/^\d{4}-\d{2}-\d{2}$/.test(ngayVao ?? "") ? (ngayVao as string) : null);

/** Tháng bắt đầu tính phép trong năm vào làm: vào từ ngày 1–15 tính luôn tháng đó, sau ngày 15 tính từ tháng sau (13 = năm đó không còn tháng nào). */
function thangBatDau(ngayVao: string) {
  const thang = Number(ngayVao.slice(5, 7));
  return Number(ngayVao.slice(8, 10)) <= 15 ? thang : thang + 1;
}

/** Phép được hưởng CẢ NĂM `nam` theo quy chế mới: năm trước năm vào làm = 0; năm vào làm = số tháng còn lại (1 ngày/tháng);
 * các năm sau = 12 + thâm niên (phepNamDuoc). Không có ngày vào làm → phepNamDuoc. */
export function phepCaNam(ngayVao: string | null | undefined, nam: number): number {
  const v = ngayVaoHopLe(ngayVao);
  if (!v) return phepNamDuoc(ngayVao, nam);
  const namVao = Number(v.slice(0, 4));
  if (nam < namVao) return 0;
  if (nam === namVao) return Math.max(0, 12 - thangBatDau(v) + 1);
  return phepNamDuoc(v, nam);
}

/** Phép đã tích luỹ đến `homNay` trong năm `nam`: 1 ngày cho mỗi tháng đã làm (gồm tháng hiện tại) + ngày thâm niên, không quá phép cả năm. */
export function phepTichLuy(ngayVao: string | null | undefined, nam: number, homNay: string): number {
  const caNam = phepCaNam(ngayVao, nam);
  const namNay = Number(homNay.slice(0, 4));
  if (nam < namNay) return caNam;
  if (nam > namNay) return 0;
  const v = ngayVaoHopLe(ngayVao);
  const namVao = v ? Number(v.slice(0, 4)) : 0;
  const tuThang = !v || namVao < nam ? 1 : namVao === nam ? thangBatDau(v) : 13;
  const soThang = Math.max(0, Number(homNay.slice(5, 7)) - tuThang + 1);
  const thamNien = soThang > 0 ? Math.floor(namLamViecDen(v, nam) / NAM_MOI_NGAY_THEM) : 0;
  return Math.min(caNam, soThang + thamNien);
}

export type DonPhep = { tu_ngay: string; den_ngay: string; gio_tu?: string | null; gio_den?: string | null; trang_thai: string };
/** Hạn dùng phép tồn của năm trước trong năm `nam`. */
export const hanDungTon = (nam: number) => `${nam}-03-31`;

/** Số ngày của một đơn rơi vào khoảng 01/01–31/03 của `nam` (phần này được trừ vào phép tồn năm trước trước). */
export function soNgayTrongHanTon(d: Omit<DonPhep, "trang_thai">, nam: number): number {
  const han = hanDungTon(nam);
  if (d.tu_ngay > han) return 0;
  if (d.gio_tu && d.gio_den) return soNgayNghi(d.tu_ngay, d.den_ngay, d.gio_tu, d.gio_den);
  return demNgayPhep(d.tu_ngay, d.den_ngay < han ? d.den_ngay : han);
}

const tongNgay = (ds: readonly DonPhep[]) => ds.reduce((t, d) => t + soNgayNghi(d.tu_ngay, d.den_ngay, d.gio_tu, d.gio_den), 0);

export type QuyPhep = {
  nam: number;
  /** Được hưởng cả năm. */
  duoc: number;
  /** Đã tích luỹ đến hôm nay. */
  tichLuy: number;
  /** Phép tồn năm trước (chỉ một năm). */
  ton: number;
  /** Phần phép tồn đã dùng (ngày nghỉ đến 31/03). */
  tonDaDung: number;
  /** Phép tồn còn dùng được (trước hạn 31/03). */
  tonConDung: number;
  /** Phép tồn bị huỷ vì quá 31/03. */
  tonHetHan: number;
  /** Ngày nghỉ (đã duyệt + chờ duyệt) rơi vào 01/01–31/03. */
  dauNam: number;
  da: number;
  cho: number;
  /** Còn lại = được hưởng + tồn đã dùng + tồn còn dùng − (đã nghỉ + chờ duyệt). */
  conLai: number;
};

/** Quỹ phép của một người trong năm `nam`. `donNam`/`donNamTruoc`: đơn Nghỉ phép năm Chờ duyệt/Đã duyệt có từ ngày trong năm tương ứng.
 * Tồn năm trước = max(0, được hưởng năm trước − đã dùng năm trước), chỉ một năm, không cộng dồn qua nhiều năm. */
export function tinhQuyPhep(v: { nam: number; homNay: string; ngayVao: string | null | undefined; donNam: readonly DonPhep[]; donNamTruoc: readonly DonPhep[] }): QuyPhep {
  const { nam, homNay } = v;
  const duoc = phepCaNam(v.ngayVao, nam);
  const ton = Math.max(0, phepCaNam(v.ngayVao, nam - 1) - tongNgay(v.donNamTruoc));
  let da = 0, cho = 0, dauNam = 0;
  for (const d of v.donNam) {
    const n = soNgayNghi(d.tu_ngay, d.den_ngay, d.gio_tu, d.gio_den);
    if (d.trang_thai === "Đã duyệt") da += n;
    else cho += n;
    dauNam += soNgayTrongHanTon(d, nam);
  }
  const tonDaDung = Math.min(ton, dauNam);
  const hetHan = homNay > hanDungTon(nam);
  const tonConDung = hetHan ? 0 : ton - tonDaDung;
  const tonHetHan = hetHan ? ton - tonDaDung : 0;
  return { nam, duoc, tichLuy: phepTichLuy(v.ngayVao, nam, homNay), ton, tonDaDung, tonConDung, tonHetHan, dauNam, da, cho, conLai: duoc + tonDaDung + tonConDung - da - cho };
}

/** Xét một đơn xin `xin` ngày (trong đó `xinTrongHan` ngày rơi vào 01/01–31/03): được ứng phép vượt phần đã tích luỹ,
 * miễn tổng không quá được hưởng cả năm + phần phép tồn dùng được (tồn chỉ bù cho ngày nghỉ đến 31/03). */
export function xetXinPhep(q: QuyPhep, xin: number, xinTrongHan: number): { ok: boolean; toiDa: number; daDung: number } {
  const toiDa = q.duoc + Math.min(q.ton, q.dauNam + xinTrongHan);
  const daDung = q.da + q.cho;
  return { ok: daDung + xin <= toiDa, toiDa, daDung };
}
