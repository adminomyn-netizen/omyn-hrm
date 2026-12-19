import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { NGUON_DAT_HANG, QT_01_01, VHSP_DIEU_9 } from "@/lib/quy-trinh-nguon";

/** Khung "Quy trình" chỉ đọc: các bước thật của QT.01.01 và 4 giai đoạn khoá chéo của QC-VHSP Điều 9, mỗi dòng có mã nguồn. Không ai sửa ở đây. */
export function KhungQuyTrinh() {
  return (
    <MucTrang tieuDe="Quy trình (chỉ đọc, theo văn bản gốc)">
      <div className="space-y-6 text-[14px]">
        <details open className="group">
          <summary className="cursor-pointer list-none font-semibold text-muc">
            {QT_01_01.ma} · {QT_01_01.ten}
            <span className="ml-2 align-middle"><NhanTrangThai kieu="cho">Bản soạn</NhanTrangThai></span>
          </summary>
          <p className="mt-1.5 text-[13px] text-muc-3">{QT_01_01.tinhTrang}</p>
          <ol className="mt-3 divide-y divide-vien border-y border-vien">
            {QT_01_01.buoc.map((b) => (
              <li key={b.ma} className="grid gap-1 py-2.5 sm:grid-cols-[110px_1fr]">
                <span className="text-[12px] font-medium text-nhan-dam">{b.ma}</span>
                <div>
                  <p className="text-muc">{b.viec}</p>
                  <p className="mt-0.5 text-[12px] text-muc-3">Ai làm: {b.ai} · Thời hạn: {b.han}{b.bieuMau ? ` · Biểu mẫu: ${b.bieuMau}` : ""}</p>
                </div>
              </li>
            ))}
          </ol>
        </details>
        <details className="group">
          <summary className="cursor-pointer list-none font-semibold text-muc">{VHSP_DIEU_9.ma} · Phát triển sản phẩm mới (QT17): 04 giai đoạn khoá chéo</summary>
          <p className="mt-1.5 text-[13px] text-muc-2">{VHSP_DIEU_9.dan}</p>
          <ol className="mt-3 divide-y divide-vien border-y border-vien">
            {VHSP_DIEU_9.giaiDoan.map((g) => (
              <li key={g.ma} className="grid gap-1 py-2.5 sm:grid-cols-[110px_1fr]">
                <span className="text-[12px] font-medium text-nhan-dam">{g.ma}</span>
                <div><p className="font-medium text-muc">{g.ten}</p><p className="mt-0.5 text-muc-2">{g.viec}</p></div>
              </li>
            ))}
          </ol>
        </details>
        <details className="group">
          <summary className="cursor-pointer list-none font-semibold text-muc">Căn cứ của các điều kiện chặn trên màn này</summary>
          <ul className="mt-3 divide-y divide-vien border-y border-vien">
            {Object.values(NGUON_DAT_HANG).map((n, i) => (
              <li key={i} className="grid gap-1 py-2.5 sm:grid-cols-[170px_1fr]">
                <span className="text-[12px] font-medium text-nhan-dam">{n.ma}</span>
                <p className="text-muc-2">{n.cau}</p>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </MucTrang>
  );
}
