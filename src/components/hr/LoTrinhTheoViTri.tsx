"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { luuBo, luuViecBo, xoaViecBo } from "@/app/(app)/hr/lo-trinh-thu-viec-mau/actions";
import { Chon } from "@/components/ui/Chon";
import { Gat } from "@/components/ui/Gat";
import { NgayChon } from "@/components/ui/NgayChon";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_CHU_NGUY, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";
import { GIAI_DOAN, cong } from "@/lib/onboarding";

type Tra = { id: string; ten: string };
export type BoChiTiet = { id: string; ten: string; tuKhoa: string[]; boPhan: string | null; nguoiKem: string | null; huongDan: string | null; nguon: string | null; soNgay: number; hoatDong: boolean };
export type ViecBo = { id: string; giaiDoan: string; ngayThu: number | null; hanNgay: number; noiDung: string; ketQuaNop: string | null; tieuChiDat: string | null; lamCung: string | null; chang: string | null; thuTu: number; hoatDong: boolean };
type LamViec = (f: () => Promise<{ loi?: string }>, sau?: () => void) => void;

const NGAY = (s: string) => s.split("-").reverse().join("/");
const THU = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const thuCua = (iso: string) => THU[new Date(`${iso}T00:00:00Z`).getUTCDay()];

export function LoTrinhTheoViTri({ dsBo, chon, bo, viec, chiXem, khongXoa }: { dsBo: Tra[]; chon: string; bo: BoChiTiet | null; viec: ViecBo[]; chiXem: boolean; khongXoa: boolean }) {
  const router = useRouter();
  const [loi, setLoi] = useState<string>();
  const [dang, bat] = useTransition();
  const [themBo, setThemBo] = useState(false);
  const [suaBo, setSuaBo] = useState(false);
  const [suaId, setSuaId] = useState<string | "moi" | null>(null);
  const [batDauThu, setBatDauThu] = useState("");
  const lamViec: LamViec = (f, sau) => bat(async () => { const k = await f(); setLoi(k.loi); if (!k.loi) sau?.(); router.refresh(); });

  const nhom: { ten: string; ds: ViecBo[] }[] = [];
  for (const v of viec) {
    const ten = v.chang ? `Chặng ${v.chang}` : v.giaiDoan;
    const g = nhom.find((x) => x.ten === ten);
    if (g) g.ds.push(v); else nhom.push({ ten, ds: [v] });
  }
  const dangDung = viec.filter((v) => v.hoatDong).length;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end gap-3">
        <div className="min-w-[280px] flex-1 sm:max-w-md">
          <label className={NHAN_O}>Vị trí</label>
          <Chon ariaLabel="Vị trí" giaTri={chon} onDoi={(v) => router.push(`/hr/lo-trinh-thu-viec-mau?bo=${v}`)}
            luaChon={[...dsBo.map((b) => ({ gia_tri: b.id, nhan: b.ten })), { gia_tri: "chung", nhan: "Mẫu chung (vị trí chưa có bộ)" }]} />
        </div>
        {!chiXem && <button type="button" className={NUT_PHU} onClick={() => setThemBo((x) => !x)}><Plus strokeWidth={1.8} className="mr-1 inline h-4 w-4" />Thêm vị trí</button>}
      </section>

      {loi && <p role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</p>}
      {themBo && <FormBo bo={null} dong={() => setThemBo(false)} lamViec={lamViec} dang={dang} sauKhiTao={(id) => router.push(`/hr/lo-trinh-thu-viec-mau?bo=${id}`)} />}

      {bo && (
        <>
          <section className="rounded-nho border border-vien bg-giay-sang p-5">
            {suaBo ? (
              <FormBo bo={bo} dong={() => setSuaBo(false)} lamViec={lamViec} dang={dang} />
            ) : (
              <div className="space-y-2 text-[14px]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="text-[20px] font-semibold text-muc">{bo.ten}</h2>
                  {!chiXem && <button type="button" className={NUT_CHU} onClick={() => setSuaBo(true)}>Sửa thông tin vị trí</button>}
                </div>
                <p className="text-muc-2">{[bo.boPhan, bo.nguoiKem && `Người kèm: ${bo.nguoiKem}`, `${bo.soNgay} ngày`, `${dangDung}/${viec.length} việc đang dùng`].filter(Boolean).join(" · ")}</p>
                <p className="text-muc-3">Tự áp cho người mới có Vị trí chứa: {bo.tuKhoa.length ? bo.tuKhoa.map((k) => `“${k}”`).join(", ") : "(chưa có từ khoá)"}{bo.hoatDong ? "" : " · Bộ đang tắt, không tự áp"}</p>
                {bo.huongDan && <p className="whitespace-pre-line text-[13px] text-muc-2">{bo.huongDan}</p>}
                {bo.nguon && <p className="text-[12px] text-muc-3">Nguồn: {bo.nguon}</p>}
              </div>
            )}
          </section>

          <section aria-label="Việc từng ngày">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-[18px] font-semibold text-muc">Việc từng ngày</h2>
              <div className="w-56"><label className={NHAN_O}>Xem hạn nếu bắt đầu ngày</label><NgayChon ariaLabel="Ngày bắt đầu thử" giaTri={batDauThu} onDoi={setBatDauThu} /></div>
            </div>
            <ol className="space-y-6">
              {nhom.map((g) => (
                <li key={g.ten} className="border-l-2 border-vien pl-5">
                  <h3 className="mb-2 text-[16px] font-semibold text-muc">{g.ten} <span className="text-[12px] font-normal text-muc-3">{g.ds.length} việc</span></h3>
                  <ul className="divide-y divide-vien">
                    {g.ds.map((v) => (
                      <li key={v.id} className="py-2.5">
                        {suaId === v.id ? (
                          <FormViec boId={bo.id} v={v} dong={() => setSuaId(null)} lamViec={lamViec} dang={dang} khongXoa={khongXoa} />
                        ) : (
                          <div className={`flex items-start gap-3 ${v.hoatDong ? "" : "opacity-60"}`}>
                            <span className="w-24 shrink-0 text-[12px] text-muc-3">
                              {v.ngayThu ? `Ngày thứ ${v.ngayThu}` : "—"}
                              <span className="block">{batDauThu ? `${thuCua(cong(batDauThu, v.hanNgay))} ${NGAY(cong(batDauThu, v.hanNgay))}` : `+${v.hanNgay} ngày`}</span>
                            </span>
                            <div className="min-w-0 flex-1 text-[14px]">
                              <p className="text-muc">{v.noiDung}{v.hoatDong ? "" : " (đang tắt)"}</p>
                              {v.ketQuaNop && <p className="text-[13px] text-muc-2">Kết quả nộp: {v.ketQuaNop}</p>}
                              {v.tieuChiDat && <p className="text-[13px] text-muc-2">Thế nào là đạt: {v.tieuChiDat}</p>}
                              <p className="text-[12px] text-muc-3">{v.giaiDoan}{v.lamCung ? ` · Làm cùng: ${v.lamCung}` : ""}</p>
                            </div>
                            {!chiXem && <button type="button" onClick={() => setSuaId(v.id)} aria-label={`Sửa việc: ${v.noiDung}`} className="shrink-0 rounded-nho p-1.5 text-muc-3 hover:bg-giay-tram hover:text-muc"><Pencil strokeWidth={1.7} className="h-4 w-4" /></button>}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            {!viec.length && <p className="text-[14px] text-muc-3">Bộ này chưa có việc nào.</p>}
            {!chiXem && (suaId === "moi"
              ? <div className="mt-4"><FormViec boId={bo.id} v={null} dong={() => setSuaId(null)} lamViec={lamViec} dang={dang} khongXoa /></div>
              : <button type="button" onClick={() => setSuaId("moi")} className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-nhan-dam hover:underline"><Plus strokeWidth={1.8} className="h-3.5 w-3.5" />Thêm việc</button>)}
          </section>
        </>
      )}
    </div>
  );
}

function FormBo({ bo, dong, lamViec, dang, sauKhiTao }: { bo: BoChiTiet | null; dong: () => void; lamViec: LamViec; dang: boolean; sauKhiTao?: (id: string) => void }) {
  const [hd, setHd] = useState(bo?.hoatDong ?? true);
  return (
    <form className="space-y-4 rounded-nho border border-vien bg-giay-sang p-4" onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget); fd.set("hoat_dong", hd ? "1" : "0");
      lamViec(async () => { const k = await luuBo(fd); if (!k.loi && !bo && k.id) sauKhiTao?.(k.id); return k; }, dong);
    }}>
      {bo && <input type="hidden" name="id" value={bo.id} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label className={NHAN_O} htmlFor="bo-ten">Tên vị trí</label><input id="bo-ten" name="ten" required defaultValue={bo?.ten ?? ""} className={O_NHAP} /></div>
        <div><label className={NHAN_O} htmlFor="bo-kw">Từ khoá ghép vị trí (cách nhau dấu phẩy)</label><input id="bo-kw" name="tu_khoa" defaultValue={bo?.tuKhoa.join(", ") ?? ""} className={O_NHAP} placeholder="vận hành sàn, tmđt" /></div>
        <div><label className={NHAN_O} htmlFor="bo-bp">Bộ phận</label><input id="bo-bp" name="bo_phan" defaultValue={bo?.boPhan ?? ""} className={O_NHAP} /></div>
        <div><label className={NHAN_O} htmlFor="bo-kem">Người kèm</label><input id="bo-kem" name="nguoi_kem" defaultValue={bo?.nguoiKem ?? ""} className={O_NHAP} /></div>
        <div><label className={NHAN_O} htmlFor="bo-sn">Số ngày thử việc</label><input id="bo-sn" name="so_ngay" inputMode="numeric" defaultValue={bo?.soNgay ?? 60} className={O_NHAP} /></div>
        <div className="flex items-end pb-2"><Gat nhan="Đang dùng (tự áp cho người mới)" giaTriMacDinh={hd} onDoi={setHd} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O} htmlFor="bo-hd">Hướng dẫn chung</label><textarea id="bo-hd" name="huong_dan" defaultValue={bo?.huongDan ?? ""} className={O_NHIEU_DONG} style={{ minHeight: 80 }} /></div>
      </div>
      <div className="flex justify-end gap-2"><button type="button" className={NUT_PHU} onClick={dong}>Đóng</button><button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu"}</button></div>
    </form>
  );
}

function FormViec({ boId, v, dong, lamViec, dang, khongXoa }: { boId: string; v: ViecBo | null; dong: () => void; lamViec: LamViec; dang: boolean; khongXoa: boolean }) {
  const [gd, setGd] = useState(v?.giaiDoan ?? "");
  const [hd, setHd] = useState(v?.hoatDong ?? true);
  return (
    <form className="space-y-3 rounded-nho border border-vien bg-giay-sang p-3" onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget); fd.set("giai_doan", gd); fd.set("hoat_dong", hd ? "1" : "0");
      lamViec(() => luuViecBo(fd), dong);
    }}>
      <input type="hidden" name="bo_id" value={boId} />
      {v && <input type="hidden" name="id" value={v.id} />}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div><label className={NHAN_O}>Ngày thứ</label><input name="ngay_thu" inputMode="numeric" defaultValue={v?.ngayThu ?? ""} className={O_NHAP} /></div>
        <div><label className={NHAN_O}>Hạn: số ngày sau ngày bắt đầu</label><input name="han_ngay" inputMode="numeric" required defaultValue={v?.hanNgay ?? ""} className={O_NHAP} placeholder="0 = ngày bắt đầu" /></div>
        <div><label className={NHAN_O}>Giai đoạn</label><Chon ariaLabel="Giai đoạn" giaTri={gd} onDoi={setGd} trong="Tự theo số ngày" luaChon={[{ gia_tri: "", nhan: "Tự theo số ngày" }, ...GIAI_DOAN.map((g) => ({ gia_tri: g, nhan: g }))]} /></div>
        <div><label className={NHAN_O}>Số thứ tự</label><input name="thu_tu" inputMode="numeric" defaultValue={v?.thuTu ?? ""} className={O_NHAP} /></div>
      </div>
      <div><label className={NHAN_O}>Việc trong ngày</label><textarea name="noi_dung" required maxLength={1000} defaultValue={v?.noiDung ?? ""} className={O_NHIEU_DONG} style={{ minHeight: 64 }} /></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className={NHAN_O}>Kết quả nộp trước 17h</label><textarea name="ket_qua_nop" maxLength={1000} defaultValue={v?.ketQuaNop ?? ""} className={O_NHIEU_DONG} style={{ minHeight: 56 }} /></div>
        <div><label className={NHAN_O}>Thế nào là đạt</label><textarea name="tieu_chi_dat" maxLength={1000} defaultValue={v?.tieuChiDat ?? ""} className={O_NHIEU_DONG} style={{ minHeight: 56 }} /></div>
        <div><label className={NHAN_O}>Làm cùng ai</label><input name="lam_cung" defaultValue={v?.lamCung ?? ""} className={O_NHAP} /></div>
        <div><label className={NHAN_O}>Chặng</label><input name="chang" defaultValue={v?.chang ?? ""} className={O_NHAP} placeholder="1. Shop, chi phí, sổ tay" /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <Gat nhan="Đang dùng" giaTriMacDinh={hd} onDoi={setHd} />
          {v && !khongXoa && <button type="button" disabled={dang} className={NUT_CHU_NGUY} onClick={() => window.confirm("Xoá việc này khỏi bộ? Người đã nhận việc này vẫn giữ.") && lamViec(() => xoaViecBo(boId, v.id), dong)}>Xoá việc</button>}
        </div>
        <div className="flex gap-2"><button type="button" className={NUT_PHU} onClick={dong}>Đóng</button><button type="submit" disabled={dang} className={NUT_CHINH}>{dang ? "Đang lưu" : "Lưu"}</button></div>
      </div>
    </form>
  );
}
