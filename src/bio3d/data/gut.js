// Dữ liệu học thuật Bio 4.3 · Tiêu hóa 3D: bộ phận, hành trình ba đại phân tử, bệnh lý, Feynman, Anki.
const P = (en, vi, role, metrics, trap, lesion) => ({ en, vi, role, metrics, trap, lesion });
export const NUTRIENT = { glucose: '#F2F0E4', amino: '#C07BE0', fat: '#F6C432' };
export const MACRO = {
  carb: { vi: 'Tinh bột (carbohydrate)', en: 'Carbohydrate', color: '#F2F0E4', nut: 'glucose' },
  protein: { vi: 'Protein', en: 'Protein', color: '#C07BE0', nut: 'amino' },
  lipid: { vi: 'Chất béo (lipid)', en: 'Lipid', color: '#F6C432', nut: 'fat' }
};
// [enzyme, việc xảy ra] theo đoạn: miệng, thực quản, dạ dày, tá tràng, hỗng–hồi tràng, đại tràng
export const STEPS = {
  carb: [['Amylase nước bọt', 'Tinh bột → maltose, dextrin. pH gần trung tính là tối ưu cho amylase.'], ['Không tiết thêm', 'Chỉ vận chuyển bằng nhu động.'], ['Không có enzyme cho đường', 'Acid dạ dày làm amylase nước bọt ngừng hoạt động.'], ['Amylase tụy', 'Tinh bột, dextrin → maltose và oligosaccharide.'], ['Maltase, sucrase, lactase (diềm bàn chải)', 'Disaccharide → glucose, fructose, galactose rồi vào MAO MẠCH.'], ['Vi khuẩn lên men', 'Chất xơ (cellulose) người không tiêu hóa được, vi khuẩn lên men.']],
  protein: [['Không có protease', 'Chỉ nghiền cơ học.'], ['Không có', 'Chỉ vận chuyển bằng nhu động.'], ['Pepsin (từ pepsinogen + HCl)', 'HCl biến tính protein; pepsin cắt thành peptide.'], ['Trypsin, chymotrypsin, carboxypeptidase', 'Enterokinase hoạt hóa trypsinogen → trypsin, trypsin hoạt hóa các protease còn lại.'], ['Aminopeptidase, dipeptidase (diềm bàn chải)', 'Peptide → amino acid rồi vào MAO MẠCH.'], ['Vi khuẩn', 'Protein còn sót bị vi khuẩn phân hủy.']],
  lipid: [['Lipase lưỡi (rất ít)', 'Hầu như chưa tiêu hóa.'], ['Không có', 'Chỉ vận chuyển bằng nhu động.'], ['Lipase dạ dày (ít)', 'Phần nhỏ triglyceride bị cắt.'], ['Muối mật (không phải enzyme) + lipase tụy + colipase', 'Muối mật nhũ tương hóa giọt mỡ; lipase cắt triglyceride → acid béo + monoglyceride, gom vào micelle.'], ['Lipase tụy', 'Acid béo vào tế bào ruột → chylomicron → MẠCH BẠCH HUYẾT.'], ['Không hấp thu mỡ đáng kể', 'Mỡ còn lại ra theo phân.']]
};
export const PATHO = {
  bile: { vi: 'Tắc ống mật chủ', en: 'Bile duct blockage', text: 'Sỏi chặn ống mật chủ nên mật không xuống được tá tràng. Giọt mỡ không được nhũ tương hóa, lipase tụy chỉ chạm được bề mặt rất nhỏ: phân mỡ (steatorrhoea), phân bạc màu, vàng da, thiếu vitamin A, D, E, K.', trap: 'Lipase tụy VẪN CÓ. Thiếu là muối mật, tức là thiếu diện tích bề mặt. Mật không phải enzyme.' },
  celiac: { vi: 'Teo vi nhung mao (bệnh celiac)', en: 'Villus atrophy (coeliac disease)', text: 'Phản ứng miễn dịch với gluten làm vi nhung mao thấp dần, hốc ruột sâu thêm. Diện tích hấp thu và enzyme diềm bàn chải giảm: tiêu chảy, sụt cân, thiếu sắt và folate, không dung nạp lactose thứ phát.', trap: 'Celiac là bệnh TỰ MIỄN do gluten, KHÔNG phải dị ứng thông thường hay thiếu enzyme tiêu hóa gluten. Tổn thương nặng nhất ở tá tràng và hỗng tràng.' }
};
export const PARTS = {
  mouth: P('Oral cavity', 'Khoang miệng', 'Nhai nghiền cơ học, trộn nước bọt, tạo viên thức ăn. Tiêu hóa tinh bột bắt đầu ở đây.', 'pH ~6,8 · amylase', 'Tiêu hóa HÓA HỌC tinh bột bắt đầu ở miệng; protein bắt đầu ở dạ dày.'),
  salivary: P('Salivary glands', 'Tuyến nước bọt', 'Ba đôi tuyến (mang tai, dưới hàm, dưới lưỡi) tiết nước bọt chứa amylase, chất nhầy và lysozyme.', '~1–1,5 L/ngày', 'Nước bọt tiết do thần kinh (phản xạ), không do hormone tiêu hóa.'),
  esophagus: P('Oesophagus', 'Thực quản', 'Ống cơ đẩy thức ăn xuống dạ dày bằng nhu động. Biểu mô lát tầng chống mài mòn.', '~25 cm · pH ~7', 'Không có tiêu hóa hóa học hay hấp thu ở đây. 1/3 trên là cơ vân, 1/3 dưới là cơ trơn.'),
  stomach: P('Stomach', 'Dạ dày', 'Nhào trộn thức ăn với acid và pepsin, biến tính protein, tạo dưỡng trấp.', 'pH ~2 · 1–1,5 L', 'Tế bào VIỀN tiết HCl và yếu tố nội tại; tế bào CHÍNH tiết pepsinogen; tế bào G tiết gastrin.'),
  duodenum: P('Duodenum', 'Tá tràng', 'Đoạn đầu ruột non, nhận mật và dịch tụy. Phần lớn tiêu hóa hóa học diễn ra ở đây.', '~25 cm · pH ~8 sau khi HCO₃⁻ trung hòa', 'CCK gọi mật và enzyme tụy; SECRETIN gọi HCO₃⁻ từ tụy.'),
  jejunum: P('Jejunum', 'Hỗng tràng', 'Đoạn giữa ruột non, hấp thu phần lớn chất dinh dưỡng nhờ nếp vòng và vi nhung mao dày.', '~2,5 m · pH 7–8', 'Ruột non là nơi hấp thu CHÍNH, kể cả phần lớn nước.', ['Celiac: vi nhung mao teo, kém hấp thu.', 'Coeliac disease: flattened villi, malabsorption.']),
  ileum: P('Ileum', 'Hồi tràng', 'Đoạn cuối ruột non, hấp thu vitamin B₁₂ và muối mật. Có mảng Peyer (mô bạch huyết).', '~3,5 m · pH ~7,5', 'B₁₂ cần YẾU TỐ NỘI TẠI từ dạ dày nhưng được hấp thu ở HỒI TRÀNG cuối.'),
  appendix: P('Appendix', 'Ruột thừa', 'Túi nhỏ từ manh tràng, chứa mô bạch huyết.', 'Hố chậu phải', 'Bên phải của người bệnh là bên TRÁI màn hình.'),
  colon: P('Colon', 'Đại tràng', 'Hấp thu nước và ion còn lại, tạo phân. Vi khuẩn lên men chất xơ, tạo vitamin K.', '~1,5 m · pH 5,5–7', 'Ruột già KHÔNG có vi nhung mao và không tiết enzyme tiêu hóa.'),
  rectum: P('Rectum', 'Trực tràng', 'Chứa phân trước khi đại tiện.', '~12–15 cm', 'Cơ thắt trong là cơ TRƠN (tự động), cơ thắt ngoài là cơ VÂN (theo ý muốn).'),
  liver: P('Liver', 'Gan', 'Tạo mật, dự trữ glycogen, tổng hợp albumin và urea, khử độc.', '~1,5 kg · tạo 0,6–1 L mật/ngày', 'Gan nhận máu từ HAI nguồn: động mạch gan (giàu O₂) và tĩnh mạch cửa (giàu dinh dưỡng).'),
  gallbladder: P('Gallbladder', 'Túi mật', 'Dự trữ và cô đặc mật, co bóp khi có CCK.', '~50 mL', 'Mật do GAN tạo ra, túi mật chỉ DỰ TRỮ.'),
  pancreas: P('Pancreas', 'Tụy', 'Ngoại tiết: amylase, lipase, protease và HCO₃⁻. Nội tiết: insulin (tế bào β), glucagon (tế bào α).', 'Dịch tụy pH ~8', 'Protease tụy được tiết dạng BẤT HOẠT (trypsinogen) để không tự tiêu hóa tụy.'),
  bileduct: P('Bile ducts', 'Đường mật', 'Ống gan và ống túi mật hợp thành ống mật chủ, đổ vào tá tràng ở bóng Vater.', 'Gan → túi mật → tá tràng', 'CCK làm túi mật co VÀ cơ vòng Oddi giãn.', ['Tắc ống mật chủ: mỡ không được nhũ tương hóa, phân mỡ, vàng da.', 'Bile duct obstruction: poor fat emulsification, steatorrhoea, jaundice.']),
  stone: P('Gallstone', 'Sỏi kẹt ống mật', 'Sỏi (thường là cholesterol) rời túi mật và kẹt ở ống mật chủ, chặn đường mật xuống ruột.', 'Vị trí: đoạn cuối ống mật chủ', 'Sỏi NẰM YÊN trong túi mật khác với sỏi CHẶN ống mật chủ: chỉ trường hợp sau gây vàng da tắc mật.'),
  epithelium: P('Enterocytes', 'Tế bào ruột', 'Một lớp tế bào trụ đơn hấp thu chất dinh dưỡng. Nối kín giữa các tế bào buộc chất phải đi xuyên qua tế bào.', 'Thay mới mỗi 3–5 ngày', 'Chỉ dày MỘT lớp tế bào để quãng đường khuếch tán ngắn.'),
  microvilli: P('Microvilli (brush border)', 'Vi mao (diềm bàn chải)', 'Nếp màng của từng tế bào, mang enzyme maltase, sucrase, lactase, peptidase.', 'Tăng diện tích ~20 lần', 'VILLI là nếp của niêm mạc (nhiều tế bào); MICROVILLI là nếp màng của một tế bào.'),
  goblet: P('Goblet cell', 'Tế bào đài', 'Tiết chất nhầy bôi trơn và bảo vệ biểu mô.', 'Nhiều dần về phía ruột già', 'Tiết chất nhầy, KHÔNG tiết enzyme.'),
  capillary: P('Blood capillary', 'Mao mạch máu', 'Nhận glucose, amino acid, ion và vitamin tan trong nước.', '→ tĩnh mạch cửa → gan', 'Máu từ ruột qua GAN trước rồi mới về tim.'),
  lacteal: P('Lacteal', 'Mạch bạch huyết trung tâm', 'Mao mạch bạch huyết kín đầu ở giữa vi nhung mao, nhận chylomicron (lipid).', '→ ống ngực → tĩnh mạch dưới đòn trái', 'Chylomicron quá to để lọt vào mao mạch máu nên phải đi bạch huyết.'),
  arteriole: P('Arteriole', 'Tiểu động mạch', 'Đưa máu giàu O₂ lên vi nhung mao.', 'Từ động mạch mạc treo', 'Máu tới ruột giàu O₂, máu rời ruột giàu DINH DƯỠNG.'),
  venule: P('Venule', 'Tiểu tĩnh mạch', 'Gom máu giàu dinh dưỡng đưa về tĩnh mạch cửa.', 'Đổ vào hệ cửa', 'Tĩnh mạch cửa nối HAI lưới mao mạch: ruột và gan.'),
  crypt: P('Crypts of Lieberkühn', 'Hốc ruột', 'Khe giữa các vi nhung mao, chứa tế bào gốc tạo biểu mô mới và tế bào Paneth tiết lysozyme.', 'Tiết dịch ruột', 'Hóa trị và xạ trị hại tế bào chia nhanh ở đây, nên hay gây tiêu chảy.', ['Celiac: hốc ruột tăng sản (sâu thêm) để bù tế bào bị mất.', 'Coeliac disease: crypt hyperplasia.']),
  villi: P('Neighbouring villi', 'Các vi nhung mao bên cạnh', 'Hàng triệu nếp hình ngón tay làm tăng diện tích hấp thu.', 'Cao ~0,5–1 mm', 'Bệnh celiac làm TEO vi nhung mao, gây kém hấp thu.', ['Teo vi nhung mao: diện tích hấp thu giảm mạnh.', 'Villus atrophy: greatly reduced absorptive area.'])
};
export const FEYNMAN = {
  tract: { q: ['Trong 1 câu: vì sao tắc ống mật làm mỡ khó tiêu dù lipase vẫn còn?', 'In one sentence: why does a blocked bile duct impair fat digestion even though lipase is present?'], a: ['Không có muối mật thì mỡ không được nhũ tương hóa thành giọt nhỏ, nên lipase tan trong nước chỉ tiếp xúc được một diện tích rất nhỏ.', 'Without bile salts fat is not emulsified into small droplets, so water-soluble lipase can only reach a very small surface area.'] },
  villus: { q: ['Trong 1 câu: vì sao chất béo vào mạch bạch huyết mà glucose vào máu?', 'In one sentence: why do lipids enter the lacteal while glucose enters the blood?'], a: ['Trong tế bào ruột, chất béo được gói thành chylomicron quá to để qua thành mao mạch máu nhưng lọt được vào mạch bạch huyết, còn glucose nhỏ và tan trong nước nên vào thẳng mao mạch.', 'Lipids are packaged into chylomicrons too large for blood capillaries but able to enter lacteals, whereas small water-soluble glucose passes straight into capillaries.'] }
};
export const ANKI = [
  ['[Bio 4.3] Gastrin, secretin, CCK: tiết ở đâu, do gì, tác dụng gì?<br><i>Gastrin, secretin, CCK: source, trigger, effect?</i>', 'Gastrin: tế bào G dạ dày, do peptide và căng dạ dày → tăng HCl.<br>Secretin: tế bào S tá tràng, do acid → tụy tiết HCO₃⁻.<br>CCK: tế bào I tá tràng, do mỡ và amino acid → túi mật co, tụy tiết enzyme.', 'IMAT Bio_4_3 3D gut hormones'],
  ['[Bio 4.3] pH dạ dày và tá tràng? Enzyme nào hoạt động ở đó?<br><i>Stomach vs duodenum pH and enzymes?</i>', 'Dạ dày pH ~2: pepsin. Tá tràng pH ~8 (sau trung hòa): amylase tụy, lipase, trypsin.<br><b>⚠️ Bẫy IMAT:</b> pepsin bị bất hoạt ở tá tràng.', 'IMAT Bio_4_3 3D gut pH'],
  ['[Bio 4.3] Tắc ống mật chủ gây hậu quả tiêu hóa gì?<br><i>Effects of bile duct obstruction on digestion?</i>', 'Mỡ không được nhũ tương hóa → phân mỡ, thiếu vitamin A, D, E, K, phân bạc màu, vàng da.<br><b>⚠️ Bẫy IMAT:</b> mật không chứa enzyme.', 'IMAT Bio_4_3 3D gut pathology'],
  ['[Bio 4.3] Bệnh celiac làm giảm hấp thu bằng cách nào?<br><i>How does coeliac disease reduce absorption?</i>', 'Phản ứng tự miễn với gluten làm teo vi nhung mao → giảm diện tích và enzyme diềm bàn chải.', 'IMAT Bio_4_3 3D gut pathology'],
  ['[Bio 4.3] Glucose, amino acid, lipid rời ruột theo đường nào?<br><i>Which route does each leave the gut by?</i>', 'Glucose, amino acid → mao mạch máu → tĩnh mạch cửa → gan. Lipid chuỗi dài → chylomicron → mạch bạch huyết → ống ngực → máu.', 'IMAT Bio_4_3 3D gut absorption']
];
