/** Giới hạn vị trí chấm công: tính khoảng cách và quyết định cho/không cho chấm. Thuần hàm, không đụng DB. */

export type ToaDo = { viDo: number; kinhDo: number; doChinhXac: number | null };
export type CauHinhViTri = { ten: string; diaChi: string; viDo: number; kinhDo: number; banKinhM: number; daXacNhan: boolean; mangVanPhong?: string[] };

/** Bán kính chấm công quanh văn phòng (mét): chị Lâm chốt 31/10/2026 = 30 m. Được ghi vào DB khi Quản trị chốt lại toạ độ văn phòng. */
export const BAN_KINH_CHAM_CONG_M = 30;

/** Độ chính xác GPS tối đa (mét) chấp nhận được; kém hơn thì không đủ tin để so với bán kính chấm công. */
export const DO_CHINH_XAC_TOI_DA_M = 100;

const R_TRAI_DAT_M = 6_371_008.8;
const rad = (d: number) => (d * Math.PI) / 180;

/** Khoảng cách đường chim bay giữa hai toạ độ (mét), công thức haversine. */
export function khoangCachMet(a: { viDo: number; kinhDo: number }, b: { viDo: number; kinhDo: number }) {
  const dLat = rad(b.viDo - a.viDo);
  const dLon = rad(b.kinhDo - a.kinhDo);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.viDo)) * Math.cos(rad(b.viDo)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_TRAI_DAT_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const toaDoHopLe = (t: unknown): t is ToaDo =>
  !!t && typeof t === "object" &&
  Number.isFinite((t as ToaDo).viDo) && Math.abs((t as ToaDo).viDo) <= 90 &&
  Number.isFinite((t as ToaDo).kinhDo) && Math.abs((t as ToaDo).kinhDo) <= 180 &&
  ((t as ToaDo).doChinhXac === null || (Number.isFinite((t as ToaDo).doChinhXac) && (t as ToaDo).doChinhXac! >= 0));

export type KetQuaViTri =
  | { ok: true; khoangCachM: number | null }
  | { ok: false; loi: string; khoangCachM?: number; ngoaiVung?: boolean };

/** Chưa xác nhận vị trí văn phòng thì chưa chặn (khoangCachM = null). Đã xác nhận: phải có GPS, đủ chính xác và nằm trong bán kính. */
export function kiemViTri(cau0: CauHinhViTri, toaDo: unknown, banKinhRiengM?: number | null): KetQuaViTri {
  if (!cau0.daXacNhan) return { ok: true, khoangCachM: null };
  // Người được cấp bán kính riêng (lớn hơn bán kính chung): dùng bán kính đó, và độ chính xác GPS tối đa nới theo.
  const cau = banKinhRiengM && banKinhRiengM > cau0.banKinhM ? { ...cau0, banKinhM: banKinhRiengM } : cau0;
  const doChinhXacToiDa = Math.max(DO_CHINH_XAC_TOI_DA_M, cau === cau0 ? 0 : cau.banKinhM);
  if (!toaDoHopLe(toaDo)) return { ok: false, loi: "Chưa lấy được vị trí của bạn. Bật định vị (GPS) cho trình duyệt rồi thử lại." };
  if (toaDo.doChinhXac !== null && toaDo.doChinhXac > doChinhXacToiDa)
    return { ok: false, loi: `Định vị đang sai lệch khoảng ${Math.round(toaDo.doChinhXac)} m, chưa đủ chính xác. Máy tính thường không có GPS nên hay bị vậy: hãy bắt wifi văn phòng rồi bấm lại, hoặc chấm bằng điện thoại (bật "vị trí chính xác"), hoặc nộp phiếu "Chấm công ngoài công ty" ở mục Đơn từ.` };
  const m = Math.round(khoangCachMet(cau, toaDo));
  if (m > cau.banKinhM)
    return { ok: false, ngoaiVung: true, khoangCachM: m, loi: `Bạn đang cách văn phòng khoảng ${m} m, ngoài phạm vi ${cau.banKinhM} m nên chưa chấm công được. Nếu làm việc ngoài công ty, hãy nộp phiếu "Chấm công ngoài công ty" ở mục Đơn từ.` };
  return { ok: true, khoangCachM: m };
}

/** Tối đa số mạng văn phòng được lưu (nhà mạng đổi IP khi khởi động lại modem: lưu thêm, không xoá cái cũ ngay). */
export const TOI_DA_MANG_VAN_PHONG = 6;

/** "Khoá mạng" từ địa chỉ IP người dùng: IPv4 giữ nguyên; IPv6 lấy dải /64 (các máy cùng một wifi chung dải này). Không hợp lệ → null. */
export function khoaMang(ip: string | null | undefined): string | null {
  let s = (ip ?? "").split(",")[0].trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith("::ffff:") && s.includes(".")) s = s.slice(7);
  const v4 = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) return v4.slice(1).every((x) => Number(x) <= 255) ? v4.slice(1).map(Number).join(".") : null;
  if (!/^[0-9a-f:]+$/.test(s) || !s.includes(":")) return null;
  const [dau, cuoi = ""] = s.split("::");
  if (s.split("::").length > 2) return null;
  const a = dau ? dau.split(":") : [];
  const b = s.includes("::") ? (cuoi ? cuoi.split(":") : []) : [];
  if (!s.includes("::") && a.length !== 8) return null;
  const nhom = [...a, ...Array(8 - a.length - b.length).fill("0"), ...b];
  if (nhom.length !== 8 || nhom.some((g) => g.length === 0 || g.length > 4)) return null;
  return `${nhom.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":")}::/64`;
}

/** Đang dùng mạng văn phòng (đã được Quản trị lưu) hay không. */
export function trongMangVanPhong(ip: string | null | undefined, ds: readonly string[] | undefined): boolean {
  const k = khoaMang(ip);
  return !!k && !!ds && ds.includes(k);
}
