import "server-only";
import { dbHr } from "@/lib/hr-db";
import { canhBaoHopDong, type CanhBaoHd } from "@/lib/hop-dong";
import { coCheCuaNguoi, diemThangCuaNguoi, mucHuongKpi, type DiemThang } from "@/lib/kpi";
import { docCoChe } from "@/lib/kpi-data";
import { homNayVN, ngayThuViec } from "@/lib/onboarding";
import { chuanTen, goiYUngVien, luaChonUngVien, ngayHetThuViec, tienDoLoTrinh } from "@/lib/hanh-trinh";

type UngVienDong = {
  id: string; ho_ten: string; email: string | null; dien_thoai: string | null; trang_thai: string; link_cv: string | null; nguon: string | null;
  ngay_nhan_ho_so: string | null; ngay_phong_van: string | null; ngay_nhan_viec: string | null; tin_tuyen_dung_id: string; tin: { vi_tri: string | null } | null;
};
type OfferDong = { id: string; ung_vien_id: string | null; ten_ung_vien: string; vi_tri: string; luong_de_xuat: number | null; ngay_gui: string | null; ngay_nhan_viec: string | null; trang_thai: string; loai_hop_dong: string | null };
type OnbDong = { id: string; nhan_vien_id: string | null; ho_ten: string; vi_tri: string | null; ngay_bat_dau: string; so_ngay_thu_viec: number; tinh_trang: string; ngay_hoan_tat: string | null };

export type PhongVanTomTat = { loai: "Phiếu đánh giá" | "Lịch phỏng vấn"; vong: string; ngay: string; ketQua: string; nhanXet: string | null; theoTen: boolean };
type LichDong = { vong: string; thoi_gian: string; ket_qua: string; nhan_xet: string | null; ten_ung_vien?: string | null };
export type TepCv = { id: string; loai_giay: string; ten_tep: string };

export type HanhTrinh = {
  quanTri: boolean;
  nhanVienId: string;
  /** Chỉ Quản trị/Kỹ thuật mới có các phần tuyển dụng (CV, phỏng vấn, offer) và hợp đồng. */
  tuyenDung: null | {
    /** null = cột liên kết chưa có trong DB (chưa chạy migration 0095) */
    daCoCotLienKet: boolean;
    ungVien: (UngVienDong & { vi_tri: string | null }) | null;
    goiY: { id: string; ho_ten: string; lyDo: string[] } | null;
    luaChon: { gia_tri: string; nhan: string }[];
    tepCv: TepCv[];
    phongVan: PhongVanTomTat[];
    offer: (OfferDong & { theoTen: boolean }) | null;
  };
  thuViec: {
    trangThai: string;
    ngayVaoLam: string | null;
    onb: null | { id: string; batDau: string; ketThuc: string; ngayThu: number; soNgay: number; tinhTrang: string; theoTen: boolean; tienDo: ReturnType<typeof tienDoLoTrinh>; danhGia: string | null };
  };
  hopDong: null | {
    ds: { id: string; loai: string; so_hop_dong: string | null; lan: number; tu_ngay: string; den_ngay: string | null; trang_thai: string }[];
    canhBao: CanhBaoHd[];
  };
  kpi: { coChe: string | null; thang: string; diem: DiemThang; mucHuong: number | null; laThangNay: boolean };
};

/** Gom dữ liệu hành trình của một nhân viên. `quanTri` = Quản trị/Kỹ thuật: thấy đủ 6 phần; nhân viên tự xem chỉ có thử việc (ngày, trạng thái) và KPI của mình,
 * đúng phạm vi họ đang được xem ở các màn khác. Liên kết theo id trước; offer/onboarding chưa gắn id thì khớp theo họ tên (đánh dấu "khớp theo tên"). */
export async function layHanhTrinh(nhanVienId: string, quanTri: boolean): Promise<HanhTrinh | null> {
  const db = dbHr();
  const homNay = homNayVN();
  const thangNay = homNay.slice(0, 7);
  const rong = Promise.resolve({ data: null, error: null });
  const [nvR, lkR, hsR, onbR, uvR, offerR, hdR, kpiR, coChe, lichTenR] = await Promise.all([
    db.from("nhan_vien").select("id, ho_ten, email, chuc_danh, trang_thai, ngay_vao_lam").eq("id", nhanVienId).maybeSingle(),
    quanTri ? db.from("nhan_vien").select("ung_vien_id").eq("id", nhanVienId).maybeSingle() : rong,
    quanTri ? db.from("ho_so_ca_nhan").select("dien_thoai").eq("nhan_vien_id", nhanVienId).maybeSingle() : rong,
    db.from("theo_doi_onboarding").select("id, nhan_vien_id, ho_ten, vi_tri, ngay_bat_dau, so_ngay_thu_viec, tinh_trang, ngay_hoan_tat").or(`nhan_vien_id.eq.${nhanVienId},nhan_vien_id.is.null`).order("ngay_bat_dau", { ascending: false }).limit(1000),
    quanTri ? db.from("ung_vien").select("id, ho_ten, email, dien_thoai, trang_thai, link_cv, nguon, ngay_nhan_ho_so, ngay_phong_van, ngay_nhan_viec, tin_tuyen_dung_id, tin:tin_tuyen_dung_id(vi_tri)").order("ngay_nhan_ho_so", { ascending: false }).limit(3000) : rong,
    quanTri ? db.from("offer_tuyen_dung").select("id, ung_vien_id, ten_ung_vien, vi_tri, luong_de_xuat, ngay_gui, ngay_nhan_viec, trang_thai, loai_hop_dong").order("tao_luc", { ascending: false }).limit(2000) : rong,
    quanTri ? db.from("hop_dong_lao_dong").select("id, loai, so_hop_dong, lan, tu_ngay, den_ngay, trang_thai, nhan_vien_id").eq("nhan_vien_id", nhanVienId).order("tu_ngay", { ascending: false }) : rong,
    db.from("kpi_cham_thang").select("nhom_id, thang, ty_le, ty_trong").eq("nhan_vien_id", nhanVienId).order("thang", { ascending: false }).limit(300),
    docCoChe(),
    // Lịch phỏng vấn nhập tay chưa gắn ứng viên: khớp theo họ tên.
    quanTri ? db.from("lich_phong_van").select("vong, thoi_gian, ket_qua, nhan_xet, ten_ung_vien").is("ung_vien_id", null).order("thoi_gian", { ascending: false }).limit(2000) : rong,
  ]);
  const nv = nvR.data as { id: string; ho_ten: string; email: string | null; chuc_danh: string | null; trang_thai: string; ngay_vao_lam: string | null } | null;
  if (!nv) return null;
  const ten = chuanTen(nv.ho_ten);

  // Thử việc: dòng onboarding gắn đúng nhân viên, không có thì dòng chưa gắn ai mà trùng họ tên.
  const onbDs = (onbR.data ?? []) as OnbDong[];
  const onb = onbDs.find((o) => o.nhan_vien_id === nhanVienId) ?? onbDs.find((o) => !o.nhan_vien_id && chuanTen(o.ho_ten) === ten) ?? null;

  // Tuyển dụng: ứng viên đã gắn, gợi ý ứng viên khớp.
  const daCoCotLienKet = quanTri && !lkR.error;
  const uvId = daCoCotLienKet ? ((lkR.data as { ung_vien_id: string | null } | null)?.ung_vien_id ?? null) : null;
  const dsUv = ((uvR.data ?? []) as unknown as UngVienDong[]).map((u) => ({ ...u, vi_tri: u.tin?.vi_tri ?? null }));
  const ungVien = uvId ? (dsUv.find((u) => u.id === uvId) ?? null) : null;
  const nvKhop = { hoTen: nv.ho_ten, email: nv.email, dienThoai: (hsR.data as { dien_thoai: string | null } | null)?.dien_thoai ?? null };
  const goiY0 = !ungVien && quanTri ? goiYUngVien(nvKhop, dsUv)[0] : undefined;

  const offers = (offerR.data ?? []) as OfferDong[];
  const offerId = ungVien ? offers.find((o) => o.ung_vien_id === ungVien.id) : undefined;
  const offerTen = offerId ? undefined : offers.find((o) => !o.ung_vien_id && chuanTen(o.ten_ung_vien) === ten);

  const [pvR, lichR, tepR, nvuR, dgR] = await Promise.all([
    ungVien ? db.from("danh_gia_phong_van").select("vong, ngay, ket_luan, nhan_xet").eq("ung_vien_id", ungVien.id).order("ngay", { ascending: false }) : rong,
    ungVien ? db.from("lich_phong_van").select("vong, thoi_gian, ket_qua, nhan_xet").eq("ung_vien_id", ungVien.id).order("thoi_gian", { ascending: false }) : rong,
    ungVien ? db.from("tep_dinh_kem").select("id, loai_giay, ten_tep").eq("man", "ung-vien").eq("dong_id", ungVien.id).order("tao_luc", { ascending: false }) : rong,
    onb && quanTri ? db.from("onb_nhiem_vu").select("xong").eq("onb_id", onb.id) : rong,
    onb && quanTri ? db.from("danh_gia_thu_viec").select("moc, ket_qua").eq("onb_id", onb.id).order("tao_luc", { ascending: false }).limit(1) : rong,
  ]);

  const tuLich = (l: LichDong, theoTen: boolean): PhongVanTomTat => ({ loai: "Lịch phỏng vấn", vong: l.vong, ngay: new Date(l.thoi_gian).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }), ketQua: l.ket_qua, nhanXet: l.nhan_xet, theoTen });
  const phongVan: PhongVanTomTat[] = [
    ...((pvR.data ?? []) as { vong: string; ngay: string; ket_luan: string; nhan_xet: string | null }[]).map((p) => ({ loai: "Phiếu đánh giá" as const, vong: p.vong, ngay: p.ngay, ketQua: p.ket_luan, nhanXet: p.nhan_xet, theoTen: false })),
    ...((lichR.data ?? []) as LichDong[]).map((l) => tuLich(l, false)),
    ...((lichTenR.data ?? []) as LichDong[]).filter((l) => chuanTen(l.ten_ung_vien) === ten).map((l) => tuLich(l, true)),
  ].sort((a, b) => b.ngay.localeCompare(a.ngay));

  const dg = ((dgR.data ?? []) as { moc: string; ket_qua: string }[])[0];

  // KPI: tháng này nếu đã chấm, chưa thì tháng gần nhất đã chấm.
  const cham = ((kpiR.data ?? []) as { nhom_id: string; thang: string; ty_le: number | string; ty_trong: number | string }[]).map((c) => ({ thang: c.thang.slice(0, 7), nhomId: c.nhom_id, tyLe: Number(c.ty_le), tyTrong: Number(c.ty_trong) }));
  const thangKpi = cham.some((c) => c.thang === thangNay) ? thangNay : (cham[0]?.thang ?? thangNay);
  const cc = coCheCuaNguoi(coChe, { id: nv.id, chucDanh: nv.chuc_danh });
  const diem = diemThangCuaNguoi(cham.filter((c) => c.thang === thangKpi), cc?.nhom.length ?? 0);

  const hd = (hdR.data ?? []) as NonNullable<HanhTrinh["hopDong"]>["ds"];

  return {
    quanTri,
    nhanVienId,
    tuyenDung: quanTri ? {
      daCoCotLienKet,
      ungVien,
      goiY: goiY0 ? { id: goiY0.id, ho_ten: goiY0.ho_ten, lyDo: goiY0.lyDo } : null,
      luaChon: luaChonUngVien(nvKhop, dsUv),
      tepCv: (tepR.data ?? []) as TepCv[],
      phongVan,
      offer: offerId ? { ...offerId, theoTen: false } : offerTen ? { ...offerTen, theoTen: true } : null,
    } : null,
    thuViec: {
      trangThai: nv.trang_thai,
      ngayVaoLam: nv.ngay_vao_lam,
      onb: onb ? {
        id: onb.id, batDau: onb.ngay_bat_dau, ketThuc: ngayHetThuViec(onb.ngay_bat_dau, onb.so_ngay_thu_viec), ngayThu: ngayThuViec(onb.ngay_bat_dau, homNay), soNgay: onb.so_ngay_thu_viec,
        tinhTrang: onb.tinh_trang, theoTen: onb.nhan_vien_id !== nhanVienId, tienDo: tienDoLoTrinh((nvuR.data ?? []) as { xong: boolean }[]), danhGia: dg ? `${dg.moc}: ${dg.ket_qua}` : null,
      } : null,
    },
    hopDong: quanTri ? { ds: hd, canhBao: canhBaoHopDong(hd.map((h) => ({ ...h, nhan_vien_id: nhanVienId })), nv.trang_thai === "Đã nghỉ" ? [] : [nhanVienId], homNay) } : null,
    kpi: { coChe: cc?.ten ?? null, thang: thangKpi, diem, mucHuong: diem.diem === null || cc?.cachTinh === "so_viec" ? null : mucHuongKpi(diem.diem), laThangNay: thangKpi === thangNay },
  };
}
