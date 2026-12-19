"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { Gat } from "@/components/ui/Gat";
import { NgayChon } from "@/components/ui/NgayChon";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_CHU_NGUY, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";
import { boMoi, luuBuoi, luuThamDu, moiDaiLy, type KetQua } from "@/app/(app)/kinh-doanh/dao-tao-dai-ly/actions";
import { HINH_THUC_DAO_TAO, TRANG_THAI_BUOI, TRANG_THAI_THAM_DU } from "@/lib/dao-tao-dai-ly";

type Lc = { id: string; ten: string };
const lc = (ds: Lc[]) => ds.map((x) => ({ gia_tri: x.id, nhan: x.ten }));
const lcChu = (ds: readonly string[]) => ds.map((x) => ({ gia_tri: x, nhan: x }));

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

export type GiaTriBuoi = { id?: string; chu_de?: string; hinh_thuc?: string; ngay?: string; dia_diem?: string | null; nguoi_dao_tao_id?: string | null; nguoi_dao_tao_ngoai?: string | null; link_tai_lieu?: string | null; tai_lieu_da_duyet?: boolean; nguoi_duyet_tai_lieu_id?: string | null; ngay_duyet_tai_lieu?: string | null; trang_thai?: string; ghi_chu?: string | null };

/** Tạo/sửa buổi đào tạo. Người duyệt tài liệu là nhân sự Bộ phận Vận hành (chọn trong danh sách nhân sự); chưa duyệt thì không ghi được Đã diễn ra. */
export function FormBuoi({ gt = {}, nv }: { gt?: GiaTriBuoi; nv: Lc[] }) {
  const router = useRouter();
  const [duyet, setDuyet] = useState(gt.tai_lieu_da_duyet ?? false);
  const { loi, xong, dang, gui } = useGui();
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => luuBuoi(fd), (kq) => { if (!gt.id && kq.id) router.push(`/kinh-doanh/dao-tao-dai-ly/${kq.id}`); }); }}>
      {gt.id && <input type="hidden" name="id" value={gt.id} />}
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="chu_de">Chủ đề</label><input id="chu_de" name="chu_de" required defaultValue={gt.chu_de ?? ""} className={O_NHAP} /></div>
      <div><span className={NHAN_O}>Hình thức</span><Chon ten="hinh_thuc" batBuoc luaChon={lcChu(HINH_THUC_DAO_TAO)} giaTriMacDinh={gt.hinh_thuc ?? ""} ariaLabel="Hình thức" /></div>
      <div><span className={NHAN_O}>Ngày</span><NgayChon ten="ngay" batBuoc giaTriMacDinh={gt.ngay ?? ""} ariaLabel="Ngày đào tạo" /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="dia_diem">Link Zoom hoặc địa chỉ cơ sở đối tác</label><input id="dia_diem" name="dia_diem" defaultValue={gt.dia_diem ?? ""} className={O_NHAP} /></div>
      <div><span className={NHAN_O}>Người đào tạo (nhân sự công ty)</span><Chon ten="nguoi_dao_tao_id" luaChon={lc(nv)} giaTriMacDinh={gt.nguoi_dao_tao_id ?? ""} trong="Không chọn" ariaLabel="Người đào tạo" /></div>
      <div><label className={NHAN_O} htmlFor="ngoai">Hoặc chuyên gia bên ngoài</label><input id="ngoai" name="nguoi_dao_tao_ngoai" defaultValue={gt.nguoi_dao_tao_ngoai ?? ""} className={O_NHAP} /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="link_tl">Link tài liệu đào tạo (hoặc đính kèm tệp sau khi lưu)</label><input id="link_tl" name="link_tai_lieu" defaultValue={gt.link_tai_lieu ?? ""} className={O_NHAP} placeholder="https://drive.google.com/…" /></div>
      <div className="sm:col-span-2"><Gat ten="tai_lieu_da_duyet" nhan="Tài liệu đã được Bộ phận Vận hành duyệt" giaTriMacDinh={duyet} onDoi={setDuyet} /></div>
      {duyet && (
        <>
          <div><span className={NHAN_O}>Người duyệt (Bộ phận Vận hành)</span><Chon ten="nguoi_duyet_tai_lieu_id" batBuoc luaChon={lc(nv)} giaTriMacDinh={gt.nguoi_duyet_tai_lieu_id ?? ""} ariaLabel="Người duyệt tài liệu" /></div>
          <div><span className={NHAN_O}>Ngày duyệt</span><NgayChon ten="ngay_duyet_tai_lieu" batBuoc giaTriMacDinh={gt.ngay_duyet_tai_lieu ?? ""} ariaLabel="Ngày duyệt tài liệu" /></div>
        </>
      )}
      <div><span className={NHAN_O}>Trạng thái</span><Chon ten="trang_thai" luaChon={lcChu(TRANG_THAI_BUOI)} giaTriMacDinh={gt.trang_thai ?? "Dự kiến"} ariaLabel="Trạng thái buổi" /></div>
      <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="gc_buoi">Ghi chú</label><textarea id="gc_buoi" name="ghi_chu" defaultValue={gt.ghi_chu ?? ""} className={O_NHIEU_DONG} /></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : gt.id ? "Lưu thay đổi" : "Tạo buổi"}</button>
        {xong && <span role="status" className="text-[14px] text-muc-2">Đã lưu.</span>}
      </div>
      <div className="sm:col-span-2"><Loi loi={loi} /></div>
    </form>
  );
}

/** Chọn nhiều đại lý để mời vào buổi (lọc theo tên). */
export function MoiDaiLy({ buoiId, daiLy }: { buoiId: string; daiLy: Lc[] }) {
  const [mo, setMo] = useState(false);
  const [chon, setChon] = useState<string[]>([]);
  const [loc, setLoc] = useState("");
  const { loi, dang, gui } = useGui();
  if (!daiLy.length) return <p className="text-[14px] text-muc-3">Đã mời hết đại lý đang hợp tác, hoặc chưa có đại lý nào ở sổ Đại lý và khách sỉ.</p>;
  if (!mo) return <button type="button" className={NUT_PHU} onClick={() => setMo(true)}>Mời đại lý</button>;
  const ds = daiLy.filter((d) => d.ten.toLowerCase().includes(loc.trim().toLowerCase()));
  return (
    <div className="space-y-3">
      <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Lọc theo tên đại lý" aria-label="Lọc đại lý" className={O_NHAP} />
      <ul className="max-h-64 divide-y divide-vien overflow-y-auto rounded-nho border border-vien">
        {ds.map((d) => (
          <li key={d.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-[14px] text-muc">
              <input type="checkbox" checked={chon.includes(d.id)} onChange={(e) => setChon(e.target.checked ? [...chon, d.id] : chon.filter((x) => x !== d.id))} className="h-4 w-4 accent-nhan" />
              {d.ten}
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={dang || !chon.length} className={NUT_CHINH} onClick={() => gui(() => moiDaiLy(buoiId, chon), () => { setChon([]); setMo(false); })}>{dang ? "Đang mời" : `Mời ${chon.length || ""} đại lý`}</button>
        <button type="button" className={NUT_PHU} onClick={() => setMo(false)}>Thôi</button>
      </div>
      <Loi loi={loi} />
    </div>
  );
}

/** Một đại lý trong buổi: xác nhận tham dự, điểm danh, phản hồi. */
export function DongThamDu({ d, ten, chiXem }: { d: { id: string; trang_thai: string; phan_hoi: string | null; xac_nhan_luc: string | null }; ten: string; chiXem: boolean }) {
  const [sua, setSua] = useState(false);
  const { loi, dang, gui } = useGui();
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[14px] font-medium text-muc">{ten}</span>
        <span className="flex items-center gap-3"><NhanTrangThai>{d.trang_thai}</NhanTrangThai>{!chiXem && !sua && <button type="button" className={NUT_CHU} onClick={() => setSua(true)}>Cập nhật</button>}</span>
      </div>
      {!sua && d.phan_hoi && <p className="mt-1 text-[13px] text-muc-2">Phản hồi: {d.phan_hoi}</p>}
      {sua && (
        <form className="mt-2 grid gap-3 sm:grid-cols-[220px_1fr]" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); gui(() => luuThamDu(fd), () => setSua(false)); }}>
          <input type="hidden" name="id" value={d.id} />
          <div><span className={NHAN_O}>Trạng thái</span><Chon ten="trang_thai" luaChon={lcChu(TRANG_THAI_THAM_DU)} giaTriMacDinh={d.trang_thai} ariaLabel="Trạng thái tham dự" /></div>
          <div><label className={NHAN_O} htmlFor={`ph-${d.id}`}>Phản hồi của đại lý (khi đã tham dự)</label><input id={`ph-${d.id}`} name="phan_hoi" defaultValue={d.phan_hoi ?? ""} className={O_NHAP} /></div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu"}</button>
            <button type="button" className={NUT_PHU} onClick={() => setSua(false)}>Thôi</button>
            {d.trang_thai === "Đã mời" && <button type="button" disabled={dang} className={NUT_CHU_NGUY} onClick={() => { if (confirm("Bỏ đại lý này khỏi danh sách mời?")) gui(() => boMoi(d.id)); }}>Bỏ mời</button>}
          </div>
          <div className="sm:col-span-2"><Loi loi={loi} /></div>
        </form>
      )}
    </li>
  );
}
