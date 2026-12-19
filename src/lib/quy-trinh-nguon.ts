/** Nguyên văn các bước, cam kết lấy từ văn bản gốc của OMYN để hiện ở các khung "Quy trình" (chỉ đọc). Không thêm bớt ý; mỗi dòng có mã nguồn.
 * Nguồn: QT.01.01 (Google Drive 1mawLxGO0U2GKvFQdB0kQHU6dC2IcC7yKSG_0E388pL8), QC-VHSP-2026, QC-KD-2026, QC-OMYN-2026. */

export type BuocQuyTrinh = { ma: string; ai: string; viec: string; han: string; bieuMau: string };

/** QT.01.01 phiên bản 01: ngày ban hành còn để trống và có mục "Lưu ý bắt buộc trước khi ban hành" nên đây là BẢN SOẠN, chưa ký. */
export const QT_01_01 = {
  ma: "QT.01.01",
  ten: "Quy trình công bố sản phẩm mỹ phẩm nhập khẩu",
  tinhTrang: "Phiên bản 01, ngày ban hành còn để trống: bản soạn chưa ký ban hành.",
  buoc: [
    { ma: "QT.01.01 B1", ai: "Trợ lý vận hành", viec: "Đòi nhà máy bộ giấy tờ theo BM.01.01: CFS hoặc Free Sale hợp pháp hoá lãnh sự, LOA (uỷ quyền cho OMYN đứng tên công bố), công thức đầy đủ theo tỷ lệ phần trăm, MSDS, COA, mẫu nhãn gốc, ảnh sản phẩm. Phải là bản GỐC.", han: "Ngay khi chốt mua", bieuMau: "BM.01.01" },
    { ma: "QT.01.01 B2", ai: "Trưởng phòng Marketing", viec: "Đối chiếu từng thành phần với danh mục chất cấm, chất hạn chế và giới hạn nồng độ theo Thông tư 06/2011 (bản hợp nhất). Thành phần nào vượt giới hạn thì trả lại nhà máy, KHÔNG nộp.", han: "3 ngày làm việc", bieuMau: "BM.01.03" },
    { ma: "QT.01.01 B3", ai: "Trưởng phòng Marketing · Trợ lý vận hành", viec: "Soát mẫu nhãn theo QT.03.02 trước khi nộp công bố, vì tên sản phẩm và công dụng ghi trên Phiếu công bố phải khớp với nhãn thật.", han: "2 ngày", bieuMau: "BM.03.02" },
    { ma: "QT.01.01 B4", ai: "Trợ lý vận hành", viec: "Ký BM.01.03 xác nhận đủ hồ sơ. Thiếu bất kỳ mục nào trong BM.01.01 thì dừng, không nộp.", han: "1 ngày", bieuMau: "BM.01.03" },
    { ma: "QT.01.01 B5", ai: "Ban điều hành", viec: "Duyệt nộp.", han: "1 ngày", bieuMau: "" },
    { ma: "QT.01.01 B6", ai: "Trưởng phòng Marketing", viec: "Nộp Phiếu công bố trên Cổng thông tin một cửa quốc gia, nộp phí, lưu biên nhận và mã hồ sơ.", han: "1 ngày sau khi duyệt", bieuMau: "" },
    { ma: "QT.01.01 B7", ai: "Trưởng phòng Marketing", viec: "Theo dõi hồ sơ. Bị yêu cầu bổ sung thì sửa và nộp lại trong thời hạn cơ quan ghi trên thông báo; quá hạn là hồ sơ bị huỷ và phải nộp phí lại.", han: "Theo thông báo", bieuMau: "" },
    { ma: "QT.01.01 B8", ai: "Trợ lý vận hành", viec: "Nhận số tiếp nhận Phiếu công bố, ghi vào BM.01.02 kèm ngày hết hiệu lực, lưu bản PDF có số tiếp nhận.", han: "Ngay khi có kết quả", bieuMau: "BM.01.02" },
    { ma: "QT.01.01 B9", ai: "Kho + đóng hàng · Kế toán tổng hợp", viec: "Chỉ được mở tờ khai nhập khẩu và nhập kho khi mã sản phẩm đã có số tiếp nhận trong BM.01.02.", han: "Trước khi đặt lô", bieuMau: "" },
    { ma: "QT.01.01 B10", ai: "Trợ lý vận hành", viec: "Trước khi hết hiệu lực 6 tháng, mở hồ sơ công bố lại. Không chờ đến hạn.", han: "Nhắc tự động 6 tháng trước", bieuMau: "BM.01.02" },
  ] as readonly BuocQuyTrinh[],
};

/** QC-VHSP-2026 Điều 9 (QT17): 04 giai đoạn khoá chéo. */
export const VHSP_DIEU_9 = {
  ma: "QC-VHSP-2026 Điều 9",
  dan: "Mọi dự án phát triển sản phẩm mới (NPD) phải triển khai tuần tự qua 04 giai đoạn khóa chéo (chỉ được chuyển sang giai đoạn sau khi giai đoạn trước đã có biên bản nghiệm thu/phê duyệt của Giám đốc):",
  giaiDoan: [
    { ma: "Giai đoạn 1", ten: "Nghiên cứu & Kiểm nghiệm mẫu", viec: "Khảo sát thị trường, xây dựng Concept, nhận mẫu từ nhà máy, tổ chức test lâm sàng/nội bộ và chốt công thức chuẩn với Giám đốc." },
    { ma: "Giai đoạn 2", ten: "Hoàn thiện pháp lý & Công bố", viec: "Thu thập tài liệu từ nhà máy, thiết kế nhãn mác chuẩn pháp lý và nộp hồ sơ xin cấp số tiếp nhận Phiếu công bố sản phẩm mỹ phẩm." },
    { ma: "Giai đoạn 3", ten: "Cấu trúc giá & Định mức tài chính", viec: "Phối hợp Phòng Tài chính – Kế toán tính toán giá vốn hàng bán (COGS), chi phí logistics, thuế, biên lợi nhuận và trình duyệt cơ cấu giá bán." },
    { ma: "Giai đoạn 4", ten: "Đặt hàng thương mại & Ra mắt", viec: "Chỉ tiến hành đặt hàng lô thương mại đầu tiên và ấn định ngày ra mắt thị trường (Launching) sau khi đã có số tiếp nhận Phiếu công bố hợp lệ." },
  ],
} as const;

/** Các câu nguồn của từng cổng chặn / quy định hiện trên màn Đặt hàng nhà máy. */
export const NGUON_DAT_HANG = {
  dieu10_2: { ma: "QC-VHSP-2026 Điều 10.2", cau: "Phiếu công bố của mã hàng đặt mua phải còn thời hạn hiệu lực trên 90 ngày tính đến thời điểm dự kiến hàng cập cảng. Đã phối hợp với Phòng Tài chính – Kế toán xác nhận khả năng cân đối dòng tiền thanh toán." },
  dieu10_3: { ma: "QC-VHSP-2026 Điều 10.3", cau: "Nghiêm cấm tuyệt đối hành vi đặt cọc sản xuất hoặc mở tờ khai nhập khẩu hàng thương mại đối với bất kỳ sản phẩm nào chưa có Phiếu công bố còn hiệu lực (trừ mẫu thử phi mậu dịch phục vụ R&D với số lượng giới hạn theo quy định hải quan)." },
  dieu10_1: { ma: "QC-VHSP-2026 Điều 10.1", cau: "Trước mỗi kỳ đặt hàng, Bộ phận phải tổng hợp đầy đủ dữ liệu: Tồn kho thực tế khả dụng, hàng đang đi đường, tốc độ bán trung bình (Run-rate), số lượng đặt hàng tối thiểu (MOQ) và thời gian sản xuất – vận chuyển (Lead time)." },
  dieu11_2a: { ma: "QC-VHSP-2026 Điều 11.2", cau: "Theo dõi tiến độ sản xuất tại nhà máy theo từng mốc (đặt cọc, in bao bì, chiết rót, đóng thùng, kiểm tra trước xuất hàng – Pre-shipment Inspection)." },
  dieu11_2b: { ma: "QC-VHSP-2026 Điều 11.2", cau: "Chuẩn bị bộ chứng từ nhập khẩu chuẩn xác (Invoice, Packing List, Bill of Lading, C/O, Phiếu công bố...)." },
  dieu11_3: { ma: "QC-VHSP-2026 Điều 11.3", cau: "Khi hàng về đến kho Công ty, Bộ phận phải trực tiếp giám sát hoặc phối hợp Thủ kho quay video liên tục (không cắt ghép) toàn bộ quá trình kiểm tra niêm phong (seal) container/kiện hàng và mở kiện kiểm đếm ngẫu nhiên." },
  dieu6_2: { ma: "QC-VHSP-2026 Điều 6.2", cau: "Báo cáo tuần (Trước 09h30 sáng Thứ Hai hàng tuần): ... cập nhật lịch trình hàng đi đường (ETD/ETA), tiến độ sản xuất tại nhà máy ..." },
  tckt4_2: { ma: "QC-TCKT-2026 Điều 4.2", cau: "Nhập kho: Kiểm đếm thực tế số lượng, số lô (Batch), hạn sử dụng (EXP), bao bì; lập Biên bản kiểm nhận (BM07) và Phiếu nhập kho (BM05). Với hàng nhập khẩu, bắt buộc quay video xuyên suốt quá trình mở kiện." },
  qt0101_b9: { ma: "QT.01.01 B9", cau: "Chỉ được mở tờ khai nhập khẩu và nhập kho khi mã sản phẩm đã có số tiếp nhận trong BM.01.02." },
  qt0606_3: { ma: "QT.06.06 mục 3", cau: "Mọi phiếu nhập và phiếu xuất đều phải có số lô. Phiếu không có số lô là phiếu không hợp lệ, kho không được ký." },
  qt0606_b1: { ma: "QT.06.06 B1", cau: "Nhập hàng: ghi vào BM.06.06 từng số lô kèm ngày sản xuất, hạn dùng, số lượng, và số COA tương ứng." },
} as const;

/** QC-KD-2026 Điều 5.3: quyền lợi hỗ trợ truyền thông và đào tạo dành cho NPP/Đại lý. */
export const KD_DIEU_5_3 = {
  ma: "QC-KD-2026 Điều 5.3",
  ten: "Hỗ trợ truyền thông (Marketing) và Đào tạo chuyên môn",
  y: [
    "Cung cấp trọn gói kho dữ liệu Content, hình ảnh, video Media chuẩn thương hiệu phục vụ hoạt động quảng bá;",
    "Hỗ trợ thiết kế ấn phẩm truyền thông hoặc tổ chức quay chụp hình ảnh sản phẩm trực tiếp tại kho hàng của đối tác;",
    "Đào tạo chuyên môn, kiến thức sản phẩm và kỹ năng tư vấn bán hàng định kỳ trực tuyến (Online) qua nền tảng Zoom;",
    "Hỗ trợ cử chuyên gia đào tạo trực tiếp (Offline) tại cơ sở của đối tác về quy trình, liệu trình ứng dụng sản phẩm chuyên sâu.",
  ],
} as const;

export const NGUON_DAO_TAO = {
  omyn10_1: { ma: "QC-OMYN-2026 Điều 10.1", cau: "Toàn bộ nội dung quảng cáo (bài viết, hình ảnh, video, ấn phẩm thiết kế), kịch bản Livestream, tài liệu đào tạo bán hàng, hồ sơ chào hàng đại lý và kịch bản của KOC/KOL bắt buộc phải được Bộ phận Vận hành kiểm tra, đối chiếu khớp với tính năng, công dụng trên Phiếu công bố trước khi xuất bản." },
  vhsp8_1: { ma: "QC-VHSP-2026 Điều 8.1", cau: "Toàn bộ nội dung quảng cáo ..., tài liệu đào tạo bán hàng, hồ sơ chào hàng đại lý/B2B ... bắt buộc phải được Bộ phận kiểm tra, đối chiếu với tính năng, công dụng và thành phần đã được phê duyệt trên Phiếu công bố trước khi xuất bản hoặc lưu hành." },
} as const;
