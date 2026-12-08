export const dynamic = "force-dynamic";

import { LoTrinhCuaToi } from "@/components/hr/LoTrinhCuaToi";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { layNguoiDungDaDuyet } from "@/lib/auth";
import { layNhanVienIdTheoUser } from "@/lib/data";
import { dbHr } from "@/lib/hr-db";
import { homNayVN, ngayThuViec } from "@/lib/onboarding";

/** Lộ trình thử việc của chính mình: tự tick việc đã làm, đánh dấu đã báo cáo 17h, dán link kết quả. */
export default async function TrangLoTrinhCuaToi() {
  const nd = await layNguoiDungDaDuyet();
  const nvId = await layNhanVienIdTheoUser(nd.id);
  const db = dbHr();
  const { data: o } = nvId
    ? await db.from("theo_doi_onboarding").select("id, ngay_bat_dau, so_ngay_thu_viec").eq("nhan_vien_id", nvId).order("ngay_bat_dau", { ascending: false }).limit(1).maybeSingle()
    : { data: null };
  if (!o) {
    return (
      <>
        <TieuDeTrang tieuDe="Lộ trình thử việc của tôi" />
        <p className="max-w-[560px] text-[15px] leading-relaxed text-muc-2">Bạn chưa có lộ trình thử việc nào được gắn với tài khoản. Nếu bạn đang thử việc, nhờ phòng Hành chính nhân sự gắn hồ sơ của bạn vào lộ trình (mục Onboarding, phần Hồ sơ & trạng thái).</p>
      </>
    );
  }
  const { data: nvu } = await db.from("onb_nhiem_vu").select("*").eq("onb_id", o.id).order("thu_tu");
  return (
    <>
      <TieuDeTrang tieuDe="Lộ trình thử việc của tôi" phu="Làm xong việc nào thì tick việc đó, đánh dấu đã báo cáo 17h và dán link hoặc ghi chú, dẫn chứng (việc không gắn được link). Người kèm chấm điểm, nhận xét." />
      <LoTrinhCuaToi
        batDau={o.ngay_bat_dau}
        soNgay={o.so_ngay_thu_viec}
        ngayThu={ngayThuViec(o.ngay_bat_dau, homNayVN())}
        nhiemVu={(nvu ?? []).map((n) => ({
          id: n.id, giaiDoan: n.giai_doan, noiDung: n.noi_dung, han: n.han, xong: n.xong, ngayThu: n.ngay_thu, chang: n.chang,
          ketQuaNop: n.ket_qua_nop, tieuChiDat: n.tieu_chi_dat, lamCung: n.lam_cung, linkKetQua: n.link_ket_qua, ghiChu: n.ghi_chu_nguoi_lam ?? null, daBaoCao: n.da_bao_cao,
          diem: n.diem_nguoi_kem, nhanXet: n.nhan_xet_nguoi_kem,
        }))}
      />
    </>
  );
}
