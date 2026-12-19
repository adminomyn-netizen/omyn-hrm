export const dynamic = "force-dynamic";

import Link from "next/link";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { FormDon } from "@/components/kho/DatHangNhaMay";
import { KhungQuyTrinh } from "@/components/kho/KhungQuyTrinh";
import { yeuCauQuyenSo } from "@/lib/quyen-nghiep-vu";
import { dbHr } from "@/lib/hr-db";
import { ngayVN } from "@/lib/dinh-dang";
import { ngayHomNayHCM } from "@/lib/data";
import { congBoHopLe, soNgayGiua, NGAY_CONG_BO_TOI_THIEU } from "@/lib/dat-hang-nha-may";
import { NGUON_DAT_HANG } from "@/lib/quy-trinh-nguon";
import { NHOM_DAT_HANG, congBoTheoSanPham, type DongDon, type DongMoc } from "@/lib/dat-hang-nha-may-data";

const so = (n: number) => n.toLocaleString("vi-VN");

/** Đặt hàng nhà máy → sản xuất → hàng về kho: danh sách đơn kèm lịch ETD/ETA, mốc sản xuất, tình trạng Phiếu công bố; tạo đơn mới; khung quy trình chỉ đọc. */
export default async function TrangDatHangNhaMay() {
  const { chiXem } = await yeuCauQuyenSo(NHOM_DAT_HANG);
  const db = dbHr();
  const homNay = ngayHomNayHCM();
  const [don, moc, ncc, sp, nv] = await Promise.all([
    db.from("kho_don_dat_hang").select("*").order("tao_luc", { ascending: false }).limit(300),
    db.from("kho_don_dat_hang_moc").select("don_id, ngay_thuc_te"),
    db.from("tc_nha_cung_cap").select("id, ten, quoc_gia").order("ten"),
    db.from("sp_san_pham").select("id, ma_sp, ten").order("ten"),
    db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
  ]);
  const ds = (don.data ?? []) as DongDon[];
  const congBo = await congBoTheoSanPham([...new Set(ds.map((d) => d.san_pham_id))]);
  const xong = new Map<string, number>();
  for (const m of (moc.data ?? []) as Pick<DongMoc, "don_id" | "ngay_thuc_te">[]) if (m.ngay_thuc_te) xong.set(m.don_id, (xong.get(m.don_id) ?? 0) + 1);
  const tenNcc = new Map(((ncc.data ?? []) as { id: string; ten: string }[]).map((x) => [x.id, x.ten]));
  const dsSp = ((sp.data ?? []) as { id: string; ma_sp: string; ten: string }[]).map((x) => ({ id: x.id, ten: `${x.ten} (${x.ma_sp})` }));
  const tenSp = new Map(dsSp.map((x) => [x.id, x.ten]));
  const dsNv = ((nv.data ?? []) as { id: string; ho_ten: string; ma_nhan_vien: string | null }[]).map((x) => ({ id: x.id, ten: x.ma_nhan_vien ? `${x.ho_ten} (${x.ma_nhan_vien})` : x.ho_ten }));
  const tenNv = new Map(dsNv.map((x) => [x.id, x.ten]));
  const dangChay = ds.filter((d) => d.buoc !== "Huỷ" && d.buoc !== "Đã về kho");
  const daXong = ds.filter((d) => d.buoc === "Huỷ" || d.buoc === "Đã về kho");

  const tinhCongBo = (d: DongDon) => {
    if (d.loai_don !== "Thương mại") return { nhan: "Mẫu thử R&D, miễn", kieu: "tram" as const };
    const cb = congBoHopLe(congBo.get(d.san_pham_id) ?? [], homNay);
    if (!cb) return { nhan: "Chưa có công bố hợp lệ", kieu: "loi" as const };
    if (!d.eta) return { nhan: `Còn hiệu lực đến ${ngayVN(cb.ngayHetHan)}, chưa có ETA`, kieu: "cho" as const };
    const con = soNgayGiua(d.eta, cb.ngayHetHan);
    return con > NGAY_CONG_BO_TOI_THIEU ? { nhan: `Còn ${so(con)} ngày tính đến ETA`, kieu: "tot" as const } : { nhan: `Chỉ còn ${so(con)} ngày tính đến ETA`, kieu: "loi" as const };
  };

  const bang = (ds: DongDon[]) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-[14px]">
        <thead><tr className="text-left text-[12px] font-medium text-muc-3"><th className="px-3 py-2">Mã đơn</th><th className="px-3 py-2">Nhà máy · Sản phẩm</th><th className="px-3 py-2 text-right">Số lượng</th><th className="px-3 py-2">ETD</th><th className="px-3 py-2">ETA</th><th className="px-3 py-2">Bước</th><th className="px-3 py-2">Mốc sản xuất</th><th className="px-3 py-2">Phiếu công bố</th><th className="px-3 py-2">Phụ trách</th></tr></thead>
        <tbody>
          {ds.map((d) => { const cb = tinhCongBo(d); return (
            <tr key={d.id} className="border-t border-vien align-top">
              <td className="px-3 py-2.5"><Link href={`/kho/dat-hang-nha-may/${d.id}`} className="font-medium text-nhan-dam hover:underline">{d.ma_don}</Link></td>
              <td className="px-3 py-2.5"><span className="text-muc">{tenNcc.get(d.nha_cung_cap_id) ?? "—"}</span><span className="block text-[13px] text-muc-3">{tenSp.get(d.san_pham_id) ?? "—"}</span></td>
              <td className="px-3 py-2.5 text-right tabular-nums">{so(d.so_luong)}{d.moq != null && d.so_luong < d.moq && <span className="block text-[12px] text-canh-bao">dưới MOQ {so(d.moq)}</span>}</td>
              <td className="px-3 py-2.5 tabular-nums">{ngayVN(d.etd) || "—"}</td>
              <td className="px-3 py-2.5 tabular-nums">{ngayVN(d.eta) || "—"}</td>
              <td className="px-3 py-2.5"><NhanTrangThai>{d.buoc}</NhanTrangThai></td>
              <td className="px-3 py-2.5 tabular-nums">{xong.get(d.id) ?? 0}/5</td>
              <td className="px-3 py-2.5"><NhanTrangThai kieu={cb.kieu}>{cb.nhan}</NhanTrangThai></td>
              <td className="px-3 py-2.5 text-[13px] text-muc-2">{d.nguoi_phu_trach_id ? tenNv.get(d.nguoi_phu_trach_id) ?? "—" : <span className="text-canh-bao">Chưa giao</span>}</td>
            </tr>
          ); })}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <TieuDeTrang
        tieuDe="Đặt hàng nhà máy"
        phu="Từ đơn đặt hàng gửi nhà máy, theo dõi từng mốc sản xuất, bộ chứng từ nhập khẩu, đến biên bản kiểm nhận khi hàng về kho. Điều kiện chặn kiểm ở máy chủ, có ghi căn cứ."
      >
        <Link href="/hr/so-cong-bo" className="nut-vang rounded-nho px-3.5 py-2 text-[14px] font-medium">Sổ công bố</Link>
      </TieuDeTrang>
      <div className="space-y-6">
        <MucTrang tieuDe={`Lịch hàng đi đường và tiến độ (${dangChay.length} đơn đang chạy)`} phai={<span className="text-muc-3">{NGUON_DAT_HANG.dieu6_2.ma}</span>}>
          {dangChay.length ? bang(dangChay) : <p className="text-[14px] text-muc-3">Chưa có đơn nào đang chạy.{chiXem ? "" : " Tạo đơn đầu tiên ở khung bên dưới."}</p>}
        </MucTrang>
        {!chiXem && (
          <MucTrang tieuDe="Tạo đơn đặt hàng">
            <p className="mb-4 text-[13px] text-muc-3">
              Trước khi trình duyệt cần: Phiếu công bố của sản phẩm còn hiệu lực trên {NGAY_CONG_BO_TOI_THIEU} ngày tính đến ETA, và Phòng TC–KT đã xác nhận dòng tiền ({NGUON_DAT_HANG.dieu10_2.ma}). Đơn mới bắt đầu ở bước Lập kế hoạch, tự có 5 mốc sản xuất ({NGUON_DAT_HANG.dieu11_2a.ma}).
            </p>
            {(ncc.data ?? []).length && dsSp.length ? (
              <FormDon ncc={((ncc.data ?? []) as { id: string; ten: string }[]).map((x) => ({ id: x.id, ten: x.ten }))} sp={dsSp} nv={dsNv} />
            ) : (
              <p className="text-[14px] text-muc-2">Cần có nhà cung cấp và sản phẩm trước: <Link href="/hr/nha-cung-cap" className="underline">Nhà cung cấp</Link> · <Link href="/hr/san-pham" className="underline">Danh mục sản phẩm</Link>.</p>
            )}
          </MucTrang>
        )}
        {daXong.length > 0 && <MucTrang tieuDe={`Đã về kho hoặc đã huỷ (${daXong.length})`}>{bang(daXong)}</MucTrang>}
        <KhungQuyTrinh />
      </div>
    </>
  );
}
