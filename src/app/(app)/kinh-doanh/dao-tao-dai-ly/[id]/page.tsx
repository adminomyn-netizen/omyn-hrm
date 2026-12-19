export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { TepDinhKem } from "@/components/hr/TepDinhKem";
import { DongThamDu, FormBuoi, MoiDaiLy, type GiaTriBuoi } from "@/components/kinh-doanh/DaoTaoDaiLy";
import { CamKetDaoTao } from "@/components/kinh-doanh/CamKetDaoTao";
import { yeuCauQuyenSo } from "@/lib/quyen-nghiep-vu";
import { quyenTep } from "@/lib/tep-dinh-kem-data";
import { dbHr } from "@/lib/hr-db";
import { ngayVN } from "@/lib/dinh-dang";
import { laUuid } from "@/lib/nhat-ky";
import { NGUON_DAO_TAO } from "@/lib/quy-trinh-nguon";

type ThamDu = { id: string; dai_ly_id: string; trang_thai: string; phan_hoi: string | null; xac_nhan_luc: string | null };

export default async function TrangBuoiDaoTao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!laUuid(id)) notFound();
  const { nd, chiXem } = await yeuCauQuyenSo("Kinh doanh");
  const db = dbHr();
  const { data: b } = await db.from("kd_dao_tao_dai_ly").select("*").eq("id", id).maybeSingle();
  if (!b) notFound();
  const buoi = b as GiaTriBuoi & { id: string; chu_de: string; ngay: string; trang_thai: string; hinh_thuc: string };
  const [td, dl, nv, qTep] = await Promise.all([
    db.from("kd_dao_tao_dai_ly_tham_du").select("id, dai_ly_id, trang_thai, phan_hoi, xac_nhan_luc").eq("buoi_id", id).order("tao_luc"),
    db.from("kd_dai_ly").select("id, ten, loai, trang_thai").order("ten"),
    db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
    quyenTep(nd, "dao-tao-dai-ly"),
  ]);
  const dsTd = (td.data ?? []) as ThamDu[];
  const dsDl = (dl.data ?? []) as { id: string; ten: string; loai: string; trang_thai: string }[];
  const tenDl = new Map(dsDl.map((x) => [x.id, x.ten]));
  const daMoi = new Set(dsTd.map((t) => t.dai_ly_id));
  const conMoi = dsDl.filter((x) => x.trang_thai === "Đang hợp tác" && !daMoi.has(x.id)).map((x) => ({ id: x.id, ten: `${x.ten} (${x.loai})` }));
  const dsNv = ((nv.data ?? []) as { id: string; ho_ten: string; ma_nhan_vien: string | null }[]).map((x) => ({ id: x.id, ten: x.ma_nhan_vien ? `${x.ho_ten} (${x.ma_nhan_vien})` : x.ho_ten }));
  const tenNv = new Map(dsNv.map((x) => [x.id, x.ten]));
  const huy = buoi.trang_thai === "Huỷ";

  return (
    <>
      <TieuDeTrang tieuDe={buoi.chu_de} phu={<><Link href="/kinh-doanh/dao-tao-dai-ly" className="text-nhan-dam hover:underline">← Đào tạo đại lý</Link><span className="mx-2 text-vien-dam">·</span>{ngayVN(buoi.ngay)} · {buoi.hinh_thuc}</>}>
        <NhanTrangThai>{buoi.trang_thai}</NhanTrangThai>
      </TieuDeTrang>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <MucTrang tieuDe="Tài liệu đào tạo" phai={<span className="text-muc-3">{NGUON_DAO_TAO.omyn10_1.ma}</span>}>
            <p className="mb-3 text-[14px]">
              {buoi.tai_lieu_da_duyet
                ? <span className="text-muc-2">Đã được Bộ phận Vận hành duyệt{buoi.nguoi_duyet_tai_lieu_id ? `: ${tenNv.get(buoi.nguoi_duyet_tai_lieu_id) ?? "—"}` : ""}{buoi.ngay_duyet_tai_lieu ? `, ngày ${ngayVN(buoi.ngay_duyet_tai_lieu)}` : ""}.</span>
                : <span className="text-canh-bao">Chưa được Bộ phận Vận hành duyệt. Buổi chưa ghi được Đã diễn ra.</span>}
            </p>
            {buoi.link_tai_lieu && <p className="mb-3 text-[14px]"><a href={buoi.link_tai_lieu} target="_blank" rel="noopener noreferrer" className="text-nhan-dam underline">Mở link tài liệu</a></p>}
            {qTep.muc ? <TepDinhKem man="dao-tao-dai-ly" dongId={buoi.id} tieuDe="Tệp tài liệu" /> : null}
          </MucTrang>
          <MucTrang tieuDe={`Đại lý tham dự (${dsTd.length})`}>
            {dsTd.length ? (
              <ul className="mb-4 divide-y divide-vien">{dsTd.map((t) => <DongThamDu key={t.id} d={t} ten={tenDl.get(t.dai_ly_id) ?? "—"} chiXem={chiXem || huy} />)}</ul>
            ) : <p className="mb-4 text-[14px] text-muc-3">Chưa mời đại lý nào.</p>}
            {!chiXem && !huy && <MoiDaiLy buoiId={buoi.id} daiLy={conMoi} />}
          </MucTrang>
          {!chiXem && <MucTrang tieuDe="Sửa buổi"><FormBuoi gt={buoi} nv={dsNv} /></MucTrang>}
        </div>
        <div className="min-w-0"><CamKetDaoTao /></div>
      </div>
    </>
  );
}
