"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus } from "lucide-react";
import { apLoTrinhTheoViTri, capNhatOnb, doiNhiemVu, luuDanhGiaThuViec, suaNhiemVu, themNhiemVu, xoaNhiemVu, xoaOnb } from "@/app/(app)/hr/onboarding/actions";
import { Chon } from "@/components/ui/Chon";
import { Gat } from "@/components/ui/Gat";
import { NgayChon } from "@/components/ui/NgayChon";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { NHAN_O, NUT_CHINH, NUT_CHU_NGUY, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";
import { GIAI_DOAN, TINH_TRANG_ONB, TT_HO_SO } from "@/lib/onboarding";

type Tra = { id: string; ten: string };
export type NhiemVu = {
  id: string; giaiDoan: string; noiDung: string; han: string | null; xong: boolean;
  ngayThu: number | null; chang: string | null; ketQuaNop: string | null; tieuChiDat: string | null; lamCung: string | null;
  linkKetQua: string | null; ghiChu?: string | null; daBaoCao: boolean; diem: number | null; nhanXet: string | null;
};
export type BoChon = { dangDung: string | null; khop: string | null; viTriGhep: string | null; ds: Tra[] };
export type DanhGia = { id: string; moc: string; ai: string; diem: number | null; ketQua: string; manh: string | null; caiThien: string | null; ngay: string };
export type Onb = { id: string; hoTen: string; viTri: string | null; email: string | null; dienThoai: string | null; batDau: string; soNgay: number; ngayThu: number; tinhTrang: string; hoSo: string; conThieu: string | null; tkLark: boolean; gioiThieu: boolean; mentorId: string | null; quanLyId: string | null; ghiChu: string | null; nhanVienId: string | null };

const NGAY = (s: string | null) => (s ? s.split("-").reverse().join("/") : "");
const KQ = (k: string): "tot" | "cho" | "loi" | "tram" => (k === "Đạt" ? "tot" : k === "Không đạt" ? "loi" : k === "Cần theo dõi" ? "cho" : "tram");

/** Nhóm việc để hiển thị: việc theo bộ vị trí nhóm theo Chặng (như sheet); việc không có chặng nhóm theo 4 giai đoạn. */
export function nhomViec(ds: NhiemVu[]): { ten: string; gd: string; chang: string | null; ds: NhiemVu[] }[] {
  const coChang = ds.some((n) => n.chang);
  const ra: { ten: string; gd: string; chang: string | null; ds: NhiemVu[] }[] = [];
  for (const n of ds.filter((x) => x.chang)) {
    const g = ra.find((x) => x.chang === n.chang);
    if (g) g.ds.push(n); else ra.push({ ten: `Chặng ${n.chang}`, gd: n.giaiDoan, chang: n.chang, ds: [n] });
  }
  for (const gd of GIAI_DOAN) {
    const d = ds.filter((x) => !x.chang && x.giaiDoan === gd);
    if (d.length || !coChang) ra.push({ ten: gd, gd, chang: null, ds: d });
  }
  return ra;
}

export function OnboardingChiTiet({ onb, nhiemVu, danhGia, nv, boLoTrinh }: { onb: Onb; nhiemVu: NhiemVu[]; danhGia: DanhGia[]; nv: Tra[]; boLoTrinh: BoChon }) {
  const router = useRouter();
  const [loi, setLoi] = useState<string>();
  const [dang, bat] = useTransition();
  const [suaId, setSuaId] = useState<string | null>(null);
  const lamViec = (f: () => Promise<{ loi?: string }>) => bat(async () => { const k = await f(); setLoi(k.loi); router.refresh(); });
  const tong = nhiemVu.length; const xong = nhiemVu.filter((n) => n.xong).length; const pct = tong ? Math.round((xong / tong) * 100) : 0;
  const hnIso = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

  return (
    <div className="space-y-8">
      <section className="the-noi rounded-nho border border-vien bg-giay-sang p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[13px] text-muc-3">{onb.viTri ?? "Chưa có vị trí"}{onb.email ? ` · ${onb.email}` : ""}{onb.dienThoai ? ` · ${onb.dienThoai}` : ""}</p>
            <p className="mt-1 text-[14px] text-muc-2">Bắt đầu {NGAY(onb.batDau)} · {onb.ngayThu < 1 ? "chưa tới ngày bắt đầu" : `đang ở ngày ${Math.min(onb.ngayThu, onb.soNgay)}/${onb.soNgay}`}</p></div>
          <NhanTrangThai kieu={onb.tinhTrang.startsWith("Đạt") ? "tot" : onb.tinhTrang === "Đang thử việc" ? "cho" : "tram"}>{onb.tinhTrang}</NhanTrangThai>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-[13px] text-muc-3"><span>Tiến độ lộ trình</span><span>{xong}/{tong} việc · {pct}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-tag bg-giay-tram" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-tag transition-[width]" style={{ width: `${pct}%`, background: "var(--gradient-vang)" }} /></div>
        </div>
      </section>

      {loi && <p role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</p>}

      <section aria-label="Lộ trình 60 ngày">
        <h2 className="mb-4 text-[20px] font-semibold text-muc">Lộ trình {onb.soNgay} ngày</h2>
        <ApLoTrinh onbId={onb.id} bo={boLoTrinh} lamViec={lamViec} dang={dang} />
        <ol className="space-y-6">
          {nhomViec(nhiemVu).map(({ ten: gd, gd: gdThem, chang, ds }) => {
            const x = ds.filter((n) => n.xong).length;
            return (
              <li key={gd} className="relative border-l-2 border-vien pl-5">
                <span aria-hidden className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-tag" style={{ background: x === ds.length && ds.length ? "var(--gradient-vang)" : "var(--vien-dam)" }} />
                <div className="mb-2 flex items-baseline gap-3"><h3 className="text-[16px] font-semibold text-muc">{gd}</h3><span className="text-[12px] text-muc-3">{x}/{ds.length} xong</span></div>
                <ul className="space-y-1.5">
                  {ds.map((n) => {
                    const tre = !n.xong && n.han !== null && n.han < hnIso;
                    return (
                      <li key={n.id}>
                        {suaId === n.id ? (
                          <SuaViec nv={n} onbId={onb.id} dong={() => setSuaId(null)} lamViec={lamViec} dang={dang} />
                        ) : (
                          <div className="flex items-start gap-1">
                          <button type="button" disabled={dang} onClick={() => lamViec(() => doiNhiemVu(onb.id, n.id, !n.xong))} aria-pressed={n.xong}
                            className="flex min-w-0 flex-1 items-start gap-3 rounded-nho px-2 py-2 text-left transition-colors hover:bg-giay-tram disabled:opacity-70">
                            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${n.xong ? "border-transparent nut-vang" : "border-vien-dam bg-giay-sang"}`}>{n.xong && <Check strokeWidth={2.4} className="h-3.5 w-3.5" />}</span>
                            <span className="min-w-0 flex-1"><span className={`block text-[14px] ${n.xong ? "text-muc-3 line-through" : "text-muc"}`}>{n.noiDung}</span>
                              <span className="text-[12px] text-muc-3">{n.ngayThu ? `Ngày thứ ${n.ngayThu} · ` : ""}{n.han && <span className={tre ? "font-medium text-loi" : ""}>Hạn {NGAY(n.han)}{tre ? " · quá hạn" : ""}</span>}{n.lamCung ? ` · Làm cùng: ${n.lamCung}` : ""}{n.daBaoCao ? " · Đã báo cáo 17h" : ""}{n.diem ? ` · Điểm ${n.diem}/5` : ""}</span>
                              {n.ketQuaNop && <span className="block text-[12px] text-muc-2">Kết quả nộp: {n.ketQuaNop}</span>}
                              {n.tieuChiDat && <span className="block text-[12px] text-muc-2">Thế nào là đạt: {n.tieuChiDat}</span>}
                              {n.ghiChu && <span className="block whitespace-pre-line text-[12px] text-muc-2">Người làm ghi: {n.ghiChu}</span>}
                              {n.linkKetQua && <span className="block break-all text-[12px] text-muc-2">Link: {n.linkKetQua}</span>}
                              {n.nhanXet && <span className="block text-[12px] text-muc-2">Người kèm: {n.nhanXet}</span>}</span>
                          </button>
                            <button type="button" onClick={() => setSuaId(n.id)} aria-label={`Sửa việc: ${n.noiDung}`} className="mt-1.5 shrink-0 rounded-nho p-1.5 text-muc-3 hover:bg-giay-tram hover:text-muc"><Pencil strokeWidth={1.7} className="h-4 w-4" /></button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <ThemViec onbId={onb.id} gd={gdThem} chang={chang} lamViec={lamViec} />
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="Đánh giá thử việc">
        <h2 className="mb-4 text-[20px] font-semibold text-muc">Đánh giá thử việc</h2>
        {danhGia.length > 0 && (
          <ul className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {danhGia.map((d) => (
              <li key={d.id} className="rounded-nho border border-vien bg-giay-sang p-4 text-[13px]">
                <div className="mb-2 flex flex-wrap items-center gap-2"><strong className="text-[15px] text-muc">Mốc {d.moc}</strong><span className="text-muc-3">{d.ai} · {NGAY(d.ngay)}</span><NhanTrangThai kieu={KQ(d.ketQua)}>{d.ketQua}</NhanTrangThai>{d.diem && <span className="ml-auto font-semibold text-nhan-dam">{d.diem}/5</span>}</div>
                {d.manh && <p className="text-muc-2"><span className="text-muc-3">Điểm mạnh:</span> {d.manh}</p>}
                {d.caiThien && <p className="mt-1 text-muc-2"><span className="text-muc-3">Cần cải thiện:</span> {d.caiThien}</p>}
              </li>
            ))}
          </ul>
        )}
        <FormDanhGia onbId={onb.id} lamViec={lamViec} dang={dang} />
      </section>

      <section aria-label="Hồ sơ và trạng thái">
        <h2 className="mb-4 text-[20px] font-semibold text-muc">Hồ sơ & trạng thái</h2>
        <FormTrangThai onb={onb} nv={nv} lamViec={lamViec} dang={dang} />
        <div className="mt-6 border-t border-vien pt-4"><button type="button" disabled={dang} onClick={() => window.confirm("Xoá hẳn người này khỏi onboarding (kèm lộ trình, đánh giá)?") && bat(async () => { const k = await xoaOnb(onb.id); if (k.loi) setLoi(k.loi); else router.push("/hr/onboarding"); })} className={NUT_CHU_NGUY}>Xoá khỏi onboarding</button></div>
      </section>
    </div>
  );
}

function SuaViec({ nv, onbId, dong, lamViec, dang }: { nv: NhiemVu; onbId: string; dong: () => void; lamViec: (f: () => Promise<{ loi?: string }>) => void; dang: boolean }) {
  const [noiDung, setNoiDung] = useState(nv.noiDung);
  const [gd, setGd] = useState(nv.giaiDoan);
  const [han, setHan] = useState(nv.han ?? "");
  const [ketQua, setKetQua] = useState(nv.ketQuaNop ?? "");
  const [link, setLink] = useState(nv.linkKetQua ?? "");
  const [baoCao, setBaoCao] = useState(nv.daBaoCao);
  const [diem, setDiem] = useState(nv.diem ? String(nv.diem) : "");
  const [nhanXet, setNhanXet] = useState(nv.nhanXet ?? "");
  return (
    <div className="space-y-3 rounded-nho border border-vien bg-giay-sang p-3">
      <div><label className={NHAN_O} htmlFor={`sv-nd-${nv.id}`}>Việc cần làm</label><textarea id={`sv-nd-${nv.id}`} value={noiDung} maxLength={1000} onChange={(e) => setNoiDung(e.target.value)} className={O_NHIEU_DONG} style={{ minHeight: 64 }} /></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div><label className={NHAN_O}>Giai đoạn</label><Chon ariaLabel="Giai đoạn" giaTri={gd} onDoi={setGd} luaChon={GIAI_DOAN.map((g) => ({ gia_tri: g, nhan: g }))} /></div>
        <div><label className={NHAN_O} htmlFor={`sv-han-${nv.id}`}>Hạn (để trống nếu không có)</label><NgayChon id={`sv-han-${nv.id}`} ariaLabel="Hạn" giaTri={han} onDoi={setHan} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O} htmlFor={`sv-kq-${nv.id}`}>Kết quả nộp trước 17h</label><input id={`sv-kq-${nv.id}`} value={ketQua} maxLength={1000} onChange={(e) => setKetQua(e.target.value)} className={O_NHAP} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O} htmlFor={`sv-link-${nv.id}`}>Link kết quả</label><input id={`sv-link-${nv.id}`} value={link} maxLength={1000} onChange={(e) => setLink(e.target.value)} className={O_NHAP} placeholder="Dán link file/ảnh đã nộp" /></div>
        <div><label className={NHAN_O}>Điểm người kèm chấm (1–5)</label><Chon ariaLabel="Điểm người kèm" giaTri={diem} onDoi={setDiem} trong="Chưa chấm" luaChon={[{ gia_tri: "", nhan: "Chưa chấm" }, ...["1", "2", "3", "4", "5"].map((x) => ({ gia_tri: x, nhan: x }))]} /></div>
        <div className="flex items-end pb-2"><Gat nhan="Đã báo cáo 17h" giaTriMacDinh={nv.daBaoCao} onDoi={setBaoCao} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O} htmlFor={`sv-nx-${nv.id}`}>Nhận xét người kèm</label><input id={`sv-nx-${nv.id}`} value={nhanXet} maxLength={1000} onChange={(e) => setNhanXet(e.target.value)} className={O_NHAP} /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" disabled={dang} className={NUT_CHU_NGUY} onClick={() => { if (window.confirm("Xoá việc này khỏi lộ trình của người này?")) lamViec(async () => { const k = await xoaNhiemVu(onbId, nv.id); if (!k.loi) dong(); return k; }); }}>Xoá việc</button>
        <div className="flex gap-2"><button type="button" className={NUT_PHU} onClick={dong}>Đóng</button>
          <button type="button" disabled={dang || !noiDung.trim()} className={NUT_CHINH} onClick={() => { const fd = new FormData(); fd.set("onb_id", onbId); fd.set("id", nv.id); fd.set("giai_doan", gd); fd.set("noi_dung", noiDung); fd.set("han", han); fd.set("ket_qua_nop", ketQua); fd.set("link_ket_qua", link); fd.set("da_bao_cao", baoCao ? "1" : "0"); fd.set("diem_nguoi_kem", diem); fd.set("nhan_xet_nguoi_kem", nhanXet); lamViec(async () => { const k = await suaNhiemVu(fd); if (!k.loi) dong(); return k; }); }}>{dang ? "Đang lưu" : "Lưu"}</button></div>
      </div>
    </div>
  );
}

function ThemViec({ onbId, gd, chang, lamViec }: { onbId: string; gd: string; chang: string | null; lamViec: (f: () => Promise<{ loi?: string }>) => void }) {
  const [mo, setMo] = useState(false);
  const [nd, setNd] = useState("");
  if (!mo) return <button type="button" onClick={() => setMo(true)} className="mt-2 inline-flex items-center gap-1 px-2 text-[13px] font-medium text-nhan-dam hover:underline"><Plus strokeWidth={1.8} className="h-3.5 w-3.5" />Thêm việc</button>;
  return (
    <div className="mt-2 flex gap-2"><input value={nd} onChange={(e) => setNd(e.target.value)} placeholder="Việc cần làm…" className={O_NHAP} aria-label="Việc cần làm" />
      <button type="button" className={NUT_CHINH} onClick={() => { const fd = new FormData(); fd.set("onb_id", onbId); fd.set("giai_doan", gd); if (chang) fd.set("chang", chang); fd.set("noi_dung", nd); lamViec(async () => { const k = await themNhiemVu(fd); if (!k.loi) { setNd(""); setMo(false); } return k; }); }}>Thêm</button></div>
  );
}

/** Áp lộ trình theo vị trí: thêm việc còn thiếu của bộ khớp vị trí (hoặc bộ chọn tay), không xoá việc đã tick xong. */
function ApLoTrinh({ onbId, bo, lamViec, dang }: { onbId: string; bo: BoChon; lamViec: (f: () => Promise<{ loi?: string }>) => void; dang: boolean }) {
  const [chon, setChon] = useState(bo.dangDung ?? bo.khop ?? "");
  const [boKhac, setBoKhac] = useState(false);
  const [bao, setBao] = useState<string>();
  if (!bo.ds.length) return null;
  const tenKhop = bo.ds.find((b) => b.id === bo.khop)?.ten;
  const tenDung = bo.ds.find((b) => b.id === bo.dangDung)?.ten;
  return (
    <div className="mb-5 rounded-nho border border-vien bg-giay-sang p-4">
      <p className="text-[14px] font-medium text-muc">Áp lộ trình theo vị trí</p>
      <p className="mt-1 text-[13px] text-muc-3">
        Vị trí “{bo.viTriGhep ?? "trống"}” {tenKhop ? `khớp bộ “${tenKhop}”.` : "chưa khớp bộ nào, chọn bộ bằng tay."}
        {tenDung ? ` Đang theo bộ “${tenDung}”.` : " Đang theo mẫu chung."} Chỉ thêm việc còn thiếu, việc đã tick xong luôn giữ.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-[260px] flex-1"><label className={NHAN_O}>Bộ lộ trình</label><Chon ariaLabel="Bộ lộ trình" giaTri={chon} onDoi={setChon} trong="Chọn bộ" luaChon={bo.ds.map((b) => ({ gia_tri: b.id, nhan: b.ten }))} /></div>
        <div className="pb-2"><Gat nhan="Bỏ việc chưa làm không thuộc bộ này" onDoi={setBoKhac} /></div>
        <button type="button" disabled={dang || !chon} className={NUT_CHINH} onClick={() => {
          if (boKhac && !window.confirm("Bỏ các việc CHƯA tick xong không thuộc bộ này (việc đã xong vẫn giữ)?")) return;
          const fd = new FormData(); fd.set("onb_id", onbId); fd.set("bo_id", chon); fd.set("bo_viec_khac", boKhac ? "1" : "0");
          lamViec(async () => { const k = await apLoTrinhTheoViTri(fd); setBao(k.loi ? undefined : `Đã thêm ${k.them ?? 0} việc.`); return k; });
        }}>{dang ? "Đang áp" : "Áp lộ trình"}</button>
      </div>
      {bao && <p role="status" className="mt-2 text-[13px] text-muc-2">{bao}</p>}
    </div>
  );
}

function FormDanhGia({ onbId, lamViec, dang }: { onbId: string; lamViec: (f: () => Promise<{ loi?: string }>) => void; dang: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} className="space-y-4 rounded-nho border border-vien bg-giay-sang p-4" onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA" && e.preventDefault()}>
      <input type="hidden" name="onb_id" value={onbId} />
      <p className="text-[14px] font-medium text-muc">Ghi đánh giá mới</p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div><label className={NHAN_O}>Mốc</label><Chon ten="moc" giaTriMacDinh="30 ngày" luaChon={["30 ngày", "60 ngày"].map((x) => ({ gia_tri: x, nhan: x }))} /></div>
        <div><label className={NHAN_O}>Người đánh giá</label><Chon ten="nguoi_danh_gia" giaTriMacDinh="Mentor" luaChon={["Mentor", "Quản lý", "Nhân sự"].map((x) => ({ gia_tri: x, nhan: x }))} /></div>
        <div><label className={NHAN_O}>Điểm (1–5)</label><input name="diem" inputMode="numeric" className={O_NHAP} placeholder="4" /></div>
        <div><label className={NHAN_O}>Kết quả</label><Chon ten="ket_qua" giaTriMacDinh="Đạt" luaChon={["Chờ", "Đạt", "Cần theo dõi", "Không đạt"].map((x) => ({ gia_tri: x, nhan: x }))} /></div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><label className={NHAN_O}>Điểm mạnh</label><textarea name="diem_manh" className={O_NHIEU_DONG} style={{ minHeight: 64 }} /></div>
        <div><label className={NHAN_O}>Cần cải thiện</label><textarea name="can_cai_thien" className={O_NHIEU_DONG} style={{ minHeight: 64 }} /></div>
      </div>
      <div className="flex justify-end"><button type="button" disabled={dang} className={NUT_CHINH} onClick={() => { const fd = new FormData(ref.current!); lamViec(async () => { const k = await luuDanhGiaThuViec(fd); if (!k.loi) ref.current?.reset(); return k; }); }}>Lưu đánh giá</button></div>
    </form>
  );
}

function FormTrangThai({ onb, nv, lamViec, dang }: { onb: Onb; nv: Tra[]; lamViec: (f: () => Promise<{ loi?: string }>) => void; dang: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [tk, setTk] = useState(onb.tkLark); const [gt, setGt] = useState(onb.gioiThieu);
  const lc = nv.map((x) => ({ gia_tri: x.id, nhan: x.ten }));
  return (
    <form ref={ref} className="space-y-4" onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA" && e.preventDefault()}>
      <input type="hidden" name="id" value={onb.id} />
      <input type="hidden" name="tk_lark_da_tao" value={tk ? "1" : "0"} /><input type="hidden" name="da_gioi_thieu_cong_ty" value={gt ? "1" : "0"} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><label className={NHAN_O}>Tình trạng thử việc</label><Chon ten="tinh_trang" giaTriMacDinh={onb.tinhTrang} luaChon={TINH_TRANG_ONB.map((x) => ({ gia_tri: x, nhan: x }))} /></div>
        <div><label className={NHAN_O}>Hồ sơ cá nhân</label><Chon ten="trang_thai_ho_so" giaTriMacDinh={onb.hoSo} luaChon={TT_HO_SO.map((x) => ({ gia_tri: x, nhan: x }))} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O}>Hồ sơ nhân viên của người này</label><Chon ten="nhan_vien_id" trong="Chọn" giaTriMacDinh={onb.nhanVienId ?? ""} luaChon={lc} /><p className="mt-1 text-[12px] text-muc-3">Gắn rồi thì người này tự tick việc của mình ở mục “Lộ trình thử việc của tôi”.</p></div>
        <div><label className={NHAN_O}>Quản lý trực tiếp</label><Chon ten="quan_ly_id" trong="Chọn" giaTriMacDinh={onb.quanLyId ?? ""} luaChon={lc} /></div>
        <div><label className={NHAN_O}>Mentor</label><Chon ten="mentor_id" trong="Chọn" giaTriMacDinh={onb.mentorId ?? ""} luaChon={lc} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O}>Thông tin còn thiếu</label><input name="thong_tin_con_thieu" defaultValue={onb.conThieu ?? ""} className={O_NHAP} placeholder="VD: thiếu CCCD mặt sau, sổ BHXH" /></div>
        <div className="flex flex-wrap gap-x-8 gap-y-3 sm:col-span-2"><Gat nhan="Đã tạo tài khoản hệ thống" giaTriMacDinh={onb.tkLark} onDoi={setTk} /><Gat nhan="Đã giới thiệu công ty" giaTriMacDinh={onb.gioiThieu} onDoi={setGt} /></div>
        <div className="sm:col-span-2"><label className={NHAN_O}>Ghi chú</label><textarea name="ghi_chu" defaultValue={onb.ghiChu ?? ""} className={O_NHIEU_DONG} style={{ minHeight: 64 }} /></div>
      </div>
      <div className="flex justify-end gap-2.5"><button type="button" disabled={dang} className={NUT_CHINH} onClick={() => { const fd = new FormData(ref.current!); lamViec(() => capNhatOnb(fd)); }}>Lưu trạng thái</button></div>
    </form>
  );
}
