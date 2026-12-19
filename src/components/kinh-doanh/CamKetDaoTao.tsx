import { MucTrang } from "@/components/ui/MucTrang";
import { KD_DIEU_5_3, NGUON_DAO_TAO } from "@/lib/quy-trinh-nguon";

/** Cam kết đào tạo với đại lý theo QC-KD-2026 Điều 5.3 và quy định duyệt tài liệu (chỉ đọc), kèm ghi chú giáo trình còn chờ. */
export function CamKetDaoTao() {
  return (
    <MucTrang tieuDe="Cam kết với đại lý (chỉ đọc)" phai={<span className="text-muc-3">{KD_DIEU_5_3.ma}</span>}>
      <div className="space-y-4 text-[14px]">
        <p className="rounded-nho border border-canh-bao/40 bg-canh-bao-nen px-4 py-3 font-medium text-canh-bao">Giáo trình đào tạo: chờ chị Linh / Trưởng phòng Marketing gửi.</p>
        <div>
          <p className="font-medium text-muc">{KD_DIEU_5_3.ten}</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muc-2">{KD_DIEU_5_3.y.map((y) => <li key={y}>{y}</li>)}</ul>
        </div>
        <div className="border-t border-vien pt-3">
          <p className="text-[12px] font-medium text-nhan-dam">{NGUON_DAO_TAO.omyn10_1.ma}</p>
          <p className="mt-1 text-muc-2">{NGUON_DAO_TAO.omyn10_1.cau}</p>
        </div>
      </div>
    </MucTrang>
  );
}
