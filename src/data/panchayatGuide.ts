// "How sarpanch elections work" (kept from the earlier panchayat page, shown as fold-outs).
export interface PanchayatGuide {
  title: string;
  parts: { title: string; points: string[] }[];
  notice: string;
  portals: { name: string; desc?: string; url?: string; href?: string }[];
}

export const PANCHAYAT_GUIDE: Record<'en' | 'hi', PanchayatGuide> = {
  en: {
    title: 'How Gram Panchayat & Sarpanch Elections Work in India',
    parts: [
      { title: 'Eligibility & Nomination Rules', points: [
      'Candidate must be an Indian citizen aged 21 years or above on the date of nomination scrutiny.',
      'Must be registered as an elector in the Gram Panchayat electoral roll of that village/ward.',
      'Must file the State Election Commission (SEC) nomination form with security deposit and statutory disclosures (criminal antecedents, assets/liabilities, and educational declaration where applicable).',
      'Disqualification norms (such as two-child cut-offs in Rajasthan or municipal/PRI debt defaults) depend strictly on the respective State Panchayati Raj Act.',
    ] },
      { title: 'Gram Sabha, Reservation Rotation & Non-Party Symbols', points: [
      'Under Article 243D of the Constitution, Sarpanch and Ward seats are reserved for SC, ST, and OBC/BC in proportion to population, with one-third to 50% reserved for Women (Rajasthan & Telangana follow 50% women reservation).',
      'Reserved seats rotate across Gram Panchayats before each 5-year election cycle via a formal lottery/draw published by the District Election Officer.',
      'Gram Panchayat Sarpanch polls are conducted on a non-party basis — candidates receive free SEC symbols (e.g. tractor, glass, kite) rather than national political party symbols.',
      'The Gram Sabha (every registered voter in the village) holds statutory power to approve village budgets, MGNREGA works, and social audits.',
    ] },
      { title: 'Ward Panch vs Sarpanch vs Pradhan / Zila Pramukh', points: [
      'Ward Panch (Village Ward): Represents a single ward within the Gram Panchayat; participates in panchayat resolutions and quorum voting.',
      'Sarpanch (Gram Panchayat Head): Directly elected by all voters of the Gram Panchayat; chairs Panchayat meetings and oversees local works, sanitation, drinking water, and Panchayat funds.',
      'Pradhan / Mandal Parishad President (Block Tier): Indirectly elected by Panchayat Samiti / Mandal Parishad members to coordinate block-level development across multiple Gram Panchayats.',
      'Zila Pramukh / ZP Chairperson (District Tier): Heads the Zila Parishad at the district level, aligning district plans and state grants.',
    ] },
    ],
    notice: 'Important Notice: Upcoming Municipal & Panchayat polls stay unconfirmed until formal SEC notification.',
    portals: [
      {
        name: 'SEC Rajasthan',
        url: 'https://sec.rajasthan.gov.in',
        desc: 'State Election Commission, Rajasthan',
      },
      {
        name: 'SEC Telangana',
        url: 'https://tsec.gov.in',
        desc: 'Telangana State Election Commission',
      },
      {
        name: 'eGramSwaraj (MoPR)',
        url: 'https://egramswaraj.gov.in',
        desc: 'Ministry of Panchayati Raj Work & Audit Portal',
      },
      {
        name: 'LGD India',
        url: 'https://lgdirectory.gov.in',
        desc: 'Local Government Directory Codes',
      },
    ],
  },
  hi: {
    title: 'भारत में ग्राम पंचायत और सरपंच चुनाव कैसे होते हैं?',
    parts: [
      { title: 'योग्यता और नामांकन नियम', points: [
      'नामांकन जांच की तिथि को प्रत्याशी की न्यूनतम आयु 21 वर्ष होनी आवश्यक है और वह भारत का नागरिक हो।',
      'प्रत्याशी का नाम संबंधित ग्राम पंचायत की मतदाता सूची (Voter List) में दर्ज होना अनिवार्य है।',
      'राज्य निर्वाचन आयोग (SEC) के निर्धारित नामांकन प्रपत्र, जमानत राशि तथा आपराधिक/संपत्ति घोषणा-पत्र जमा करने होते हैं।',
      'अयोग्यता नियम (जैसे कुछ राज्यों में दो-संतान नियम या पंचायत बकाया) संबंधित राज्य के पंचायती राज अधिनियम के अनुसार लागू होते हैं।',
    ] },
      { title: 'ग्राम सभा, आरक्षण चक्र और गैर-दलीय चुनाव चिन्ह', points: [
      'संविधान के अनुच्छेद 243D के तहत जनसंख्या के अनुपात में SC, ST और OBC/BC आरक्षण तय होता है, तथा महिलाओं के लिए एक-तिहाई से 50% (राजस्थान व तेलंगाना में 50%) सीटें आरक्षित होती हैं।',
      'हर 5 वर्षीय चुनाव से पहले जिला निर्वाचन अधिकारी द्वारा लॉटरी/रोटेशन के माध्यम से ग्राम पंचायतों की आरक्षण श्रेणी तय की जाती है।',
      'अधिकांश राज्यों में सरपंच व वार्ड पंच चुनाव दलीय चिन्हों के बजाय SEC द्वारा आवंटित मुक्त (गैर-दलीय) चुनाव चिन्हों पर लड़े जाते हैं।',
      'गाँव के सभी पंजीकृत मतदाताओं से बनी ग्राम सभा को विकास कार्यों, मनरेगा और सामाजिक अंकेक्षण (Social Audit) की मंजूरी का अधिकार होता है।',
    ] },
      { title: 'वार्ड पंच बनाम सरपंच बनाम प्रधान और जिला प्रमुख', points: [
      'वार्ड पंच (वार्ड स्तर): ग्राम पंचायत के एक वार्ड का प्रतिनिधित्व करता है और पंचायत बैठकों व प्रस्तावों में मतदान करता है।',
      'सरपंच (ग्राम पंचायत प्रमुख): पूरी ग्राम पंचायत के मतदाताओं द्वारा सीधे चुना जाता है; पंचायत बैठकों की अध्यक्षता तथा स्थानीय निर्माण, पेयजल व स्वच्छता कार्यों की देखरेख करता है।',
      'प्रधान / मंडल परिषद अध्यक्ष (ब्लॉक स्तर): पंचायत समिति / मंडल परिषद के निर्वाचित सदस्यों द्वारा चुना जाता है और ब्लॉक स्तर की योजनाओं का समन्वय करता है।',
      'जिला प्रमुख (जिला स्तर): जिला परिषद का नेतृत्व करता है और जिले की पंचायत योजनाओं व राज्य निधियों का समन्वय करता है।',
    ] },
    ],
    notice: 'महत्वपूर्ण सूचना: आगामी नगर निकाय एवं पंचायत चुनाव की तिथियाँ संबंधित राज्य निर्वाचन आयोग (SEC) की औपचारिक अधिसूचना जारी होने तक अपुष्ट (Unconfirmed) रहती हैं।',
    portals: [
      {
        name: 'SEC राजस्थान',
        url: 'https://sec.rajasthan.gov.in',
        desc: 'राज्य निर्वाचन आयोग, राजस्थान',
      },
      {
        name: 'SEC तेलंगाना',
        url: 'https://tsec.gov.in',
        desc: 'तेलंगाना राज्य निर्वाचन आयोग',
      },
      {
        name: 'ई-ग्रामस्वराज (MoPR)',
        url: 'https://egramswaraj.gov.in',
        desc: 'पंचायती राज मंत्रालय कार्य व ऑडिट पोर्टल',
      },
      {
        name: 'LGD भारत',
        url: 'https://lgdirectory.gov.in',
        desc: 'लोकल गवर्नमेंट डायरेक्टरी कोड',
      },
    ],
  },
};
