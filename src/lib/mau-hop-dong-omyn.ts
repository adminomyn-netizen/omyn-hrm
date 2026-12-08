/**
 * Câu chữ hai mẫu hợp đồng Omyn áp dụng từ 01/12/2026, chép NGUYÊN VĂN từ Google Drive:
 * - HĐLĐ_Omyn.docx (15mL8FpfiTUxYQxn4xvr-KSvO_QG4pLmx)
 * - Hợp_đồng_thử_việc_Omyn.docx (17avR6hHcsPTIdrE0pml0OkzWla3qJxEB)
 * Văn bản pháp lý: KHÔNG sửa câu chữ ở đây trừ khi mẫu gốc đổi. Chỗ trống (…) điền dữ liệu nằm ở trang in.
 * Kiểu khối: "dieu" = tiêu đề Điều, "muc" = tiêu đề mục con (in đậm), "p" = đoạn thường.
 */
export type Khoi = { k: "dieu" | "muc" | "p"; t: string };

const p = (t: string): Khoi => ({ k: "p", t });
const muc = (t: string): Khoi => ({ k: "muc", t });
const dieu = (t: string): Khoi => ({ k: "dieu", t });

export const CONG_TY = "CÔNG TY CỔ PHẦN OMYN COSMETICS";
export const MST = "0111501724";
export const DAI_DIEN_MAC_DINH = "Chu Diệu Linh";
export const CHUC_VU_MAC_DINH = "Tổng Giám đốc";

// ───────── HĐLĐ ─────────
export const HDLD_DIA_CHI = "Số nhà 12, liền kề 7, khu đấu giá Mậu Lương, phường Kiến Hưng, TP Hà Nội";
export const HDLD_NOI_CAP_MAC_DINH = "Cục Cảnh sát";

export const HDLD_CAN_CU: string[] = [
  "- Căn cứ Bộ luật lao động số 45/2019/QH14 của Quốc hội nước Cộng hoà Xã hội chủ nghĩa Việt Nam ban hành ngày 20 tháng 11 năm 2019 và các văn bản hướng dẫn thi hành;",
  "- Căn cứ Nghị định số 145/2020/NĐ-CP ngày 14/12/2020 của Chính phủ quy định chi tiết hướng dẫn thi hành một số điều của bộ Luật lao động về điều kiện lao động và quan hệ lao động;",
  "- Căn cứ nhu cầu và khả năng của các bên.",
];

export const HDLD_LOI_DAN =
  "Công ty và người lao động sau đây gọi chung là \"các bên và gọi riêng là Bên\", thoả thuận ký kết Hợp đồng lao động này (\"Hợp đồng\") cam kết thực hiện theo điều khoản sau đây:";

export const HDLD_1_2 =
  "1.2. Địa điểm làm việc: Tại văn phòng Công ty cổ phần Omyn Cosmetics và các địa điểm khác theo sự phân công, điều động của Công ty theo từng thời điểm.";
export const HDLD_1_4 = "1.4. Công việc phải làm: Theo bản mô tả công việc và/hoặc theo sự phân công của Cán bộ lãnh đạo/Cán bộ quản lý/Cấp trên.";

/** Từ ĐIỀU 2 đến tiêu đề 3.1 (dòng a) mức lương điền ở trang in). */
export const HDLD_DIEU_2_DEN_3_1: Khoi[] = [
  dieu("ĐIỀU 2. ĐIỀU KIỆN LÀM VIỆC"),
  p("2.1. Chế độ làm việc: Người lao động làm việc theo thời giờ làm việc quy định tại Nội quy lao động và Quy chế lương, thưởng và phúc lợi của Công ty; chủ động sắp xếp công việc để hoàn thành các tiêu chí và khối lượng công việc theo bản mô tả công việc và Ban Giám đốc giao phó. Công ty có thể điều chỉnh thời giờ làm việc tại từng thời điểm bằng cách thông báo trước cho Người lao động."),
  p("2.2. Thời giờ làm việc: 08 giờ/ngày; Khối Văn phòng không quá 44 giờ/tuần, Khối Vận hành không quá 48 giờ/tuần theo Nội quy lao động."),
  p("2.3. Làm thêm giờ: Công ty và Người lao động có thể thoả thuận về việc làm thêm giờ tuỳ thuộc vào nhu cầu của Công ty tại từng thời điểm. Trong trường hợp này, Người lao động sẽ được trả tiền lương làm thêm giờ theo quy định."),
  dieu("ĐIỀU 3. TIỀN LƯƠNG, HỖ TRỢ VÀ CÁC KHOẢN PHÚC LỢI CỦA NGƯỜI LAO ĐỘNG"),
  muc("3.1. Mức lương chức danh"),
];

/** Từ 3.1 b) đến hết 8.3. */
export const HDLD_SAU_MUC_LUONG: Khoi[] = [
  p("b) Mức lương này là mức lương làm căn cứ đóng bảo hiểm xã hội bắt buộc, bảo hiểm y tế, bảo hiểm thất nghiệp theo quy định của pháp luật và là cơ sở để giải quyết các chế độ liên quan đến Hợp đồng lao động. Trong trường hợp mức lương cơ bản thấp hơn mức lương tối thiểu, công ty sẽ tiến hành điều chỉnh phù hợp với quy định."),
  muc("3.2. Lương KPI, phụ cấp và các khoản khác"),
  p("Lương KPI, phụ cấp điện thoại (nếu có), tiền ăn giữa ca, hoa hồng (nếu có): theo Quy chế lương, thưởng và phúc lợi của Công ty và văn bản giao mức của Công ty; các khoản này không tính đóng bảo hiểm."),
  muc("3.3. Các khoản thưởng khác"),
  p("Là mức thưởng trả theo năng lực, hiệu quả công việc, ý thức chấp hành kỷ luật của Người lao động trong tháng và theo kết quả kinh doanh của Công ty. Tuỳ vào định hướng và tình hình kinh doanh của Công ty trong từng thời kỳ cũng như kết quả hoàn thành công việc của Người lao động mức thưởng tuỳ theo năng lực và hiệu suất công việc của Người lao động có thể thay đổi và là khoản chi không thường xuyên (cụ thể theo quy chế đánh giá hiệu suất công việc và mức lương theo hiệu suất công việc)."),
  p("3.4. Hình thức trả lương: Chuyển khoản vào tài khoản ngân hàng của Người lao động. Trường hợp có sự thay đổi thông tin tài khoản nhận lương, Người lao động có nghĩa vụ thông báo kịp thời cho Công ty. Kỳ hạn trả lương: lương cố định trả từ ngày 08 đến ngày 10, Lương KPI, hoa hồng, thưởng trả từ ngày 15 đến ngày 20 của tháng liền sau."),
  p("3.5. Bảo hiểm bắt buộc và thuế TNCN: Sẽ được khấu trừ theo quy định của pháp luật hiện hành trước khi thanh toán lương hàng tháng cho Người lao động."),
  p("3.6. Tiền thưởng hiệu quả kinh doanh: Căn cứ kết quả kinh doanh, thành tích công việc để xét thưởng vào các dịp lễ và theo quý/năm và chi tiết theo quy chế lương, thưởng của Công ty."),
  p("3.7. Chế độ nâng bậc, nâng lương: theo Điều 5 Quy chế lương, thưởng và phúc lợi của Công ty."),
  dieu("ĐIỀU 4. QUYỀN LỢI, NGHĨA VỤ VÀ TRÁCH NHIỆM CỦA NGƯỜI LAO ĐỘNG"),
  muc("4.1. Quyền lợi"),
  p("a) Được cấp phát dụng cụ làm việc theo chính sách của Công ty (trừ máy tính cá nhân do Người lao động tự trang bị theo điều kiện tuyển dụng) và trang bị bảo hộ lao động theo quy định hiện hành."),
  p("b) Được hưởng chế độ nghỉ ngơi (nghỉ hàng tuần, nghỉ hàng năm, lễ tết, nghỉ không hưởng lương): Theo Nội quy lao động và pháp luật Việt Nam, hoặc theo thoả thuận trực tiếp với Công ty."),
  p("c) Được hưởng chế độ bảo hiểm bắt buộc theo quy định của pháp luật."),
  p("d) Chương trình đào tạo: Người lao động được đào tạo trong quá trình làm việc theo yêu cầu công việc thực tế."),
  muc("4.2. Nghĩa vụ"),
  p("a) Hoàn thành công việc được nêu trong Hợp đồng và tất cả các phụ lục, sửa đổi, bổ sung Hợp đồng này (nếu có). Để làm rõ, không hoàn thành công việc là trường hợp Người lao động không đáp ứng yêu cầu về thời hạn hoàn thành, mức độ hoàn thành và/hoặc chất lượng công việc được giao, như quy định cụ thể tại bản mô tả công việc, Hợp đồng này, nội quy lao động và các quy chế khác của Công ty (nếu có)."),
  p("b) Chấp hành nội quy lao động, quy tắc ứng xử, các quy chế và chính sách được ban hành bởi Công ty. Tôn trọng kỷ luật lao động và an toàn lao động."),
  p("c) Bồi thường vi phạm và vật chất: Trong các trường hợp làm hư hỏng, thất thoát tài sản, làm tổn hại uy tín, thị trường của Công ty (Được giải quyết theo từng trường hợp cụ thể)."),
  p("d) Bồi thường các chi phí đào tạo và/hoặc các cam kết trách nhiệm nêu trong Hợp đồng này hoặc theo quy định của Công ty và quy định pháp luật trong trường hợp đơn phương chấm dứt Hợp đồng trái pháp luật."),
  p("e) Thực hiện các nghĩa vụ khác theo quy định của Công ty hoặc thoả thuận của hai bên liên quan đến vị trí công việc và Hợp đồng này."),
  p("f) Bảo mật Thông tin bảo mật và thông tin độc quyền"),
  p("Cho mục đích của Hợp đồng này, thông tin bảo mật có nghĩa là bất kỳ kiến thức hay thông tin tại bất kỳ thời điểm nào công bố bởi Công ty (hay người đại diện Công ty) hay khách hàng, trực tiếp hoặc gián tiếp, bằng văn bản hay lời nói, bằng bất kỳ hình thức nào khác và tất cả các dữ liệu hoặc thông tin đó có liên quan đến các tài liệu này và công việc kinh doanh của Công ty bao gồm (nhưng không giới hạn) bất kỳ thông tin cá nhân, thông tin khoa học, thông tin thương mại hay thông tin công nghệ. Thông tin bảo mật cũng bao gồm những thông tin mà Người lao động nhận được hay biết được trong quá trình làm việc cho Công ty mà các thông tin đó không sẵn có ở nơi công cộng. Những thông tin này bao gồm nhưng không giới hạn là các thông tin về giá cả/bảng giá, các kế hoạch tiếp cận thị trường của Công ty và các bí mật thương mại."),
  p("Người lao động không được tiết lộ trực tiếp hay gián tiếp cho bất cứ ai vào bất cứ thời điểm nào trong lúc thực hiện hay sau khi chấm dứt Hợp đồng này về các bí mật thương mại hoặc thông tin bảo mật hoặc các bản ghi hay các tài liệu (bao gồm tài liệu mật) hoặc các hoạt động/các giao dịch/thông tin khác liên quan đến Công ty hoặc khách hàng của Công ty."),
  p("Người lao động phải bảo quản một cách cẩn mật bất kỳ thông tin bảo mật nào mà Người lao động nhận được, hoặc biết được hoặc thừa hưởng từ sự sở hữu, sự quản lý, quyền lực hay kiến thức trong quá trình làm việc tại Công ty, và Người lao động không được sử dụng những thông tin bảo mật đó vì bất cứ lý do gì ngoài thực hiện một cách hợp lý các nghĩa vụ quy định tại Hợp đồng này."),
  p("g) Tài sản, Quyền sở hữu trí tuệ"),
  p("Người lao động đồng ý rằng các \"Quyền Sở hữu trí tuệ\" sau đây (được hiểu là bao gồm cả quyền bảo vệ tài sản trí tuệ) do Người lao động làm ra hoặc nghĩ ra trong quá trình thực hiện Hợp đồng này, trong phạm vi pháp luật của Việt Nam cho phép, là tài sản của Công ty."),
  p("Tên thương mại hay tên kinh doanh."),
  p("Bản quyền (bao gồm cả quyền đối với phần mềm máy tính) và quyền đối với thiết kế mạch bán dẫn."),
  p("Bí quyết tài sản."),
  p("Danh sách nhà cung cấp, khách hàng và các thông tin hay kiến thức độc quyền và bảo mật."),
  p("Quyền dữ liệu."),
  p("h) Cam kết chung"),
  p("Trong suốt thời gian làm việc theo thời hạn quy định tại Điều 1.1 theo Hợp đồng này, Người lao động trung thành, chăm chỉ, dành sự tận tâm cho Công ty, thực hiện theo đúng quy định kể cả bằng văn bản hay lời nói."),
  p("Trong thời gian làm việc hay ngoài thời giờ làm việc, hoặc tại nơi làm việc hay bất kỳ nơi nào, Người lao động không được ứng xử hay hành xử gây hại đến uy tín của Công ty, Công ty thành viên khác, hay các chi nhánh thuộc Công ty."),
  p("Trong thời gian thực hiện Hợp đồng, Người lao động làm việc cho đơn vị khác thì phải thông báo bằng văn bản cho Công ty; không làm việc cho đối thủ cạnh tranh trực tiếp hoặc tổ chức kinh doanh cùng lĩnh vực với Công ty nếu chưa được Công ty đồng ý bằng văn bản."),
  dieu("ĐIỀU 5. NGHĨA VỤ VÀ QUYỀN HẠN CỦA CÔNG TY"),
  muc("5.1. Nghĩa vụ"),
  p("a) Thực hiện nghĩa vụ đóng bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp cho Người lao động quy định tại Hợp đồng này."),
  p("b) Thực hiện kê khai thuế, xác định các căn cứ về mức giảm trừ gia cảnh, giảm trừ đóng bảo hiểm, quỹ hưu trí tự nguyện, giảm trừ đóng góp từ thiện, nhân đạo, khuyến học theo quy định của pháp luật và khấu trừ trực tiếp thuế thu nhập cá nhân (nếu có) trên lương hàng tháng của Người lao động để thay mặt Người lao động nộp cho cơ quan thuế theo quy định của pháp luật."),
  p("c) Đảm bảo việc làm và cam kết thực hiện các điều khoản đã thoả thuận với Người lao động trong Hợp đồng lao động."),
  p("d) Thanh toán đầy đủ, đúng hạn tiền lương, các chế độ và quyền lợi cho Người lao động theo Hợp đồng này và chính sách lương thưởng và quy định pháp luật của Việt Nam."),
  p("e) Thực hiện các nghĩa vụ khác theo Hợp đồng lao động (các) phụ lục Hợp đồng lao động, Thoả ước lao động tập thể (nếu có) và quy định của pháp luật của Việt Nam."),
  muc("5.2. Quyền hạn"),
  p("a) Điều hành Người lao động hoàn thành công việc theo hợp đồng (bố trí, điều chuyển, tạm ngừng công việc..)"),
  p("b) Tạm hoãn, chấm dứt Hợp đồng lao động, kỷ luật Người lao động theo quy định của pháp luật, nội quy lao động và chính sách nhân sự của Công ty."),
  dieu("ĐIỀU 6. CHẤM DỨT HỢP ĐỒNG VÀ GIẢI QUYẾT TRANH CHẤP"),
  p("6.1. Hợp đồng lao động có thể được chấm dứt theo thoả thuận giữa các bên hoặc theo quy định pháp luật lao động của Việt Nam."),
  p("6.2. Mọi tranh chấp phát sinh từ hoặc liên quan đến Hợp đồng này mà các bên không thể thoả thuận giải quyết sẽ được đưa ra Toà án có thẩm quyền của Việt Nam giải quyết theo quy định của pháp luật lao động của Việt Nam."),
  dieu("ĐIỀU 7. BẤT KHẢ KHÁNG"),
  p("7.1. Bất khả kháng là những sự kiện khách quan nằm ngoài sự kiểm soát của các bên bao gồm như động đất, lũ lụt, gió lốc, sóng thần, lở đất, hoả hoạn, chiến tranh hay đe doạ chiến tranh hoặc các thảm hoạ khác không lường trước được, hoặc sự thay đổi của luật pháp bởi chính quyền Việt Nam."),
  p("7.2. Trường hợp Công ty phải tạm ngừng hoặc ngừng hoạt động kinh doanh do dịch bệnh nguy hiểm, thiên tai hoặc sự kiện bất khả kháng khác, tiền lương ngừng việc được thực hiện theo Điều 99 Bộ luật Lao động và Quy chế lương, thưởng và phúc lợi của Công ty."),
  p("7.3. Khi một bên không thể thực hiện tất cả hay một phần của nghĩa vụ Hợp đồng do sự kiện bất khả kháng gây ra một cách trực tiếp, bên này sẽ không bị xem là vi phạm Hợp đồng nếu đáp ứng được tất cả những điều kiện sau:"),
  p("a) Bất khả kháng là nguyên nhân trực tiếp của sự gián đoạn hoặc trì hoãn việc thực hiện nghĩa vụ;"),
  p("b) Bên bị gặp phải sự kiện bất khả kháng đã nỗ lực để thực hiện nghĩa vụ của mình và giảm thiểu thiệt hại gây ra cho bên kia bởi sự kiện bất khả kháng."),
  p("c) Tại thời điểm xảy ra sự kiện bất khả kháng, bên gặp phải sự kiện bất khả kháng phải thông báo ngay cho bên kia cũng như cung cấp văn bản thông báo và giải thích về lý do gây ra sự gián đoạn hoặc trì hoãn thực hiện nghĩa vụ."),
  dieu("ĐIỀU 8. ĐIỀU KHOẢN CHUNG"),
  p("8.1. Những vấn đề pháp lý có liên quan đến quan hệ lao động của các bên nhưng không được quy định trong Hợp đồng lao động sẽ được áp dụng theo Thoả ước lao động tập thể (nếu có), nội quy lao động của Công ty và quy định của pháp luật Việt Nam."),
  p("8.2. Hợp đồng này thay thế các thoả thuận bằng lời nói và bằng văn bản trước đây của các bên có liên quan đến đối tượng của Hợp đồng lao động, trừ Thư mời nhận việc và các văn bản giao mức Lương KPI, phụ cấp do Công ty ban hành theo Quy chế lương, thưởng và phúc lợi. Mọi sự thay đổi, bổ sung chấm dứt chỉ có giá trị khi được sự đồng ý bằng văn bản của cả hai Bên."),
  p("8.3. Hợp đồng này được lập thành hai (02) bản có giá trị pháp lý như nhau, mỗi bên giữ một (01) bản chính. Khi các bên ký kết phụ lục cho Hợp đồng này thì các phụ lục đó sẽ là một bộ phận không thể tách rời của Hợp đồng này và nội dung của phụ lục Hợp đồng cũng có giá trị như các nội dung của Hợp đồng này."),
];

// ───────── Hợp đồng thử việc ─────────
export const HDTV_DIA_CHI = "Số nhà 12, Liền kề 7, Khu đấu giá Mậu Lương, Phường Kiến Hưng, Thành phố Hà Nội";
export const HDTV_DIEN_THOAI = "036 366 1366";

export const HDTV_CAN_CU: string[] = [
  "- Căn cứ Bộ luật Lao động 2019 và các văn bản hướng dẫn, sửa đổi, bổ sung;",
  "- Căn cứ các quy định, nội quy của Công ty.",
];

export const HDTV_LOI_DAN = "Hai Bên thống nhất thỏa thuận ký kết Hợp đồng thử việc (“Hợp đồng”) với những điều khoản và điều kiện sau đây:";

export const HDTV_DIEU_1_DAU: Khoi[] = [
  dieu("ĐIỀU 1: VỊ TRÍ CÔNG VIỆC VÀ THỜI HẠN HỢP ĐỒNG"),
  p("Vị trí công việc và phạm vi công việc: theo bản mô tả công việc đính kèm Hợp đồng này và phân công công việc của Cấp quản lý trực tiếp, Ban lãnh đạo Công ty."),
  p("Loại hợp đồng: Hợp đồng thử việc"),
];
/** Nối ngay sau câu "Thời gian thử việc: … (bao gồm cả hai ngày này)." trong cùng đoạn. */
export const HDTV_TOI_DA_THU_VIEC =
  "Thời gian thử việc tối đa theo Điều 25 BLLĐ: 180 ngày (người quản lý doanh nghiệp), 60 ngày (trình độ cao đẳng trở lên), 30 ngày (trung cấp, nhân viên nghiệp vụ), 06 ngày làm việc (công việc khác).";
export const HDTV_DIA_DIEM =
  "Địa điểm làm việc: Số 12, liền kề 7 khu đấu giá Mậu Lương, phường Kiến Hưng, TP. Hà Nội và theo phân công công việc của Ban lãnh đạo Công ty và cấp quản lý trực tiếp trên cơ sở yêu cầu của công việc và thực tế kinh doanh của Công ty.";

/** Từ ĐIỀU 2 đến dòng "Tiền lương: …" (bảng lương điền ở trang in). */
export const HDTV_DIEU_2_DEN_TIEN_LUONG: Khoi[] = [
  dieu("ĐIỀU 2: CHẾ ĐỘ LÀM VIỆC"),
  p("Thời gian làm việc: Theo quy định công ty"),
  p("Tùy theo kế hoạch kinh doanh của Công ty hoặc theo yêu cầu công việc hoặc theo điều kiện thực tế khác, Công ty có thể thỏa thuận với Người lao động để bố trí thời gian làm việc thay đổi với thời gian làm việc trong quy định."),
  p("Thiết bị và công cụ làm việc: Người lao động chủ động trang bị máy tính cá nhân và các công cụ làm việc cần thiết để thực hiện nhiệm vụ được giao. Người lao động có trách nhiệm đảm bảo thiết bị hoạt động ổn định, đáp ứng yêu cầu công việc và tuân thủ các quy định của Công ty về bảo mật thông tin, quản lý và sử dụng dữ liệu."),
  p("Điều kiện về an toàn và vệ sinh lao động: được Công ty bảo đảm theo quy định của pháp luật hiện hành và quy định của Công ty tại từng thời điểm."),
  dieu("ĐIỀU 3: QUYỀN LỢI VÀ NGHĨA VỤ CỦA NGƯỜI LAO ĐỘNG"),
  muc("Quyền lợi của Người lao động"),
  p("Tiền lương: Áp dụng theo khung năng lực của từng vị trí công việc"),
];
export const HDTV_LUONG_KPI = "theo Quy chế lương, thưởng và phúc lợi";

/** Sau bảng lương đến hết Điều 7. */
export const HDTV_SAU_BANG_LUONG: Khoi[] = [
  p("Các điều khoản trong thư mời nhận việc là một phần không thể tách rời của Hợp đồng thử việc"),
  p("Phụ cấp khác: Theo quy định của công ty"),
  p("Thời gian thử việc được hưởng 85% lương thỏa thuận theo ngày công; phụ cấp, tiền ăn, hoa hồng trực tiếp hưởng đủ theo Quy chế lương, thưởng và phúc lợi của Công ty."),
  p("Hình thức trả lương: Tiền lương của người lao động sẽ chuyển khoản vào tài khoản của Người Lao Động được mở trong lãnh thổ Việt Nam, và được thanh toán bằng tiền Việt Nam Đồng"),
  p("Người lao động có trách nhiệm nộp thuế thu nhập cá nhân theo quy định. Trong thời gian thử việc, Công ty khấu trừ 10% trên thu nhập từ 2.000.000 đồng/lần trở lên, trừ trường hợp Người lao động đủ điều kiện và làm cam kết theo mẫu để tạm chưa khấu trừ."),
  p("Thời gian trả lương: Lương cố định trả từ ngày 08 đến ngày 10 hàng tháng của tháng làm việc tiếp theo; hoa hồng, thưởng trả từ ngày 15 đến ngày 20. Nếu ngày trả lương trùng ngày nghỉ, lễ, Tết thì thanh toán vào ngày làm việc liền trước."),
  p("Phương tiện đi lại làm việc: Người lao động tự túc."),
  p("Đồng phục: Theo quy định hiện hành của Công ty."),
  p("Được ký Hợp đồng lao động nếu đáp ứng được các yêu cầu của công việc sau khi kết thúc thời gian thử việc;"),
  p("Chế độ đào tạo: Trong trường hợp bên B được cử đi học tập, đào tạo bằng kinh phí của bên A thì hai bên ký hợp đồng đào tạo riêng theo Điều 62 Bộ luật Lao động, trong đó ghi rõ chi phí đào tạo, thời gian cam kết làm việc và mức hoàn trả chi phí đào tạo nếu bên B không làm đủ thời gian cam kết."),
  p("Bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp: trong thời gian thử việc theo Hợp đồng này, Công ty và Người lao động chưa tham gia bảo hiểm bắt buộc. Khi ký Hợp đồng lao động, Công ty đóng bảo hiểm cho Người lao động theo quy định của pháp luật."),
  p("Các quyền lợi khác theo quy định của pháp luật và quy định của Công ty trong từng thời kỳ."),
  muc("Nghĩa vụ của Người lao động"),
  p("Thực hiện công việc theo bản mô tả công việc cho vị trí công việc đã được thỏa thuận với Công ty."),
  p("Thực hiện công việc theo đúng chức danh chuyên môn của mình dưới sự quản lý, điều hành của Ban Giám Đốc."),
  p("Tuyệt đối không sử dụng danh tiếng, khách hàng của bên A để trục lợi cá nhân"),
  p("Trong thời gian thực hiện hợp đồng và trong vòng 24 tháng kể từ khi nghỉ việc, Bên B không được phép: cung cấp thông tin, tiết lộ bí mật kinh doanh của bên A, tiết lộ thông tin khách hàng, mặt hàng, sản phẩm tương tự của bên A cho bất kỳ tổ chức cá nhân nào mà chưa được sự đồng ý bằng văn bản của bên A. Trường hợp vi phạm, bên B phải bồi thường toàn bộ thiệt hại thực tế phát sinh cho bên A và chịu trách nhiệm theo quy định của pháp luật."),
  p("Chấp hành nghiêm chỉnh Nội quy lao động, các quy chế, quy trình nghiệp vụ của Công ty, các chỉ thị, hướng dẫn của cấp quản lý có thẩm quyền của Công ty, các quy định về an toàn lao động, vệ sinh lao động, phòng chống cháy nổ của Công ty và chịu trách nhiệm đối với các hành vi không tuân thủ các quy định này của mình."),
  p("Phối hợp cùng với các bộ phận, phòng ban khác trong Công ty để phát huy tối đa hiệu quả công việc."),
  p("Tích cực hợp tác theo yêu cầu của Công ty trong việc giải quyết những vấn đề phát sinh liên quan đến công tác nghiệp vụ trong quá trình thử việc tại Công ty, kể cả khi đã không còn làm việc tại Công ty;"),
  p("Bồi thường trách nhiệm vật chất (nếu có) theo quy chế, nội quy của Công ty và pháp luật Nhà nước quy định."),
  p("Trong thời hạn hiệu lực của Hợp đồng này, Người lao động không làm việc cho đối thủ cạnh tranh trực tiếp hoặc tổ chức kinh doanh cùng lĩnh vực với Công ty nếu chưa được Công ty đồng ý bằng văn bản; trường hợp làm việc cho đơn vị khác thì thông báo cho Công ty."),
  p("Cam kết những thông tin liên quan mà Người lao động cung cấp tại Công ty là đúng sự thật, không gian dối và phù hợp với chuẩn mực đạo đức nghề nghiệp và quy định pháp luật;"),
  p("Trong thời hạn hợp đồng này, Người lao động có trách nhiệm thông báo kịp thời cho Công ty về bất kỳ thay đổi thông tin nào liên quan đến cá nhân của mình (nhân thân, địa chỉ thường trú, bằng cấp/chứng chỉ, chứng minh nhân dân…);"),
  p("Bàn giao đầy đủ, chính xác các tài liệu có liên quan cho quản lý trực tiếp trong trường hợp hợp đồng thử việc bị chấm dứt mà Người lao động không ký Hợp đồng lao động với Công ty."),
  p("Các nghĩa vụ khác theo quy định của pháp luật và nội quy của Công ty."),
  dieu("ĐIỀU 4: NGHĨA VỤ VÀ QUYỀN HẠN CỦA NGƯỜI SỬ DỤNG LAO ĐỘNG"),
  muc("Quyền của Người sử dụng lao động:"),
  p("Điều hành Người lao động, kiểm tra, giám sát quá trình thực hiện công việc, đánh giá kết quả công việc của Người lao động;"),
  p("Bố trí, sắp xếp công việc của Người lao động phù hợp với nhu cầu hoạt động kinh doanh của Công ty;"),
  p("Trường hợp Người lao động không tiếp tục làm việc trong thời gian thử việc, Người lao động có trách nhiệm bàn giao công việc, tài liệu, tài sản cho Công ty. Công ty thanh toán đầy đủ tiền lương và các khoản liên quan trong thời hạn 14 ngày làm việc kể từ ngày chấm dứt Hợp đồng, không phụ thuộc vào việc bàn giao."),
  p("Yêu cầu Người lao động tuân thủ Nội quy lao động, các quy chế, quy trình nghiệp vụ của Công ty, các chỉ thị, hướng dẫn của cấp quản lý có thẩm quyền của Công ty, các quy định về an toàn lao động, vệ sinh lao động, phòng chống cháy nổ của Công ty và chịu trách nhiệm đối với các hành vi không tuân thủ các quy định này của Người lao động;"),
  p("Các quyền khác theo quy định của pháp luật và quy định của Công ty trong từng thời kỳ."),
  muc("Công ty có các nghĩa vụ như sau:"),
  p("Bảo đảm thực hiện đầy đủ những cam kết trong Hợp đồng này;"),
  p("Thanh toán đầy đủ, đúng thời hạn các chế độ và quyền lợi cho Người lao động theo Hợp đồng này, thỏa ước lao động tập thể (nếu có);"),
  p("Các nghĩa vụ khác theo quy định của pháp luật và quy định nội bộ của Công ty."),
  dieu("ĐIỀU 5: KẾT THÚC THỬ VIỆC"),
  p("1. Khi kết thúc thời gian thử việc, Công ty thông báo kết quả thử việc cho Người lao động. Trường hợp đạt yêu cầu, hai bên giao kết Hợp đồng lao động; trường hợp không đạt yêu cầu, Hợp đồng này chấm dứt."),
  p("2. Trong thời gian thử việc, mỗi bên có quyền hủy bỏ Hợp đồng này mà không cần báo trước và không phải bồi thường (Điều 27 BLLĐ)."),
  dieu("ĐIỀU 6: GIẢI QUYẾT TRANH CHẤP"),
  p("Mọi tranh chấp phát sinh giữa Người lao động và Người sử dụng lao động trước hết được giải quyết bằng phương thức thương lượng, hòa giải trên tinh thần thiện chí giữa hai bên."),
  p("Trường hợp không thể thương lượng, hòa giải, mỗi bên có quyền khởi kiện tại Tòa án nhân dân có thẩm quyền của Việt Nam để yêu cầu giải quyết vụ tranh chấp theo quy định của pháp luật."),
  dieu("ĐIỀU 7: ĐIỀU KHOẢN THI HÀNH"),
  p("Những vấn đề về lao động không được ghi nhận trong Hợp đồng này thì được điều chỉnh theo phụ lục Hợp đồng giữa Công ty với Người lao động và/hoặc áp dụng theo quy định của Nội quy lao động, quy định khác có liên quan của Công ty và của pháp luật lao động."),
  p("Việc sửa đổi, bổ sung Hợp đồng này phải được lập bằng văn bản và có chữ ký xác nhận của hai Bên. Các sửa đổi, bổ sung là một phần không tách rời của Hợp đồng."),
  p("Hợp đồng này có hiệu lực kể từ ngày ký, được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản để thực hiện."),
];
