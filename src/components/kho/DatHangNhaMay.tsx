"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { Gat } from "@/components/ui/Gat";
import { NgayChon } from "@/components/ui/NgayChon";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_CHU_NGUY, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";
import { chuyenBuocDon, goChungTu, luuBienBan, luuDonDatHang, luuMoc, themChungTu, xacNhanBienBan, xoaBienBanNhap, type KetQua } from "@/app/(app)/kho/dat-hang-nha-may/actions";
import { CHUNG_TU_NHAP_KHAU, LOAI_DON } from "@/lib/dat-hang-nha-may";

type Lc = { id: string; ten: string };
const lc = (ds: Lc[]) => ds.map((x) => ({ gia_tri: x.id, nhan: x.ten }));

/** Gửi một thao tác, hiện lỗi (nhiều dòng, kèm mã nguồn) hoặc tải lại dữ liệu khi xong. */
function useGui() {
  const router = useRouter();
  const [loi, setLoi] = useState<string | undefined>();
  const [xong, setXong] = useState(false);
  const [dang, bat] = useTransition();
  const gui = (f: () => Promise<KetQua>, sau?: (kq: KetQua) => void) => bat(async () => {
    setLoi(undefined); setXong(false);
    const kq = await f();
    if (kq.loi) return setLoi(kq.loi);
    setXong(true); sau?.(kq); router.refresh();
  });
  return { loi, xong, dang, gui };
}
const Loi = ({ loi }: { loi?: string }) => (loi ? <p role="alert" className="whitespace-pre-line text-[14px] text-loi">{loi}</p> : null);

export type GiaTriDon = { id?: string; ma_don?: string; nha_cung_cap_id?: string; san_pham_id?: string; loai_don?: string; nhap_khau?: boolean; so_luong?: number; moq?: number | null; etd?: string | null; eta?: string | null; nguoi_phu_trach_id?: string | null; da_xac_nhan_dong_tien?: boolean; ghi_chu?: string | null };

/** Biểu mẫu tạo/sửa đơn đặt hàng nhà máy. Sau bước Lập kế hoạch thì khoá sản phẩm, loại đơn, hàng nhập khẩu (máy chủ cũng chặn). */
export function FormDon({ gt = {}, ncc, sp, nv, khoa = false }: { gt?: GiaTriDon; ncc: Lc[]; sp: Lc[]; nv: Lc[]; khoa?: boolean }) {
  const router = useRouter();
  const { loi, xong, dang, gui } = useGui();
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => luuDonDatHang(fd), (kq) => { if (!gt.id && kq.id) router.push(`/kho/dat-hang-nha-may/${kq.id}`); }); }}
      className="grid gap-4 sm:grid-cols-2"
    >
      {gt.id && <input type="hidden" name="id" value={gt.id} />}
      <div><label className={NHAN_O} htmlFor="ma_don">Mã đơn</label><input id="ma_don" name="ma_don" required defaultValue={gt.ma_don ?? ""} className={O_NHAP} placeholder="PO-HUSKIN-2027-01" /></div>
      <div><span className={NHAN_O}>Nhà máy (nhà cung cấp)</span><Chon ten="nha_cung_cap_id" batBuoc luaChon={lc(ncc)} giaTriMacDinh={gt.nha_cung_cap_id ?? ""} ariaLabel="Nhà máy" /></div>
      <div><span className={NHAN_O}>Sản phẩm</span>{khoa ? <><input type="hidden" name="san_pham_id" value={gt.san_pham_id} /><p className="py-2.5 text-[15px] text-muc">{sp.find((x) => x.id === gt.san_pham_id)?.ten ?? "—"}</p></> : <Chon ten="san_pham_id" batBuoc luaChon={lc(sp)} giaTriMacDinh={gt.san_pham_id ?? ""} ariaLabel="Sản phẩm" />}</div>
      <div><span className={NHAN_O}>Loại đơn</span>{khoa ? <><input type="hidden" name="loai_don" value={gt.loai_don} /><p className="py-2.5 text-[15px] text-muc">{gt.loai_don}</p></> : <Chon ten="loai_don" luaChon={LOAI_DON.map((x) => ({ gia_tri: x, nhan: x }))} giaTriMacDinh={gt.loai_don ?? LOAI_DON[0]} ariaLabel="Loại đơn" />}</div>
      <div><label className={NHAN_O} htmlFor="so_luong">Số lượng đặt</label><input id="so_luong" name="so_luong" inputMode="numeric" required defaultValue={gt.so_luong ?? ""} className={O_NHAP} /></div>
      <div><label className={NHAN_O} htmlFor="moq">MOQ của nhà máy (để trống nếu chưa có)</label><input id="moq" name="moq" inputMode="numeric" defaultValue={gt.moq ?? ""} className={O_NHAP} /></div>
      <div><span className={NHAN_O}>ETD (dự kiến xuất hàng)</span><NgayChon ten="etd" giaTriMacDinh={gt.etd ?? ""} ariaLabel="ETD" /></div>
      <div><span className={NHAN_O}>ETA (dự kiến cập cảng)</span><NgayChon ten="eta" giaTriMacDinh={gt.eta ?? ""} ariaLabel="ETA" /></div>
      <div><span className={NHAN_O}>Người phụ trách</span><Chon ten="nguoi_phu_trach_id" luaChon={lc(nv)} giaTriMacDinh={gt.nguoi_phu_trach_id ?? ""} trong="Chưa giao" ariaLabel="Người phụ trách" /></div>
      <div className="flex flex-col justify-end gap-3 pb-1">
        {khoa ? <input type="hidden" name="nhap_khau" value={gt.nhap_khau ? "1" : "0"} /> : <Gat ten="nhap_khau" nhan="Hàng nhập khẩu (bắt buộc video mở kiện khi nhập kho)" giaTriMacDinh={gt.nhap_khau ?? true} />}
        <Gat ten="da_xac_nhan_dong_tien" nhan="Phòng TC–KT đã xác nhận cân đối được dòng tiền" giaTriMacDinh={gt.da_xac_nhan_dong_tien ?? false} />
      </div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="ghi_chu_don">Ghi chú</label><textarea id="ghi_chu_don" name="ghi_chu" defaultValue={gt.ghi_chu ?? ""} className={O_NHIEU_DONG} /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : gt.id ? "Lưu thay đổi" : "Tạo đơn"}</button>
        {xong && <span role="status" className="text-[14px] text-muc-2">Đã lưu.</span>}
      </div>
      <div className="sm:col-span-2"><Loi loi={loi} /></div>
    </form>
  );
}

/** Chọn bước kế tiếp; máy chủ kiểm cổng rồi mới chuyển. */
export function ChuyenBuoc({ donId, cacBuoc }: { donId: string; cacBuoc: string[] }) {
  const [den, setDen] = useState(cacBuoc[0] ?? "");
  const { loi, dang, gui } = useGui();
  if (!cacBuoc.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1"><span className={NHAN_O}>Chuyển sang bước</span><Chon luaChon={cacBuoc.map((b) => ({ gia_tri: b, nhan: b }))} giaTri={den} onDoi={setDen} ariaLabel="Chuyển sang bước" /></div>
        <button type="button" disabled={dang || !den} className={NUT_CHINH} onClick={() => gui(() => chuyenBuocDon(donId, den))}>{dang ? "Đang kiểm" : "Chuyển bước"}</button>
      </div>
      <Loi loi={loi} />
    </div>
  );
}

export type DongMocUi = { id: string; moc: string; ngay_ke_hoach: string | null; ngay_thuc_te: string | null; ghi_chu: string | null };

/** Một mốc sản xuất: ngày kế hoạch, ngày thực tế, ghi chú. */
export function DongMoc({ m, so, chiXem }: { m: DongMocUi; so: number; chiXem: boolean }) {
  const [sua, setSua] = useState(false);
  const { loi, dang, gui } = useGui();
  const tre = !!m.ngay_ke_hoach && (m.ngay_thuc_te ? m.ngay_thuc_te > m.ngay_ke_hoach : false);
  return (
    <li className="relative border-l-2 border-vien pb-5 pl-5 last:pb-0">
      <span aria-hidden className={`absolute -left-[7px] top-1 h-3 w-3 rounded-nho ${m.ngay_thuc_te ? "bg-nhan" : "border-2 border-vien-dam bg-giay-sang"}`} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[14px] font-medium text-muc">{so}. {m.moc}</p>
        {!chiXem && !sua && <button type="button" className={NUT_CHU} onClick={() => setSua(true)}>Sửa</button>}
      </div>
      {!sua ? (
        <p className="mt-1 text-[13px] text-muc-2">
          Kế hoạch {m.ngay_ke_hoach ? m.ngay_ke_hoach.split("-").reverse().join("/") : "chưa ghi"} · Thực tế {m.ngay_thuc_te ? m.ngay_thuc_te.split("-").reverse().join("/") : "chưa xong"}
          {tre && <span className="text-canh-bao"> · trễ so với kế hoạch</span>}
          {m.ghi_chu && <span className="block text-muc-3">{m.ghi_chu}</span>}
        </p>
      ) : (
        <form className="mt-2 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => luuMoc(fd), () => setSua(false)); }}>
          <input type="hidden" name="id" value={m.id} />
          <div><span className={NHAN_O}>Ngày kế hoạch</span><NgayChon ten="ngay_ke_hoach" giaTriMacDinh={m.ngay_ke_hoach ?? ""} ariaLabel="Ngày kế hoạch" /></div>
          <div><span className={NHAN_O}>Ngày thực tế</span><NgayChon ten="ngay_thuc_te" giaTriMacDinh={m.ngay_thuc_te ?? ""} ariaLabel="Ngày thực tế" /></div>
          <div><label className={NHAN_O} htmlFor={`gc-${m.id}`}>Ghi chú</label><input id={`gc-${m.id}`} name="ghi_chu" defaultValue={m.ghi_chu ?? ""} className={O_NHAP} /></div>
          <div className="flex flex-wrap gap-3 sm:col-span-3">
            <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu mốc"}</button>
            <button type="button" className={NUT_PHU} onClick={() => setSua(false)}>Thôi</button>
          </div>
          <div className="sm:col-span-3"><Loi loi={loi} /></div>
        </form>
      )}
    </li>
  );
}

/** Thêm một chứng từ nhập khẩu (ghi vào sổ Chứng từ xuất nhập khẩu, gắn với đơn). */
export function FormChungTu({ donId }: { donId: string }) {
  const [mo, setMo] = useState(false);
  const { loi, dang, gui } = useGui();
  if (!mo) return <button type="button" className={NUT_PHU} onClick={() => setMo(true)}>Thêm chứng từ</button>;
  const loai = [...CHUNG_TU_NHAP_KHAU.map((c) => ({ gia_tri: c.loai, nhan: c.loai === c.nhan ? c.nhan : `${c.nhan} (${c.loai})` })), { gia_tri: "Tờ khai", nhan: "Tờ khai" }, { gia_tri: "Khác", nhan: "Khác" }];
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => themChungTu(fd), () => setMo(false)); }}>
      <input type="hidden" name="don_id" value={donId} />
      <div><span className={NHAN_O}>Loại chứng từ</span><Chon ten="loai" batBuoc luaChon={loai} ariaLabel="Loại chứng từ" /></div>
      <div><label className={NHAN_O} htmlFor="so_ct">Số chứng từ</label><input id="so_ct" name="so_chung_tu" required className={O_NHAP} /></div>
      <div><span className={NHAN_O}>Ngày</span><NgayChon ten="ngay" ariaLabel="Ngày chứng từ" /></div>
      <div><label className={NHAN_O} htmlFor="link_ct">Link file (Google Drive)</label><input id="link_ct" name="link_file" className={O_NHAP} placeholder="https://drive.google.com/…" /></div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu chứng từ"}</button>
        <button type="button" className={NUT_PHU} onClick={() => setMo(false)}>Thôi</button>
      </div>
      <div className="sm:col-span-2"><Loi loi={loi} /></div>
    </form>
  );
}

export function NutGoChungTu({ id }: { id: string }) {
  const { loi, dang, gui } = useGui();
  return <span><button type="button" disabled={dang} className={NUT_CHU_NGUY} onClick={() => { if (confirm("Gỡ chứng từ này khỏi đơn? Chứng từ vẫn còn trong sổ Chứng từ xuất nhập khẩu.")) gui(() => goChungTu(id)); }}>Gỡ khỏi đơn</button><Loi loi={loi} /></span>;
}

export type GiaTriBienBan = { id?: string; ngay?: string; so_theo_chung_tu?: number; thuc_nhan?: number; so_lo?: string | null; ngay_san_xuat?: string | null; han_dung?: string | null; so_coa?: string | null; bao_bi?: string | null; link_video?: string | null; nguoi_kiem_id?: string | null; ghi_chu?: string | null };

/** Biên bản kiểm nhận (BM07): số theo chứng từ và thực nhận, số lô, NSX, HSD, COA, bao bì, link video mở kiện. Lưu ở dạng Nháp; xác nhận là bước riêng. */
export function FormBienBan({ donId, nv, gt = {}, nhapKhau, soDat, khiXong }: { donId: string; nv: Lc[]; gt?: GiaTriBienBan; nhapKhau: boolean; soDat: number; khiXong?: () => void }) {
  const { loi, dang, gui } = useGui();
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => luuBienBan(fd), () => khiXong?.()); }}>
      <input type="hidden" name="don_id" value={donId} />
      {gt.id && <input type="hidden" name="id" value={gt.id} />}
      <div><span className={NHAN_O}>Ngày kiểm nhận</span><NgayChon ten="ngay" batBuoc giaTriMacDinh={gt.ngay ?? ""} ariaLabel="Ngày kiểm nhận" /></div>
      <div><span className={NHAN_O}>Người kiểm (Thủ kho)</span><Chon ten="nguoi_kiem_id" luaChon={lc(nv)} giaTriMacDinh={gt.nguoi_kiem_id ?? ""} trong="Chọn người kiểm" ariaLabel="Người kiểm" /></div>
      <div><label className={NHAN_O} htmlFor="so_ct_bb">Số lượng theo chứng từ</label><input id="so_ct_bb" name="so_theo_chung_tu" inputMode="numeric" required defaultValue={gt.so_theo_chung_tu ?? soDat} className={O_NHAP} /></div>
      <div><label className={NHAN_O} htmlFor="thuc_nhan">Số lượng thực nhận</label><input id="thuc_nhan" name="thuc_nhan" inputMode="numeric" required defaultValue={gt.thuc_nhan ?? ""} className={O_NHAP} /></div>
      <div><label className={NHAN_O} htmlFor="so_lo">Số lô (Batch)</label><input id="so_lo" name="so_lo" defaultValue={gt.so_lo ?? ""} className={O_NHAP} /></div>
      <div><label className={NHAN_O} htmlFor="so_coa">Số COA</label><input id="so_coa" name="so_coa" defaultValue={gt.so_coa ?? ""} className={O_NHAP} /></div>
      <div><span className={NHAN_O}>Ngày sản xuất (NSX)</span><NgayChon ten="ngay_san_xuat" giaTriMacDinh={gt.ngay_san_xuat ?? ""} ariaLabel="Ngày sản xuất" /></div>
      <div><span className={NHAN_O}>Hạn dùng (HSD)</span><NgayChon ten="han_dung" giaTriMacDinh={gt.han_dung ?? ""} ariaLabel="Hạn dùng" /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="link_video">Link video mở kiện{nhapKhau ? " (bắt buộc với hàng nhập khẩu)" : ""}</label><input id="link_video" name="link_video" defaultValue={gt.link_video ?? ""} className={O_NHAP} placeholder="https://drive.google.com/…" /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="bao_bi">Tình trạng bao bì, niêm phong</label><input id="bao_bi" name="bao_bi" defaultValue={gt.bao_bi ?? ""} className={O_NHAP} /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="ghi_chu_bb">Ghi chú (thiếu hụt, đổ vỡ, sai quy cách)</label><textarea id="ghi_chu_bb" name="ghi_chu" defaultValue={gt.ghi_chu ?? ""} className={O_NHIEU_DONG} /></div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu nháp biên bản"}</button>
        {khiXong && <button type="button" className={NUT_PHU} onClick={khiXong}>Thôi</button>}
      </div>
      <div className="sm:col-span-2"><Loi loi={loi} /></div>
    </form>
  );
}

/** Các nút trên một biên bản nháp: Sửa, Xác nhận nhập kho (máy chủ kiểm cổng), Xoá nháp. */
export function NutBienBan({ id, donId, nv, gt, nhapKhau, soDat }: { id: string; donId: string; nv: Lc[]; gt: GiaTriBienBan; nhapKhau: boolean; soDat: number }) {
  const [sua, setSua] = useState(false);
  const { loi, dang, gui } = useGui();
  if (sua) return <div className="mt-3"><FormBienBan donId={donId} nv={nv} gt={gt} nhapKhau={nhapKhau} soDat={soDat} khiXong={() => setSua(false)} /></div>;
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={dang} className={NUT_CHINH} onClick={() => { if (confirm("Xác nhận biên bản? Sau khi xác nhận không sửa, không xoá được; lô sẽ được ghi vào Sổ lô hàng.")) gui(() => xacNhanBienBan(id)); }}>{dang ? "Đang kiểm" : "Xác nhận nhập kho"}</button>
        <button type="button" className={NUT_PHU} onClick={() => setSua(true)}>Sửa</button>
        <button type="button" disabled={dang} className={NUT_CHU_NGUY} onClick={() => { if (confirm("Xoá biên bản nháp này?")) gui(() => xoaBienBanNhap(id)); }}>Xoá nháp</button>
      </div>
      <Loi loi={loi} />
    </div>
  );
}

/** Mở biểu mẫu lập biên bản mới. */
export function ThemBienBan(p: { donId: string; nv: Lc[]; nhapKhau: boolean; soDat: number }) {
  const [mo, setMo] = useState(false);
  if (!mo) return <button type="button" className={NUT_PHU} onClick={() => setMo(true)}>Lập biên bản kiểm nhận</button>;
  return <FormBienBan {...p} khiXong={() => setMo(false)} />;
}
