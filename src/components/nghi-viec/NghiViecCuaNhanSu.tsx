import Link from "next/link";
import { MucTrang } from "@/components/ui/MucTrang";
import { dbHr } from "@/lib/hr-db";
import { MAU_NGHI_VIEC, type MaMauNghiViec } from "@/lib/mau-nghi-viec";

const dMY = (s: string) => s.split("-").reverse().join("/");

/** Trên hồ sơ nhân sự: hồ sơ nghỉ việc của người này (nếu có) kèm 3 văn bản in đã điền sẵn. Chưa có thì không hiện gì. */
export async function NghiViecCuaNhanSu({ nhanVienId }: { nhanVienId: string }) {
  const { data } = await dbHr().from("nghi_viec").select("id, trang_thai, ngay_lam_viec_cuoi").eq("nhan_vien_id", nhanVienId).order("tao_luc", { ascending: false });
  const ds = (data ?? []) as { id: string; trang_thai: string; ngay_lam_viec_cuoi: string }[];
  if (ds.length === 0) return null;
  return (
    <MucTrang tieuDe="Nghỉ việc">
      <ul className="space-y-3">
        {ds.map((h) => (
          <li key={h.id} className="text-[14px] text-muc">
            <Link href={`/nghi-viec/${h.id}`} className="font-medium text-nhan-dam underline-offset-4 hover:underline">Hồ sơ nghỉ việc</Link>
            <span className="text-muc-3"> · {h.trang_thai} · làm việc đến {dMY(h.ngay_lam_viec_cuoi)}</span>
            <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {(Object.keys(MAU_NGHI_VIEC) as MaMauNghiViec[]).map((k) => <Link key={k} href={`/nghi-viec/${h.id}/in/${k}`} className="text-nhan-dam underline-offset-4 hover:underline">{MAU_NGHI_VIEC[k]}</Link>)}
            </span>
          </li>
        ))}
      </ul>
    </MucTrang>
  );
}
