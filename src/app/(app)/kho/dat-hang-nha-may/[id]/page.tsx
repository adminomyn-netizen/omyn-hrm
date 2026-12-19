export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { ChuyenBuoc, DongMoc, FormChungTu, FormDon, NutBienBan, NutGoChungTu, ThemBienBan } from "@/components/kho/DatHangNhaMay";
import { yeuCauQuyenSo } from "@/lib/quyen-nghiep-vu";
import { dbHr } from "@/lib/hr-db";
import { ngayVN } from "@/lib/dinh-dang";
import { ngayHomNayHCM } from "@/lib/data";
import { BUOC_DON, HUY, NGUON_BUOC, congBoHopLe, kiemTraChuyenBuoc, soNgayGiua, tinhChungTu, NGAY_CONG_BO_TOI_THIEU } from "@/lib/dat-hang-nha-may";
import { NGUON_DAT_HANG as N } from "@/lib/quy-trinh-nguon";
import { NHOM_DAT_HANG, congBoTheoSanPham, docDon, sangDon, type DongBienBan, type DongChungTu, type DongMoc as DongMocDb } from "@/lib/dat-hang-nha-may-data";
import { laUuid } from "@/lib/nhat-ky";

const so = (n: number) => n.toLocaleString("vi-VN");
const Dong = ({ nhan, children }: { nhan: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-b border-vien py-2 text-[14px] last:border-0"><dt className="text-muc-3">{nhan}</dt><dd className="text-right text-muc">{children}</dd></div>
);

export default async function TrangDonDatHang({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!laUuid(id)) notFound();
  const { chiXem } = await yeuCauQuyenSo(NHOM_DAT_HANG);
  const don = await docDon(id);
  if (!don) notFound();
  const db = dbHr();
  const homNay = ngayHomNayHCM();
  const [moc, ct, bb, ncc, sp, nv, cbMap, lsu] = await Promise.all([
    db.from("kho_don_dat_hang_moc").select("*").eq("don_id", id).order("thu_tu"),
    db.from("tc_chung_tu_xnk").select("id, so_chung_tu, loai, ngay, link_file, trang_thai, don_dat_hang_id").eq("don_dat_hang_id", id).order("tao_luc"),
    db.from("kho_bien_ban_kiem_nhan").select("*").eq("don_id", id).order("tao_luc"),
    db.from("tc_nha_cung_cap").select("id, ten").order("ten"),
    db.from("sp_san_pham").select("id, ma_sp, ten").order("ten"),
    db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
    congBoTheoSanPham([don.san_pham_id]),
    db.from("nhat_ky").select("thoi_diem, hanh_dong, bang, sau").eq("ban_ghi", id).order("thoi_diem", { ascending: false }).limit(20),
  ]);
  const dsMoc = (moc.data ?? []) as DongMocDb[];
  const dsCt = (ct.data ?? []) as DongChungTu[];
  const dsBb = (bb.data ?? []) as DongBienBan[];
  const dsNcc = (ncc.data ?? []) as { id: string; ten: string }[];
  const dsSp = ((sp.data ?? []) as { id: string; ma_sp: string; ten: string }[]).map((x) => ({ id: x.id, ten: `${x.ten} (${x.ma_sp})` }));
  const dsNv = ((nv.data ?? []) as { id: string; ho_ten: string; ma_nhan_vien: string | null }[]).map((x) => ({ id: x.id, ten: x.ma_nhan_vien ? `${x.ho_ten} (${x.ma_nhan_vien})` : x.ho_ten }));
  const tenNv = new Map(dsNv.map((x) => [x.id, x.ten]));
  const congBo = cbMap.get(don.san_pham_id) ?? [];
  const cb = congBoHopLe(congBo, homNay);
  const mauThu = don.loai_don !== "Thương mại";
  const ketThuc = don.buoc === HUY || don.buoc === "Đã về kho";
  const coXacNhan = dsBb.some((b) => b.trang_thai === "Đã xác nhận");
  const viTri = (BUOC_DON as readonly string[]).indexOf(don.buoc);
  const buocKe = viTri >= 0 && viTri < BUOC_DON.length - 2 ? BUOC_DON[viTri + 1] : null;
  const chanBuocKe = buocKe ? kiemTraChuyenBuoc({ don: sangDon(don), den: buocKe, congBo, homNay, coBienBanDaXacNhan: coXacNhan }) : [];
  const cacBuoc = ketThuc ? [] : [...BUOC_DON.filter((b) => b !== don.buoc && b !== "Đã về kho"), HUY];
  const chungTu = tinhChungTu(dsCt.map((c) => c.loai));
  const thamChieu = { nhapKhau: don.nhap_khau, soDat: don.so_luong };

  return (
    <>
      <TieuDeTrang
        tieuDe={`Đơn ${don.ma_don}`}
        phu={<><Link href="/kho/dat-hang-nha-may" className="text-nhan-dam hover:underline">← Đặt hàng nhà máy</Link><span className="mx-2 text-vien-dam">·</span>{dsNcc.find((x) => x.id === don.nha_cung_cap_id)?.ten ?? "—"} · {dsSp.find((x) => x.id === don.san_pham_id)?.ten ?? "—"}</>}
      >
        <NhanTrangThai>{don.buoc}</NhanTrangThai>
      </TieuDeTrang>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <MucTrang tieuDe="Bước của đơn" phai={<span className="text-muc-3">{N.dieu10_2.ma} · {N.dieu10_3.ma}</span>}>
            <ol className="mb-4 flex flex-wrap gap-1.5 text-[12px]">
              {BUOC_DON.map((b, i) => (
                <li key={b} className={`rounded-nho border px-2 py-1 ${b === don.buoc ? "border-nhan bg-nhan-nhat font-medium text-nhan-dam" : i < viTri ? "border-vien text-muc-2" : "border-vien text-muc-3"}`}>{i + 1}. {b}<span className="block text-[11px] font-normal text-muc-3">{NGUON_BUOC[b]}</span></li>
              ))}
            </ol>
            {ketThuc ? (
              <p className="text-[14px] text-muc-2">{don.buoc === HUY ? "Đơn đã huỷ." : "Hàng đã về kho theo Biên bản kiểm nhận đã xác nhận."}</p>
            ) : (
              <div className="space-y-4">
                {buocKe && (
                  <div className="rounded-nho border border-vien px-4 py-3 text-[14px]">
                    <p className="font-medium text-muc">Điều kiện để sang bước {buocKe}</p>
                    {chanBuocKe.length ? (
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-loi">{chanBuocKe.map((l, i) => <li key={i}>{l.loi}{l.nguon && <span className="text-muc-3"> ({l.nguon})</span>}</li>)}</ul>
                    ) : (
                      <p className="mt-1 text-muc-2">Đủ điều kiện.</p>
                    )}
                  </div>
                )}
                {buocKe === null && don.buoc === "Mở tờ khai, thông quan" && <p className="text-[14px] text-muc-2">Bước tiếp theo là Đã về kho: đơn tự chuyển khi xác nhận Biên bản kiểm nhận ở khung bên dưới.</p>}
                {!chiXem && <ChuyenBuoc donId={don.id} cacBuoc={cacBuoc} />}
              </div>
            )}
          </MucTrang>

          <MucTrang tieuDe={`Tiến độ sản xuất tại nhà máy (${dsMoc.filter((m) => m.ngay_thuc_te).length}/5 mốc)`} phai={<span className="text-muc-3">{N.dieu11_2a.ma}</span>}>
            {dsMoc.length ? (
              <ol className="ml-1.5">{dsMoc.map((m, i) => <DongMoc key={m.id} m={m} so={i + 1} chiXem={chiXem || don.buoc === HUY} />)}</ol>
            ) : <p className="text-[14px] text-muc-3">Đơn chưa có mốc.</p>}
            <p className="mt-4 text-[13px] text-muc-3">Ghi ngày thực tế cho mốc Đặt cọc là đã đặt cọc sản xuất: hàng thương mại phải có Phiếu công bố còn hiệu lực ({N.dieu10_3.ma}).</p>
          </MucTrang>

          <MucTrang tieuDe={`Bộ chứng từ nhập khẩu (${chungTu.ds.filter((c) => c.co).length}/5)`} phai={<span className="text-muc-3">{N.dieu11_2b.ma}</span>}>
            <ul className="mb-4 grid gap-2 sm:grid-cols-2">
              {chungTu.ds.map((c) => (
                <li key={c.loai} className="flex items-center justify-between gap-3 rounded-nho border border-vien px-3 py-2 text-[14px]">
                  <span className="text-muc">{c.nhan}</span><NhanTrangThai kieu={c.co ? "tot" : "cho"}>{c.co ? "Đã có" : "Chưa có"}</NhanTrangThai>
                </li>
              ))}
            </ul>
            {dsCt.length > 0 && (
              <ul className="mb-4 divide-y divide-vien border-y border-vien text-[14px]">
                {dsCt.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><span className="font-medium text-muc">{c.loai}</span> · {c.so_chung_tu}{c.ngay ? ` · ${ngayVN(c.ngay)}` : ""} · <span className="text-muc-3">{c.trang_thai}</span>{c.link_file && <> · <a href={c.link_file} target="_blank" rel="noopener noreferrer" className="text-nhan-dam underline">Mở file</a></>}</span>
                    {!chiXem && <NutGoChungTu id={c.id} />}
                  </li>
                ))}
              </ul>
            )}
            {chungTu.thieu.length > 0 && !mauThu && don.nhap_khau && <p className="mb-3 text-[13px] text-canh-bao">Còn thiếu: {chungTu.thieu.join(", ")}. (Nhắc việc, không chặn chuyển bước.)</p>}
            {!chiXem && !ketThuc && <FormChungTu donId={don.id} />}
            <p className="mt-3 text-[13px] text-muc-3">Chứng từ lưu chung ở sổ <Link href="/hr/chung-tu-xuat-nhap-khau" className="underline">Chứng từ xuất nhập khẩu</Link>.</p>
          </MucTrang>

          <MucTrang tieuDe="Biên bản kiểm nhận khi hàng về kho" phai={<span className="text-muc-3">{N.tckt4_2.ma} · {N.dieu11_3.ma}</span>}>
            <p className="mb-4 text-[13px] text-muc-3">
              Mỗi số lô một biên bản. Xác nhận cần: {don.nhap_khau ? "link video quay liên tục quá trình kiểm niêm phong và mở kiện, " : ""}số lô, ngày sản xuất, hạn dùng, số COA ({N.qt0606_b1.ma}){mauThu ? "" : `, và sản phẩm đã có số tiếp nhận Phiếu công bố (${N.qt0101_b9.ma})`}. Xác nhận xong {mauThu ? "biên bản được khoá (mẫu thử R&D không ghi vào Sổ lô hàng)" : "lô được ghi vào Sổ lô hàng"}; biên bản đã xác nhận không sửa, không xoá.
            </p>
            {dsBb.length > 0 && (
              <ul className="mb-4 space-y-3">
                {dsBb.map((b) => (
                  <li key={b.id} className="rounded-nho border border-vien px-4 py-3 text-[14px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-muc">Lô {b.so_lo || "chưa ghi"} · {ngayVN(b.ngay)}</p>
                      <NhanTrangThai kieu={b.trang_thai === "Đã xác nhận" ? "tot" : "cho"}>{b.trang_thai}</NhanTrangThai>
                    </div>
                    <dl className="mt-2 grid gap-x-6 sm:grid-cols-2">
                      <Dong nhan="Theo chứng từ">{so(b.so_theo_chung_tu)}</Dong>
                      <Dong nhan="Thực nhận">{so(b.thuc_nhan)}</Dong>
                      <Dong nhan="Chênh lệch"><span className={b.chenh_lech ? "font-medium text-loi" : ""}>{b.chenh_lech > 0 ? "+" : ""}{so(b.chenh_lech)}</span></Dong>
                      <Dong nhan="Số COA">{b.so_coa || "—"}</Dong>
                      <Dong nhan="NSX">{ngayVN(b.ngay_san_xuat) || "—"}</Dong>
                      <Dong nhan="HSD">{ngayVN(b.han_dung) || "—"}</Dong>
                      <Dong nhan="Người kiểm">{b.nguoi_kiem_id ? tenNv.get(b.nguoi_kiem_id) ?? "—" : "—"}</Dong>
                      <Dong nhan="Video mở kiện">{b.link_video ? <a href={b.link_video} target="_blank" rel="noopener noreferrer" className="text-nhan-dam underline">Mở video</a> : <span className={don.nhap_khau ? "text-loi" : "text-muc-3"}>Chưa có</span>}</Dong>
                    </dl>
                    {b.bao_bi && <p className="mt-2 text-[13px] text-muc-2">Bao bì: {b.bao_bi}</p>}
                    {b.ghi_chu && <p className="mt-1 text-[13px] text-muc-2">{b.ghi_chu}</p>}
                    {b.lo_hang_id && <p className="mt-1 text-[13px] text-muc-3">Đã ghi vào <Link href="/hr/lo-hang-han-dung" className="underline">Sổ lô hàng</Link>.</p>}
                    {!chiXem && b.trang_thai === "Nháp" && (
                      <NutBienBan id={b.id} donId={don.id} nv={dsNv} {...thamChieu} gt={{ ...b }} />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!chiXem && don.buoc !== HUY && <ThemBienBan donId={don.id} nv={dsNv} {...thamChieu} />}
          </MucTrang>
        </div>

        <div className="min-w-0 space-y-6">
          <MucTrang tieuDe="Phiếu công bố của sản phẩm" phai={<Link href="/hr/so-cong-bo" className="text-nhan-dam hover:underline">Sổ công bố</Link>}>
            {mauThu ? (
              <p className="text-[14px] text-muc-2">Mẫu thử R&D phi mậu dịch: được miễn điều kiện Phiếu công bố ({N.dieu10_3.ma}).</p>
            ) : cb ? (
              <dl>
                <Dong nhan="Số tiếp nhận">{cb.soCongBo}</Dong>
                <Dong nhan="Hết hạn">{ngayVN(cb.ngayHetHan)}</Dong>
                <Dong nhan="Còn đến ETA">{don.eta ? <span className={soNgayGiua(don.eta, cb.ngayHetHan) > NGAY_CONG_BO_TOI_THIEU ? "" : "font-medium text-loi"}>{so(soNgayGiua(don.eta, cb.ngayHetHan))} ngày</span> : "chưa có ETA"}</Dong>
              </dl>
            ) : (
              <p className="text-[14px] text-loi">Chưa có Phiếu công bố hợp lệ (cần số tiếp nhận, ngày hết hạn, trạng thái Còn hiệu lực). Đơn thương mại không trình duyệt, đặt cọc, mở tờ khai hay nhập kho được.</p>
            )}
          </MucTrang>

          <MucTrang tieuDe="Thông tin đơn">
            {chiXem || ketThuc ? (
              <dl>
                <Dong nhan="Loại đơn">{don.loai_don}</Dong>
                <Dong nhan="Hàng nhập khẩu">{don.nhap_khau ? "Có" : "Không"}</Dong>
                <Dong nhan="Số lượng">{so(don.so_luong)}</Dong>
                <Dong nhan="MOQ">{don.moq != null ? so(don.moq) : "—"}</Dong>
                <Dong nhan="ETD">{ngayVN(don.etd) || "—"}</Dong>
                <Dong nhan="ETA">{ngayVN(don.eta) || "—"}</Dong>
                <Dong nhan="Phụ trách">{don.nguoi_phu_trach_id ? tenNv.get(don.nguoi_phu_trach_id) ?? "—" : "Chưa giao"}</Dong>
                <Dong nhan="TC–KT xác nhận dòng tiền">{don.da_xac_nhan_dong_tien ? "Đã xác nhận" : "Chưa"}</Dong>
                {don.ghi_chu && <p className="pt-2 text-[13px] text-muc-2">{don.ghi_chu}</p>}
              </dl>
            ) : (
              <>
                {don.moq != null && don.so_luong < don.moq && <p className="mb-3 text-[13px] text-canh-bao">Số lượng đặt dưới MOQ đã ghi ({N.dieu10_1.ma}).</p>}
                <FormDon gt={don} ncc={dsNcc} sp={dsSp} nv={dsNv} khoa={don.buoc !== "Lập kế hoạch"} />
              </>
            )}
          </MucTrang>

          <MucTrang tieuDe="Lịch sử thao tác">
            {(lsu.data ?? []).length ? (
              <ul className="space-y-2 text-[13px]">
                {((lsu.data ?? []) as { thoi_diem: string; hanh_dong: string; bang: string; sau: { nguoi?: string; buoc?: string } | null }[]).map((l, i) => (
                  <li key={i} className="text-muc-2">
                    <span className="tabular-nums text-muc-3">{new Date(l.thoi_diem).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}</span> · {l.sau?.nguoi ?? "—"} · {l.hanh_dong === "CHUYEN_BUOC" ? `chuyển sang ${l.sau?.buoc ?? ""}` : l.hanh_dong === "THEM" ? "tạo đơn" : "sửa đơn"}
                  </li>
                ))}
              </ul>
            ) : <p className="text-[13px] text-muc-3">Chưa có.</p>}
          </MucTrang>
        </div>
      </div>
    </>
  );
}
