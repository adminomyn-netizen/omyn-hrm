/** Bỏ dấu tiếng Việt cho nội dung chuyển khoản (nhiều ngân hàng không nhận chữ có dấu). */
export function boDau(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 /.-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
