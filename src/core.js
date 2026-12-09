// ---------- language ----------
let LANG="en";try{LANG=localStorage.getItem("ht-lang")||((navigator.language||"").toLowerCase().startsWith("ru")?"ru":"en")}catch(e){}
const T=(en,ru)=>LANG==="ru"?ru:en;
const RL=()=>S&&S.rlang||"en";
const TR=(en,ru,lang)=>(lang||RL())==="ru"?ru:en;
const TRADES=[["fin","Paint and walls","Покраска и стены"],["stone","Stone and tiles","Камень и плитка"],["floor","Floors","Полы"],["join","Joinery and doors","Столярка и двери"],["glass","Glass and metal","Стекло и металл"],["mep","MEP","Инженерия"],["light","Lighting and AV","Свет и AV"],["ceil","Ceilings","Потолки"],["ffe","Furniture","Мебель"],["art","Art and decor","Арт и декор"],["clean","Cleaning","Уборка и защита"],["docs","Documents","Документы"],["other","Other","Другое"]];
const tradeName=(k,lang)=>{const t=TRADES.find(x=>x[0]===k);return t?((lang||LANG)==="ru"?t[2]:t[1]):k||""};
const PRI={A:["Urgent","Срочно",3],B:["Important","Важно",7],C:["Minor","Мелочь",14]};
const priName=(p,lang)=>PRI[p]?((lang||LANG)==="ru"?PRI[p][1]:PRI[p][0]):p;
const DST=lang=>[TR("Open","Открыто",lang||LANG),TR("Fixed, to check","Исправлено, проверить",lang||LANG),TR("Closed","Закрыто",lang||LANG),TR("Not a defect","Не замечание",lang||LANG)];
const RST=()=>[T("Not checked","Не осмотрена"),T("Has defects","Есть замечания"),T("Checked, all good","Осмотрена, всё хорошо"),T("Accepted","Принята")];
const DEFAULT_WHO=()=>[T("Main contractor","Генподрядчик"),T("Joinery","Столярка"),T("Stone and tiles","Плитка и камень"),T("MEP","Инженерия (MEP)"),T("AV and lighting","AV и свет"),T("Furniture supplier","Поставщик мебели")];
const FONT="-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,'Segoe UI',Roboto,system-ui,sans-serif";
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>{const z=new Date(d);z.setMinutes(z.getMinutes()-z.getTimezoneOffset());return z.toISOString().slice(0,10)};
const today=()=>iso(new Date());
const nowISO=()=>new Date().toISOString();
const addDays=(n,base)=>{const d=base?new Date(base+"T12:00"):new Date();d.setDate(d.getDate()+n);return iso(d)};
const addMonths=(n,base)=>{const d=new Date((base||today())+"T12:00");d.setMonth(d.getMonth()+n);return iso(d)};
const days=(a,b)=>Math.round((new Date(b+"T12:00")-new Date(a+"T12:00"))/864e5);
const loc=lang=>(lang||LANG)==="ru"?"ru-RU":"en-GB";
const fmt=(d,lang)=>d?new Date(d+"T12:00").toLocaleDateString(loc(lang),{day:"numeric",month:"short"}):"";
const fmtY=(d,lang)=>d?new Date(d+"T12:00").toLocaleDateString(loc(lang),{day:"numeric",month:"long",year:"numeric"}):"";
const fmtT=t=>{try{const d=new Date(t);return d.toLocaleDateString(loc(),{day:"numeric",month:"short"})+" "+d.toLocaleTimeString(loc(),{hour:"2-digit",minute:"2-digit"})}catch(e){return""}};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const plural=(n,one,few,many,lang)=>{if((lang||LANG)!=="ru")return n===1?one:few;const a=n%10,b=n%100;return a===1&&b!==11?one:a>=2&&a<=4&&(b<10||b>=20)?few:many};
const nDays=(n,lang)=>TR(`${n} ${n===1?"day":"days"}`,`${n} ${plural(n,"день","дня","дней","ru")}`,lang||LANG);

// ---------- defect library: Dubai luxury fit-out phrases ----------
const LIB=[
["f1","fin","B","Patchy paint finish","Пятна, неровный окрас"],["f2","fin","C","Roller marks visible","Видны следы валика"],["f3","fin","B","Hairline crack in wall","Волосяная трещина на стене"],["f4","fin","C","Poor cut-in at ceiling line","Неровный стык покраски с потолком"],["f5","fin","B","Dent or impact damage","Вмятина, механическое повреждение"],["f6","fin","C","Paint on adjacent surface","Краска на соседней поверхности"],["f7","fin","B","Wall not flat, visible waves","Стена неровная, видны волны"],["f8","fin","B","Wallpaper joint visible","Виден стык обоев"],["f9","fin","B","Wallpaper lifting","Отходят обои"],["f10","fin","B","Decorative plaster uneven","Декоративная штукатурка неравномерная"],["f11","fin","C","Touch-up needed","Нужна подкраска"],["f12","fin","C","Gap between skirting and wall","Зазор между плинтусом и стеной"],["f13","fin","C","Sealant missing or untidy","Нет герметика или он неаккуратный"],
["s1","stone","B","Lippage between tiles","Перепад между плитками"],["s2","stone","B","Chipped edge","Скол кромки"],["s3","stone","B","Hollow tile, sounds drummy","Плитка пустотит"],["s4","stone","B","Grout missing","Нет затирки"],["s5","stone","C","Grout colour mismatch","Цвет затирки не совпадает"],["s6","stone","B","Stain on stone","Пятно на камне"],["s7","stone","B","Polish uneven, dull spots","Неравномерная полировка, матовые пятна"],["s8","stone","B","Joints not aligned","Швы не совпадают"],["s9","stone","A","Crack in stone","Трещина в камне"],["s10","stone","A","Wrong slope to drain","Неправильный уклон к трапу"],["s11","stone","B","Vein pattern not as approved","Рисунок камня не по согласованию"],["s12","stone","C","Silicone joint untidy","Некачественный силиконовый шов"],
["w1","floor","B","Scratch on wood floor","Царапина на паркете"],["w2","floor","B","Gaps between floor boards","Щели между досками"],["w3","floor","B","Floor squeaks","Пол скрипит"],["w4","floor","C","Carpet seam visible","Виден шов ковролина"],["w5","floor","B","Threshold not level","Порог не в уровне"],
["j1","join","B","Door rubs on frame","Дверь задевает коробку"],["j2","join","A","Door does not close or latch","Дверь не закрывается, не держит защёлка"],["j3","join","C","Soft-close not working","Не работает доводчик"],["j4","join","C","Uneven gaps around door","Неравномерные зазоры по двери"],["j5","join","C","Gap at scribe to wall","Зазор у стены по подрезке"],["j6","join","B","Veneer damaged","Повреждён шпон"],["j7","join","B","Veneer colour mismatch","Шпон не в цвет"],["j8","join","C","Handle misaligned or loose","Ручка перекошена или шатается"],["j9","join","C","Hinges need adjustment","Нужна регулировка петель"],["j10","join","C","Drawer misaligned","Ящик перекошен"],["j11","join","C","Shelf missing","Нет полки"],["j12","join","B","Lacquer finish damaged","Повреждено лаковое покрытие"],["j13","join","B","Ironmongery missing","Нет фурнитуры"],
["g1","glass","B","Scratch on glass","Царапина на стекле"],["g2","glass","B","Glass door misaligned","Стеклянная дверь перекошена"],["g3","glass","C","Sealant untidy at glass","Неаккуратный герметик у стекла"],["g4","glass","C","Protective film left on","Не снята защитная плёнка"],["g5","glass","C","Fingerprints and marks","Отпечатки и разводы"],["g6","glass","B","Metal finish scratched","Царапины на металле"],["g7","glass","B","Mirror chipped or marked","Скол или пятно на зеркале"],["g8","glass","A","Balustrade loose","Ограждение шатается"],
["m1","mep","A","AC not cooling","Кондиционер не охлаждает"],["m2","mep","B","AC noisy","Кондиционер шумит"],["m3","mep","C","Grille or diffuser misaligned","Решётка или диффузор перекошены"],["m4","mep","B","Socket not working","Розетка не работает"],["m5","mep","C","Socket or switch loose","Розетка или выключатель шатается"],["m6","mep","C","Faceplate not level","Рамка не в уровне"],["m7","mep","B","Drain slow","Медленно уходит вода"],["m8","mep","A","Smell from drain","Запах из трапа"],["m9","mep","A","Water leak","Протечка воды"],["m10","mep","B","Low water pressure","Слабый напор воды"],["m11","mep","A","No hot water","Нет горячей воды"],["m12","mep","C","Tap or mixer loose","Смеситель шатается"],["m13","mep","B","Toilet flush faulty","Неисправен смыв"],["m14","mep","B","Sprinkler cover missing","Нет накладки спринклера"],["m15","mep","A","Smoke detector missing","Нет датчика дыма"],["m16","mep","C","Access panel misaligned","Люк доступа перекошен"],["m17","mep","B","Exhaust fan not working","Не работает вытяжка"],["m18","mep","B","Appliance not working","Техника не работает"],
["l1","light","B","Light not working","Светильник не работает"],["l2","light","C","Light fitting misaligned","Светильник смещён"],["l3","light","B","Dimmer not working","Не работает диммер"],["l4","light","B","Lighting scene not programmed","Не настроен световой сценарий"],["l5","light","C","Colour temperature mismatch","Разная цветовая температура"],["l6","light","B","Curtain or blind motor faulty","Не работает мотор штор"],["l7","light","B","AV or TV not working","Не работает AV или ТВ"],["l8","light","C","Keypad labels missing","Нет подписей на панели управления"],["l9","light","C","Speaker grille misaligned","Решётка динамика смещена"],
["c1","ceil","B","Gypsum joint visible","Виден стык гипсокартона"],["c2","ceil","B","Crack in ceiling","Трещина на потолке"],["c3","ceil","C","Shadow gap uneven","Неровный теневой шов"],["c4","ceil","B","Stain on ceiling","Пятно на потолке"],["c5","ceil","C","Ceiling hatch not flush","Люк в потолке не в плоскости"],
["e1","ffe","B","Furniture damaged","Мебель повреждена"],["e2","ffe","A","Wrong item or finish delivered","Привезли не то изделие или не ту отделку"],["e3","ffe","B","Stain on upholstery","Пятно на обивке"],["e4","ffe","B","Item missing","Изделие отсутствует"],["e5","ffe","C","Furniture not assembled","Мебель не собрана"],
["a1","art","C","Artwork not level","Картина висит неровно"],["a2","art","C","Artwork height to adjust","Поправить высоту картины"],["a3","art","B","Frame damaged","Повреждена рама"],
["k1","clean","C","Final clean required","Нужна финальная уборка"],["k2","clean","C","Protection not removed","Не снята защита"],["k3","clean","B","Protection missing, risk of damage","Нет защиты, есть риск повреждения"],["k4","clean","C","Debris left","Остался мусор"],["k5","clean","C","Dust on surfaces","Пыль на поверхностях"],
["d1","docs","C","O&M manual missing","Нет инструкции по эксплуатации"],["d2","docs","B","Test certificate missing","Нет акта испытаний"],["d3","docs","C","Warranty missing","Нет гарантии"],["d4","docs","B","As-built drawings missing","Нет исполнительной документации"],
["o1","other","B","Not as per approved drawing","Не по согласованному чертежу"],["o2","other","B","Not as per approved sample","Не по согласованному образцу"],["o3","other","A","Safety risk","Угроза безопасности"]];
const libOf=k=>LIB.find(x=>x[0]===k);
const libText=(k,lang)=>{const l=libOf(k);return l?((lang||LANG)==="ru"?l[4]:l[3]):""};
const titleFor=(d,lang)=>d.lib&&(d.title===libText(d.lib,"en")||d.title===libText(d.lib,"ru"))?libText(d.lib,lang):d.title;

// ---------- room checklists by room type ----------
const CHECKS={
bath:[["b1","Water pressure is good","Хороший напор воды","m10"],["b2","Hot water works","Есть горячая вода","m11"],["b3","Drains run freely, no smell","Вода уходит, нет запаха","m7"],["b4","Silicone neat and complete","Силикон аккуратный и везде есть","s12"],["b5","Stone and tiles without chips or lippage","Камень и плитка без сколов и перепадов","s1"],["b6","Mirror and accessories fixed","Зеркало и аксессуары закреплены","g7"],["b7","Exhaust fan works","Вытяжка работает","m17"],["b8","Lights and sockets work","Свет и розетки работают","l1"],["b9","Access panels neat","Люки доступа аккуратные","m16"],["b10","Clean","Чисто","k1"]],
kitchen:[["k1","Appliances work","Техника работает","m18"],["k2","Sink and tap work, no leak","Мойка и смеситель работают, нет протечек","m9"],["k3","Extract hood works","Вытяжка работает","m17"],["k4","Worktop without chips or stains","Столешница без сколов и пятен","s2"],["k5","Cabinet doors aligned, soft-close works","Фасады ровные, доводчики работают","j3"],["k6","Sockets and lights work","Розетки и свет работают","m4"],["k7","Splashback joints neat","Швы фартука аккуратные","s8"],["k8","Clean","Чисто","k1"]],
bed:[["r1","Doors close and latch","Двери закрываются и фиксируются","j2"],["r2","Walls and ceiling finish good","Стены и потолок без дефектов","f1"],["r3","Floor without scratches","Пол без царапин","w1"],["r4","AC cools and is quiet","Кондиционер охлаждает и не шумит","m2"],["r5","Lights, dimmers and scenes work","Свет, диммеры и сценарии работают","l4"],["r6","Sockets work","Розетки работают","m4"],["r7","Curtains and blinds work","Шторы работают","l6"],["r8","Wardrobes aligned","Шкафы ровные","j4"],["r9","Clean","Чисто","k1"]],
dress:[["dr1","Doors aligned, soft-close works","Двери ровные, доводчики работают","j3"],["dr2","Drawers run smoothly","Ящики ходят плавно","j10"],["dr3","Inside lights work","Подсветка работает","l1"],["dr4","Rails and shelves complete","Штанги и полки на месте","j11"],["dr5","Veneer and lacquer undamaged","Шпон и лак без повреждений","j6"],["dr6","Clean","Чисто","k1"]],
living:[["v1","Walls and ceiling finish good","Стены и потолок без дефектов","f1"],["v2","Floor without damage","Пол без повреждений","w1"],["v3","AC cools and is quiet","Кондиционер охлаждает и не шумит","m2"],["v4","Lighting scenes work","Световые сценарии работают","l4"],["v5","AV system works","AV работает","l7"],["v6","Sockets work","Розетки работают","m4"],["v7","Curtains and blinds work","Шторы работают","l6"],["v8","Glass and doors fine","Стекло и двери в порядке","g1"],["v9","Clean","Чисто","k1"]],
circ:[["h1","Walls finish good","Стены без дефектов","f1"],["h2","Floor without damage","Пол без повреждений","s1"],["h3","Lights work","Свет работает","l1"],["h4","Doors close properly","Двери закрываются","j2"],["h5","Ceiling finish good","Потолок без дефектов","c1"],["h6","Keypads and signage fixed","Панели и таблички на месте","l8"],["h7","Clean","Чисто","k1"]],
outdoor:[["t1","Water drains, correct falls","Вода уходит, уклоны верные","s10"],["t2","Stone or decking fine","Камень или настил в порядке","s2"],["t3","Balustrade secure","Ограждение надёжное","g8"],["t4","Outdoor lights work","Наружный свет работает","l1"],["t5","Sealant complete","Герметик везде есть","f13"],["t6","Clean","Чисто","k1"]],
service:[["sv1","Shelving complete","Полки на месте","j11"],["sv2","Lights work","Свет работает","l1"],["sv3","Ventilation works","Вентиляция работает","m17"],["sv4","Door closes","Дверь закрывается","j2"],["sv5","Finish acceptable","Отделка приемлемая","f1"],["sv6","Clean","Чисто","k1"]],
generic:[["x1","Walls and ceiling finish good","Стены и потолок без дефектов","f1"],["x2","Floor without damage","Пол без повреждений","w1"],["x3","Doors close properly","Двери закрываются","j2"],["x4","Lights work","Свет работает","l1"],["x5","Sockets and switches work","Розетки и выключатели работают","m4"],["x6","AC works","Кондиционер работает","m1"],["x7","Clean","Чисто","k1"]]};
function roomType(name){const n=(name||"").toLowerCase();
 if(/bath|wc|toilet|powder|shower|steam|sauna|spa|ванн|сануз|туалет|душ|с\/у|хаммам/.test(n))return"bath";
 if(/kitchen|pantry|кухн|буфет/.test(n))return"kitchen";
 if(/dress|wardrobe|closet|гардероб/.test(n))return"dress";
 if(/bed|sleep|master|guest|son|daughter|nanny|спальн|детск|гостев/.test(n))return"bed";
 if(/living|lounge|salon|family|dining|office|library|majlis|cinema|gym|yoga|study|play|гостин|столов|кабинет|библиотек|зал|кинотеатр/.test(n))return"living";
 if(/corridor|lobby|hall|foyer|entr|stair|lift|gallery|vestibule|коридор|холл|прихож|лестниц|лифт|тамбур/.test(n))return"circ";
 if(/balcon|terrace|garden|pool|deck|courtyard|roof|patio|балкон|террас|сад|бассейн|двор/.test(n))return"outdoor";
 if(/stor|plant|laundry|staff|maid|driver|service|utility|riser|кладов|техн|техпом|прачеч|постироч|персонал/.test(n))return"service";
 return"generic"}
const TYPELIB={bath:["s1","m7","s12","m10","g7","f13"],kitchen:["s2","j3","m9","j4","s8","m4"],dress:["j3","j10","j6","l1","j4","j11"],bed:["f1","w1","j2","l4","m2","j4"],living:["f1","w1","l4","l7","m2","g1"],circ:["f1","s1","l1","j2","c1","f5"],outdoor:["s10","s2","g8","l1","f13","k4"],service:["j11","l1","m17","j2","f1","k1"],generic:["f1","f5","j2","l1","m4","k1"]};

// ---------- icons ----------
const IC={
 plan:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="4" y="5" width="20" height="18" rx="3"/><path d="M4 14h8v9M16 5v9h8"/></svg>',
 list:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="7" cy="8" r="1.6" fill="currentColor"/><circle cx="7" cy="14" r="1.6" fill="currentColor"/><circle cx="7" cy="20" r="1.6" fill="currentColor"/><path d="M12 8h10M12 14h10M12 20h10"/></svg>',
 chart:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 22v-7M12 22V8M18 22v-10M24 22V5"/></svg>',
 gear:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 9h11M21 9h2M5 19h3M13 19h10"/><circle cx="18.5" cy="9" r="2.5"/><circle cx="10.5" cy="19" r="2.5"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 cam:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 10a2 2 0 0 1 2-2h3l2-3h6l2 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="14" cy="15" r="4.2"/></svg>',
 img:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="5" width="20" height="18" rx="3"/><path d="M4 19l6-6 5 5 3-3 6 6"/><circle cx="18.5" cy="10.5" r="1.8"/></svg>',
 file:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3h8l6 6v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M16 3v6h6M14 13v7M10.5 16.5L14 13l3.5 3.5"/></svg>',
 doc:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3h8l6 6v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M16 3v6h6M10 14h8M10 18h8"/></svg>',
 check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
 share:'<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v14M9 9l5-5 5 5M8 13H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1"/></svg>',
 search:'<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="6"/><path d="M13 13l5 5"/></svg>',
 zin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 zout:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
 fit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
 tint:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5" fill="currentColor" fill-opacity=".35"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5" fill="currentColor" fill-opacity=".7"/></svg>',
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
 pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/></svg>',
 arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L18 6M10 6h8v8"/></svg>',
 ring:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><ellipse cx="12" cy="12" rx="8.5" ry="6.5"/></svg>',
 text:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 6h14M12 6v13"/></svg>',
 undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
 clip:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="5" width="16" height="20" rx="2.5"/><path d="M11 5V3.5h6V5M10 12l2 2 4-4M10 19h8"/></svg>',
 sign:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21c3-6 5-9 7-9s-1 7 2 7 4-6 6-6 1 4 5 4"/><path d="M4 25h20"/></svg>',
 inbox:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v12M9 11l5 5 5-5"/><path d="M4 16h6l1.5 3h5l1.5-3h6v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></svg>',
 walk:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="5" r="2"/><path d="M11 25l3-7 3 3v4M10 13l3-4 4 2 3 4M13 9l1 5"/></svg>',
 cal:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="20" height="18" rx="3"/><path d="M4 11h20M9 4v4M19 4v4"/></svg>',
 shield:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3l9 4v6c0 6-4 10-9 12-5-2-9-6-9-12V7z"/><path d="M10 14l3 3 5-6"/></svg>',
 pin:'<svg viewBox="0 0 28 28" fill="currentColor"><path d="M14 26s-8-8.2-8-14a8 8 0 0 1 16 0c0 5.8-8 14-8 14z"/><circle cx="14" cy="12" r="3.2" fill="#0a6cf0"/></svg>'};
let S,cur={view:"plan",level:null,room:null,mode:null,modeRoom:null,draft:[],vb:null,vbLevel:null,vsel:null,measure:null,edit:null,photos:[],after:[],marks:{},dfilter:"open",dwho:"all",dq:"",showClosed:false,cand:null,rq:[],ri:0};
const urls=new Map();

// ---------- storage ----------
let db=null;const mem={state:null,photos:new Map()};
function openDB(){return new Promise(res=>{try{const r=indexedDB.open("handover-tracker",1);r.onupgradeneeded=()=>{r.result.createObjectStore("kv");r.result.createObjectStore("photos")};r.onsuccess=()=>{db=r.result;res()};r.onerror=()=>res()}catch(e){res()}})}
function idb(store,mode,fn){return new Promise((res,rej)=>{try{const t=db.transaction(store,mode);const q=fn(t.objectStore(store));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)}catch(e){rej(e)}})}
async function loadState(){if(db){try{return await idb("kv","readonly",s=>s.get("state"))}catch(e){}}return mem.state}
let saveT=null;
function save(){shareDirty();clearTimeout(saveT);saveT=setTimeout(async()=>{snapHistory();const copy=JSON.parse(JSON.stringify(S));if(db){try{await idb("kv","readwrite",s=>s.put(copy,"state"));return}catch(e){}}mem.state=copy},250)}
async function putBlob(id,blob){if(db){try{await idb("photos","readwrite",s=>s.put(blob,id));return}catch(e){}}mem.photos.set(id,blob)}
async function getBlob(id){if(db){try{const b=await idb("photos","readonly",s=>s.get(id));if(b)return b}catch(e){}}const m=mem.photos.get(id);if(m)return m;
 // a shared file: fetched from Claude once, then kept on the device
 if(typeof id==="string"&&id.startsWith("a:")){try{const r=await fetch("/_blob/"+id.slice(2));if(r.ok){const b=await r.blob();await putBlob(id,b);return b}}catch(e){}}return null}
async function delBlob(id){if(!id)return;for(const k of[id,"t_"+id]){if(db){try{await idb("photos","readwrite",s=>s.delete(k))}catch(e){}}mem.photos.delete(k);if(urls.has(k)){URL.revokeObjectURL(urls.get(k));urls.delete(k)}}}
async function blobURL(id){if(!id)return null;if(urls.has(id))return urls.get(id);const b=await getBlob(id);if(!b)return null;const u=URL.createObjectURL(b);urls.set(id,u);return u}
const canvasBlob=(c,type,q)=>new Promise(r=>c.toBlob(b=>r(b),type,q));
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}
async function shrink(file,max=1600,q=.8){const u=URL.createObjectURL(file);try{const img=await loadImg(u);const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);const b=await canvasBlob(c,"image/jpeg",q);c.width=c.height=1;return b||file}catch(e){return file}finally{URL.revokeObjectURL(u)}}
async function thumbURL(id){if(!id)return null;const tid="t_"+id;if(urls.has(tid))return urls.get(tid);let b=await getBlob(tid);if(!b){const src=await getBlob(id);if(!src)return null;b=await shrink(src,360,.72);if(b)await putBlob(tid,b)}if(!b)return null;const u=URL.createObjectURL(b);urls.set(tid,u);return u}
const tick=()=>new Promise(r=>setTimeout(r,16));
// keeping the data safe on an iPhone
const env={ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),standalone:!!(navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)),framed:(()=>{try{return window.top!==window}catch(e){return true}})(),persisted:null,usage:null,quota:null};
async function checkStorage(askIt){try{if(navigator.storage){if(navigator.storage.persisted)env.persisted=await navigator.storage.persisted();if(!env.persisted&&askIt&&navigator.storage.persist)env.persisted=await navigator.storage.persist();if(navigator.storage.estimate){const e=await navigator.storage.estimate();env.usage=e.usage;env.quota=e.quota}}}catch(e){}}
const mb=n=>n==null?"":(n/1048576<10?(n/1048576).toFixed(1):Math.round(n/1048576))+" MB";
function needBackup(){if(SH.on||!S||!S.defects.length)return false;const b=S.lastBackup;if(!b)return S.defects.length>=8;return S.seq-b.seq>=20||(days(b.d,today())>=7&&S.seq>b.seq)}

// ---------- geometry ----------
const rect2pts=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
// the outline of a room as lines to draw: a keyhole outline (a ring round a core) has a bridge drawn there and back, which is left out
function strokeRuns(p){const n=p.length;if(n<2)return[p];const key=(a,b)=>a[0]+","+a[1]+">"+b[0]+","+b[1];const E=new Set();for(let i=0;i<n;i++)E.add(key(p[i],p[(i+1)%n]));
 const br=i=>E.has(key(p[(i+1)%n],p[i]));let s0=-1;for(let i=0;i<n;i++)if(br(i)){s0=i;break}if(s0<0)return[p.concat([p[0]])];
 const runs=[];let cur=null;for(let k=1;k<=n;k++){const i=(s0+k)%n;if(br(i)){if(cur&&cur.length>1)runs.push(cur);cur=null;continue}if(!cur)cur=[p[i]];cur.push(p[(i+1)%n])}if(cur&&cur.length>1)runs.push(cur);return runs}
// how much two outlines cover the same floor: shared area over the area of either, sampled on a grid
// share of p's floor that lies inside any of the polygons qs
function covered(p,qs){const b=bbox(p);const n=40;let inP=0,inQ=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=b.x+b.w*(i+.5)/n,y=b.y+b.h*(j+.5)/n;if(!inPoly(x,y,p))continue;inP++;if(qs.some(q=>inPoly(x,y,q)))inQ++}return inP?inQ/inP:0}
function overlap(p,q){const a=bbox(p),b=bbox(q);const x0=Math.max(a.x,b.x),y0=Math.max(a.y,b.y),x1=Math.min(a.x+a.w,b.x+b.w),y1=Math.min(a.y+a.h,b.y+b.h);if(x1<=x0||y1<=y0)return 0;
 const X0=Math.min(a.x,b.x),Y0=Math.min(a.y,b.y),X1=Math.max(a.x+a.w,b.x+b.w),Y1=Math.max(a.y+a.h,b.y+b.h);const n=48;let both=0,any=0;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=X0+(X1-X0)*(i+.5)/n,y=Y0+(Y1-Y0)*(j+.5)/n;const u=inPoly(x,y,p),v=inPoly(x,y,q);if(u||v)any++;if(u&&v)both++}return any?both/any:0}
function polyArea(p){let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a)/2}
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1];const l2=dx*dx+dy*dy;let t=l2?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
function polyDist(x,y,p){let d=1e18;for(let i=0;i<p.length;i++)d=Math.min(d,segDist([x,y],p[i],p[(i+1)%p.length]));return d}
function rdp(pts,eps){if(pts.length<3)return pts.slice();let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1];for(let i=1;i<pts.length-1;i++){const d=segDist(pts[i],a,b);if(d>dm){dm=d;ix=i}}if(dm>eps){const L=rdp(pts.slice(0,ix+1),eps),R=rdp(pts.slice(ix),eps);return L.slice(0,-1).concat(R)}return[a,b]}
function bbox(p){const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);return{x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}}
function centroid(p){let a=0,cx=0,cy=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const f=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=f;cx+=(p[j][0]+p[i][0])*f;cy+=(p[j][1]+p[i][1])*f}const b=bbox(p);if(Math.abs(a)<1e-6)return[b.x+b.w/2,b.y+b.h/2];a*=3;const c=[cx/a,cy/a];return inPoly(c[0],c[1],p)?c:inside(p)}
function inside(p){const b=bbox(p);let best=[b.x+b.w/2,b.y+b.h/2],bd=-1;for(let i=1;i<10;i++)for(let j=1;j<10;j++){const x=b.x+b.w*i/10,y=b.y+b.h*j/10;if(inPoly(x,y,p)){const d=polyDist(x,y,p);if(d>bd){bd=d;best=[x,y]}}}return best}

// ---------- data ----------
function blank(name){return{v:4,name:name||T("My project","Мой проект"),target:addDays(120),by:"",who:DEFAULT_WHO(),seq:0,levels:[],rooms:[],defects:[],trash:[],rlang:"en",dlpMonths:12,handed:null,tradeWho:{},libUse:{},lastBackup:null,hist:[],sun:false,autoCam:true,tint:false}}
function demo(){const s=blank(T("Demo residence","Демо-резиденция"));s.target=addDays(75);s.demo=true;
 const LV=[["L1",T("Level 1 · Living","Этаж 1 · Гостиная")],["L2",T("Level 2 · Private","Этаж 2 · Спальни")],["L3",T("Level 3 · Roof","Этаж 3 · Кровля")]];
 const RM=[["L1","Entrance gallery",40,40,220,180],["L1","Living room",260,40,420,300],["L1","Dining room",680,40,280,200],["L1","Show kitchen",680,240,280,150],["L1","Chef's kitchen",680,390,280,230],["L1","Library",40,220,220,200],["L1","Powder room",40,420,110,200],["L1","Stair",150,420,110,200],["L1","Terrace",260,340,420,280],
 ["L2","Bedroom 2",40,40,220,240],["L2","Master bedroom",260,40,380,280],["L2","Master bath",640,40,320,180],["L2","Dressing room",640,220,320,140],["L2","Bath 2",40,280,220,120],["L2","Stair",40,400,220,220],["L2","Family lounge",260,320,380,300],["L2","Bedroom 3",640,360,320,260],
 ["L3","Pool deck",40,40,560,300],["L3","Spa",600,40,360,180],["L3","Gym",600,220,360,160],["L3","Cinema",40,340,300,280],["L3","Courtyard",340,340,260,280],["L3","Plant room",600,380,360,240]];
 s.levels=LV.map(([id,name],i)=>({id,name,code:"L"+(i+1),plan:null,scale:20}));
 s.rooms=RM.map((r,i)=>({id:"r"+i,level:r[0],name:r[1],pts:rect2pts(r[2],r[3],r[4],r[5]),checked:i%3!==1,accepted:["Entrance gallery","Powder room","Stair","Library"].includes(r[1])}));
 const W=s.who;
 [["Living room","s1",2,"A",-12,4,0],["Living room","w1",0,"B",-9,2,1],["Dining room","l2",4,"B",-8,-1,0],["Show kitchen","j7",1,"A",-15,-3,0],["Chef's kitchen","m2",3,"A",-6,6,0],["Library","j4",1,"C",-20,-8,2,-11],
 ["Terrace","s10",0,"B",-18,-5,0],["Master bedroom","l6",4,"B",-5,9,0],["Master bath","s6",2,"B",-16,-6,2,-4],["Dressing room","j3",1,"C",-4,10,0],["Bedroom 3","f11",0,"C",-11,-2,1],["Pool deck","s2",2,"A",-7,3,0],
 ["Spa","m9",3,"A",-13,-4,0],["Cinema","f5",0,"B",-3,11,0],["Gym","g7",0,"C",-25,-15,2,-17],["Family lounge","e2",5,"A",-10,-1,0],["Courtyard","s1",2,"B",-22,-12,2,-14],["Bedroom 2","a2",0,"C",-6,5,2,-2]]
 .forEach((d,k)=>{const r=s.rooms.find(x=>x.name===d[0]);const b=bbox(r.pts);const n=++s.seq;const f=(k*37)%60/100+.2,g=(k*53)%60/100+.25;const lib=libOf(d[1]);
  const created=addDays(d[4]);const log=[{t:created+"T09:00:00Z",a:"new"}];if(d[6]>=1)log.push({t:addDays(d[4]+3)+"T10:00:00Z",a:"fixed"});if(d[6]===2)log.push({t:addDays(d[7])+"T11:00:00Z",a:"closed"});
  s.defects.push({id:"d"+n,n,level:r.level,room:r.id,x:Math.round(b.x+b.w*f),y:Math.round(b.y+b.h*g),title:libText(d[1]),lib:d[1],trade:lib[1],who:W[d[2]],pri:d[3],created,due:addDays(d[5]),status:d[6],closed:d[6]===2?addDays(d[7]):null,note:"",photos:[],after:[],marks:{},returned:k%5===0?1:0,log})});
 if(LANG==="ru"){const RU={"Entrance gallery":"Холл","Living room":"Гостиная","Dining room":"Столовая","Show kitchen":"Кухня-гостиная","Chef's kitchen":"Рабочая кухня","Library":"Библиотека","Powder room":"Гостевой санузел","Stair":"Лестница","Terrace":"Терраса","Bedroom 2":"Спальня 2","Master bedroom":"Главная спальня","Master bath":"Главная ванная","Dressing room":"Гардеробная","Bath 2":"Ванная 2","Family lounge":"Семейная гостиная","Bedroom 3":"Спальня 3","Pool deck":"Бассейн","Spa":"Хаммам","Gym":"Спортзал","Cinema":"Кинозал","Courtyard":"Двор","Plant room":"Техпомещение"};s.rooms.forEach(r=>{r.name=RU[r.name]||r.name})}
 return s}
function migrate(s){if(!s)return null;
 if(s.v===2){const map={"MEP":"mep","Ceilings":"ceil","Joinery":"join","Stone":"stone","Finishes":"fin","Lighting and AV":"light","FF&E":"ffe","Art":"art","Cleaning":"clean","Owner walk-through":"other"};
  s.rooms.forEach(r=>{const v=Object.values(r.items||{});r.checked=v.length&&v.every(x=>x>=2);r.accepted=v.length&&v.every(x=>x===3);delete r.items});
  s.defects.forEach(d=>{d.trade=map[d.trade]||"other";const r=s.rooms.find(x=>x.id===d.room);d.level=r?r.level:(s.levels[0]||{}).id});s.v=3}
 if(s.v===3){s.v=4;const b=blank();for(const k of["trash","rlang","dlpMonths","handed","tradeWho","libUse","lastBackup","hist","sun","autoCam","tint"])if(s[k]===undefined)s[k]=b[k];
  s.defects.forEach(d=>{d.log=d.log||[{t:(d.created||today())+"T09:00:00Z",a:"new"}];d.after=d.after||[];d.returned=d.returned||0;d.marks=d.marks||{}})}
 return s.v===4?s:null}
const room=id=>S.rooms.find(r=>r.id===id);
const lvl=id=>S.levels.find(l=>l.id===id);
const levelRooms=id=>S.rooms.filter(r=>r.level===id);
const size=L=>L&&L.plan?{w:L.plan.w,h:L.plan.h}:{w:1000,h:680};
const openD=d=>d.status<2;
// late means waiting on the contractor: a fixed item waits on you, not on them
const late=d=>d.status===0&&d.due&&d.due<today();
const live=()=>S.defects.filter(d=>d.status!==3);
const roomDefects=id=>S.defects.filter(d=>d.room===id&&d.status!==3);
function rstate(r){if(r.accepted)return 3;if(roomDefects(r.id).some(openD))return 1;if(r.checked)return 2;return 0}
const readyRooms=rs=>rs.filter(r=>rstate(r)>=2).length;
const pct=rs=>rs.length?Math.round(readyRooms(rs)/rs.length*100):0;
function areaM2(r){const L=lvl(r.level);return L&&L.scale&&L.plan?polyArea(r.pts)*L.scale*L.scale/1e6:null}
const fmtA=a=>a==null?"":(a>=100?Math.round(a).toLocaleString(loc()):a.toFixed(1));
// "Этаж 5" reads "Level 5" in an English report and back
const trLevel=(s,lang)=>{lang=lang||LANG;const m=String(s).match(/^(Этаж|Уровень|Level|Floor)\s+(.+)$/i);return m?TR("Level ","Этаж ",lang)+m[2]:s};
const levelShort=(L,lang)=>L?trLevel(L.name.split(" · ")[0],lang):"";
const lvName=(L,lang)=>L?L.name.split(" · ").map((p,i)=>i?p:trLevel(p,lang)).join(" · "):"";
function lcode(L){if(!L)return"";if(L.code)return L.code;const m=L.name.match(/(\d+)/);if(m)return"L"+m[1];const w=(L.name.match(/\b(ground|roof|basement|mezzanine|podium)\b/i)||[])[1];if(w)return{ground:"GF",roof:"RF",basement:"B",mezzanine:"M",podium:"P"}[w.toLowerCase()];return"L"+(S.levels.indexOf(L)+1)}
const ref=d=>{const L=lvl(d.level);return(L?lcode(L)+"-":"")+String(d.n).padStart(3,"0")};
const where=(d,lang)=>{const r=room(d.room),L=lvl(d.level||(r&&r.level));return[r?r.name:TR("No room","Без комнаты",lang||LANG),levelShort(L,lang)].filter(Boolean).join(" · ")};
const daysOpen=d=>Math.max(0,days(d.created||today(),d.closed||today()));
function logD(d,a,note){(d.log=d.log||[]).push({t:nowISO(),a,...(note?{note}:{})})}
// one place that changes a status, returns an undo
function setStatus(d,s,note){const prev={status:d.status,closed:d.closed,returned:d.returned||0,n:(d.log||[]).length};
 if(s===0&&d.status===1){d.returned=(d.returned||0)+1;logD(d,"returned",note)}else if(s===0)logD(d,"reopened",note);else if(s===1)logD(d,"fixed",note);else if(s===2)logD(d,"closed",note);else if(s===3)logD(d,"void",note);
 d.status=s;d.closed=s===2?today():null;return()=>{d.status=prev.status;d.closed=prev.closed;d.returned=prev.returned;d.log.length=prev.n}}
const LOGTXT=a=>({new:T("Added","Создано"),fixed:T("Marked fixed","Отмечено исправленным"),closed:T("Checked and closed","Проверено и закрыто"),returned:T("Not accepted, sent back","Не принято, возвращено"),reopened:T("Opened again","Открыто снова"),void:T("Marked as not a defect","Отмечено как не замечание"),reply:T("Contractor replied","Ответ подрядчика"),moved:T("Moved","Перемещено")}[a]||a);
function snapHistory(){if(!S||!S.rooms)return;const t=today();const h=S.hist||(S.hist=[]);const p=pct(S.rooms),o=live().filter(openD).length;const last=h[h.length-1];if(last&&last.d===t){last.p=p;last.o=o}else h.push({d:t,p,o});if(h.length>400)h.splice(0,h.length-400)}

// ---------- plan: zoom, pan, pinch, magnifier ----------
const svg=$("svg");
function keepOnScreen(){const v=cur.vb;const L=lvl(cur.level);if(!v||!L)return;const{w,h}=size(L);const ox=.35*Math.min(v.w,w),oy=.35*Math.min(v.h,h);
 v.x=Math.min(Math.max(v.x,ox-v.w),w-ox);v.y=Math.min(Math.max(v.y,oy-v.h),h-oy)}
function applyVB(){keepOnScreen();const v=cur.vb;if(v){svg.setAttribute("viewBox",`${v.x} ${v.y} ${v.w} ${v.h}`);renderOverlay();if(!applyVB.f)applyVB.f=requestAnimationFrame(()=>{applyVB.f=0;renderMarks()})}}
function scalePx(){const r=svg.getBoundingClientRect();return r.width&&cur.vb?Math.max(cur.vb.w/r.width,cur.vb.h/r.height):1}
function toPlan(cx,cy){const p=svg.createSVGPoint();p.x=cx;p.y=cy;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:q.x,y:q.y}}
function toScreen(x,y){const p=svg.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(svg.getScreenCTM());return{x:q.x,y:q.y}}
function zoomAt(cx,cy,f){const L=lvl(cur.level);const{w,h}=size(L);const p=toPlan(cx,cy);const v=cur.vb;const nw=Math.min(Math.max(v.w*f,Math.max(w,h)/40),Math.max(w,h)*1.6);f=nw/v.w;cur.vb={x:p.x-(p.x-v.x)*f,y:p.y-(p.y-v.y)*f,w:v.w*f,h:v.h*f};applyVB()}
function planAt(v,cx,cy){const r=svg.getBoundingClientRect();const k=Math.max(v.w/r.width,v.h/r.height)||1;return{x:v.x+v.w/2+(cx-r.left-r.width/2)*k,y:v.y+v.h/2+(cy-r.top-r.height/2)*k,k}}
function zoomCenter(f){const r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,f)}
const P=new Map();let G=null;let lastPtr="mouse";
const LOUPE_R=62,LOUPE_Z=2.6;
function loupeShow(cx,cy){const L=lvl(cur.level);if(!L)return;const lp=$("loupe");const s=scalePx();const{w,h}=size(L);
 const img=svg.querySelector("image");const href=img?img.getAttribute("href"):null;const mk=svg.querySelector("#mk");
 $("lsvg").innerHTML=(href?`<image href="${href}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`:`<rect width="${w}" height="${h}" fill="#fff"/>`)+(mk?`<g>${mk.innerHTML}</g>`:"")+`<g id="lx"></g>`;
 lp.hidden=false;loupeMove(cx,cy)}
function loupeMove(cx,cy){const lp=$("loupe");if(lp.hidden)return;const s=scalePx();const p=toPlan(cx,cy);const vw=2*LOUPE_R*s/LOUPE_Z;
 $("lsvg").setAttribute("viewBox",`${p.x-vw/2} ${p.y-vw/2} ${vw} ${vw}`);
 const u=vw/(2*LOUPE_R);$("lx").innerHTML=`<circle cx="${p.x}" cy="${p.y}" r="${9*u}" fill="none" stroke="#ff3b30" stroke-width="${2.5*u}"/><path d="M${p.x-20*u} ${p.y}h${13*u}M${p.x+7*u} ${p.y}h${13*u}M${p.x} ${p.y-20*u}v${13*u}M${p.x} ${p.y+7*u}v${13*u}" stroke="#ff3b30" stroke-width="${2.5*u}"/>`;
 let top=cy-LOUPE_R*2-46;if(top<8)top=cy+46;lp.style.left=Math.round(Math.min(innerWidth-2*LOUPE_R-6,Math.max(6,cx-LOUPE_R)))+"px";lp.style.top=Math.round(top)+"px"}
function loupeHide(){$("loupe").hidden=true}
svg.addEventListener("pointerdown",e=>{if(!cur.vb)return;lastPtr=e.pointerType||"mouse";if(e.isPrimary||P.size>=2){P.clear();if(G&&G.t!=="trace"&&G.t!=="split")G=null}try{svg.setPointerCapture(e.pointerId)}catch(x){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(P.size===1){const p=toPlan(e.clientX,e.clientY);
  if(cur.mode==="trace"){cur.draft=[[Math.round(p.x),Math.round(p.y)]];G={t:"trace"};renderOverlay();return}
  if(cur.mode==="split"){const a=[Math.round(p.x),Math.round(p.y)];cur.draft=[a,a];G={t:"split",a};renderOverlay();return}
  if(cur.mode==="place"&&lastPtr!=="mouse"){G={t:"place",sx:e.clientX,sy:e.clientY};loupeShow(e.clientX,e.clientY);return}
  G={t:"tap",sx:e.clientX,sy:e.clientY,vb:{...cur.vb},s:scalePx()}}
 else if(P.size===2){loupeHide();if(G&&(G.t==="trace"||G.t==="split"))cur.draft=[];const[a,b]=[...P.values()];const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;G={t:"pinch",d:Math.max(40,Math.hypot(a.x-b.x,a.y-b.y)),vb:{...cur.vb},c:planAt(cur.vb,mx,my)};renderOverlay()}});
svg.addEventListener("pointermove",e=>{if(!P.has(e.pointerId)||!G)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(G.t==="pinch"){if(P.size!==2)return;const[a,b]=[...P.values()];const d=Math.max(40,Math.hypot(a.x-b.x,a.y-b.y));const L=lvl(cur.level);if(!L)return;const{w,h}=size(L);const v=G.vb;const nw=Math.min(Math.max(v.w*G.d/d,Math.max(w,h)/40),Math.max(w,h)*1.6);const f=nw/v.w;
  const nv={x:0,y:0,w:v.w*f,h:v.h*f};const q=planAt(nv,(a.x+b.x)/2,(a.y+b.y)/2);nv.x=G.c.x-q.x;nv.y=G.c.y-q.y;cur.vb=nv;applyVB();return}
 if(G.t==="done")return;
 if(G.t==="place"){loupeMove(e.clientX,e.clientY);return}
 if(G.t==="trace"){const p=toPlan(e.clientX,e.clientY);const l=cur.draft[cur.draft.length-1];if(!l||Math.hypot(p.x-l[0],p.y-l[1])>3*scalePx()){cur.draft.push([Math.round(p.x),Math.round(p.y)]);renderOverlay()}return}
 if(G.t==="split"){const p=toPlan(e.clientX,e.clientY);cur.draft=[G.a,[Math.round(p.x),Math.round(p.y)]];renderOverlay();return}
 const dx=e.clientX-G.sx,dy=e.clientY-G.sy;if(G.t==="tap"&&Math.hypot(dx,dy)>8){G.t="pan";svg.style.cursor="grabbing"}
 if(G.t==="pan"){cur.vb={...G.vb,x:G.vb.x-dx*G.s,y:G.vb.y-dy*G.s};applyVB()}});
function endPtr(e){if(!P.has(e.pointerId))return;P.delete(e.pointerId);svg.style.cursor="";
 if(G&&G.t==="place"){loupeHide();if(e.type==="pointerup"&&P.size===0)onTap(toPlan(e.clientX,e.clientY),Math.hypot(e.clientX-G.sx,e.clientY-G.sy)<10)}
 else if(G&&G.t==="tap"&&e.type==="pointerup")onTap(toPlan(e.clientX,e.clientY),true);
 if(G&&G.t==="trace"&&P.size===0)finishTrace();
 if(G&&G.t==="split"&&P.size===0)finishSplit();
 if(P.size===0){if(G&&(G.t==="pinch"||G.t==="done"||G.t==="pan")&&cur.vb){const L=lvl(cur.level);if(L){const{w,h}=size(L);const r=svg.getBoundingClientRect();if(w/cur.vb.w*r.width<r.width*.55&&h/cur.vb.h*r.height<r.height*.55)fit()}}G=null}else if(G&&G.t==="pinch")G={t:"done"}}
svg.addEventListener("pointerup",endPtr);svg.addEventListener("pointercancel",endPtr);svg.addEventListener("lostpointercapture",endPtr);
// iOS Safari: a pinch on the plan must not zoom the whole page
["gesturestart","gesturechange"].forEach(t=>document.addEventListener(t,e=>{if(e.target&&e.target.closest&&e.target.closest("#planBox"))e.preventDefault()},{passive:false}));
svg.addEventListener("wheel",e=>{if(!cur.vb)return;e.preventDefault();const dy=e.deltaMode===1?e.deltaY*16:e.deltaY,dx=e.deltaMode===1?e.deltaX*16:e.deltaX;
 const mouse=!e.ctrlKey&&e.deltaMode!==0||(!e.ctrlKey&&dx===0&&Math.abs(dy)>=50&&Number.isInteger(dy));
 if(e.ctrlKey||mouse){zoomAt(e.clientX,e.clientY,Math.exp(Math.max(-60,Math.min(60,dy))*(e.ctrlKey?.01:.0025)))}else{const s=scalePx();cur.vb={...cur.vb,x:cur.vb.x+dx*s,y:cur.vb.y+dy*s};applyVB()}},{passive:false});
// the camera opens from the click that follows the tap, so the phone treats it as the user's own action
// listened on the whole page: the defect sheet is already open under the finger when the click arrives
document.addEventListener("click",()=>{if(cur.pendingCam&&Date.now()-cur.pendingCam<900){cur.pendingCam=0;const c=$("camIn");if(c){c.value="";c.click()}}},true);

// ---------- rooms: automatic shape from the walls ----------
const gridCache=new Map();
async function getGrid(L){if(!L||!L.mask)return null;if(gridCache.has(L.id))return gridCache.get(L.id);const u=await blobURL(L.mask.id);if(!u)return null;const img=await loadImg(u);
 const{W,H}=L.mask;const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.drawImage(img,0,0);const d=x.getImageData(0,0,W,H).data;c.width=c.height=1;
 const m=new Uint8Array(W*H),out=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const v=d[i*4];m[i]=v<64?1:0;out[i]=v>=64&&v<192?1:0}
 const g={m,out,W,H,P:L.mask.P,mmPx:L.mask.mmPx,D:distMap(m,W,H)};gridCache.set(L.id,g);return g}
async function maskBlob(m,out,W,H){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");const id=x.createImageData(W,H);for(let i=0;i<W*H;i++){const v=m[i]?0:out[i]?128:255;id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v;id.data[i*4+3]=255}x.putImageData(id,0,0);const b=await canvasBlob(c,"image/png");c.width=c.height=1;return b}
const toMask=(L,g,x,y)=>[x/L.plan.w*(g.W-2*g.P)+g.P,y/L.plan.h*(g.H-2*g.P)+g.P];
const fromMask=(L,g,x,y)=>[Math.round((x-g.P)/(g.W-2*g.P)*L.plan.w),Math.round((y-g.P)/(g.H-2*g.P)*L.plan.h)];
function takenGrid(L,g,except){const c=document.createElement("canvas");c.width=g.W;c.height=g.H;const x=c.getContext("2d");x.fillStyle="#000";
 for(const r of levelRooms(L.id)){if(r===except)continue;x.beginPath();r.pts.forEach((p,i)=>{const[a,b]=toMask(L,g,p[0],p[1]);i?x.lineTo(a,b):x.moveTo(a,b)});x.closePath();x.fill()}
 const d=x.getImageData(0,0,g.W,g.H).data;c.width=c.height=1;const reg=new Int32Array(g.W*g.H);for(let i=0;i<g.W*g.H;i++)if(d[i*4+3]>128)reg[i]=-1;return reg}
function labelsIn(L,pts){return(L.plan&&L.plan.labels||[]).filter(l=>inPoly(l.x,l.y,pts))}
function freeName(L,pts){const used=new Set(levelRooms(L.id).map(r=>r.name.toLowerCase()));const c=centroid(pts);const ls=labelsIn(L,pts).sort((a,b)=>Math.hypot(a.x-c[0],a.y-c[1])-Math.hypot(b.x-c[0],b.y-c[1]));return(ls.find(l=>!used.has(l.t.toLowerCase()))||ls[0]||{}).t||null}
async function regionAt(L,x,y,reuse){const g=await getGrid(L);if(!g)return{err:"nogrid"};const reg=takenGrid(L,g,reuse);const[mx,my]=toMask(L,g,x,y);
 if(mx<0||my<0||mx>=g.W||my>=g.H)return{err:"none"};if(reg[Math.round(my)*g.W+Math.round(mx)]===-1&&!reuse)return{err:"taken"};
 // on a photo a tap often lands on a line (a name, a piece of furniture): start from the nearest free spot
 let sx=mx,sy=my;if(photoLevel(L)){[sx,sy]=freeNear(g,mx,my,Math.round((g.mmPx?600/g.mmPx:20)))}
 const res=growRooms(g,[{x:sx,y:sy,v:1}],reg);if(!res.length)return{err:"none"};return{pts:res[0].pts.map(([a,b])=>fromMask(L,g,a,b))}}
async function addRoomAt(x,y,reuse,given){const L=lvl(cur.level);const R=given||await regionAt(L,x,y,reuse);
 if(R.err==="nogrid"){toast(T("This plan has no walls to follow. Draw the room with your finger instead.","На этом плане не видно стен. Обведите комнату пальцем."),4200);setMode("trace",reuse?reuse.id:null);return}
 if(R.err==="taken"){const r=roomAt(x,y);if(r){selectRoom(r.id);toast(T(`${r.name} is already here`,`Здесь уже есть «${r.name}»`))}return}
 if(R.err){toast(T("No closed room found here. Tap in the middle of the room, or draw it with your finger.","Здесь не нашлось закрытой комнаты. Коснитесь середины комнаты или обведите её пальцем."),4500);return}
 const pts=R.pts;
 if(reuse){const old=reuse.pts,ow=reuse.own;reuse.pts=pts;reuse.check=null;reuse.own=1;keepDefectsInside(reuse);save();setMode(null);selectRoom(reuse.id);toast(T("Shape updated","Форма обновлена"),{undo:()=>{reuse.pts=old;reuse.own=ow;save();renderMarks()}});return}
 const sug=freeName(L,pts);const name=await askText(T("Name of this room","Название комнаты"),sug||"",[...labelsIn(L,pts).map(l=>l.t),T("Corridor","Коридор"),T("Bathroom","Санузел"),T("Bedroom","Спальня"),T("Storage","Кладовая")]);
 if(!name){renderMarks();return}const r={id:uid("r"),level:L.id,name,pts,own:1};S.rooms.push(r);save();renderMarks();chrome();toast(cur.mode==="addroom"?T(`${name} added. Tap the next room or Done.`,`«${name}» добавлена. Коснитесь следующей комнаты или «Готово».`):T(`${name} added`,`«${name}» добавлена`),3200);return r}
function keepDefectsInside(r){S.defects.filter(d=>d.room===r.id&&!inPoly(d.x,d.y,r.pts)).forEach(d=>{const c=centroid(r.pts);d.x=Math.round(c[0]);d.y=Math.round(c[1])})}
async function finishTrace(){const raw=cur.draft.slice();if(raw.length<6){cur.draft=[];renderOverlay();toast(T("Draw around the room with one finger. Two fingers move the plan.","Обведите комнату одним пальцем. Двумя пальцами двигается план."));return}
 let pts=rdp(raw,3*scalePx());if(pts.length>3&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<10*scalePx())pts.pop();
 if(pts.length<3||polyArea(pts)<400*scalePx()*scalePx()){cur.draft=[];renderOverlay();toast(T("That shape is too small, try again","Слишком маленький контур, попробуйте ещё раз"));return}
 const r=room(cur.modeRoom);if(r){const old=r.pts,ow=r.own;r.pts=pts;r.check=null;r.own=1;keepDefectsInside(r);save();setMode(null);selectRoom(r.id);toast(T("Shape updated","Форма обновлена"),{undo:()=>{r.pts=old;r.own=ow;save();renderMarks()}});return}
 const L=lvl(cur.level);const name=await askText(T("Name of this room","Название комнаты"),freeName(L,pts)||"",labelsIn(L,pts).map(l=>l.t));if(!name){cur.draft=[];renderOverlay();return}
 const n={id:uid("r"),level:L.id,name,pts,own:1};S.rooms.push(n);save();setMode(null);selectRoom(n.id);chrome()}
// raster helpers for joining and splitting rooms
function rasterPolys(polys,k,ox,oy,W,H){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#000";for(const p of polys){x.beginPath();p.forEach(([a,b],i)=>{const X=(a-ox)*k,Y=(b-oy)*k;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();x.fill()}
 const d=x.getImageData(0,0,W,H).data;c.width=c.height=1;const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++)m[i]=d[i*4+3]>128?1:0;return m}
function blobsOf(m,W,H){const L=new Int32Array(W*H);const q=new Int32Array(W*H);const area=[0];let n=0;
 for(let s=0;s<W*H;s++){if(!m[s]||L[s])continue;n++;let h=0,t=0,a=0;q[t++]=s;L[s]=n;while(h<t){const i=q[h++],x=i%W;a++;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&m[j]&&!L[j]){L[j]=n;q[t++]=j}}area.push(a)}return{L,area,n}}
function outline(L,v,W,H,k,ox,oy){const p=trace(L,W,H,v);if(!p||p.length<6)return null;let f=0,fd=0;p.forEach((q,i)=>{const d=(q[0]-p[0][0])**2+(q[1]-p[0][1])**2;if(d>fd){fd=d;f=i}});
 const poly=ortho(rdpA(p.slice(0,f+1),1.6).slice(0,-1).concat(rdpA(p.slice(f),1.6).slice(0,-1)));return poly.length>=3?poly.map(([a,b])=>[Math.round(a/k+ox),Math.round(b/k+oy)]):null}
function joinPolys(a,b,L){const all=a.concat(b);const bb=bbox(all);const k=Math.min(2,1400/Math.max(bb.w,bb.h,1));const r=Math.max(3,Math.round((L&&L.scale?380/L.scale:Math.max(bb.w,bb.h)*.02)*k));
 const pad=r+4,ox=bb.x-pad/k,oy=bb.y-pad/k,W=Math.ceil(bb.w*k+2*pad),H=Math.ceil(bb.h*k+2*pad);const m=rasterPolys([a,b],k,ox,oy,W,H);
 const D=distMap(m,W,H);const dil=new Uint8Array(W*H);for(let i=0;i<W*H;i++)dil[i]=D[i]<=r?1:0;const inv=new Uint8Array(W*H);for(let i=0;i<W*H;i++)inv[i]=dil[i]?0:1;const D2=distMap(inv,W,H);
 const cl=new Uint8Array(W*H);for(let i=0;i<W*H;i++)cl[i]=D2[i]>r||m[i]?1:0;const B=blobsOf(cl,W,H);let best=1;for(let i=2;i<=B.n;i++)if(B.area[i]>B.area[best])best=i;return outline(B.L,best,W,H,k,ox,oy)}
function cutPoly(p,a,b){const bb=bbox(p);const k=Math.min(2,1400/Math.max(bb.w,bb.h,1));const pad=4,ox=bb.x-pad/k,oy=bb.y-pad/k,W=Math.ceil(bb.w*k+2*pad),H=Math.ceil(bb.h*k+2*pad);
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#000";x.beginPath();p.forEach(([u,v],i)=>{const X=(u-ox)*k,Y=(v-oy)*k;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();x.fill();
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,ext=(bb.w+bb.h)*2;x.globalCompositeOperation="destination-out";x.lineWidth=3;x.beginPath();x.moveTo((a[0]-dx/len*ext-ox)*k,(a[1]-dy/len*ext-oy)*k);x.lineTo((b[0]+dx/len*ext-ox)*k,(b[1]+dy/len*ext-oy)*k);x.stroke();
 const d=x.getImageData(0,0,W,H).data;c.width=c.height=1;const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++)m[i]=d[i*4+3]>128?1:0;const B=blobsOf(m,W,H);
 const order=[...Array(B.n).keys()].map(i=>i+1).sort((u,v)=>B.area[v]-B.area[u]);if(order.length<2||B.area[order[1]]<B.area[order[0]]*.03)return null;
 const p1=outline(B.L,order[0],W,H,k,ox,oy),p2=outline(B.L,order[1],W,H,k,ox,oy);return p1&&p2?[p1,p2]:null}
async function finishSplit(){const r=room(cur.modeRoom);const[a,b]=cur.draft.length===2?cur.draft:[null,null];cur.draft=[];renderOverlay();if(!r||!a||Math.hypot(b[0]-a[0],b[1]-a[1])<20*scalePx()){toast(T("Draw a line across the room","Проведите линию через комнату"));return}
 const parts=cutPoly(r.pts,a,b);if(!parts){toast(T("The line must cross the room from wall to wall","Линия должна пересечь комнату от стены до стены"),3500);return}
 const L=lvl(r.level);const[c0]=[centroid(r.pts)];const keepFirst=inPoly(c0[0],c0[1],parts[0])||!inPoly(c0[0],c0[1],parts[1]);const mine=keepFirst?parts[0]:parts[1],other=keepFirst?parts[1]:parts[0];
 const name=await askText(T("Name of the new part","Название новой части"),freeName(L,other)||r.name+" 2",labelsIn(L,other).map(l=>l.t));if(!name){return}
 const old=r.pts,ow=r.own;r.pts=mine;r.check=null;r.own=1;const n={id:uid("r"),level:r.level,name,pts:other,own:1};S.rooms.push(n);const moved=roomDefects(r.id).filter(d=>inPoly(d.x,d.y,other));moved.forEach(d=>d.room=n.id);
 save();setMode(null);selectRoom(r.id);chrome();toast(T("Room split in two","Комната разделена на две"),{undo:()=>{r.pts=old;r.own=ow;S.rooms=S.rooms.filter(x=>x!==n);moved.forEach(d=>d.room=r.id);save();renderMarks();renderCard()}})}
function mergeRooms(a,b){const L=lvl(a.level);const p=joinPolys(a.pts,b.pts,L);if(!p){toast(T("Could not join these rooms","Не удалось объединить комнаты"));return}
 const old=a.pts,ow=a.own,bi=S.rooms.indexOf(b),moved=roomDefects(b.id);a.pts=p;a.check=null;a.own=1;moved.forEach(d=>d.room=a.id);S.rooms.splice(bi,1);save();setMode(null);selectRoom(a.id);chrome();
 toast(T(`Joined with ${b.name}`,`Объединено с «${b.name}»`),{undo:()=>{a.pts=old;a.own=ow;S.rooms.splice(bi,0,b);moved.forEach(d=>d.room=b.id);save();renderMarks();renderCard()}})}

// ---------- report helpers ----------
function stats(){const L=live();const od=L.filter(openD);return{od,late:od.filter(late),A:od.filter(d=>d.pri==="A"),check:L.filter(d=>d.status===1),cl:L.filter(d=>d.status===2)}}
function byWho(list){const m={};list.forEach(d=>m[d.who]=(m[d.who]||0)+1);return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function companyStats(w){const all=live().filter(d=>d.who===w);const od=all.filter(openD);const cl=all.filter(d=>d.status===2&&d.closed);const fix=cl.length?Math.round(cl.reduce((t,d)=>t+daysOpen(d),0)/cl.length):null;const ret=all.reduce((t,d)=>t+(d.returned||0),0);
 return{all:all.length,open:od.length,late:od.filter(late).length,check:all.filter(d=>d.status===1).length,fix,ret,retPct:all.length?Math.round(ret/all.length*100):0}}
function dlpInfo(){if(!S.handed)return null;const end=addMonths(S.dlpMonths||12,S.handed);return{start:S.handed,end,left:days(today(),end)}}
function leadText(lang){lang=lang||LANG;const s=stats();const left=days(today(),S.target);const w=byWho(s.late)[0];const dl=dlpInfo();
 const a=TR(`${pct(S.rooms)}% of rooms are ready (${readyRooms(S.rooms)} of ${S.rooms.length}). `,`Готово ${pct(S.rooms)}% комнат (${readyRooms(S.rooms)} из ${S.rooms.length}). `,lang);
 const b=dl?TR(`Defects liability period: ${dl.left>=0?nDays(dl.left,lang)+" left":"ended"}. `,`Гарантийный период: ${dl.left>=0?"осталось "+nDays(dl.left,lang):"закончился"}. `,lang):(left>=0?TR(`${nDays(left,lang)} to handover. `,`До сдачи ${nDays(left,lang)}. `,lang):TR(`${nDays(-left,lang)} past the handover date. `,`Срок сдачи прошёл ${nDays(-left,lang)} назад. `,lang));
 const c=TR(`${s.od.length} ${s.od.length===1?"defect is":"defects are"} open, ${s.A.length} urgent and ${s.late.length} late${w?`, most of the late ones with ${w[0]} (${w[1]})`:""}.`,`Открыто ${s.od.length} ${plural(s.od.length,"замечание","замечания","замечаний","ru")}, срочных ${s.A.length}, просрочено ${s.late.length}${w?`, больше всего просрочено у «${w[0]}» (${w[1]})`:""}.`,lang);
 return a+b+c}
function companyText(w,lang){lang=lang||RL();const ds=live().filter(d=>d.who===w&&openD(d)).sort((a,b)=>a.pri.localeCompare(b.pri)||String(a.due).localeCompare(String(b.due)));
 return`${S.name} · ${w} · ${fmtY(today(),lang)}\n${TR("Open defects","Открытые замечания",lang)}: ${ds.length}\n\n`+ds.map(d=>`${ref(d)} ${titleFor(d,lang)}\n   ${where(d,lang)} · ${priName(d.pri,lang)} · ${late(d)?TR("LATE, was due ","ПРОСРОЧЕНО, срок был ",lang)+fmt(d.due,lang):TR("due ","срок ",lang)+fmt(d.due,lang)}${d.status===1?" · "+TR("fixed, to check","исправлено, проверить",lang):""}`).join("\n")}
function csv(lang){lang=lang||RL();const q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
 return[["ID",TR("Description","Описание",lang),TR("Level","Этаж",lang),TR("Room","Комната",lang),TR("Trade","Вид работ",lang),TR("Company","Компания",lang),TR("Urgency","Срочность",lang),TR("Status","Статус",lang),TR("Created","Создано",lang),TR("Due","Срок",lang),TR("Closed","Закрыто",lang),TR("Days open","Дней открыто",lang),TR("Returned","Возвратов",lang),TR("Photos","Фото",lang),TR("Notes","Заметки",lang)].map(q).join(","),
  ...S.defects.slice().sort((a,b)=>a.n-b.n).map(d=>{const r=room(d.room);return[ref(d),titleFor(d,lang),levelShort(lvl(d.level),lang),r?r.name:"",tradeName(d.trade,lang),d.who,priName(d.pri,lang),DST(lang)[d.status],d.created,d.due,d.closed||"",daysOpen(d),d.returned||0,(d.photos||[]).length+(d.after||[]).length,d.note].map(q).join(",")})].join("\r\n")}
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg)}catch(e){const t=document.createElement("textarea");t.value=text;document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand("copy")}catch(x){}t.remove();toast(ok?msg:T("Copy is blocked here","Копирование здесь недоступно"))}}
async function saveFile(name,blob,msg){let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
 if(dl){try{await dl.save({filename:name,data:blob});if(msg)toast(msg);return true}catch(e){toast(e&&e.code==="declined"?T("Cancelled","Отменено"):T("Saving is not available here","Сохранение здесь недоступно"));return false}}
 try{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);if(msg)toast(msg);return true}catch(e){toast(T("Saving is not available here","Сохранение здесь недоступно"));return false}}
// a ready file is shared from a fresh tap, so the phone allows it
function readyShare(file,title,sub){return new Promise(res=>{let can=false;try{can=!!(navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
 $("asIn").innerHTML=`<div class="grp"><div class="ttl"><b>${esc(title)}</b>${esc(sub||"")}</div>${can?`<button type="button" data-k="s">${T("Send or save…","Отправить или сохранить…")}</button>`:""}<button type="button" data-k="d">${can?T("Download file","Скачать файл"):T("Save file","Сохранить файл")}</button></div><div class="grp"><button type="button" class="c" data-k="x">${T("Close","Закрыть")}</button></div>`;
 $("as").classList.add("on");const t0=Date.now();const done=v=>{$("as").classList.remove("on");$("as").onclick=null;res(v)};
 $("as").onclick=e=>{if(e.target===$("as")){if(Date.now()-t0>600)done(null);return}const b=e.target.closest("[data-k]");if(!b)return;const k=b.dataset.k;
  if(k==="s"){navigator.share({files:[file],title}).then(()=>done("shared")).catch(err=>{if(err&&err.name==="AbortError")return;saveFile(file.name,file,T("Saved","Сохранено")).then(ok=>done(ok?"saved":null))});return}
  if(k==="d"){saveFile(file.name,file,T("Saved","Сохранено")).then(ok=>done(ok?"saved":null));return}done(null)}})}
function allBlobIds(){const ids=new Set();const add=x=>{if(x)ids.add(x)};
 for(const d of S.defects.concat(S.trash||[])){(d.photos||[]).forEach(add);(d.after||[]).forEach(add);Object.values(d.marks||{}).forEach(m=>add(m.orig))}
 for(const r of S.rooms){const h=r.handover;if(h){add(h.sigA);add(h.sigB)}}for(const l of S.levels){if(l.plan)add(l.plan.img);if(l.mask)add(l.mask.id);if(l.src)add(l.src.id)}return[...ids]}
async function wipe(){for(const id of allBlobIds())await delBlob(id);gridCache.clear()}
function blobToData(b){return new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(b)})}
function dataToBlob(u){const[h,d]=u.split(",");const bin=atob(d);const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:(h.match(/data:([^;]+)/)||[])[1]||"image/jpeg"})}
async function backup(){busy(true,T("Preparing the backup","Готовлю резервную копию"),"",.2);const files={};const ids=allBlobIds();let i=0;for(const id of ids){const b=await getBlob(id);if(b)files[id]=await blobToData(b);if(++i%10===0)busy(true,null,`${i}/${ids.length}`,.2+.7*i/ids.length)}busy(false);
 const file=new File([JSON.stringify({app:"handover-tracker",v:4,saved:nowISO(),state:S,photos:files})],`handova-backup-${today()}.json`,{type:"application/json"});
 const v=await readyShare(file,T("Backup is ready","Резервная копия готова"),`${mb(file.size)} · ${T("Keep it in Files, iCloud Drive or send it to yourself","Сохраните в Файлы, iCloud Drive или отправьте себе")}`);
 if(v){S.lastBackup={d:today(),seq:S.seq};save();refresh()}}
async function restore(e){const f=e.target.files[0];e.target.value="";if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(x){}
 if(!j||j.app!=="handover-tracker"||!j.state){toast(T("This file is not a backup of this app","Это не резервная копия этого приложения"));return}
 if(!(await ask(T("Replace all data with this backup?","Заменить все данные этой копией?"),T("Replace","Заменить"),null,T(`Saved ${fmtT(j.saved)}`,`Сохранена ${fmtT(j.saved)}`))))return;
 busy(true,T("Restoring","Восстанавливаю"),"",.3);await wipe();for(const[id,data]of Object.entries(j.photos||{}))await putBlob(id,dataToBlob(data));S=migrate(j.state);busy(false);cur.level=null;cur.vb=null;save();route();toast(T("Backup restored","Копия восстановлена"))}
