import { NextResponse, type NextRequest } from "next/server";
import { coQuyenCongLuong } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { layDongLuongCuaKy } from "@/lib/data";
import { dinhDangDuLieu, dinhDangTieuDe, traXlsx } from "@/lib/xuat-excel";
import { boDau } from "@/lib/luong/lenh-chuyen-khoan";

export const dynamic = "force-dynamic";

/**
 * Lệnh chuyển khoản lương của một kỳ đã duyệt (chị Lâm 14/12/2026): kế toán tải về để làm lệnh ở ngân hàng.
 * Số tài khoản + ngân hàng lấy từ hồ sơ cá nhân, số tiền là Thực lĩnh. Chỉ kỳ Đã duyệt hoặc Đã chi.
 */
export async function GET(req: NextRequest) {
  if (!(await coQuyenCongLuong())) return NextResponse.json({ loi: "Không có quyền." }, { status: 403 });
  const kyId = req.nextUrl.searchParams.get("ky") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(kyId)) return NextResponse.json({ loi: "Thiếu kỳ lương." }, { status: 400 });
  const { data: ky } = await createAdminClient().from("ky_luong").select("ten_ky, thang, nam, trang_thai").eq("id", kyId).maybeSingle();
  if (!ky) return NextResponse.json({ loi: "Không tìm thấy kỳ lương." }, { status: 404 });
  if (!["da_duyet", "da_chi"].includes(ky.trang_thai)) return NextResponse.json({ loi: "Kỳ lương chưa duyệt, chưa làm lệnh chuyển khoản được." }, { status: 409 });

  const dong = (await layDongLuongCuaKy(kyId)).filter((d) => Number(d.thuc_linh) > 0);
  const thangNam = ky.nam && ky.thang ? `${String(ky.thang).padStart(2, "0")}/${ky.nam}` : ky.ten_ky;
  const ten = ky.nam && ky.thang ? `${ky.nam}-${String(ky.thang).padStart(2, "0")}` : "ky";

  return traXlsx(`lenh-chuyen-khoan-luong-${ten}.xlsx`, `Chuyển khoản ${ky.ten_ky}`, (ws) => {
    ws.addRow(["STT", "Họ và tên", "Số tài khoản", "Ngân hàng", "Số tiền", "Nội dung chuyển khoản", "Ghi chú"]);
    dong.forEach((d, i) =>
      ws.addRow([
        i + 1,
        d.ho_ten,
        d.so_tai_khoan,
        d.ngan_hang,
        Number(d.thuc_linh),
        `Omyn tra luong T${thangNam} ${boDau(d.ho_ten)}`,
        d.so_tai_khoan ? (d.ngan_hang ? "" : "Thiếu tên ngân hàng") : "Thiếu số tài khoản trong hồ sơ",
      ]),
    );
    const cuoi = dong.length + 2;
    ws.addRow(["", "Tổng cộng", "", "", dong.reduce((t, d) => t + Number(d.thuc_linh), 0), "", ""]);
    [5, 26, 22, 24, 16, 44, 30].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    ws.getColumn(3).numFmt = "@";
    ws.getColumn(5).numFmt = "#,##0";
    dinhDangTieuDe(ws);
    dinhDangDuLieu(ws, 2, cuoi, true);
  });
}
