// Hindi names for the sarpanch-result districts (Rajasthan, Telangana) and the reserved seat types.
// Village and sarpanch names follow with the sarpanch pages (phase 3).
const DISTRICTS: Record<string, string> = {
  Ajmer: 'अजमेर', Alwar: 'अलवर', Banswara: 'बांसवाड़ा', Baran: 'बारां', Barmer: 'बाड़मेर', Bharatpur: 'भरतपुर', Bhilwara: 'भीलवाड़ा',
  Bikaner: 'बीकानेर', Bundi: 'बूंदी', Chittorgarh: 'चित्तौड़गढ़', Churu: 'चूरू', Dausa: 'दौसा', Dholpur: 'धौलपुर', Dungarpur: 'डूंगरपुर',
  Ganganagar: 'श्रीगंगानगर', Hanumangarh: 'हनुमानगढ़', Jaipur: 'जयपुर', Jaisalmer: 'जैसलमेर', Jalore: 'जालौर', Jhalawar: 'झालावाड़',
  Jhunjhunu: 'झुंझुनूं', Jodhpur: 'जोधपुर', Karauli: 'करौली', Kota: 'कोटा', Nagaur: 'नागौर', Pali: 'पाली', Pratapgarh: 'प्रतापगढ़',
  Rajsamand: 'राजसमंद', 'S. Madhopur': 'सवाई माधोपुर', 'Sawai Madhopur': 'सवाई माधोपुर',
  // made in 2023
  Balotra: 'बालोतरा', Beawar: 'ब्यावर', 'Deedwana-Kuchaman': 'डीडवाना-कुचामन', Deeg: 'डीग', 'Khairthal-Tijara': 'खैरथल-तिजारा',
  'Kotputli-Behror': 'कोटपूतली-बहरोड़', Phalodi: 'फलोदी', Salumber: 'सलूंबर',
  Sikar: 'सीकर', Sirohi: 'सिरोही', Tonk: 'टोंक', Udaipur: 'उदयपुर',
  Adilabad: 'आदिलाबाद', Bhadradri: 'भद्राद्री', Hanumakonda: 'हनुमकोंडा', Jagtial: 'जगतियाल', Jangaon: 'जनगांव',
  'Jayashankar Bhupalpally': 'जयशंकर भूपालपल्ली', 'Jogulamba Gadwal': 'जोगुलांबा गदवाल', Kamareddy: 'कामारेड्डी', Karimnagar: 'करीमनगर',
  Khammam: 'खम्मम', 'Komaram Bheem': 'कोमरम भीम', Mahabubabad: 'महबूबाबाद', Mahabubnagar: 'महबूबनगर', Mancherial: 'मंचेरियल', Medak: 'मेदक',
  'Medchal-Malkajgiri': 'मेडचल-मलकाजगिरी', Nagarkurnool: 'नागरकुरनूल', Nalgonda: 'नलगोंडा', Nirmal: 'निर्मल', Nizamabad: 'निज़ामाबाद',
  Peddapalli: 'पेद्दापल्ली', 'Rajanna Sircilla': 'राजन्ना सिरसिला', Rangareddy: 'रंगारेड्डी', Sangareddy: 'संगारेड्डी', Siddipet: 'सिद्दिपेट',
  Suryapet: 'सूर्यापेट', Vikarabad: 'विकाराबाद', Wanaparthy: 'वनपर्ती', 'Warangal Rural': 'वारंगल ग्रामीण', 'Yadadri Bhongiri': 'यादाद्री भोंगीर',
};

export function districtName(name: string, lang: string): string {
  return lang === 'hi' ? DISTRICTS[name] || name : name;
}

const GROUPS: Record<string, string> = { General: 'सामान्य', UR: 'सामान्य', OBC: 'ओबीसी', BC: 'पिछड़ा वर्ग', SC: 'एससी', ST: 'एसटी' };

/** "ST (Woman)" / "ST(W)" -> "एसटी (महिला)"; "(G)" means open to all and is left out. */
export function categoryName(cat: string, lang: string): string {
  if (lang !== 'hi') return cat;
  const m = String(cat || '').match(/^([A-Za-z]+)\s*(?:\((Woman|W|G)\))?$/);
  if (!m || !GROUPS[m[1]]) return cat;
  return m[2] === 'Woman' || m[2] === 'W' ? `${GROUPS[m[1]]} (महिला)` : GROUPS[m[1]];
}
