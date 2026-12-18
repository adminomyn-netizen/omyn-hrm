import "server-only";
import { notFound, redirect } from "next/navigation";
import { thangNhapHopLe } from "@/lib/kpi";
import { homNayHcm } from "@/lib/kpi-data";
import { tinhPhieu } from "@/lib/kpi-phieu";
import { docLuongThang, docPhieu, docTenNhom, quyenPhieu } from "@/lib/kpi-phieu-data";
import type { DongPhieuForm } from "@/components/kpi/PhieuKpiThang";

export type CheDoPhieu = "nv" | "cham" | "xem";

/** Dữ liệu một Phiếu chấm KPI tháng cho trang xem/sửa và trang in. Kiểm quyền xem ở máy chủ: chính người đó, người chấm được, hoặc Quản trị/Kỹ thuật. */
export async function taiPhieuXem(thang: string, nhanVienId: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(thang) || !/^[0-9a-f-]{36}$/i.test(nhanVienId)) notFound();
  const q = await quyenPhieu(nhanVienId);
  if (!q.laChinhMinh && !q.chamDuoc && !q.nen.toi.xemToanCongTy) redirect("/kpi/phieu");
  if (!q.nguoi) notFound();
  const [phieu, luongThang] = await Promise.all([docPhieu(nhanVienId, thang), docLuongThang(nhanVienId, thang)]);
  const coChe = q.coChe;
  const suaDuoc = thangNhapHopLe(thang, homNayHcm());

  // Dòng phiếu: theo chỉ tiêu đang dùng của cơ chế; phiếu đã chốt thì giữ đúng các dòng đã chốt (kể cả chỉ tiêu nay đã thôi dùng).
  const nhomDangDung = coChe?.cachTinh === "so_viec" ? coChe.nhom : [];
  const ten = await docTenNhom([...new Set([...(phieu?.dong ?? []).map((d) => d.nhomId)])]);
  const dungDongPhieu = phieu?.trangThai === "da_chot" || !suaDuoc;
  const goc = dungDongPhieu && phieu
    ? [...phieu.dong].sort((a, b) => (ten.get(a.nhomId)?.stt ?? 0) - (ten.get(b.nhomId)?.stt ?? 0)).map((d) => ({ id: d.nhomId, ten: ten.get(d.nhomId)?.ten ?? "Chỉ tiêu đã xoá", noiDung: ten.get(d.nhomId)?.noiDung ?? "", tyTrong: d.tyTrong }))
    : nhomDangDung.map((h) => ({ id: h.id, ten: h.ten, noiDung: h.noiDung, tyTrong: phieu?.dong.find((d) => d.nhomId === h.id)?.tyTrong ?? h.tyTrong }));
  const dong: DongPhieuForm[] = goc.map((h) => {
    const d = phieu?.dong.find((x) => x.nhomId === h.id);
    return {
      nhomId: h.id, ten: h.ten, tieuChi: h.noiDung, tyTrong: h.tyTrong,
      tuPhaiLam: d?.tuPhaiLam ?? null, tuDat: d?.tuDat ?? null, tuKhongPhatSinh: d?.tuKhongPhatSinh ?? false, minhChung: d?.minhChung ?? "",
      phaiLam: d?.phaiLam ?? null, dat: d?.dat ?? null, khongPhatSinh: d?.khongPhatSinh ?? false,
    };
  });

  const trangThai = phieu?.trangThai ?? null;
  const cheDo: CheDoPhieu =
    suaDuoc && q.laChinhMinh && (!phieu || trangThai === "nhap" || trangThai === "da_nop") ? "nv"
    : suaDuoc && q.chamDuoc && (trangThai === "da_nop" || trangThai === "da_cham") ? "cham"
    : "xem";

  // Đã chốt: dùng số đã chụp trên phiếu. Chưa chốt: lương của tháng (dòng lương hoặc thỏa thuận hiện tại).
  const luong = trangThai === "da_chot" ? phieu!.luongThoaThuan : (phieu?.luongThoaThuan ?? luongThang.luong);
  const quyPt = trangThai === "da_chot" && phieu!.quyKpiPt != null ? phieu!.quyKpiPt : (coChe?.quyKpiPt ?? 5);
  const nguong = coChe?.nguongHuongPt ?? 50;
  const ngayThucTe = phieu?.ngayThucTe ?? luongThang.goiYNgay?.thucTe ?? null;
  const ngayChuan = phieu?.ngayChuan ?? luongThang.goiYNgay?.chuan ?? null;
  const dungSoChinh = trangThai === "da_cham" || trangThai === "da_chot" || cheDo === "cham";
  const ketQua = tinhPhieu(dong.map((d) => dungSoChinh
    ? { tyTrong: d.tyTrong, phaiLam: d.phaiLam ?? (cheDo === "cham" ? d.tuPhaiLam : null), dat: d.dat ?? (cheDo === "cham" ? d.tuDat : null), khongPhatSinh: d.khongPhatSinh }
    : { tyTrong: d.tyTrong, phaiLam: d.tuPhaiLam, dat: d.tuDat, khongPhatSinh: d.tuKhongPhatSinh }), { luong, quyPt, nguong, thucTe: ngayThucTe, chuan: ngayChuan });
  const lechKpiNen = q.xemTien && luongThang.tyLeKpiNen != null && coChe?.cachTinh === "so_viec" && luongThang.tyLeKpiNen !== quyPt ? luongThang.tyLeKpiNen : null;

  return {
    q, coChe, phieu, dong, cheDo, suaDuoc, trangThai, luong, quyPt, nguong, ngayThucTe, ngayChuan, ketQua, lechKpiNen, dungSoChinh,
    goiYNgayTuLuong: !phieu?.ngayChuan && !!luongThang.goiYNgay,
    trangThaiKyLuong: luongThang.trangThaiKy,
  };
}
