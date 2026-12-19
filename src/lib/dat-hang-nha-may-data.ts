import "server-only";
import { dbHr } from "@/lib/hr-db";
import type { BienBan, CongBo, DonDatHang } from "@/lib/dat-hang-nha-may";

export const NHOM_DAT_HANG = "Tài chính & Kho";

export type DongDon = {
  id: string; ma_don: string; nha_cung_cap_id: string; san_pham_id: string; loai_don: string; nhap_khau: boolean; so_luong: number; moq: number | null;
  etd: string | null; eta: string | null; nguoi_phu_trach_id: string | null; da_xac_nhan_dong_tien: boolean; buoc: string; ghi_chu: string | null; tao_luc: string;
};
export type DongMoc = { id: string; don_id: string; thu_tu: number; moc: string; ngay_ke_hoach: string | null; ngay_thuc_te: string | null; ghi_chu: string | null };
export type DongBienBan = {
  id: string; don_id: string; ngay: string; so_theo_chung_tu: number; thuc_nhan: number; chenh_lech: number; so_lo: string | null; ngay_san_xuat: string | null; han_dung: string | null;
  so_coa: string | null; bao_bi: string | null; link_video: string | null; nguoi_kiem_id: string | null; trang_thai: string; lo_hang_id: string | null; ghi_chu: string | null;
};
export type DongChungTu = { id: string; so_chung_tu: string; loai: string; ngay: string | null; link_file: string | null; trang_thai: string; don_dat_hang_id: string | null };

export const sangDon = (d: DongDon): DonDatHang => ({ loaiDon: d.loai_don, nhapKhau: d.nhap_khau, buoc: d.buoc, eta: d.eta, daXacNhanDongTien: d.da_xac_nhan_dong_tien });
export const sangBienBan = (b: DongBienBan): BienBan => ({ soLo: b.so_lo, ngaySanXuat: b.ngay_san_xuat, hanDung: b.han_dung, soCoa: b.so_coa, linkVideo: b.link_video, thucNhan: b.thuc_nhan, trangThai: b.trang_thai });

/** Các dòng Sổ công bố của một (hoặc nhiều) sản phẩm, theo dạng hàm cổng cần. */
export async function congBoTheoSanPham(sanPhamIds: string[]): Promise<Map<string, CongBo[]>> {
  const ra = new Map<string, CongBo[]>();
  if (!sanPhamIds.length) return ra;
  const { data } = await dbHr().from("pl_so_cong_bo").select("san_pham_id, so_cong_bo, ngay_het_han, trang_thai").in("san_pham_id", sanPhamIds);
  for (const r of (data ?? []) as { san_pham_id: string; so_cong_bo: string | null; ngay_het_han: string | null; trang_thai: string }[])
    ra.set(r.san_pham_id, [...(ra.get(r.san_pham_id) ?? []), { soCongBo: r.so_cong_bo, ngayHetHan: r.ngay_het_han, trangThai: r.trang_thai }]);
  return ra;
}

export async function docDon(id: string): Promise<DongDon | null> {
  const { data } = await dbHr().from("kho_don_dat_hang").select("*").eq("id", id).maybeSingle();
  return (data as DongDon | null) ?? null;
}
