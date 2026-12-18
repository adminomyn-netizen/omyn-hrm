import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { DangKyUngDung } from "@/components/layout/DangKyUngDung";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OMYN · Nhân sự",
  description: "Hệ thống quản trị nhân sự nội bộ của OMYN Cosmetics",
  // iPhone: mở từ màn hình chính thì chạy toàn màn hình như ứng dụng, tên dưới biểu tượng là "OMYN".
  appleWebApp: { capable: true, title: "OMYN", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#faf6f6",
};

// Chạy trước khi vẽ trang để khỏi nháy sáng→tối: chỉ bật tối khi người dùng đã tự chọn trước đó.
const KHOI_TAO_CHE_DO = `try{if(localStorage.getItem("omyn-hrm-che-do")==="toi")document.documentElement.classList.add("dark")}catch(e){}`;

// Chẩn đoán máy cũ (viết bằng JS cũ để chính máy cũ chạy được): nếu sau 10 giây trang vẫn chưa "sống" (hoặc có lỗi tải mã) thì hiện một dải chữ nhỏ ở đáy màn hình
// nói rõ lỗi gì + đời iOS/Android, để người dùng chụp màn hình gửi IT. Trang chạy bình thường thì dải này không bao giờ hiện.
const CHAN_DOAN_MAY_CU = `(function(){var loi=[];function ghi(m){if(loi.length<3)loi.push(String(m).slice(0,120))}window.addEventListener("error",function(e){ghi((e&&e.message)||"loi tai ma"+(e&&e.target&&e.target.src?": "+e.target.src.split("/").pop():""))},true);window.addEventListener("unhandledrejection",function(e){ghi("hua: "+(e&&e.reason&&e.reason.message||e&&e.reason||""))});setTimeout(function(){if(window.__omynChay)return;var ua=navigator.userAgent||"",m=ua.match(/OS (\\d+)[_.](\\d+)/)||ua.match(/Android (\\d+)/)||ua.match(/Chrome\\/(\\d+)/),d=document.createElement("div");d.setAttribute("style","position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#7a1f2b;color:#fff;font:13px/1.4 sans-serif;padding:10px 12px");d.textContent="Trang chua chay duoc tren may nay"+(m?" ("+m[0]+")":"")+". "+(loi.length?"Loi: "+loi.join(" | "):"Khong co thong bao loi")+". Chup man hinh gui IT.";document.body.appendChild(d)},10000)})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${beVietnam.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: KHOI_TAO_CHE_DO }} />
        <script dangerouslySetInnerHTML={{ __html: CHAN_DOAN_MAY_CU }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">{children}
        <DangKyUngDung />
      </body>
    </html>
  );
}
