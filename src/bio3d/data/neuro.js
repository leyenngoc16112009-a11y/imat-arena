// Dữ liệu học thuật bổ sung cho Bio 4.4 · Não & Nơ-ron 3D: thẻ chức năng + tổn thương, Feynman, thẻ Anki.
// lesion: [Việt, English]
export const LESION = {
  frontal: ['Liệt nửa người đối bên (vỏ vận động), mất ngôn ngữ vận động Broca (hiểu được nhưng nói khó), thay đổi nhân cách và mất kế hoạch.', 'Contralateral weakness (motor cortex), Broca aphasia (understands, cannot speak fluently), personality change.'],
  parietal: ['Mất cảm giác thân thể đối bên, bỏ quên nửa không gian (hemineglect) khi tổn thương bên phải.', 'Contralateral sensory loss; hemispatial neglect with right-sided lesions.'],
  temporal: ['Mất hiểu ngôn ngữ (Wernicke: nói trôi chảy nhưng vô nghĩa), giảm thính giác, mất trí nhớ mới khi tổn thương hồi hải mã.', 'Wernicke aphasia (fluent but meaningless speech), hearing deficits, new-memory loss.'],
  occipital: ['Mù vỏ não / khuyết thị trường đối bên dù mắt bình thường.', 'Cortical blindness / contralateral visual field defect with normal eyes.'],
  limbic: ['Rối loạn cảm xúc, thiếu động lực (hồi đai trước), rối loạn trí nhớ cảm xúc.', 'Emotional dysregulation, apathy (anterior cingulate), impaired emotional memory.'],
  insula: ['Rối loạn vị giác và cảm giác nội tạng, khó nhận biết cảm giác đau/ghê tởm.', 'Taste and visceral-sensation disturbance; altered pain and disgust perception.'],
  cerebellum: ['Thất điều: đi loạng choạng, run khi chủ ý, loạn nhịp luân phiên; triệu chứng CÙNG bên tổn thương, không liệt.', 'Ataxia: unsteady gait, intention tremor, dysdiadochokinesia; IPSILATERAL signs, no paralysis.'],
  brainstem: ['Ngừng thở, rối loạn tim mạch, hôn mê, liệt dây thần kinh sọ; tổn thương hành não có thể tử vong.', 'Respiratory arrest, cardiovascular collapse, coma, cranial nerve palsies; medullary damage can be fatal.'],
  white: ['Mất kết nối giữa các vùng vỏ não (hội chứng ngắt kết nối), chậm dẫn truyền (đa xơ cứng).', 'Disconnection syndromes, slowed conduction (multiple sclerosis).'],
  callosum: ['Cắt thể chai: "não tách đôi", bán cầu không chia sẻ thông tin (tay trái không biết tay phải làm gì).', 'Callosotomy: "split brain", the hemispheres cannot share information.'],
  thalamus: ['Mất cảm giác đối bên, đau trung ương (hội chứng Dejerine–Roussy), rối loạn ý thức.', 'Contralateral sensory loss, central post-stroke pain, altered consciousness.'],
  hypothalamus: ['Rối loạn thân nhiệt, đói/khát, nhịp ngày đêm; thiếu ADH gây đái tháo nhạt trung ương.', 'Disturbed thermoregulation, hunger/thirst, circadian rhythm; ADH loss causes central diabetes insipidus.'],
  pituitary: ['U tuyến yên chèn giao thoa thị giác: bán manh hai thái dương; suy tuyến yên toàn bộ.', 'Pituitary tumour compresses the optic chiasm: bitemporal hemianopia; panhypopituitarism.'],
  hippocampus: ['Mất trí nhớ thuận chiều (không tạo được trí nhớ mới), trí nhớ cũ còn (bệnh nhân H.M.).', 'Anterograde amnesia (cannot form new memories) with old memories intact (patient H.M.).'],
  amygdala: ['Giảm sợ hãi và nhận biết cảm xúc, hành vi thiếu thận trọng (hội chứng Klüver–Bucy).', 'Reduced fear and emotion recognition, lack of caution (Klüver–Bucy syndrome).']
};
export const FEYNMAN = {
  brain: { q: ['Trong 1 câu: vì sao tổn thương bán cầu trái gây liệt nửa người bên phải?', 'In one sentence: why does a left-hemisphere lesion paralyse the right side of the body?'], a: ['Đường vận động xuống bắt chéo ở hành não (tháp), nên mỗi bán cầu điều khiển nửa người ĐỐI bên.', 'Descending motor tracts cross (decussate) in the medulla, so each hemisphere controls the opposite side of the body.'] },
  neuron: { q: ['Trong 1 câu: vì sao myelin làm xung đi nhanh hơn?', 'In one sentence: why does myelin speed up conduction?'], a: ['Myelin cách điện nên điện thế hoạt động chỉ được tạo lại ở các eo Ranvier và "nhảy cóc" từ eo này sang eo khác, nhanh hơn nhiều so với khử cực từng đoạn màng.', 'Myelin insulates the axon so action potentials are regenerated only at nodes of Ranvier and jump node to node (saltatory conduction), much faster than depolarising every patch of membrane.'] },
  synapse: { q: ['Trong 1 câu: Ca²⁺ có vai trò gì ở synapse hóa học?', 'In one sentence: what is the role of Ca²⁺ at a chemical synapse?'], a: ['Xung làm mở kênh Ca²⁺ cổng điện thế; Ca²⁺ vào cúc tận cùng kích hoạt SNARE để các túi hòa vào màng và xuất bào chất dẫn truyền vào khe.', 'The impulse opens voltage-gated Ca²⁺ channels; Ca²⁺ entering the terminal triggers SNARE-mediated vesicle fusion, releasing neurotransmitter into the cleft.'] }
};
export const PATH_INFO = {
  ttx: { vi: 'Thuốc tê / TTX: chặn kênh Na⁺', en: 'Local anaesthetic / TTX: Na⁺ channel block', text: 'Lidocaine và độc tố tetrodotoxin (cá nóc) bịt kênh Na⁺ cổng điện thế. Kích thích chỉ gây khử cực dưới ngưỡng, không đạt −55 mV nên không có điện thế hoạt động, xung không lan và synapse không nhận tín hiệu.', trap: 'Thuốc tê chặn kênh Na⁺ (không phải K⁺). Sợi nhỏ, ít myelin (đau) bị chặn trước sợi vận động lớn có myelin.' },
  ache: { vi: 'Ức chế AChE: kích thích liên tục', en: 'AChE inhibitor: continuous stimulation', text: 'AChE không phân hủy được ACh nên ACh ở lại khe synapse, thụ thể nicotinic mở kéo dài, màng sau khử cực dai dẳng và phát xung liên tục (co cứng, co giật). Neostigmine dùng trị nhược cơ; sarin/phospho hữu cơ gây ngộ độc.', trap: 'Ức chế AChE gây co cứng/co giật liên tục (ACh THỪA), còn botulinum chặn giải phóng ACh gây liệt MỀM.' },
  demy: { vi: 'Mất myelin (đa xơ cứng)', en: 'Demyelination (multiple sclerosis)', text: 'Mất myelin làm dòng điện rò ra ngoài nên biên độ giảm và xung chậm lại, có thể tắt giữa chừng khi không tới được eo kế tiếp.', trap: 'Đa xơ cứng phá myelin ở TRUNG ƯƠNG (oligodendrocyte); Guillain–Barré phá ở NGOẠI BIÊN (Schwann).' }
};
export const ANKI = [
  ['[Bio 4.4] Các pha của điện thế hoạt động và ion tương ứng (mV)?<br><i>Phases of the action potential?</i>', 'Nghỉ −70 → khử cực tới ngưỡng −55 → Na⁺ vào (kênh Na⁺ mở) tới +30 → K⁺ ra (Na⁺ bất hoạt, K⁺ mở) xuống −80 (quá phân cực) → về −70 nhờ bơm Na⁺/K⁺.<br><b>⚠️ Bẫy IMAT:</b> toàn hoặc không; kích thích mạnh hơn chỉ tăng TẦN SỐ.', 'IMAT Bio_4_4 3D neuro action-potential'],
  ['[Bio 4.4] Thuốc tê / TTX tác động lên kênh nào, hệ quả?<br><i>Local anaesthetic / TTX target?</i>', 'Chặn kênh Na⁺ cổng điện thế: không đạt ngưỡng nên không có điện thế hoạt động, xung không lan.', 'IMAT Bio_4_4 3D neuro ttx'],
  ['[Bio 4.4] Mất myelin (đa xơ cứng) làm gì với xung?<br><i>Effect of demyelination?</i>', 'Dòng điện rò, xung yếu và chậm hoặc tắt; đa xơ cứng ở trung ương (oligodendrocyte), Guillain–Barré ở ngoại biên (Schwann).', 'IMAT Bio_4_4 3D neuro demyelination'],
  ['[Bio 4.4] Ức chế AChE gây gì ở khớp thần kinh–cơ?<br><i>AChE inhibitor effect?</i>', 'ACh không bị phân hủy, ở lại khe, thụ thể mở liên tục, màng sau khử cực kéo dài: co cứng/co giật (khác botulinum: liệt mềm).', 'IMAT Bio_4_4 3D neuro ache'],
  ['[Bio 4.4] Thứ tự các bước ở synapse hóa học?<br><i>Steps of chemical synaptic transmission?</i>', '1) Xung tới cúc 2) kênh Ca²⁺ mở, Ca²⁺ vào 3) xuất bào túi (SNARE) 4) chất dẫn truyền khuếch tán, gắn thụ thể cổng ligand, Na⁺ vào (EPSP) 5) phân hủy (AChE) hoặc thu hồi.', 'IMAT Bio_4_4 3D neuro synapse']
];
