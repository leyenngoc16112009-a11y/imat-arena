// Kiểm tra public/books/**/*.json rồi sinh public/books/manifest.json từ src/data/syllabus.json.
// Chạy sau khi thêm hoặc sửa chương: node scripts/books.mjs   (thêm --check để chỉ kiểm tra, không ghi)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SUBJECTS, answerIndex } from '../src/books/schema.js';
import { words } from '../src/books/text.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'public/books');
const syllabus = JSON.parse(fs.readFileSync(path.join(root, 'src/data/syllabus.json'), 'utf8'));
const errors = [], bad = (where, msg) => errors.push(`${where}: ${msg}`);
const read = (file) => { const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); return { data: JSON.parse(text), rev: createHash('sha1').update(text).digest('hex').slice(0, 10), text }; };

// Từ khóa (đã bỏ dấu, chữ thường) để tìm câu trong kho đề và sổ lỗi khớp với chương
const MATCH = {
  'bio-nervous': 'neuron,synap,axon,action potential,nervous,neurotransmitter,than kinh,dien the hoat dong',
  'bio-circulatory': 'heart,cardiac,blood pressure,artery,vein,circulat,ventricle,tuan hoan,tam that',
  'bio-excretory-homeostasis': 'kidney,nephron,renal,urine,homeostasis,glomerul,bai tiet,qua than,noi moi',
  'bio-respiratory': 'lung,alveol,respiratory system,spirometr,haemoglobin,hemoglobin,ho hap ngoai,phoi',
  'bio-digestive': 'digest,stomach,pepsin,intestin,bile,pancrea,tieu hoa,da day',
  'bio-endocrine': 'hormone,insulin,glucagon,thyroid,pituitary,endocrine,noi tiet',
  'bio-immune': 'antibod,immune,antigen,lymphocyte,vaccin,mien dich,khang the',
  'bio-tissue-musculoskeletal': 'muscle,sarcomere,actin,myosin,bone,tissue,epitheli,co van,xuong',
  'bio-reproduction': 'ovulat,menstrual,sperm,oocyte,embryo,placenta,fertili,sinh san,phoi thai',
  'bio-cell-transport': 'membrane,osmosis,osmotic,prokaryot,eukaryot,organelle,golgi,ribosome,diffusion,active transport,tonicity,mang te bao,tham thau,bao quan',
  'bio-molecular-genetics': 'dna,rna,transcription,translation,codon,mutation,pcr,plasmid,replication,phien ma,dich ma,dot bien',
  'bio-cell-cycle': 'mitosis,meiosis,cell cycle,chromatid,anaphase,metaphase,nguyen phan,giam phan',
  'bio-mendel-pedigree': 'mendel,pedigree,allele,heterozyg,homozyg,recessive,genotype,x-linked,pha he,di truyen',
  'bio-biochem-bioenergetics': 'enzyme,atp,glycolysis,krebs,photosynth,cellular respiration,inhibitor,carbohydrate,amino acid,quang hop,ho hap te bao',
  'chem-organic': 'alkane,alkene,alcohol,aldehyde,ketone,ester,isomer,organic,carboxylic,benzene,huu co,dong phan',
  'chem-mole-equilibrium': 'moles,mol of,mol/l,molar,stoichiometr,equilibrium,le chatelier,concentration,dilut,can bang hoa hoc,so mol,nong do',
  'chem-acid-base-buffer': 'ph of,ph is,ph =,ph value,acid,bases,strong base,weak base,buffer,titration,pka,henderson,neutralis,neutraliz,axit,bazo,dung dich dem,chuan do',
  'chem-atom-bonding': 'electron configuration,orbital,isotope,periodic,ionization,electronegativ,covalent,ionic bond,vsepr,cau hinh electron,tuan hoan,lien ket',
  'chem-redox': 'redox,oxidation,reduction,oxidis,oxidiz,galvanic,electrolysis,cathode,anode,oxi hoa,dien phan',
  'chem-gas-iupac-ethers': 'ideal gas,pv = nrt,pv=nrt,gas law,nomenclature,iupac,ether,khi li tuong,khi ly tuong,danh phap',
  'phys-electromagnetism': 'circuit,resistor,current,voltage,capacitor,magnetic,coulomb,electric field,ohm,dien tro,mach dien,tu truong',
  'phys-motion-energy': 'velocity,acceleration,force,kinetic energy,momentum,projectile,newton,friction,pendulum,van toc,gia toc,dong nang',
  'phys-fluids': 'fluid,pressure,buoyan,archimedes,bernoulli,pascal,density,hydraulic,float,viscos,chat luu,ap suat,luc day',
  'phys-thermo-gas': 'thermodynamic,heat,temperature,isothermal,adiabatic,carnot,specific heat,nhiet luong,nhiet dong',
  'phys-si-vectors': 'si unit,dimension,vector,scalar,unit of,don vi,vecto,thu nguyen',
  'math-algebra-explog': 'logarithm,log_,log2,log3,quadratic,exponent,polynomial,inequalit,root of,discriminant,bac hai,logarit,bat phuong trinh',
  'math-functions-trig': 'domain,function,sin(,sin x,cos(,cos x,tan(,tan x,sine,cosine,trigonometr,derivative,integral,ham so,dao ham,luong giac',
  'math-probability-statistics': 'probabilit,dice,coin,the mean,mean of,median,variance,standard deviation,combination,permutation,xac suat,thong ke,to hop',
  'math-conics-coordinates': 'ellipse,parabola,hyperbola,circle equation,equation of the circle,straight line,gradient,slope,duong tron,elip,toa do',
  'math-geometry-inverse-mental': 'triangle,area,volume,cylinder,sphere,cones,inverse function,rectangle,tam giac,dien tich,the tich',
  'logic-reading-gk': 'passage,treaty,european union,united nations,parliament,constitution,nobel,author,doan van,hiep uoc',
  'logic-reasoning': 'argument,assumption,conclusion,flaw,weaken,strengthen,syllogism,fallacy,necessary,sufficient,must be true,lap luan,gia dinh,nguy bien',
  'logic-problem-solving': 'how many,how long,schedule,percentage,average speed,ratio,cost,timetable,bao nhieu,phan tram'
};

function checkChapter(c, where, topic, subject) {
  const need = (ok, msg) => ok || bad(where, msg), text = (o, keys, at) => keys.forEach((k) => need(typeof o?.[k] === 'string' && o[k].trim(), `${at} thiếu ${k}`));
  need(c.schema === 1, 'schema phải là 1');
  need(c.id === topic, `id phải là "${topic}"`);
  need(c.subject === subject, `subject phải là "${subject}"`);
  text(c, ['code', 'titleVi', 'titleEn'], 'chương');
  need(c.links && 'labId' in c.links && 'videoLessonId' in c.links, 'links cần labId và videoLessonId (có thể null)');
  need(!c.links?.labId || syllabus.labs[c.links.labId], `labId "${c.links?.labId}" không có trong syllabus.json`);
  need(c.mentalModels?.length, 'mentalModels rỗng'); c.mentalModels?.forEach((m, i) => text(m, ['titleVi', 'titleEn', 'vi', 'en'], `mentalModels[${i}]`));
  need(c.sections?.length, 'sections rỗng'); const ids = new Set();
  c.sections?.forEach((s, i) => { text(s, ['id', 'titleVi', 'titleEn', 'vi', 'en'], `sections[${i}]`); need(!ids.has(s.id), `trùng id mục ${s.id}`); ids.add(s.id); need(/\{\{cloze:/.test(s.vi) === /\{\{cloze:/.test(s.en), `sections[${i}]: cloze phải có ở cả hai ngôn ngữ`); });
  c.glossary?.forEach((g, i) => { text(g, ['termEn', 'termVi', 'definitionVi', 'definitionEn', 'chapterRef', 'ankiTag'], `glossary[${i}]`); const s = String(g.chapterRef).split('#')[1]; need(!s || ids.has(s), `glossary[${i}] trỏ tới mục không tồn tại: ${g.chapterRef}`); });
  need(c.glossary?.length, 'glossary rỗng');
  const p = c.patternsAndTraps || {};
  ['patterns', 'traps'].forEach((k) => { need(p[k]?.length, `${k} rỗng`); p[k]?.forEach((x, i) => text(x, ['id', 'titleVi', 'titleEn', 'vi', 'en'], `${k}[${i}]`)); });
  p.tables?.forEach((t, i) => t.rows.forEach((r) => need(r.length === t.columns.length, `tables[${i}] lệch số cột: ${r[0]}`)));
  need(Array.isArray(c.cheatsheet) && !c.cheatsheet.length, 'cheatsheet phải là [] — mục tra nhanh đặt trong public/books/cheatsheet.json với chapterId của chương');
  need(c.quiz?.length, 'quiz rỗng');
  c.quiz?.forEach((q, i) => {
    text(q, ['id', 'difficulty', 'stemEn', 'stemVi', 'explanationVi', 'explanationEn', 'trapTag', 'sourceTag'], `quiz[${i}]`);
    need(q.id === `${c.id}-q${i + 1}`, `quiz[${i}].id phải là ${c.id}-q${i + 1}`);
    need(q.options?.length === 5 && new Set(q.options).size === 5, `quiz[${i}] cần đúng 5 lựa chọn khác nhau`);
    need(answerIndex(q.answer) >= 0 && typeof q.answer === 'string', `quiz[${i}] answer phải là A–E`);
    need(q.distractorNotes?.length === 5, `quiz[${i}] cần 5 distractorNotes`);
  });
}

// KaTeX báo lỗi khi có dấu · trong \\text{}; số dấu $ lẻ nghĩa là công thức bị hở
function checkTex(o, where) {
  if (o && typeof o === 'object') { Object.values(o).forEach((x) => checkTex(x, where)); return; }
  if (typeof o !== 'string') return;
  if (/text\{[^{}]*·/.test(o)) bad(where, `dùng }\\cdot\\text{ thay cho · trong \\text{}: ${o.slice(0, 80)}`);
  if ((o.match(/\$/g) || []).length % 2) bad(where, `số dấu $ lẻ: ${o.slice(0, 80)}`);
}

const cheat = read(path.join(dir, 'cheatsheet.json')), topicIds = new Set(syllabus.subjects.flatMap((s) => s.topics.map((t) => t.id))), seen = new Set();
checkTex(cheat.data, 'cheatsheet.json');
cheat.data.entries.forEach((e) => {
  const at = `cheatsheet.json ${e.id}`;
  if (!e.id || seen.has(e.id)) bad(at, 'id thiếu hoặc trùng'); seen.add(e.id);
  if (!topicIds.has(e.chapterId)) bad(at, `chapterId lạ: ${e.chapterId}`);
  if (!SUBJECTS[e.subject] || !String(e.chapterId).startsWith(`${e.subject}-`)) bad(at, 'subject không khớp chapterId');
  if (!e.title || !e.group || !e.rows?.length) bad(at, 'cần title, group, rows');
  const n = e.columns?.length || 2;
  e.rows?.forEach((r) => { if (r.length !== n) bad(at, `dòng "${r[0]}" có ${r.length} ô, cần ${n}`); });
});

const subjects = syllabus.subjects.map((s) => ({ id: s.id, vi: s.vi, en: s.en, questions: s.questions }));
const chapters = syllabus.subjects.flatMap((s) => s.topics.map((t, i) => {
  if (!MATCH[t.id]) bad('scripts/books.mjs', `thiếu từ khóa MATCH cho ${t.id}`);
  const file = path.join(dir, s.id, `${t.id}.json`), ready = fs.existsSync(file);
  const base = { id: t.id, subject: s.id, code: `${s.id.toUpperCase()}-${String(i + 1).padStart(2, '0')}`, titleVi: t.vi, titleEn: t.en, status: ready ? 'ready' : 'planned', yield: { priority: t.priority, weightPct: t.weightPct, typical: t.typical, tag: t.tag },
    labs: t.labs.map((id) => ({ id, label: syllabus.labs[id] })), lessons: t.lessons, match: (MATCH[t.id] || '').split(','), quizCount: 0, sections: 0, readMinutes: 10 + Math.round(t.questions * 5), terms: t.terms };
  if (!ready) return base;
  const { data: c, rev } = read(file), rel = `public/books/${s.id}/${t.id}.json`;
  checkChapter(c, rel, t.id, s.id); checkTex(c, rel);
  if (c.code !== base.code) bad(rel, `code phải là ${base.code}`);
  if (!cheat.data.entries.some((e) => e.chapterId === t.id)) bad('cheatsheet.json', `chưa có mục nào cho ${t.id}`);
  const lab = c.links.labId;
  if (lab && !base.labs.some((l) => l.id === lab)) base.labs.unshift({ id: lab, label: syllabus.labs[lab] });
  const total = [...c.mentalModels, ...c.sections, ...c.patternsAndTraps.patterns, ...c.patternsAndTraps.traps].reduce((n, x) => n + words(x.vi), 0) + c.sections.flatMap((x) => x.examples || []).reduce((n, e) => n + words(e.promptVi) + words(e.solutionVi), 0);
  return { ...base, titleVi: c.titleVi, titleEn: c.titleEn, rev, quizCount: c.quiz.length, sections: c.sections.length, readMinutes: Math.max(5, Math.round(total / 110)), terms: c.glossary.map((g) => [g.termEn, g.termVi]) };
}));

// File chương không ứng với chủ đề nào thì sẽ không bao giờ hiện ra
Object.keys(SUBJECTS).forEach((s) => fs.existsSync(path.join(dir, s)) && fs.readdirSync(path.join(dir, s)).forEach((f) => { if (!chapters.some((c) => c.subject === s && `${c.id}.json` === f)) bad(`public/books/${s}/${f}`, 'không khớp chủ đề nào trong syllabus.json'); }));

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} lỗi, chưa ghi manifest.`); process.exit(1); }
const out = JSON.stringify({ schema: 1, cheatsheet: { rev: cheat.rev, count: cheat.data.entries.length }, subjects, chapters }, null, 1) + '\n';
if (!process.argv.includes('--check')) fs.writeFileSync(path.join(dir, 'manifest.json'), out);
console.log(`OK: ${chapters.filter((c) => c.status === 'ready').length}/${chapters.length} chương có nội dung, ${chapters.reduce((n, c) => n + c.quizCount, 0)} câu hỏi, ${cheat.data.entries.length} mục cheatsheet.`);
