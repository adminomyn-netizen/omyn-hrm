import Link from "next/link";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { NUT_CHU } from "@/components/ui/dinh-dang";
import { GanUngVien, NutMoTep } from "@/components/nhan-su/GanUngVien";
import { layHanhTrinh, type HanhTrinh } from "@/lib/hanh-trinh-data";
import { thangNhapHopLe } from "@/lib/kpi";
import { homNayVN } from "@/lib/onboarding";
import { ngayVN, tienVN } from "@/lib/dinh-dang";

const thangVN = (t: string) => `${t.slice(5, 7)}/${t.slice(0, 4)}`;

/** Một bước trong hành trình: số thứ tự, tên, trạng thái, vài thông tin chính, lối sang màn đầy đủ. */
function Buoc({ so, ten, trangThai, children, lienKet }: { so: number; ten: string; trangThai: React.ReactNode; children: React.ReactNode; lienKet?: React.ReactNode }) {
  return (
    <li className="the-noi the-noi-thap flex min-w-0 flex-col p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-muc">
          <span aria-hidden className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-nho bg-nhan-nhat text-[12px] font-semibold tabular-nums text-nhan-dam">{so}</span>
          {ten}
        </h3>
        {trangThai}
      </div>
      <div className="min-w-0 flex-1 space-y-1 text-[13px] text-muc-2">{children}</div>
      {lienKet && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-vien pt-2.5">{lienKet}</div>}
    </li>
  );
}

const Dong = ({ nhan, children }: { nhan: string; children: React.ReactNode }) => (
  <p className="flex flex-wrap gap-x-1.5"><span className="text-muc-3">{nhan}</span><span className="min-w-0 font-medium text-muc">{children}</span></p>
);
const Trong = ({ children }: { children: React.ReactNode }) => <p className="text-muc-3">{children}</p>;
const TheoTen = () => <span className="text-[12px] text-muc-3">(khớp theo tên)</span>;

function BuocCv({ td, nvId }: { td: NonNullable<HanhTrinh["tuyenDung"]>; nvId: string }) {
  const uv = td.ungVien;
  return (
    <Buoc
      so={1}
      ten="CV"
      trangThai={uv ? <NhanTrangThai kieu="tot">Đã gắn</NhanTrangThai> : td.goiY ? <NhanTrangThai kieu="cho">Có gợi ý</NhanTrangThai> : <NhanTrangThai>Chưa gắn</NhanTrangThai>}
      lienKet={uv ? <Link href={`/tuyen-dung?tab=tin&tin=${uv.tin_tuyen_dung_id}`} className={NUT_CHU}>Mở ở Tuyển dụng</Link> : undefined}
    >
      {!td.daCoCotLienKet ? (
        <Trong>Chức năng gắn ứng viên đang chờ cập nhật cơ sở dữ liệu.</Trong>
      ) : uv ? (
        <>
          <Dong nhan="Ứng viên">{uv.ho_ten}{uv.vi_tri ? ` · ${uv.vi_tri}` : ""}</Dong>
          <Dong nhan="Nhận hồ sơ">{ngayVN(uv.ngay_nhan_ho_so) || "Chưa ghi"}{uv.nguon ? ` · ${uv.nguon}` : ""}</Dong>
          {uv.link_cv && <p><a href={uv.link_cv} target="_blank" rel="noopener noreferrer" className={NUT_CHU}>Link CV</a></p>}
          {td.tepCv.map((t) => <p key={t.id} className="min-w-0"><span className="text-muc-3">{t.loai_giay}: </span><NutMoTep tepId={t.id} ten={t.ten_tep} /></p>)}
          {!uv.link_cv && td.tepCv.length === 0 && <Trong>Ứng viên chưa có link hay tệp CV.</Trong>}
          <GanUngVien nhanVienId={nvId} luaChon={td.luaChon} daGan={uv.id} goiYId={null} />
        </>
      ) : (
        <>
          <Trong>{td.goiY ? <>Gợi ý: <strong className="font-medium text-muc">{td.goiY.ho_ten}</strong> (khớp {td.goiY.lyDo.join(", ")}).</> : "Chưa gắn với ứng viên nào ở Tuyển dụng."}</Trong>
          <GanUngVien nhanVienId={nvId} luaChon={td.luaChon} daGan={null} goiYId={td.goiY?.id ?? null} />
        </>
      )}
    </Buoc>
  );
}

function BuocPhongVan({ td }: { td: NonNullable<HanhTrinh["tuyenDung"]> }) {
  const uv = td.ungVien;
  const moi = td.phongVan[0];
  return (
    <Buoc
      so={2}
      ten="Phỏng vấn"
      trangThai={moi ? <NhanTrangThai>{moi.ketQua}</NhanTrangThai> : <NhanTrangThai>Chưa có</NhanTrangThai>}
      lienKet={uv ? <Link href={`/tuyen-dung?tab=tin&tin=${uv.tin_tuyen_dung_id}`} className={NUT_CHU}>{td.phongVan.length ? "Xem phiếu phỏng vấn" : "Tạo phiếu phỏng vấn"}</Link> : <Link href="/hr/lich-phong-van" className={NUT_CHU}>Lịch phỏng vấn</Link>}
    >
      {td.phongVan.length === 0 ? <Trong>{uv ? "Chưa có phiếu hay lịch phỏng vấn nào." : "Gắn ứng viên ở mục CV để thấy phiếu phỏng vấn."}</Trong> : (
        <ul className="space-y-1">
          {td.phongVan.slice(0, 4).map((p, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-1.5"><span className="font-medium text-muc">{p.vong}</span><span className="text-muc-3">· {ngayVN(p.ngay)} · {p.loai === "Phiếu đánh giá" ? "phiếu" : "lịch"} ·</span><span>{p.ketQua}</span>{p.theoTen && <TheoTen />}</li>
          ))}
          {td.phongVan.length > 4 && <li className="text-muc-3">và {td.phongVan.length - 4} buổi khác</li>}
        </ul>
      )}
    </Buoc>
  );
}

function BuocOffer({ td }: { td: NonNullable<HanhTrinh["tuyenDung"]> }) {
  const o = td.offer;
  return (
    <Buoc
      so={3}
      ten="Offer"
      trangThai={o ? <NhanTrangThai>{o.trang_thai}</NhanTrangThai> : <NhanTrangThai>Chưa có</NhanTrangThai>}
      lienKet={o ? <><Link href={`/thu-moi-nhan-viec/${o.id}`} className={NUT_CHU}>Xem và in thư mời</Link><Link href="/hr/offer-tuyen-dung" className={NUT_CHU}>Danh sách offer</Link></> : <Link href="/hr/offer-tuyen-dung" className={NUT_CHU}>Tạo offer</Link>}
    >
      {o ? (
        <>
          <Dong nhan="Vị trí">{o.vi_tri} {o.theoTen && <TheoTen />}</Dong>
          <Dong nhan="Lương đề xuất">{o.luong_de_xuat != null ? tienVN(o.luong_de_xuat) : "Chưa ghi"}</Dong>
          <Dong nhan="Gửi / nhận việc">{ngayVN(o.ngay_gui) || "…"} → {ngayVN(o.ngay_nhan_viec) || "…"}</Dong>
          {o.loai_hop_dong && <Dong nhan="Hình thức">{o.loai_hop_dong}</Dong>}
        </>
      ) : <Trong>Chưa có thư mời nhận việc cho người này.</Trong>}
    </Buoc>
  );
}

function BuocThuViec({ tv, quanTri, so }: { tv: HanhTrinh["thuViec"]; quanTri: boolean; so: number }) {
  const o = tv.onb;
  const nhan = o?.tinhTrang ?? (tv.trangThai === "Đang làm" ? "Chính thức" : tv.trangThai);
  return (
    <Buoc
      so={so}
      ten="Thử việc"
      trangThai={<NhanTrangThai kieu={nhan === "Chính thức" || nhan === "Đạt, lên chính thức" ? "tot" : nhan === "Đang thử việc" || nhan === "Thử việc" ? "cho" : "tram"}>{nhan}</NhanTrangThai>}
      lienKet={quanTri ? (o ? <Link href={`/hr/onboarding/${o.id}`} className={NUT_CHU}>Mở lộ trình thử việc</Link> : <Link href="/hr/onboarding" className={NUT_CHU}>Tạo lộ trình thử việc</Link>) : undefined}
    >
      <Dong nhan="Trạng thái hồ sơ">{tv.trangThai === "Đang làm" ? "Chính thức" : tv.trangThai}{tv.ngayVaoLam ? ` · vào làm ${ngayVN(tv.ngayVaoLam)}` : ""}</Dong>
      {o ? (
        <>
          <Dong nhan="Thử việc">{ngayVN(o.batDau)} → {ngayVN(o.ketThuc)} {quanTri && o.theoTen && <TheoTen />}</Dong>
          {o.tinhTrang === "Đang thử việc" && o.ngayThu >= 1 && <Dong nhan="Hôm nay">ngày {Math.min(o.ngayThu, o.soNgay)}/{o.soNgay}{o.ngayThu > o.soNgay ? " (đã qua mốc, cần chốt kết quả)" : ""}</Dong>}
          {quanTri && <Dong nhan="Lộ trình">{o.tienDo.tong ? `${o.tienDo.xong}/${o.tienDo.tong} việc xong (${o.tienDo.phanTram}%)` : "Chưa có việc nào"}</Dong>}
          {quanTri && o.danhGia && <Dong nhan="Đánh giá gần nhất">{o.danhGia}</Dong>}
        </>
      ) : <Trong>{quanTri ? "Chưa có lộ trình thử việc." : "Chưa có lộ trình thử việc trên phần mềm."}</Trong>}
    </Buoc>
  );
}

function BuocHopDong({ hd }: { hd: NonNullable<HanhTrinh["hopDong"]> }) {
  const homNay = homNayVN();
  const hieuLuc = hd.ds.find((h) => h.trang_thai === "Đang hiệu lực") ?? hd.ds.find((h) => h.trang_thai !== "Đã chấm dứt" && h.trang_thai !== "Chờ ký" && h.tu_ngay <= homNay && (!h.den_ngay || h.den_ngay >= homNay));
  const chinh = hieuLuc ?? hd.ds[0];
  return (
    <Buoc
      so={5}
      ten="Hợp đồng"
      trangThai={chinh ? <NhanTrangThai>{chinh.trang_thai}</NhanTrangThai> : <NhanTrangThai kieu="loi">Chưa có</NhanTrangThai>}
      lienKet={<>{chinh && <Link href={`/in-hop-dong-lao-dong/${chinh.id}`} className={NUT_CHU}>Xem và in hợp đồng</Link>}<Link href="/hr/hop-dong-lao-dong" className={NUT_CHU}>{hd.ds.length ? "Quản lý hợp đồng" : "Thêm hợp đồng"}</Link></>}
    >
      {chinh ? (
        <>
          <Dong nhan={hieuLuc ? "Đang áp dụng" : "Gần nhất"}>{chinh.loai} · lần {chinh.lan}{chinh.so_hop_dong ? ` · số ${chinh.so_hop_dong}` : ""}</Dong>
          <Dong nhan="Thời hạn">{ngayVN(chinh.tu_ngay)} → {chinh.den_ngay ? ngayVN(chinh.den_ngay) : "không thời hạn"}</Dong>
          {hd.ds.length > 1 && <Dong nhan="Tổng số">{hd.ds.length} hợp đồng</Dong>}
        </>
      ) : null}
      {hd.canhBao.map((c, i) => <p key={i} className={c.muc === "loi" ? "text-loi" : "text-canh-bao"}>{c.noiDung}</p>)}
    </Buoc>
  );
}

function BuocKpi({ kpi, so }: { kpi: HanhTrinh["kpi"]; so: number }) {
  const d = kpi.diem;
  const href = thangNhapHopLe(kpi.thang, homNayVN()) ? `/kpi/thang?thang=${kpi.thang}` : "/kpi/thang";
  return (
    <Buoc
      so={so}
      ten="KPI"
      trangThai={d.diem !== null ? <NhanTrangThai kieu={d.diem >= 80 ? "tot" : d.diem >= 50 ? "cho" : "loi"}>{d.diem.toLocaleString("vi-VN")} điểm</NhanTrangThai> : <NhanTrangThai>Chưa chấm</NhanTrangThai>}
      lienKet={<Link href={href} className={NUT_CHU}>Xem KPI tháng</Link>}
    >
      <Dong nhan="Cơ chế">{kpi.coChe ?? "Chưa có cơ chế KPI cho vị trí này"}</Dong>
      {d.diem !== null ? (
        <>
          <Dong nhan={kpi.laThangNay ? "Tháng này" : `Tháng ${thangVN(kpi.thang)}`}>{d.diem.toLocaleString("vi-VN")}% hoàn thành · đã chấm {d.daCham}/{d.tong} nhóm</Dong>
          {kpi.mucHuong !== null && <Dong nhan="Mức hưởng KPI">{kpi.mucHuong}%</Dong>}
        </>
      ) : <Trong>{kpi.coChe ? `Tháng ${thangVN(kpi.thang)} chưa được chấm.` : "Thiết lập cơ chế KPI theo vị trí rồi Ban lãnh đạo chấm hằng tháng."}</Trong>}
    </Buoc>
  );
}

/** Hành trình nhân sự trên hồ sơ từng người, cùng một khung cho mọi người: CV → Phỏng vấn → Offer → Thử việc → Hợp đồng → KPI.
 * Quản trị/Kỹ thuật thấy đủ 6 bước; nhân viên tự xem hồ sơ chỉ thấy thử việc và KPI của mình. */
export async function HanhTrinhNhanSu({ nhanVienId, quanTri }: { nhanVienId: string; quanTri: boolean }) {
  const ht = await layHanhTrinh(nhanVienId, quanTri);
  if (!ht) return null;
  return (
    <section aria-label="Hành trình nhân sự" className="mb-10">
      <h2 className="mb-1 text-[17px] font-semibold text-muc">Hành trình nhân sự</h2>
      <p className="mb-4 text-[13px] text-muc-3">{quanTri ? "Từ CV ở Tuyển dụng đến phỏng vấn, offer, thử việc, hợp đồng và KPI. Mỗi bước mở sang màn đầy đủ để xem hoặc tạo mới." : "Thử việc và KPI của bạn. Các bước tuyển dụng và hợp đồng do phòng Hành chính nhân sự quản lý."}</p>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ht.tuyenDung && <BuocCv td={ht.tuyenDung} nvId={ht.nhanVienId} />}
        {ht.tuyenDung && <BuocPhongVan td={ht.tuyenDung} />}
        {ht.tuyenDung && <BuocOffer td={ht.tuyenDung} />}
        <BuocThuViec tv={ht.thuViec} quanTri={quanTri} so={quanTri ? 4 : 1} />
        {ht.hopDong && <BuocHopDong hd={ht.hopDong} />}
        <BuocKpi kpi={ht.kpi} so={quanTri ? 6 : 2} />
      </ol>
    </section>
  );
}
