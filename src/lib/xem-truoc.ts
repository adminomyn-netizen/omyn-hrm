import "server-only";
import ExcelJS from "exceljs";
import mammoth from "mammoth";

export type XemTruoc =
  | { kieu: "html"; html: string }
  | { kieu: "bang"; trang: { ten: string; dong: string[][]; cat: boolean }[] }
  | { kieu: "pdf" | "anh"; url: string }
  | { kieu: "khong" };

const TOI_DA_DONG = 400;
const TOI_DA_COT = 30;
const duoi = (ten: string) => ten.toLowerCase().split(".").pop() ?? "";

/** Bỏ mọi thẻ/thuộc tính có thể chạy mã trong HTML do mammoth sinh (mammoth vốn chỉ sinh thẻ cơ bản; lọc thêm cho chắc). */
function sachHtml(h: string): string {
  return h
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, "");
}

/** Xem trước một tệp ngay trên web, không phải tải về: Word (.docx) → HTML, Excel (.xlsx) → bảng, PDF/ảnh → nhúng link xem. Tệp khác: không xem trước được. */
export async function dungXemTruoc(ten: string, urlXem: string): Promise<XemTruoc> {
  const d = duoi(ten);
  if (d === "pdf") return { kieu: "pdf", url: urlXem };
  if (["jpg", "jpeg", "png", "webp", "gif"].includes(d)) return { kieu: "anh", url: urlXem };
  if (d !== "docx" && d !== "xlsx") return { kieu: "khong" };
  const r = await fetch(urlXem, { cache: "no-store" });
  if (!r.ok) return { kieu: "khong" };
  const buf = Buffer.from(await r.arrayBuffer());
  if (d === "docx") {
    const kq = await mammoth.convertToHtml({ buffer: buf }, { convertImage: mammoth.images.imgElement(async (a) => ({ src: `data:${a.contentType};base64,${await a.read("base64")}` })) });
    return { kieu: "html", html: sachHtml(kq.value) };
  }
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const trang = wb.worksheets.map((ws) => {
    const dong: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      if (dong.length >= TOI_DA_DONG) return;
      const o: string[] = [];
      for (let c = 1; c <= Math.min(ws.columnCount, TOI_DA_COT); c++) {
        const o1 = row.getCell(c);
        // Ô gộp: chỉ ô gốc mang chữ, các ô bị gộp để trống (không lặp lại chữ).
        o.push(o1.isMerged && o1.master.address !== o1.address ? "" : (o1.text ?? ""));
      }
      dong.push(o);
    });
    return { ten: ws.name, dong, cat: ws.actualRowCount > TOI_DA_DONG || ws.columnCount > TOI_DA_COT };
  });
  return { kieu: "bang", trang };
}
