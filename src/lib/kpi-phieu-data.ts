import "server-only";
import { coQuyenCongLuongCua, layNguoiDungDaDuyet } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { coCheCuaNguoi } from "@/lib/kpi";
import { docCoChe, nguoiChamDuoc, taiNen, type CoChe, type NguoiKpiDay } from "@/lib/kpi-data";
import { goiYNgayTuDongLuong, type TrangThaiPhieu } from "@/lib/kpi-phieu";

export type PhieuDong = {
  id: string; nhomId: string; tyTrong: number;
  tuPhaiLam: number | null; tuDat: number | null; tuKhongPhatSinh: boolean; minhChung: string;
  phaiLam: number | null; dat: number | null; khongPhatSinh: boolean; tyLeDat: number | null;
};
export type Phieu = {
  id: string; nhanVienId: string; coCheId: string; thang: string; trangThai: TrangThaiPhieu;
  ngayThucTe: number | null; ngayChuan: number | null; luongThoaThuan: number | null; quyKpiPt: number | null;
  tyLeHuong: number | null; kpiThucNhan: number | null; ghiChuNv: string; ghiChuNguoiCham: string;
  nopLuc: string | null; chamLuc: string | null; chotLuc: string | null; nguoiCham: string | null; nguoiChot: string | null;
  dong: PhieuDong[];
};

const soHoacNull = (v: unknown) => (v == null || v === "" ? null : Number(v));

type DongPhieuDb = { id: string; nhan_vien_id: string; co_che_id: string; thang: string; trang_thai: TrangThaiPhieu; ngay_thuc_te: unknown; ngay_chuan: unknown; luong_thoa_thuan: unknown; quy_kpi_pt: unknown; ty_le_huong: unknown; kpi_thuc_nhan: unknown; ghi_chu_nv: string | null; ghi_chu_nguoi_cham: string | null; nop_luc: string | null; cham_luc: string | null; chot_luc: string | null; nguoi_cham: string | null; nguoi_chot: string | null };
type DongChiTietDb = { id: string; phieu_id: string; nhom_id: string; ty_trong: unknown; tu_phai_lam: number | null; tu_dat: number | null; tu_khong_phat_sinh: boolean; minh_chung: string | null; phai_lam: number | null; dat: number | null; khong_phat_sinh: boolean; ty_le_dat: unknown };

const COT_PHIEU = "id, nhan_vien_id, co_che_id, thang, trang_thai, ngay_thuc_te, ngay_chuan, luong_thoa_thuan, quy_kpi_pt, ty_le_huong, kpi_thuc_nhan, ghi_chu_nv, ghi_chu_nguoi_cham, nop_luc, cham_luc, chot_luc, nguoi_cham, nguoi_chot";

function sangPhieu(p: DongPhieuDb, dong: DongChiTietDb[]): Phieu {
  return {
    id: p.id, nhanVienId: p.nhan_vien_id, coCheId: p.co_che_id, thang: p.thang.slice(0, 7), trangThai: p.trang_thai,
    ngayThucTe: soHoacNull(p.ngay_thuc_te), ngayChuan: soHoacNull(p.ngay_chuan), luongThoaThuan: soHoacNull(p.luong_thoa_thuan), quyKpiPt: soHoacNull(p.quy_kpi_pt),
    tyLeHuong: soHoacNull(p.ty_le_huong), kpiThucNhan: soHoacNull(p.kpi_thuc_nhan), ghiChuNv: p.ghi_chu_nv ?? "", ghiChuNguoiCham: p.ghi_chu_nguoi_cham ?? "",
    nopLuc: p.nop_luc, chamLuc: p.cham_luc, chotLuc: p.chot_luc, nguoiCham: p.nguoi_cham, nguoiChot: p.nguoi_chot,
    dong: dong.filter((d) => d.phieu_id === p.id).map((d) => ({
      id: d.id, nhomId: d.nhom_id, tyTrong: Number(d.ty_trong), tuPhaiLam: d.tu_phai_lam, tuDat: d.tu_dat, tuKhongPhatSinh: d.tu_khong_phat_sinh, minhChung: d.minh_chung ?? "",
      phaiLam: d.phai_lam, dat: d.dat, khongPhatSinh: d.khong_phat_sinh, tyLeDat: soHoacNull(d.ty_le_dat),
    })),
  };
}

/** Phiếu (kèm các dòng) theo bộ lọc; bảng chưa có (chưa chạy migration 0102) thì trả rỗng. */
async function docPhieuLoc(loc: { nhanVienId?: string; thang?: string; nhanVienIds?: string[] }): Promise<Phieu[]> {
  const db = dbHr();
  let q = db.from("kpi_phieu_thang").select(COT_PHIEU);
  if (loc.nhanVienId) q = q.eq("nhan_vien_id", loc.nhanVienId);
  if (loc.nhanVienIds) q = q.in("nhan_vien_id", loc.nhanVienIds.length ? loc.nhanVienIds : ["00000000-0000-0000-0000-000000000000"]);
  if (loc.thang) q = q.eq("thang", `${loc.thang}-01`);
  const { data, error } = await q.order("thang", { ascending: false }).limit(1000);
  if (error || !data?.length) return [];
  const ps = data as unknown as DongPhieuDb[];
  const { data: dong } = await db.from("kpi_phieu_dong").select("id, phieu_id, nhom_id, ty_trong, tu_phai_lam, tu_dat, tu_khong_phat_sinh, minh_chung, phai_lam, dat, khong_phat_sinh, ty_le_dat").in("phieu_id", ps.map((p) => p.id)).limit(10000);
  return ps.map((p) => sangPhieu(p, (dong ?? []) as unknown as DongChiTietDb[]));
}

export const docPhieu = async (nhanVienId: string, thang: string) => (await docPhieuLoc({ nhanVienId, thang }))[0] ?? null;
export const docPhieuCuaNguoi = (nhanVienId: string) => docPhieuLoc({ nhanVienId });
export const docPhieuCuaNhieuNguoi = (nhanVienIds: string[]) => docPhieuLoc({ nhanVienIds });

/** Tên các nhóm (kể cả nhóm đã thôi dùng) để phiếu cũ vẫn in đúng tên chỉ tiêu. */
export async function docTenNhom(ids: string[]): Promise<Map<string, { ten: string; noiDung: string; stt: number }>> {
  if (ids.length === 0) return new Map();
  const { data } = await dbHr().from("kpi_co_che_nhom").select("id, ten, noi_dung, stt").in("id", ids).limit(500);
  return new Map(((data ?? []) as { id: string; ten: string; noi_dung: string | null; stt: number }[]).map((n) => [n.id, { ten: n.ten, noiDung: n.noi_dung ?? "", stt: n.stt }]));
}

/** Dòng lương của người đó trong tháng (bất kể trạng thái kỳ) + thỏa thuận lương hiện tại: để gợi ý ngày, chụp lương, cảnh báo % KPI nền. */
export async function docLuongThang(nhanVienId: string, thang: string) {
  const db = dbHr();
  const [nam, th] = thang.split("-").map(Number);
  const [{ data: kys }, { data: tt }] = await Promise.all([
    db.from("ky_luong").select("id, trang_thai").eq("nam", nam).eq("thang", th).limit(5),
    db.from("luong_thoa_thuan").select("luong_thoa_thuan, ty_le_kpi").eq("nhan_vien_id", nhanVienId).maybeSingle(),
  ]);
  const ky = (kys ?? []) as { id: string; trang_thai: string }[];
  const { data: bl } = ky.length
    ? await db.from("bang_luong").select("ky_luong_id, luong_thoa_thuan, ty_le_kpi, cong_chuan, cong_huong, cong_thu_viec, thu_viec, ty_le_ht_kpi").eq("nhan_vien_id", nhanVienId).in("ky_luong_id", ky.map((k) => k.id)).limit(1)
    : { data: null };
  const dong = (bl?.[0] ?? null) as { ky_luong_id: string; luong_thoa_thuan: unknown; ty_le_kpi: unknown; cong_chuan: number | string; cong_huong: number | string; cong_thu_viec: number | string | null; thu_viec: boolean; ty_le_ht_kpi: unknown } | null;
  const thoaThuan = tt as { luong_thoa_thuan: unknown; ty_le_kpi: unknown } | null;
  return {
    /** Lương thỏa thuận của tháng: ưu tiên số đã chụp trong dòng lương tháng đó, không có thì thỏa thuận hiện tại. */
    luong: dong ? Number(dong.luong_thoa_thuan) : thoaThuan ? Number(thoaThuan.luong_thoa_thuan) : null,
    tyLeKpiNen: dong ? Number(dong.ty_le_kpi) : thoaThuan ? Number(thoaThuan.ty_le_kpi) : null,
    goiYNgay: goiYNgayTuDongLuong(dong),
    trangThaiKy: ky.find((k) => k.id === dong?.ky_luong_id)?.trang_thai ?? null,
    tyLeHtKpi: dong ? Number(dong.ty_le_ht_kpi) : null,
  };
}

export type QuyenPhieu = {
  nen: Awaited<ReturnType<typeof taiNen>>;
  nguoi: NguoiKpiDay | undefined;
  coChe: CoChe | undefined;
  /** Phiếu của chính người đang xem. */
  laChinhMinh: boolean;
  /** Được chấm và chốt phiếu này (Ban lãnh đạo / trưởng phòng trực tiếp; không ai tự chấm phiếu của mình, kể cả Quản trị). */
  chamDuoc: boolean;
  /** Được xem lương thỏa thuận và số tiền KPI: chính người đó, hoặc người có quyền công lương. */
  xemTien: boolean;
  /** Mở lại phiếu đã chốt: Quản trị/Kỹ thuật (không phải phiếu của mình). */
  moLaiDuoc: boolean;
  userId: string;
};

/** Quyền của người đang đăng nhập với phiếu KPI của `nhanVienId`. Dùng cho cả trang và action (kiểm ở máy chủ). */
export async function quyenPhieu(nhanVienId: string): Promise<QuyenPhieu> {
  const nd = await layNguoiDungDaDuyet();
  const [nen, coCheDs] = await Promise.all([taiNen(), docCoChe()]);
  const nguoi = nen.nguoi.find((n) => n.id === nhanVienId);
  const coChe = nguoi ? coCheCuaNguoi(coCheDs, nguoi) : undefined;
  const laChinhMinh = !!nen.toi.nhanVienId && nen.toi.nhanVienId === nhanVienId;
  const chamDuoc = !laChinhMinh && !!nguoi && nguoiChamDuoc(nen).some((n) => n.id === nhanVienId);
  const xemTien = laChinhMinh || (await coQuyenCongLuongCua(nd));
  return { nen, nguoi, coChe, laChinhMinh, chamDuoc, xemTien, moLaiDuoc: !laChinhMinh && nen.toi.xemToanCongTy, userId: nd.id };
}
