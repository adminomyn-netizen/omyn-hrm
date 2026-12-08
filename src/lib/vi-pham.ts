import "server-only";
import { dbHr } from "@/lib/hr-db";
import { layBangCongThang } from "@/lib/bang-cong";
import { CA_RA, CA_VAO } from "@/lib/don-tu";
import { ngayIso, soNgayCuaThang } from "@/lib/cong";

export * from "@/lib/vi-pham-quy-tac";
import { maTheoPhut, phutMuon, phutSom, NGAY_HIEU_LUC_VI_PHAM, type MucViPham, type ViPham } from "@/lib/vi-pham-quy-tac";

export async function layDanhMucViPham(): Promise<MucViPham[]> {
  const { data } = await dbHr().from("vi_pham_danh_muc").select("*").order("thu_tu");
  return ((data ?? []) as MucViPham[]).map((m) => ({ ...m, muc_tien: Number(m.muc_tien) }));
}

const khoangThang = (nam: number, thang: number) => ({ tu: ngayIso(nam, thang, 1), den: ngayIso(nam, thang, soNgayCuaThang(nam, thang)) });

export async function layViPhamThang(nam: number, thang: number): Promise<ViPham[]> {
  const { tu, den } = khoangThang(nam, thang);
  const { data } = await dbHr().from("vi_pham").select("*").gte("ngay", tu).lte("ngay", den).order("ngay").order("tao_luc");
  return ((data ?? []) as ViPham[]).map((v) => ({ ...v, so_tien: Number(v.so_tien) }));
}

/** Tổng giảm thưởng ĐÃ XÁC NHẬN của tháng theo từng người: đổ vào `bang_luong.giam_tru_kpi`. */
export async function tongGiamTruThang(nam: number, thang: number): Promise<Map<string, number>> {
  const { tu, den } = khoangThang(nam, thang);
  const { data } = await dbHr().from("vi_pham").select("nhan_vien_id, so_tien").eq("trang_thai", "da_xac_nhan").gte("ngay", tu).lte("ngay", den);
  const m = new Map<string, number>();
  for (const r of (data ?? []) as { nhan_vien_id: string; so_tien: number }[]) m.set(r.nhan_vien_id, (m.get(r.nhan_vien_id) ?? 0) + Number(r.so_tien));
  return m;
}

type DeXuat = { khoa: string; nhan_vien_id: string; ngay: string; ma: string; can_cu: string; ghi_chu: string | null };

/**
 * Quét chấm công của tháng, đề xuất lỗi (trạng thái chờ xác nhận, Nhân sự xác nhận mới tính vào lương):
 *  - Đi muộn / về sớm không có đơn Đi trễ / Về sớm đã duyệt, chỉ xét ngày đi làm bình thường (mã X; không xét remote, ngoài công ty, công tác, nửa ngày nghỉ, người miễn chấm công).
 *  - Quên chấm công: có giờ vào nhưng không có giờ ra (ngày đã qua) và không có đơn Giải trình công đã duyệt.
 *  - Lần đi muộn/về sớm thứ 3 trở lên trong tháng, hoặc quá 30 phút: ghi chú để Nhân sự xem xét khiển trách theo Nội quy.
 * Đề xuất tự động đang chờ mà điều kiện không còn (vd đã được duyệt đơn) thì gỡ. Đề xuất đã xác nhận / đã huỷ giữ nguyên, không tạo lại.
 */
export async function quetViPhamTuChamCong(nam: number, thang: number): Promise<{ them: number; go: number }> {
  const { tu, den } = khoangThang(nam, thang);
  const tuXet = tu < NGAY_HIEU_LUC_VI_PHAM ? NGAY_HIEU_LUC_VI_PHAM : tu;
  if (tuXet > den) return { them: 0, go: 0 };
  const db = dbHr();
  const [bang, cc, don, danhMuc] = await Promise.all([
    layBangCongThang(nam, thang),
    db.from("cham_cong").select("nhan_vien_id, ngay, gio_vao, gio_ra").gte("ngay", tuXet).lte("ngay", den),
    db.from("don_tu").select("nhan_vien_id, loai, tu_ngay, den_ngay").eq("trang_thai", "Đã duyệt").in("loai", ["Đi trễ", "Về sớm", "Giải trình công"]).lte("tu_ngay", den).gte("den_ngay", tuXet),
    layDanhMucViPham(),
  ]);
  const ten = new Map(danhMuc.map((m) => [m.ma, m]));
  const gio = new Map<string, { gio_vao: string | null; gio_ra: string | null }>();
  for (const r of (cc.data ?? []) as { nhan_vien_id: string; ngay: string; gio_vao: string | null; gio_ra: string | null }[]) gio.set(`${r.nhan_vien_id}|${r.ngay}`, r);
  const donDs = (don.data ?? []) as { nhan_vien_id: string; loai: string; tu_ngay: string; den_ngay: string }[];
  const coDon = (nv: string, ngay: string, loai: string) => donDs.some((d) => d.nhan_vien_id === nv && d.loai === loai && d.tu_ngay <= ngay && ngay <= d.den_ngay);

  const deXuat: DeXuat[] = [];
  for (const d of bang.dong) {
    if (d.mienChamCong) continue;
    let lan = 0;
    d.o.forEach((o, i) => {
      const ngay = ngayIso(nam, thang, i + 1);
      if (ngay < tuXet || ngay >= bang.homNay) return; // hôm nay chưa kết thúc ca: chưa xét
      if (o.ma !== "X" || o.ghiChu) return;
      const g = gio.get(`${d.nhanVienId}|${ngay}`);
      if (!g?.gio_vao) return;
      const vao = g.gio_vao.slice(0, 8), ra = g.gio_ra?.slice(0, 8) ?? null;
      const muon = phutMuon(vao);
      if (muon > 0 && !coDon(d.nhanVienId, ngay, "Đi trễ")) {
        lan++;
        const ma = maTheoPhut(muon);
        deXuat.push({ khoa: `muon:${d.nhanVienId}:${ngay}`, nhan_vien_id: d.nhanVienId, ngay, ma, can_cu: `Chấm công vào ${vao.slice(0, 5)}, muộn ${muon} phút so với đầu ca ${CA_VAO.slice(0, 5)}; không có đơn Đi trễ đã duyệt.`, ghi_chu: ghiChuLan(lan, muon) });
      }
      if (ra) {
        const som = phutSom(ra);
        if (som > 0 && !coDon(d.nhanVienId, ngay, "Về sớm")) {
          lan++;
          deXuat.push({ khoa: `som:${d.nhanVienId}:${ngay}`, nhan_vien_id: d.nhanVienId, ngay, ma: maTheoPhut(som), can_cu: `Chấm công ra ${ra.slice(0, 5)}, sớm ${som} phút so với cuối ca ${CA_RA.slice(0, 5)}; không có đơn Về sớm đã duyệt.`, ghi_chu: ghiChuLan(lan, som) });
        }
      } else if (!coDon(d.nhanVienId, ngay, "Giải trình công")) {
        deXuat.push({ khoa: `quen:${d.nhanVienId}:${ngay}`, nhan_vien_id: d.nhanVienId, ngay, ma: "quen_cham_cong", can_cu: `Có giờ vào ${vao.slice(0, 5)} nhưng không chấm công ra; chưa có đơn Giải trình công đã duyệt.`, ghi_chu: null });
      }
    });
  }

  const { data: cu } = await db.from("vi_pham").select("id, khoa_tu_dong, trang_thai").eq("nguon", "tu_dong").gte("ngay", tu).lte("ngay", den);
  const daCo = new Map(((cu ?? []) as { id: string; khoa_tu_dong: string | null; trang_thai: string }[]).filter((r) => r.khoa_tu_dong).map((r) => [r.khoa_tu_dong!, r]));
  const khoaMoi = new Set(deXuat.map((x) => x.khoa));
  const goDi = [...daCo.values()].filter((r) => r.trang_thai === "cho_xac_nhan" && !khoaMoi.has(r.khoa_tu_dong!)).map((r) => r.id);
  if (goDi.length) await db.from("vi_pham").delete().in("id", goDi);
  const them = deXuat.filter((x) => !daCo.has(x.khoa)).map((x) => ({
    nhan_vien_id: x.nhan_vien_id, ngay: x.ngay, ma: x.ma, so_tien: ten.get(x.ma)?.muc_tien ?? 0, nguon: "tu_dong", trang_thai: "cho_xac_nhan", can_cu: x.can_cu, ghi_chu: x.ghi_chu, khoa_tu_dong: x.khoa,
  }));
  if (them.length) await db.from("vi_pham").upsert(them, { onConflict: "khoa_tu_dong", ignoreDuplicates: true });
  return { them: them.length, go: goDi.length };
}

function ghiChuLan(lan: number, phut: number): string | null {
  const ds: string[] = [];
  if (phut > 30) ds.push("Quá 30 phút: theo Nội quy xem xét khiển trách bằng văn bản; bảng mức giảm thưởng chỉ quy định đến 30 phút, Nhân sự nhập mức nếu Ban lãnh đạo quyết.");
  if (lan >= 3) ds.push(`Lần thứ ${lan} trong tháng: theo Nội quy, từ lần thứ 3 xem xét khiển trách bằng văn bản.`);
  return ds.length ? ds.join(" ") : null;
}
