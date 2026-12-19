export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { layLinkNoiQuy } from "@/app/(app)/noi-quy/actions";
import { linkTepAction } from "@/app/(app)/hr/tep-actions";
import { NutTaiVeXem } from "@/components/ui/NutTaiVeXem";
import { dbHr } from "@/lib/hr-db";
import { dungXemTruoc } from "@/lib/xem-truoc";

/** Xem trước tài liệu ngay trên web (chị Phượng xin 19/12/2026: nhiều khi chỉ cần xem, không cần tải). Quyền giữ nguyên như nút Tải về của từng nơi. */
export default async function TrangXemTaiLieu({ params, searchParams }: { params: Promise<{ nguon: string; id: string }>; searchParams: Promise<{ ve?: string }> }) {
  const { nguon, id } = await params;
  const { ve } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id) || (nguon !== "noi-quy" && nguon !== "tep")) notFound();
  let ten = "", tieuDe = "", url = "";
  if (nguon === "noi-quy") {
    const r = await layLinkNoiQuy(id, false);
    if ("loi" in r) notFound();
    const { data } = await dbHr().from("noi_quy_tai_lieu").select("ten").eq("id", id).maybeSingle();
    ten = r.ten; url = r.url; tieuDe = (data?.ten as string | undefined) ?? r.ten;
  } else {
    const r = await linkTepAction(id, false);
    if ("loi" in r) notFound();
    const { data } = await dbHr().from("tep_dinh_kem").select("ten_tep").eq("id", id).maybeSingle();
    ten = (data?.ten_tep as string | undefined) ?? ""; url = r.url; tieuDe = ten;
  }
  const x = await dungXemTruoc(ten, url);
  const quayVe = ve && ve.startsWith("/") && !ve.startsWith("//") ? ve : nguon === "noi-quy" ? "/noi-quy" : null;
  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {quayVe && <Link href={quayVe} className="text-[14px] text-nhan-dam hover:underline">← Quay lại</Link>}
          <h1 className="chu-tieu-de mt-1 text-[20px] text-muc">{tieuDe}</h1>
          <p className="mt-0.5 truncate text-[12px] text-muc-3">{ten}</p>
        </div>
        <NutTaiVeXem nguon={nguon as "noi-quy" | "tep"} id={id} />
      </div>
      {x.kieu === "html" && (
        <article className="the-noi xem-van-ban p-6 text-[15px] leading-relaxed text-muc sm:p-10" dangerouslySetInnerHTML={{ __html: x.html }} />
      )}
      {x.kieu === "bang" && x.trang.map((t) => (
        <section key={t.ten} aria-label={t.ten} className="the-noi mb-5 p-4">
          <h2 className="mb-2 text-[15px] font-semibold text-muc">{t.ten}</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]"><tbody>
              {t.dong.map((d, i) => <tr key={i}>{d.map((o, j) => <td key={j} className={`border border-vien px-2 py-1 align-top ${i === 0 ? "font-semibold" : ""}`}>{o}</td>)}</tr>)}
            </tbody></table>
          </div>
          {t.cat && <p className="mt-2 text-[12px] text-muc-3">Bảng dài, chỉ hiện phần đầu. Tải về để xem đủ.</p>}
        </section>
      ))}
      {x.kieu === "pdf" && <iframe src={x.url} title={tieuDe} className="h-[80vh] w-full rounded-[14px] border border-vien bg-giay-sang" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {x.kieu === "anh" && <img src={x.url} alt={tieuDe} className="mx-auto max-h-[80vh] rounded-[14px] border border-vien" />}
      {x.kieu === "khong" && <p className="rounded-nho border border-vien bg-giay-sang p-5 text-center text-[14px] text-muc-2">Loại tệp này chưa xem trước được trên web. Bấm Tải về để mở bằng máy.</p>}
    </div>
  );
}
