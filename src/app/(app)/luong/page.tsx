export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { QuanLyLuong } from "@/components/luong/QuanLyLuong";
import { PhieuLuongCuaToi, type PhieuView } from "@/components/luong/PhieuLuongCuaToi";
import { layQuyPhep, layDongLuongCuaKy, layKyLuong, layNhanVienIdTheoUser, layPhieuLuongCuaToi, layThamSoLuong, layThoaThuanLuong } from "@/lib/data";
import { coQuyenCongLuongCua, layNguoiDungDaDuyet } from "@/lib/auth";
import { duocDuyetLuong } from "@/lib/luong/nguoi-duyet";
import { dongBoKyTuHoSo } from "@/lib/luong/dong-bo-ky";
import { THAM_SO_MAC_DINH, type ThamSo } from "@/lib/luong/tinh-luong";
import { docCoChe, docChamThang } from "@/lib/kpi-data";
import { coCheCuaNguoi, diemThangCuaNguoi } from "@/lib/kpi";
import { tyLeHtKpiChoLuong } from "@/lib/kpi-phieu";
import { docPhieuCuaNhieuNguoi } from "@/lib/kpi-phieu-data";
import type { DongLuongView } from "@/components/luong/ChiTietDongLuong";

export default async function TrangLuong({ searchParams }: { searchParams: Promise<{ ky?: string }> }) {
  const nd = await layNguoiDungDaDuyet();
  // Quản trị/Kỹ thuật, hoặc nhân viên được mở quyền công lương (chị Lâm 11/12/2026: kế toán Nhài) thì xem màn quản lý lương đầy đủ.
  const quanLyLuong = await coQuyenCongLuongCua(nd);

  // Nhân viên thường: chỉ phiếu lương đã duyệt của chính mình.
  if (!quanLyLuong && nd.vaiTro === "nhan_vien") {
    const nvId = await layNhanVienIdTheoUser(nd.id);
    const ds = nvId ? await layPhieuLuongCuaToi(nvId) : [];
    const phieu: PhieuView[] = ds.map((d) => ({
      id: d.id, ten_ky: d.ky?.ten_ky ?? "", trang_thai: d.ky?.trang_thai ?? "", cong_chuan: Number(d.cong_chuan), cong_huong: Number(d.cong_huong),
      luong_chuc_danh: Number(d.luong_chuc_danh), luong_kpi: Number(d.luong_kpi), phu_cap_thuc: Number(d.phu_cap_thuc), tien_an: Number(d.tien_an), tien_ot: Number(d.tien_ot),
      hoa_hong: Number(d.hoa_hong), thuong_khac: Number(d.thuong_khac), tong_thu_nhap: Number(d.tong_thu_nhap), bh_xh: Number(d.bh_xh), bh_yt: Number(d.bh_yt), bh_tn: Number(d.bh_tn),
      thue_tncn: Number(d.thue_tncn), khau_tru_khac: Number(d.khau_tru_khac), thuc_linh: Number(d.thuc_linh),
    }));
    const nam = Number(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).slice(0, 4));
    const phep = nvId
      ? await (async () => {
          const q = await layQuyPhep(nvId, nam);
          return { nam, duoc: q.duoc + q.tonDaDung + q.tonConDung, con: q.conLai };
        })()
      : null;
    return (
      <div className="space-y-10">
        <TieuDeTrang tieuDe="Phiếu lương" phu="Phiếu lương các kỳ đã duyệt của bạn" />
        {phep && <p className="max-w-xl text-[14px] text-muc-2">Phép năm {phep.nam}: còn <strong className="text-muc">{phep.con}</strong> trên {phep.duoc} ngày.</p>}
        <PhieuLuongCuaToi ds={phieu} />
      </div>
    );
  }

  // Lương là dữ liệu nhạy cảm: chỉ Quản trị, Kỹ thuật và người được mở quyền công lương.
  if (!quanLyLuong) redirect("/dashboard");

  const { ky: kyThamSo } = await searchParams;
  const [ky, thoaThuan, thamSoDs] = await Promise.all([layKyLuong(), layThoaThuanLuong(), layThamSoLuong()]);
  const chon = ky.find((k) => k.id === kyThamSo)?.id ?? ky[0]?.id ?? "";
  const thamSo: ThamSo = { ...THAM_SO_MAC_DINH };
  for (const t of thamSoDs) thamSo[t.khoa] = t.gia_tri;
  // Hồ sơ đổi sau khi lập bảng lương (Thử việc, thỏa thuận, công chuẩn theo tháng) thì tự cập nhật dòng lương của kỳ còn sửa được, không cần bấm nút.
  if (chon) await dongBoKyTuHoSo(chon, thamSo).catch(() => undefined);
  const dongRaw = chon ? await layDongLuongCuaKy(chon) : [];
  const dong = dongRaw.map((d) => ({
    ...d,
    luong_thoa_thuan: Number(d.luong_thoa_thuan), phu_cap: Number(d.phu_cap), cong_chuan: Number(d.cong_chuan), cong_huong: Number(d.cong_huong), ngay_lam: Number(d.ngay_lam),
    gio_ot_thuong: Number(d.gio_ot_thuong), gio_ot_nghi_tuan: Number(d.gio_ot_nghi_tuan), gio_ot_le: Number(d.gio_ot_le), hoa_hong: Number(d.hoa_hong), thuong_khac: Number(d.thuong_khac), khau_tru_khac: Number(d.khau_tru_khac),
    luong_chuc_danh: Number(d.luong_chuc_danh), luong_kpi: Number(d.luong_kpi), phu_cap_thuc: Number(d.phu_cap_thuc), tien_an: Number(d.tien_an), tien_ot: Number(d.tien_ot), tong_thu_nhap: Number(d.tong_thu_nhap),
    bh_xh: Number(d.bh_xh), bh_yt: Number(d.bh_yt), bh_tn: Number(d.bh_tn), giam_tru: Number(d.giam_tru), thu_nhap_tinh_thue: Number(d.thu_nhap_tinh_thue), thue_tncn: Number(d.thue_tncn), thuc_linh: Number(d.thuc_linh), bh_cty: Number(d.bh_cty),
  })) as DongLuongView[];

  // Điểm KPI theo vị trí của đúng tháng lương (chấm ở KPI → KPI theo vị trí). Chỉ để gợi ý ở chi tiết dòng lương, không tự đổi tiền.
  const kyChon = ky.find((k) => k.id === chon);
  if (kyChon && dong.length > 0) {
    const thangKpi = `${kyChon.nam}-${String(kyChon.thang).padStart(2, "0")}`;
    const [coChe, cham] = await Promise.all([docCoChe(), docChamThang(thangKpi)]).catch(() => [[], []] as const);
    // Cơ chế theo số việc (QĐ 0112/2026): gợi ý theo Phiếu chấm KPI tháng thay cho thang điểm.
    const nvSoViec = dong.map((d) => (d as unknown as { nhan_vien_id: string }).nhan_vien_id).filter((id, i) => coCheCuaNguoi(coChe, { id, chucDanh: dong[i].chuc_danh })?.cachTinh === "so_viec");
    const phieuThang = nvSoViec.length ? (await docPhieuCuaNhieuNguoi(nvSoViec).catch(() => [])).filter((x) => x.thang === thangKpi) : [];
    for (const d of dong) {
      const cc = coCheCuaNguoi(coChe, { id: (d as unknown as { nhan_vien_id: string }).nhan_vien_id, chucDanh: d.chuc_danh });
      if (!cc) continue;
      if (cc.cachTinh === "so_viec") {
        const nvId = (d as unknown as { nhan_vien_id: string }).nhan_vien_id;
        const ph = phieuThang.find((x) => x.nhanVienId === nvId);
        const ctv = d.cong_thu_viec == null ? 0 : Number(d.cong_thu_viec);
        d.diem_kpi = {
          diem: null, daCham: 0, tong: cc.nhom.length, viTri: cc.ten, thang: thangKpi,
          phieu: {
            href: `/kpi/phieu/${thangKpi}/${nvId}`, trangThai: ph?.trangThai ?? null, tyLeHuong: ph?.tyLeHuong ?? null, kpiThucNhan: ph?.kpiThucNhan ?? null,
            tyLeHtKpi: ph?.trangThai === "da_chot" && ph.tyLeHuong != null ? tyLeHtKpiChoLuong(ph.tyLeHuong, ph.ngayThucTe, ph.ngayChuan, ctv > 0 && ctv < d.cong_huong) : null,
          },
        };
        continue;
      }
      const nhomIds = new Set(cc.nhom.map((h) => h.id));
      const r = diemThangCuaNguoi(cham.filter((x) => x.nhanVienId === (d as unknown as { nhan_vien_id: string }).nhan_vien_id && nhomIds.has(x.nhomId)), cc.nhom.length);
      d.diem_kpi = { ...r, viTri: cc.ten, thang: thangKpi };
    }
  }

  return (
    <div className="space-y-8">
      <TieuDeTrang tieuDe="Lương" phu="Kỳ lương, thỏa thuận lương và tham số tính lương" />
      <QuanLyLuong ky={ky} chon={chon} dong={dong} thamSo={thamSo} thoaThuan={thoaThuan} thamSoDs={thamSoDs} duocDuyet={duocDuyetLuong(nd.id)} />
    </div>
  );
}
