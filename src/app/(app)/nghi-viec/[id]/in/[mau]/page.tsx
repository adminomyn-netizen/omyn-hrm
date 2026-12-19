export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { NutIn } from "@/components/luong/NutIn";
import { ODienTay } from "@/components/nhan-su/ODienTay";
import { yeuCauVaiTro } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { ngayGach, ngayThangNam } from "@/lib/hop-dong-in";
import { CONG_TY_NGHI_VIEC, MAU_NGHI_VIEC, type MaMauNghiViec } from "@/lib/mau-nghi-viec";

type Nv = { ho_ten: string; chuc_danh: string | null; quan_ly_id: string | null; khoi: { ten: string } | null };
type Ts = { ten_tai_san: string; ma_tai_san: string | null; so_luong: number; tinh_trang: string };

const CHO = <ODienTay />;
const O = "border border-vien px-2 py-1 align-top";
const OGiua = `${O} text-center`;

const QuocHieu = () => (
  <div className="grid grid-cols-2 gap-4 text-center">
    <div><div className="font-semibold">{CONG_TY_NGHI_VIEC}</div><div>—————</div></div>
    <div><div className="font-semibold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div className="font-semibold">Độc lập – Tự do – Hạnh phúc</div><div>——————————</div></div>
  </div>
);
const Ky = ({ ds }: { ds: string[] }) => (
  <div className={`mt-8 grid gap-4 text-center ${ds.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
    {ds.map((t) => <div key={t}><div className="font-semibold">{t}</div><div className="italic">(Ký, ghi rõ họ tên)</div><div className="h-20" /></div>)}
  </div>
);
const Bang = ({ dau, dong }: { dau: string[]; dong: React.ReactNode[][] }) => (
  <table className="mt-2 w-full border-collapse text-[14px]">
    <thead><tr>{dau.map((d) => <th key={d} className={`${OGiua} font-semibold`}>{d}</th>)}</tr></thead>
    <tbody>{dong.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j === 0 ? OGiua : O}>{c}</td>)}</tr>)}</tbody>
  </table>
);

/** Bản in 3 văn bản nghỉ việc theo mẫu Omyn (thư mục Drive "Nghỉ việc", 19/12/2026): đơn xin nghỉ, quyết định chấm dứt HĐLĐ, biên bản bàn giao.
 * Câu chữ giữ nguyên mẫu; tên, bộ phận, vị trí, quản lý, ngày, lý do, tài sản lấy từ hồ sơ nghỉ việc và hồ sơ nhân sự. Thiếu thì chừa chấm, bấm vào gõ tay rồi in (không lưu). */
export default async function TrangInNghiViec({ params }: { params: Promise<{ id: string; mau: string }> }) {
  const { id, mau } = await params;
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Object.hasOwn(MAU_NGHI_VIEC, mau)) notFound();
  const m = mau as MaMauNghiViec;
  const db = dbHr();
  const { data } = await db.from("nghi_viec").select("nhan_vien_id, ngay_nop, ngay_lam_viec_cuoi, ly_do, nhan_vien!nghi_viec_nhan_vien_id_fkey(ho_ten, chuc_danh, quan_ly_id, khoi(ten))").eq("id", id).maybeSingle();
  if (!data) notFound();
  const h = data as unknown as { nhan_vien_id: string; ngay_nop: string; ngay_lam_viec_cuoi: string; ly_do: string | null; nhan_vien: Nv | null };
  const nv = h.nhan_vien;
  const [ql, ts] = await Promise.all([
    nv?.quan_ly_id ? db.from("nhan_vien").select("ho_ten").eq("id", nv.quan_ly_id).maybeSingle() : Promise.resolve({ data: null }),
    m === "bien-ban" ? db.from("tai_san_cap_phat").select("ten_tai_san, ma_tai_san, so_luong, tinh_trang").eq("nhan_vien_id", h.nhan_vien_id).order("ngay_cap") : Promise.resolve({ data: [] }),
  ]);
  const ten = nv?.ho_ten ?? "";
  const boPhan = nv?.khoi?.ten ?? "";
  const viTri = nv?.chuc_danh ?? "";
  const quanLy = (ql.data as { ho_ten: string } | null)?.ho_ten ?? "";
  const c = (v: string | null | undefined) => (v ? v : CHO);
  const dsTs = (ts.data ?? []) as Ts[];
  const nghiTu = (() => { const d = new Date(`${h.ngay_lam_viec_cuoi}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();

  return (
    <div className="mx-auto max-w-[820px]">
      <div className="khong-in mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/nghi-viec/${id}`} className="text-[14px] text-nhan-dam hover:underline">← Hồ sơ nghỉ việc</Link>
        <div className="flex flex-wrap gap-3 text-[14px]">
          {(Object.keys(MAU_NGHI_VIEC) as MaMauNghiViec[]).map((k) => (
            <Link key={k} href={`/nghi-viec/${id}/in/${k}`} className={k === m ? "font-semibold text-muc" : "text-nhan-dam hover:underline"}>{MAU_NGHI_VIEC[k]}</Link>
          ))}
        </div>
        <NutIn />
      </div>
      <p className="khong-in mb-4 rounded-nho bg-canh-bao-nen px-3 py-2.5 text-[13px] text-canh-bao">
        Mẫu Omyn, câu chữ giữ nguyên. Tên, bộ phận, vị trí, quản lý, ngày và lý do lấy từ hồ sơ nghỉ việc và hồ sơ nhân sự. Chỗ còn dấu chấm là chưa có dữ liệu: bấm vào gõ tay rồi in (chữ gõ tay không lưu lại). Ngày nghỉ việc / chấm dứt hợp đồng tính là ngày sau ngày làm việc cuối, Nhân sự kiểm lại trước khi in.
      </p>
      <article className="the-noi p-8 text-[15px] leading-relaxed text-muc">
        {m === "don" && (
          <>
            <QuocHieu />
            <h1 className="chu-tieu-de mt-6 text-center text-[20px] font-semibold">ĐƠN XIN NGHỈ VIỆC</h1>
            <p className="mt-4 font-semibold">Kính gửi:</p>
            <p className="mt-1 pl-8">Ban Giám đốc Công ty TNHH Omyn Cosmetics;</p>
            <p className="mt-1 pl-8">Phòng Nhân sự;</p>
            <p className="mt-1 pl-8">Quản lý trực tiếp: {c(quanLy)}.</p>
            <p className="mt-3 text-justify">Tôi tên là: {c(ten)}, hiện đang công tác tại Công ty TNHH Omyn Cosmetics, bộ phận: {c(boPhan)}, vị trí: {c(viTri)}.</p>
            <p className="mt-2 text-justify">Nay tôi làm đơn này kính xin Ban Giám đốc cho tôi được nghỉ việc tại Công ty kể từ ngày {c(ngayGach(nghiTu))}.</p>
            <p className="mt-2 text-justify">Lý do xin nghỉ việc: {c(h.ly_do)}</p>
            <p className="mt-2 text-justify">Trước khi nghỉ, tôi xin cam kết hoàn thành các công việc được giao và bàn giao đầy đủ công việc, tài liệu, tài khoản, thiết bị, tài sản cho người được Công ty chỉ định theo biên bản bàn giao đính kèm.</p>
            <p className="mt-2 text-justify">Tôi cam kết giữ bí mật mọi thông tin của Công ty và không truy cập, sử dụng hay thay đổi tài khoản, dữ liệu của Công ty sau khi nghỉ việc.</p>
            <p className="mt-2 text-justify">Tôi xin chân thành cảm ơn Ban Giám đốc, quản lý trực tiếp và các đồng nghiệp đã hỗ trợ, tạo điều kiện cho tôi trong thời gian làm việc tại Công ty. Kính mong Ban Giám đốc xem xét và chấp thuận.</p>
            <p className="mt-2">Tôi xin trân trọng cảm ơn!</p>
            <p className="mt-4 text-right italic">Hà Nội, {ngayThangNam(h.ngay_nop)}</p>
            <div className="mt-6 grid grid-cols-3 gap-4 text-center">
              <div><div className="font-semibold">Người làm đơn</div><div className="italic">(Ký, ghi rõ họ tên)</div><div className="mt-16 font-semibold">{ten}</div></div>
              <div><div className="font-semibold">Quản lý trực tiếp xác nhận</div><div className="italic">(Ký, ghi rõ họ tên)</div><div className="mt-16 font-semibold">{quanLy}</div></div>
              <div><div className="font-semibold">Nhân sự / Giám đốc phê duyệt</div><div className="italic">(Ký, ghi rõ họ tên)</div></div>
            </div>
            <p className="mt-10 italic">Đính kèm: Biên bản bàn giao công việc và tài sản.</p>
          </>
        )}

        {m === "quyet-dinh" && (
          <>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><div className="font-semibold">{CONG_TY_NGHI_VIEC}</div><div className="mt-2">Số: {CHO}/QĐ-OMYN</div></div>
              <div><div className="font-semibold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div className="font-semibold">Độc lập – Tự do – Hạnh phúc</div><div className="mt-2 italic">Hà Nội, {ngayThangNam(null).replace(/năm \d{4}$/, `năm ${h.ngay_lam_viec_cuoi.slice(0, 4)}`)}</div></div>
            </div>
            <h1 className="chu-tieu-de mt-6 text-center text-[20px] font-semibold">QUYẾT ĐỊNH</h1>
            <p className="text-center font-semibold">Về việc chấm dứt hợp đồng lao động</p>
            <div className="mt-4 italic">
              <p>Căn cứ Bộ luật Lao động số 45/2019/QH14 ngày 20 tháng 11 năm 2019;</p>
              <p className="mt-1">Căn cứ Điều lệ Công ty TNHH Omyn Cosmetics;</p>
              <p className="mt-1">Căn cứ Nội quy lao động của Công ty,</p>
            </div>
            <p className="mt-4 text-center font-semibold">QUYẾT ĐỊNH:</p>
            <p className="mt-3 text-justify"><b>Điều 1.</b> Chấm dứt hợp đồng lao động đối với ông/bà {c(ten)}, bộ phận {c(boPhan)}, vị trí {c(viTri)}, kể từ ngày {c(ngayGach(nghiTu))}.</p>
            <p className="mt-2 text-justify"><b>Điều 2.</b> Ông/bà {c(ten)} có trách nhiệm bàn giao đầy đủ công việc, tài liệu, dữ liệu, tài khoản, thiết bị và tài sản của Công ty theo biên bản bàn giao; giữ bí mật thông tin của Công ty và không truy cập, sử dụng hay thay đổi tài khoản, dữ liệu của Công ty sau ngày chấm dứt hợp đồng.</p>
            <p className="mt-2 text-justify"><b>Điều 3.</b> Trong thời hạn 14 ngày làm việc kể từ ngày chấm dứt hợp đồng lao động, Công ty thanh toán cho ông/bà {c(ten)} đầy đủ các khoản tiền liên quan đến quyền lợi của người lao động theo quy định (tiền lương, tiền lương những ngày nghỉ hằng năm chưa nghỉ, hoa hồng, thưởng đã đủ điều kiện, trợ cấp thôi việc nếu đủ điều kiện), sau khi trừ các khoản phải khấu trừ theo quy định (nếu có). Công ty hoàn thành thủ tục xác nhận thời gian đóng bảo hiểm xã hội, bảo hiểm thất nghiệp và trả lại bản chính các giấy tờ khác của người lao động (nếu Công ty đang giữ) theo quy định của pháp luật.</p>
            <p className="mt-2 text-justify"><b>Điều 4.</b> Quyết định này có hiệu lực kể từ ngày ký. Phòng Nhân sự, Phòng Kế toán, quản lý trực tiếp và ông/bà {c(ten)} chịu trách nhiệm thi hành quyết định này.</p>
            <div className="mt-8 grid grid-cols-2 gap-6">
              <div className="text-[14px]"><div className="font-semibold italic">Nơi nhận:</div><div>- Như Điều 4;</div><div>- Lưu: VT, NS.</div></div>
              <div className="text-center"><div className="font-semibold">TỔNG GIÁM ĐỐC</div><div className="italic">(Ký, ghi rõ họ tên, đóng dấu)</div><div className="mt-20 font-semibold">CHU DIỆU LINH</div></div>
            </div>
          </>
        )}

        {m === "bien-ban" && (
          <>
            <QuocHieu />
            <h1 className="chu-tieu-de mt-6 text-center text-[19px] font-semibold">BIÊN BẢN BÀN GIAO CÔNG VIỆC VÀ TÀI SẢN KHI NGHỈ VIỆC</h1>
            <table className="mt-4 w-full border-collapse text-[14px]"><tbody>
              <tr><td className={`${O} w-[38%] font-semibold`}>Người bàn giao</td><td className={O}>{c(ten)}, {c([boPhan, viTri].filter(Boolean).join(" / "))}</td></tr>
              <tr><td className={`${O} font-semibold`}>Người nhận bàn giao</td><td className={O}>{CHO}</td></tr>
              <tr><td className={`${O} font-semibold`}>Ngày làm việc cuối / Ngày bàn giao</td><td className={O}>{c(ngayGach(h.ngay_lam_viec_cuoi))} / {CHO}</td></tr>
            </tbody></table>

            <h2 className="mt-5 font-semibold">1. Công việc, khách hàng, đơn hàng đang xử lý</h2>
            <Bang dau={["STT", "Công việc, khách hàng, đơn hàng", "Tình trạng, việc cần làm tiếp", "Tài liệu, đầu mối liên hệ"]} dong={[1, 2, 3].map((i) => [i, CHO, CHO, CHO])} />

            <h2 className="mt-5 font-semibold">2. Tài liệu và dữ liệu</h2>
            <Bang dau={["STT", "Tên tài liệu / dữ liệu", "Nơi lưu", "Đã nhận"]} dong={[1, 2, 3].map((i) => [i, CHO, CHO, "☐"])} />

            <h2 className="mt-5 font-semibold">3. Tài khoản và công cụ làm việc</h2>
            <p className="mt-1 text-[14px] italic">Không ghi mật khẩu vào biên bản; mật khẩu được đổi hoặc chuyển quyền trực tiếp khi bàn giao.</p>
            <Bang dau={["STT", "Tài khoản / công cụ", "Xử lý khi nghỉ việc", "Đã xong"]} dong={[
              [1, "Email công ty", "Chuyển tiếp thư, khóa tài khoản", "☐"],
              [2, "Ứng dụng chấm công", "Khóa tài khoản", "☐"],
              [3, <>Sàn thương mại điện tử, dữ liệu shop: {CHO}</>, "Đổi mật khẩu, chuyển quyền", "☐"],
              [4, <>Quảng cáo, chiến dịch: {CHO}</>, "Chuyển quyền quản trị", "☐"],
              [5, <>Công cụ khác: {CHO}</>, "Chuyển quyền / xóa thành viên", "☐"],
            ]} />

            <h2 className="mt-5 font-semibold">4. Tài sản, thiết bị, đồng phục</h2>
            <Bang dau={["STT", "Tài sản", "Số lượng / Tình trạng", "Đã trả"]} dong={[
              ...dsTs.map((t) => [t.ten_tai_san + (t.ma_tai_san ? ` (${t.ma_tai_san})` : ""), `${t.so_luong} / ${t.tinh_trang}`, t.tinh_trang === "Đang giữ" ? "☐" : "Rồi"]),
              ["Máy tính, điện thoại, SIM", CHO, "☐"],
              ["Thẻ ra vào, chìa khóa", CHO, "☐"],
              ["Đồng phục (nếu được cấp)", CHO, "☐"],
              ["Hàng mẫu, tài liệu in, tài sản khác", CHO, "☐"],
            ].map((r, i) => [i + 1, ...r])} />
            {dsTs.length > 0 && <p className="khong-in mt-1 text-[12px] text-muc-3">{dsTs.length} dòng đầu lấy từ mục Tài sản cấp phát của người này.</p>}

            <h2 className="mt-5 font-semibold">5. Việc tồn đọng và lưu ý</h2>
            <p className="mt-1">{CHO}</p>

            <h2 className="mt-5 font-semibold">6. Thanh toán cuối kỳ</h2>
            <p className="mt-1">☐ Lương đến ngày làm việc cuối cùng</p>
            <p className="mt-1">☐ Hoa hồng, thưởng đã đủ điều kiện; trợ cấp thôi việc (nếu đủ điều kiện)</p>
            <p className="mt-1">☐ Các khoản khấu trừ theo quy định (nếu có)</p>
            <p className="mt-1">☐ Chốt sổ bảo hiểm, thuế TNCN và xác nhận hoàn tất thủ tục nghỉ việc</p>

            <p className="mt-4">Hai bên xác nhận đã bàn giao và nhận bàn giao đúng nội dung trên.</p>
            <p className="mt-3 text-right italic">Hà Nội, {ngayThangNam(null).replace(/năm \d{4}$/, `năm ${h.ngay_lam_viec_cuoi.slice(0, 4)}`)}</p>
            <Ky ds={["Người bàn giao", "Người nhận bàn giao", "Quản lý trực tiếp", "Nhân sự"]} />
          </>
        )}
      </article>
    </div>
  );
}
