// Dữ liệu học thuật Bio 4.6 · Sarcomere 3D: thẻ bộ phận, trạng thái, Feynman, thẻ Anki.
const P = (en, vi, role, metrics, trap, lesion) => ({ en, vi, role, metrics, trap, lesion });
export const PARTS = {
  zdisc: P('Z disc', 'Vạch Z', 'Ranh giới hai đầu của một sarcomere, nơi các sợi actin gắn vào. Khi co, hai vạch Z tiến lại gần nhau.', 'Z tới Z = một sarcomere', 'Sarcomere là đoạn giữa hai vạch Z liên tiếp, không phải giữa hai vạch M.'),
  mline: P('M line', 'Vạch M', 'Đường giữa sarcomere, giữ các sợi myosin thẳng hàng.', 'Giữa vùng H', 'Vạch M giữ MYOSIN; vạch Z giữ ACTIN.'),
  aband: P('A band', 'Băng A', 'Dài bằng đúng sợi myosin, gồm cả phần chồng lấp với actin. Trông sẫm dưới kính hiển vi.', '~1,6 µm · KHÔNG ĐỔI khi co', 'Băng A KHÔNG đổi khi co cơ. Đây là câu hỏi lặp lại nhiều nhất của phần này.'),
  iband: P('I band', 'Băng I', 'Vùng chỉ có actin (và titin), nằm hai bên vạch Z và thuộc hai sarcomere liền nhau. Trông sáng.', 'NGẮN LẠI khi co', 'I và H hẹp lại, A ở yên. "I" = isotropic (sáng), "A" = anisotropic (tối).'),
  hzone: P('H zone', 'Vùng H', 'Phần giữa băng A chỉ có myosin, không chồng lấp actin.', 'NGẮN LẠI, có thể biến mất', 'Vùng H nằm TRONG băng A: vùng H hẹp lại mà băng A vẫn giữ nguyên.'),
  myosin: P('Thick filament (myosin)', 'Sợi dày (myosin)', 'Bó các phân tử myosin, đuôi quay vào giữa, đầu hướng ra hai phía.', '~15 nm × 1,6 µm', 'Sợi DÀY là myosin, sợi MẢNH là actin.'),
  head: P('Myosin head (cross-bridge)', 'Đầu myosin (cầu ngang)', 'Vừa gắn actin vừa là enzyme ATPase. Thủy phân ATP "lên cò" đầu myosin; nhả Pi gây cú gập (power stroke) kéo actin vào giữa, rồi ADP rời đi.', '~10 nm mỗi cú gập', 'ATP GẮN vào thì đầu myosin TÁCH ra. ATP THỦY PHÂN thì đầu myosin lên cò.', ['Rigor mortis: hết ATP nên đầu myosin không tách được khỏi actin, cơ cứng lại.', 'Rigor mortis: without ATP the heads cannot detach, so the muscle stiffens.']),
  actin: P('Thin filament (actin)', 'Sợi mảnh (actin)', 'Hai chuỗi hạt actin xoắn vào nhau, mang vị trí gắn myosin và gắn một đầu vào vạch Z.', '~7 nm × 1,0 µm', 'Sợi actin trượt VÀO GIỮA, không co ngắn.'),
  site: P('Myosin-binding site', 'Vị trí gắn myosin', 'Điểm trên mỗi đơn vị actin mà đầu myosin bám vào. Lúc nghỉ bị tropomyosin che (đỏ); có Ca²⁺ thì lộ ra (xanh).', 'Đỏ = bị che · Xanh = đã lộ', 'Ca²⁺ KHÔNG gắn vào vị trí này. Ca²⁺ gắn troponin C, troponin kéo tropomyosin ra khỏi vị trí gắn.', ['Không có Ca²⁺: vị trí gắn bị che, không hình thành cầu ngang, cơ giãn.', 'No Ca²⁺: sites stay blocked, no cross-bridges form, the muscle relaxes.']),
  tropomyosin: P('Tropomyosin', 'Tropomyosin', 'Sợi protein nằm dọc actin, che vị trí gắn myosin lúc cơ nghỉ.', 'Che ~7 đơn vị actin', 'Tropomyosin CHE vị trí gắn; troponin là chỗ Ca²⁺ gắn vào.'),
  troponin: P('Troponin complex', 'Phức hợp troponin', 'Ba tiểu đơn vị: C gắn Ca²⁺, I ức chế, T gắn tropomyosin.', 'TnC · TnI · TnT', 'Ca²⁺ gắn TROPONIN C ở cơ vân. Ở cơ trơn Ca²⁺ gắn CALMODULIN.'),
  calcium: P('Calcium ions', 'Ion Ca²⁺', 'Được giải phóng từ lưới nội chất cơ khi điện thế hoạt động chạy xuống ống T.', 'Từ lưới nội chất cơ', 'Nguồn Ca²⁺ của cơ xương là lưới nội chất cơ. Cơ tim cần thêm Ca²⁺ ngoại bào.'),
  titin: P('Titin', 'Titin', 'Protein đàn hồi khổng lồ nối vạch Z tới vạch M dọc sợi myosin, giữ myosin ở giữa và giúp cơ hồi lại.', 'Protein lớn nhất của người', 'Lực đàn hồi THỤ ĐỘNG của cơ khi bị kéo dài chủ yếu do titin.')
};
export const MODE = {
  contract: ['Đang co', 'Contraction', 'Ca²⁺ gắn troponin C, tropomyosin xê dịch và lộ vị trí gắn trên actin. Đầu myosin gắn, gập, rồi ATP mới tách nó ra để bắt đầu chu kỳ kế tiếp.', 'Sợi actin và myosin KHÔNG ngắn lại, chúng trượt lên nhau. Băng A giữ nguyên; băng I và vùng H hẹp lại.'],
  relax: ['Không có Ca²⁺: vị trí gắn bị che', 'No Ca²⁺: sites blocked', 'Ca²⁺ được bơm SERCA đưa về lưới nội chất cơ. Tropomyosin che lại vị trí gắn, cầu ngang không hình thành được nên sarcomere dài ra. ATP vẫn còn, đầu myosin ở tư thế đã lên cò.', 'Giãn cơ cũng TỐN ATP: để tách cầu ngang và để bơm Ca²⁺ về lưới nội chất cơ.'],
  rigor: ['Cứng tử thi (ATP = 0)', 'Rigor mortis', 'Sau khi chết, ATP cạn và Ca²⁺ rò ra khỏi lưới nội chất cơ. Vị trí gắn lộ ra, đầu myosin bám vào actin nhưng không có ATP để tách. Cầu ngang bị khóa, sarcomere không co thêm cũng không giãn.', 'ATP cần để TÁCH đầu myosin khỏi actin, không phải để gắn. Co cứng tử thi hết khi protein bị enzyme phân hủy, không phải vì ATP trở lại.']
};
export const FEYNMAN = {
  sarcomere: { q: ['Trong 1 câu: vì sao sarcomere ngắn lại mà băng A không đổi?', 'In one sentence: why does the sarcomere shorten while the A band stays constant?'], a: ['Actin và myosin không co ngắn mà trượt lên nhau, nên băng A (bằng chiều dài sợi myosin) giữ nguyên trong khi phần không chồng lấp (băng I, vùng H) và khoảng cách Z–Z giảm.', 'The filaments slide without shortening, so the A band (the length of myosin) is unchanged while the non-overlap regions (I band, H zone) and the Z–Z distance decrease.'] }
};
export const ANKI = [
  ['[Bio 4.6] Khi co cơ, băng nào ngắn lại, băng nào không đổi?<br><i>Which bands shorten and which stay constant in contraction?</i>', 'Ngắn lại: sarcomere (Z–Z), băng I, vùng H. Không đổi: băng A, chiều dài sợi actin và myosin.<br><b>⚠️ Bẫy IMAT:</b> sợi KHÔNG ngắn lại, chúng trượt.', 'IMAT Bio_4_6 3D sarcomere bands'],
  ['[Bio 4.6] Thứ tự chu trình cầu ngang?<br><i>Order of the cross-bridge cycle?</i>', '1) Đầu myosin (ADP+Pi) gắn actin · 2) nhả Pi, gập (power stroke), nhả ADP · 3) ATP mới gắn, đầu tách ra · 4) thủy phân ATP, đầu lên cò lại.', 'IMAT Bio_4_6 3D sarcomere cycle'],
  ['[Bio 4.6] Rigor mortis và cơ giãn do thiếu Ca²⁺ khác nhau thế nào?<br><i>Rigor mortis vs no Ca²⁺?</i>', 'Rigor: ATP = 0, cầu ngang BỊ KHÓA, cơ cứng. Không Ca²⁺: tropomyosin che vị trí gắn, KHÔNG có cầu ngang, cơ giãn.', 'IMAT Bio_4_6 3D sarcomere pathology'],
  ['[Bio 4.6] Chuỗi sự kiện từ điện thế hoạt động tới co cơ?<br><i>Excitation–contraction coupling?</i>', 'ACh ở synapse thần kinh cơ → điện thế hoạt động theo màng và ống T → lưới nội chất cơ nhả Ca²⁺ → Ca²⁺ gắn troponin C → tropomyosin dịch → cầu ngang.', 'IMAT Bio_4_6 3D sarcomere coupling']
];
