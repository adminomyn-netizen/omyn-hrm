import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// /api/tep-ngoai/ do máy khác gọi bằng khoá tải riêng (mỗi đường tự kiểm khoá, sai là 401). /api/cron/ không có phiên đăng nhập (do lịch Supabase gọi): mỗi trang tự kiểm mã bí mật, sai là 401.
const DUONG_DAN_CONG_KHAI = ["/dang-nhap", "/dang-ky", "/api/cron/", "/api/tep-ngoai/"];

export async function capNhatPhien(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims() kiểm chữ ký JWT ngay tại máy chủ (khoá công khai ES256, không gọi mạng) nên cổng chặn gần như tức thì.
  // Khi token cho thấy "chưa được duyệt" thì hỏi lại Auth một lần để thấy quyết định duyệt mới nhất ngay;
  // việc quyết định cuối (vai trò thật) vẫn do hàm bảo vệ trong từng trang/hành động, hỏi Auth mỗi yêu cầu.
  const { data: dataClaims } = await supabase.auth.getClaims();
  const claims = dataClaims?.claims;
  let user: { app_metadata?: Record<string, unknown> } | null = claims
    ? { app_metadata: (claims.app_metadata as Record<string, unknown> | undefined) ?? {} }
    : null;
  const claimsDaDuyet = ["admin", "ky_thuat", "nhan_vien"].includes(String(user?.app_metadata?.vai_tro));
  if (user && !claimsDaDuyet) {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  const laTrangCongKhai = DUONG_DAN_CONG_KHAI.some((d) => request.nextUrl.pathname.startsWith(d));

  // Chống vòng chuyển trang: JWT còn hạn nhưng phiên đã bị thu hồi (đổi mật khẩu, đăng xuất máy khác, xoá tài khoản)
  // thì getClaims vẫn "có người" còn trang thật (getUser) lại "không có" → /dang-nhap ⇄ /dashboard mãi.
  // Ở trang công khai, hỏi lại Auth; phiên chết thì xoá cookie đăng nhập và cho hiện màn Đăng nhập.
  if (user && claimsDaDuyet && laTrangCongKhai) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      const res = NextResponse.next({ request });
      request.cookies
        .getAll()
        .filter((c) => c.name.startsWith("sb-"))
        .forEach((c) => res.cookies.set(c.name, "", { path: "/", maxAge: 0 }));
      return res;
    }
  }

  if (!user && !laTrangCongKhai) {
    const url = request.nextUrl.clone();
    url.pathname = "/dang-nhap";
    return NextResponse.redirect(url);
  }

  const vaiTro = user?.app_metadata?.vai_tro;
  const daDuyet = vaiTro === "admin" || vaiTro === "ky_thuat" || vaiTro === "nhan_vien";

  if (user && laTrangCongKhai) {
    const url = request.nextUrl.clone();
    url.pathname = !daDuyet ? "/cho-duyet" : "/dashboard";
    return NextResponse.redirect(url);
  }

  // Chưa được duyệt: chỉ được ở /cho-duyet (chặn ngay ở cổng, không phụ thuộc thứ tự dựng trang).
  if (user && !daDuyet && !request.nextUrl.pathname.startsWith("/cho-duyet")) {
    const url = request.nextUrl.clone();
    url.pathname = "/cho-duyet";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
