import type { MetadataRoute } from "next";

/** Cài lên màn hình chính điện thoại/máy tính (iPhone chỉ nhận thông báo đẩy khi đã cài như vậy). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "OMYN · Nhân sự",
    short_name: "OMYN HRM",
    description: "Hệ thống quản trị nhân sự nội bộ của OMYN Cosmetics",
    start_url: "/dashboard",
    scope: "/",
    lang: "vi",
    orientation: "portrait",
    display: "standalone",
    background_color: "#f4f7f7",
    theme_color: "#f4f7f7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Logo nằm gọn giữa nền (vùng an toàn), Android cắt tròn/vuông vẫn không mất nét.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
