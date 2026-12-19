export const dynamic = "force-dynamic";

import Link from "next/link";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { FormBuoi } from "@/components/kinh-doanh/DaoTaoDaiLy";
import { CamKetDaoTao } from "@/components/kinh-doanh/CamKetDaoTao";
import { yeuCauQuyenSo } from "@/lib/quyen-nghiep-vu";
import { dbHr } from "@/lib/hr-db";
import { ngayVN } from "@/lib/dinh-dang";

type Buoi = { id: string; chu_de: string; hinh_thuc: string; ngay: string; nguoi_dao_tao_id: string | null; nguoi_dao_tao_ngoai: string | null; tai_lieu_da_duyet: boolean; trang_thai: string };

/** Đào tạo đại lý: các buổi Online qua Zoom / Offline tại cơ sở đối tác, tài liệu đã được Vận hành duyệt chưa, số đại lý mời, xác nhận, tham dự. */
export default async function TrangDaoTaoDaiLy() {
  const { chiXem } = await yeuCauQuyenSo("Kinh doanh");
  const db = dbHr();
  const [buoi, td, nv] = await Promise.all([
    db.from("kd_dao_tao_dai_ly").select("id, chu_de, hinh_thuc, ngay, nguoi_dao_tao_id, nguoi_dao_tao_ngoai, tai_lieu_da_duyet, trang_thai").order("ngay", { ascending: false }).limit(300),
    db.from("kd_dao_tao_dai_ly_tham_du").select("buoi_id, trang_thai"),
    db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
  ]);
  const ds = (buoi.data ?? []) as Buoi[];
  const dsNv = ((nv.data ?? []) as { id: string; ho_ten: string; ma_nhan_vien: string | null }[]).map((x) => ({ id: x.id, ten: x.ma_nhan_vien ? `${x.ho_ten} (${x.ma_nhan_vien})` : x.ho_ten }));
  const tenNv = new Map(dsNv.map((x) => [x.id, x.ten]));
  const dem = new Map<string, { moi: number; xacNhan: number; thamDu: number }>();
  for (const t of (td.data ?? []) as { buoi_id: string; trang_thai: string }[]) {
    const d = dem.get(t.buoi_id) ?? { moi: 0, xacNhan: 0, thamDu: 0 };
    d.moi++;
    if (t.trang_thai === "Đã xác nhận tham dự") d.xacNhan++;
    if (t.trang_thai === "Đã tham dự") d.thamDu++;
    dem.set(t.buoi_id, d);
  }
  return (
    <>
      <TieuDeTrang tieuDe="Đào tạo đại lý" phu="Buổi đào tạo cho đại lý theo cam kết ở quy chế bán hàng: hình thức, người đào tạo, tài liệu đã được Vận hành duyệt chưa, đại lý nào xác nhận, tham dự và phản hồi.">
        <Link href="/hr/dai-ly-khach-si" className="nut-vang rounded-nho px-3.5 py-2 text-[14px] font-medium">Đại lý và khách sỉ</Link>
      </TieuDeTrang>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <MucTrang tieuDe={`Các buổi đào tạo (${ds.length})`}>
            {ds.length ? (
              <ul className="divide-y divide-vien">
                {ds.map((b) => { const d = dem.get(b.id) ?? { moi: 0, xacNhan: 0, thamDu: 0 }; return (
                  <li key={b.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/kinh-doanh/dao-tao-dai-ly/${b.id}`} className="text-[15px] font-medium text-nhan-dam hover:underline">{b.chu_de}</Link>
                      <p className="mt-0.5 text-[13px] text-muc-2">{ngayVN(b.ngay)} · {b.hinh_thuc} · {b.nguoi_dao_tao_id ? tenNv.get(b.nguoi_dao_tao_id) ?? "—" : b.nguoi_dao_tao_ngoai ?? "—"}</p>
                      <p className="mt-0.5 text-[13px] text-muc-3">Mời {d.moi} · xác nhận {d.xacNhan} · tham dự {d.thamDu}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <NhanTrangThai kieu={b.tai_lieu_da_duyet ? "tot" : "cho"}>{b.tai_lieu_da_duyet ? "Tài liệu đã duyệt" : "Tài liệu chưa duyệt"}</NhanTrangThai>
                      <NhanTrangThai>{b.trang_thai}</NhanTrangThai>
                    </div>
                  </li>
                ); })}
              </ul>
            ) : <p className="text-[14px] text-muc-3">Chưa có buổi đào tạo nào.{chiXem ? "" : " Tạo buổi đầu tiên ở khung bên dưới."}</p>}
          </MucTrang>
          {!chiXem && <MucTrang tieuDe="Tạo buổi đào tạo"><FormBuoi nv={dsNv} /></MucTrang>}
        </div>
        <div className="min-w-0"><CamKetDaoTao /></div>
      </div>
    </>
  );
}
