import "server-only";
import { cache } from "react";
import { layNguoiDungDaDuyet } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { createAdminClient } from "@/lib/supabase/admin";
import { khongCanChamCong } from "@/lib/chuc-danh";
import type { CachTinhKpi } from "@/lib/kpi-phieu";
import { diemCacNguoi, diemCacPhong, xepHang, type ChiTieu, type Chieu, type DiemChiTieu, type Ky, type KetQuaNgay, type NguoiKpi, type XepHang, type ChamNhom, type NhomKpi } from "@/lib/kpi";

export const homNayHcm = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export type NguoiKpiDay = NguoiKpi & { quanLyId: string | null; ma: string | null; userId: string | null; chucDanh: string | null };
export type Toi = { nhanVienId: string | null; khoiId: string | null; vaiTro: "admin" | "ky_thuat" | "nhan_vien"; hoTen: string; laTruongPhong: boolean; xemToanCongTy: boolean };

/** Sếp, Kỹ thuật và HCNS (đều là vai trò admin/ky_thuat) xem và nhập cho cả công ty. */
const QUAN_TRI = new Set(["admin", "ky_thuat"]);

/** Đọc hết một truy vấn dài hơn 1000 dòng (giới hạn mặc định của PostgREST). */
async function docHet<T>(lay: (tu: number, den: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const ra: T[] = [];
  for (let i = 0; i < 100_000; i += 1000) {
    const { data } = await lay(i, i + 999);
    ra.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return ra;
}

/** Người, chỉ tiêu đang dùng, khối — không cần phiên đăng nhập (cron dùng chung với trang). */
export async function docNen() {
  const db = dbHr();
  const [nv, ct, kh] = await Promise.all([
    db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien, khoi_id, quan_ly_id, user_id, chuc_danh, quyen_giam_doc").neq("trang_thai", "Đã nghỉ").order("ho_ten").limit(2000),
    db.from("kpi_chi_tieu").select("id, khoi_id, ten, don_vi, muc_tieu_ngay, trong_so, chieu").eq("hoat_dong", true).order("tao_luc").limit(500),
    db.from("khoi").select("id, ten").order("ten").limit(200),
  ]);
  // Miễn KPI: Tổng giám đốc, Giám đốc và tài khoản Kỹ thuật (chị Lâm/anh Nam 30/10) — cùng nhóm miễn chấm công.
  const kyThuat = new Set<string>();
  const { data: us } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
  for (const u of us?.users ?? []) if (u.app_metadata?.vai_tro === "ky_thuat") kyThuat.add(u.id);
  const nguoi: NguoiKpiDay[] = (nv.data ?? []).filter((x) => !khongCanChamCong(x.user_id && kyThuat.has(x.user_id) ? "ky_thuat" : "nhan_vien", x.chuc_danh, x.quyen_giam_doc)).map((x) => ({ id: x.id, hoTen: x.ho_ten, khoiId: x.khoi_id, quanLyId: x.quan_ly_id, ma: x.ma_nhan_vien, userId: x.user_id, chucDanh: x.chuc_danh ?? null }));
  const chiTieu: (ChiTieu & { donVi: string })[] = (ct.data ?? []).map((x) => ({ id: x.id, khoiId: x.khoi_id, ten: x.ten, donVi: x.don_vi ?? "", mucTieuNgay: Number(x.muc_tieu_ngay), trongSo: x.trong_so, chieu: x.chieu as Chieu }));
  const khoi = new Map<string, string>((kh.data ?? []).map((x) => [x.id, x.ten]));
  return { nguoi, chiTieu, khoi };
}
export type Nen = Awaited<ReturnType<typeof docNen>>;

/** Nền + "tôi là ai" — một lần cho mỗi yêu cầu. */
export const taiNen = cache(async () => {
  const nd = await layNguoiDungDaDuyet();
  const nen = await docNen();
  const toiRow = nen.nguoi.find((x) => x.userId === nd.id);
  const nhanVienId = toiRow?.id ?? null;
  const toi: Toi = {
    nhanVienId, khoiId: toiRow?.khoiId ?? null, vaiTro: nd.vaiTro, hoTen: nd.hoTen,
    laTruongPhong: !!nhanVienId && nen.nguoi.some((n) => n.quanLyId === nhanVienId),
    xemToanCongTy: QUAN_TRI.has(nd.vaiTro),
  };
  return { ...nen, toi };
});

/** Những người `toi` được nhập kết quả hộ: quản trị cả công ty; trưởng phòng (người được trỏ quan_ly_id) cho cấp dưới trực tiếp; ai cũng nhập được của chính mình. */
export function nguoiNhapDuoc(nen: Awaited<ReturnType<typeof taiNen>>): NguoiKpiDay[] {
  const { nguoi, toi } = nen;
  if (toi.xemToanCongTy) return nguoi;
  return nguoi.filter((n) => n.id === toi.nhanVienId || (!!toi.nhanVienId && n.quanLyId === toi.nhanVienId));
}

export async function docKetQua(tu: string, den: string): Promise<KetQuaNgay[]> {
  const db = dbHr();
  const dong = await docHet<{ nhan_vien_id: string; chi_tieu_id: string; ngay: string; thuc_te: number | string }>((a, b) =>
    db.from("kpi_ket_qua").select("nhan_vien_id, chi_tieu_id, ngay, thuc_te").gte("ngay", tu).lte("ngay", den).order("ngay").order("id").range(a, b));
  return dong.map((r) => ({ nhanVienId: r.nhan_vien_id, chiTieuId: r.chi_tieu_id, ngay: r.ngay, thucTe: Number(r.thuc_te) }));
}

export type Thuong = { kyLoai: "Tháng" | "Quý"; phamVi: "Phòng" | "Cá nhân trong phòng" | "Cá nhân toàn công ty"; hang: number; soTien: number; moTa: string | null };
export async function docThuong(): Promise<Thuong[]> {
  const { data } = await dbHr().from("kpi_thuong").select("ky_loai, pham_vi, hang, so_tien, mo_ta").limit(100);
  return (data ?? []).map((x) => ({ kyLoai: x.ky_loai, phamVi: x.pham_vi, hang: x.hang, soTien: Number(x.so_tien), moTa: x.mo_ta }));
}

export type DongNguoi = XepHang<{ id: string; ten: string; khoiId: string | null; diem: number }>;
export type DongPhong = XepHang<{ id: string; ten: string; diem: number; soNguoi: number }>;

/** Bảng xếp hạng của một kỳ: phòng, toàn công ty, trong từng phòng, kèm điểm chi tiết từng người (để người đó xem mình hụt ở đâu). */
export async function bangXepHang(ky: Ky) {
  const nen = await taiNen();
  return { nen, ...(await tinhBang(nen, ky)) };
}

export async function tinhBang(nen: Nen, ky: Ky) {
  const kq = await docKetQua(ky.tu, ky.den);
  const diem = diemCacNguoi(nen.nguoi, nen.chiTieu, kq);
  const phong = diemCacPhong(nen.nguoi, diem);
  const hangPhong: DongPhong[] = xepHang([...phong].map(([id, v]) => ({ id, ten: nen.khoi.get(id) ?? "Chưa rõ phòng", diem: v.diem, soNguoi: v.soNguoi })));
  const toanCongTy: DongNguoi[] = xepHang(nen.nguoi.filter((n) => diem.has(n.id)).map((n) => ({ id: n.id, ten: n.hoTen, khoiId: n.khoiId, diem: diem.get(n.id)!.diem })));
  const trongPhong = new Map<string, DongNguoi[]>();
  for (const [khoiId] of phong) trongPhong.set(khoiId, xepHang(toanCongTy.filter((x) => x.khoiId === khoiId).map(({ id, ten, khoiId: k, diem: d }) => ({ id, ten, khoiId: k, diem: d }))));
  const chiTiet = new Map<string, DiemChiTieu[]>([...diem].map(([id, v]) => [id, v.chiTiet]));
  const soNgayCoBao = new Set(kq.map((r) => r.ngay)).size;
  const daBaoHomNay = (id: string, ngay: string) => kq.some((r) => r.nhanVienId === id && r.ngay === ngay);
  return { hangPhong, toanCongTy, trongPhong, chiTiet, soNgayCoBao, daBaoHomNay };
}

export type CoChe = {
  id: string; nhanVienId: string | null; ten: string; moTa: string; mucDich: string; nguyenTac: string; quyTrinh: string; nhom: NhomKpi[];
  /** 'ty_le' = chấm % hoàn thành từng nhóm (thang điểm); 'so_viec' = phiếu chấm theo số việc (QĐ 0112/2026, xem kpi-phieu.ts). */
  cachTinh: CachTinhKpi; quyKpiPt: number; nguongHuongPt: number;
};

/** Cơ chế KPI của các vị trí đang dùng, kèm các nhóm công việc (đang dùng) theo thứ tự. */
export async function docCoChe(): Promise<CoChe[]> {
  const db = dbHr();
  const COT = "id, ten, nhan_vien_id, mo_ta_cong_viec, muc_dich, nguyen_tac, quy_trinh";
  const lay = (cot: string) => db.from("kpi_co_che_vi_tri").select(cot).eq("hoat_dong", true).order("ten").limit(500);
  const [ccMoi, nh] = await Promise.all([
    lay(`${COT}, cach_tinh, quy_kpi_pt, nguong_huong_pt`),
    db.from("kpi_co_che_nhom").select("id, co_che_id, ten, noi_dung, ty_trong").eq("hoat_dong", true).order("stt").order("tao_luc").limit(5000),
  ]);
  // Máy chủ chưa chạy migration 0102 (chưa có cột cách tính) thì đọc như cũ: mọi cơ chế chấm theo %, quỹ 5%, ngưỡng 50%.
  const cc = ccMoi.error ? await lay(COT) : ccMoi;
  type DongCc = { id: string; ten: string; nhan_vien_id: string | null; mo_ta_cong_viec: string | null; muc_dich: string | null; nguyen_tac: string | null; quy_trinh: string | null; cach_tinh?: string; quy_kpi_pt?: number | string; nguong_huong_pt?: number | string };
  return ((cc.data ?? []) as unknown as DongCc[]).map((c) => ({
    id: c.id, nhanVienId: c.nhan_vien_id ?? null, ten: c.ten, moTa: c.mo_ta_cong_viec ?? "", mucDich: c.muc_dich ?? "", nguyenTac: c.nguyen_tac ?? "", quyTrinh: c.quy_trinh ?? "",
    cachTinh: (c.cach_tinh === "so_viec" ? "so_viec" : "ty_le") as CachTinhKpi, quyKpiPt: c.quy_kpi_pt == null ? 5 : Number(c.quy_kpi_pt), nguongHuongPt: c.nguong_huong_pt == null ? 50 : Number(c.nguong_huong_pt),
    nhom: (nh.data ?? []).filter((n) => n.co_che_id === c.id).map((n) => ({ id: n.id, ten: n.ten, noiDung: n.noi_dung ?? "", tyTrong: Number(n.ty_trong) })),
  }));
}

/** Điểm đã chấm của tháng `thang` (`YYYY-MM`). */
export async function docChamThang(thang: string): Promise<(ChamNhom & { nhanVienId: string })[]> {
  const db = dbHr();
  const dong = await docHet<{ nhan_vien_id: string; nhom_id: string; ty_le: number | string; ty_trong: number | string }>((a, b) =>
    db.from("kpi_cham_thang").select("nhan_vien_id, nhom_id, ty_le, ty_trong").eq("thang", `${thang}-01`).order("id").range(a, b));
  return dong.map((r) => ({ nhanVienId: r.nhan_vien_id, nhomId: r.nhom_id, tyLe: Number(r.ty_le), tyTrong: Number(r.ty_trong) }));
}

/** Ban lãnh đạo chấm: Quản trị/Kỹ thuật (kể cả HCNS) chấm cho cả công ty; trưởng phòng (người được trỏ quan_ly_id) chấm cho cấp dưới trực tiếp. Không ai tự chấm cho mình, trừ Quản trị. */
export function nguoiChamDuoc(nen: Awaited<ReturnType<typeof taiNen>>): NguoiKpiDay[] {
  const { nguoi, toi } = nen;
  if (toi.xemToanCongTy) return nguoi;
  return nguoi.filter((n) => !!toi.nhanVienId && n.quanLyId === toi.nhanVienId && n.id !== toi.nhanVienId);
}
