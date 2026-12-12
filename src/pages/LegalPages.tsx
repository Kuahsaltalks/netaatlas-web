// About, Contact, Disclaimer, Privacy, Terms and Corrections pages. Written for Chunav Plus from what the site actually does.
// Owner details come from src/data/siteOwner.ts (placeholders until registration is done).
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CmCredits } from '../components/CmCredits';
import { aboutDocs } from '../data/aboutDocs';
import { usePageTitle } from '../components/InnerParts';
import { COUNTING } from '../lib/analytics';
import { pageTitle } from '../lib/titles';
import { SITE_OWNER as O } from '../data/siteOwner';

type Block = { h: string; p?: string[]; list?: string[]; qa?: [string, string][] };
interface LegalDoc {
  title: string;
  brief: string[];
  blocks: Block[];
}
type Kind = 'about' | 'contact' | 'disclaimer' | 'privacy' | 'terms' | 'corrections';

const mail = O.email;

const DOCS: Record<Kind, { en: LegalDoc; hi: LegalDoc }> = {
  ...aboutDocs(mail),

  /* ---------------- Disclaimer ---------------- */
  disclaimer: {
    en: {
      title: 'Disclaimer',
      brief: [
        'Chunav Plus is a private, independent website. It is not run by any election commission, government or party.',
        'Every result is copied from a public government record and links to it. For anything official, use that original record.',
      ],
      blocks: [
        {
          h: 'Who we are not',
          p: [
            'We are not the Election Commission of India, a State Election Commission, Parliament, a state legislature or any government office, and none of them has approved or sponsored this website. We have no link with any political party, candidate or campaign.',
          ],
        },
        {
          h: 'Where the numbers come from',
          p: ['Lok Sabha and Vidhan Sabha results come from the official records of the Election Commission of India (eci.gov.in). Every page names the source of what it shows.'],
        },
        {
          h: 'Mistakes can still happen',
          p: [
            'We check results before showing them — for example, a result is shown only when the candidates’ votes add up to the total. Errors can still creep in while reading PDFs, matching names across lists, or because the source itself was wrong.',
            'Do not rely on this website for nominations, objections, election petitions, court matters or any legal or official work. Get the certified record from the commission or office concerned.',
          ],
        },
        {
          h: 'Court cases',
          p: [
            'Case details are what the candidate declared in their own affidavit at the time of the election. A pending case is an allegation, not proof of guilt. Pending and convicted cases are always shown separately and never added together.',
          ],
        },
        {
          h: 'Names, spellings and party symbols',
          p: [
            'Names are shown as printed in the source, which is often English only, so Hindi spellings may differ from official ones. Party symbols are reserved by the Election Commission of India and appear only to help readers tell parties apart; the icons are our own drawings, not party logos. Words such as “close fight” are worked out from the margin alone.',
          ],
        },
        {
          h: 'Links and loss',
          p: [
            'Links to government and other websites are given for convenience; we do not control their content. The information here is given “as is”, and Chunav Plus and the people behind it are not responsible for any loss caused by using it.',
          ],
        },
      ],
    },
    hi: {
      title: 'अस्वीकरण (डिस्क्लेमर)',
      brief: [
        'चुनाव प्लस एक निजी, स्वतंत्र वेबसाइट है। इसे कोई चुनाव आयोग, सरकार या राजनीतिक दल नहीं चलाता।',
        'हर नतीजा किसी सरकारी रिकॉर्ड से लिया गया है और उसका लिंक दिया गया है। किसी भी सरकारी काम के लिए मूल रिकॉर्ड ही मान्य है।',
      ],
      blocks: [
        {
          h: 'हम क्या नहीं हैं',
          p: [
            'हम भारत निर्वाचन आयोग, राज्य चुनाव आयोग, संसद, विधानसभा या कोई सरकारी कार्यालय नहीं हैं, और इनमें से किसी ने इस वेबसाइट को मंज़ूरी या प्रायोजन नहीं दिया है। किसी राजनीतिक दल, उम्मीदवार या अभियान से हमारा कोई संबंध नहीं है।',
          ],
        },
        {
          h: 'आंकड़े कहाँ से आते हैं',
          p: ['लोकसभा और विधानसभा के नतीजे भारत निर्वाचन आयोग (eci.gov.in) के आधिकारिक रिकॉर्ड से हैं। हर पेज पर लिखा है कि वहाँ की जानकारी कहाँ से है।'],
        },
        {
          h: 'गलती फिर भी हो सकती है',
          p: [
            'हम नतीजे दिखाने से पहले जाँचते हैं — जैसे, नतीजा तभी दिखता है जब सभी उम्मीदवारों के वोटों का जोड़ कुल वोटों के बराबर हो। फिर भी PDF पढ़ते समय, नाम मिलाते समय या स्रोत की अपनी गलती से त्रुटि हो सकती है।',
            'नामांकन, आपत्ति, चुनाव याचिका, अदालती या किसी भी कानूनी काम के लिए इस वेबसाइट पर भरोसा न करें। संबंधित आयोग या कार्यालय से प्रमाणित रिकॉर्ड लें।',
          ],
        },
        {
          h: 'अदालती मामले',
          p: [
            'केस की जानकारी वही है जो उम्मीदवार ने चुनाव के समय अपने शपथपत्र में बताई। लंबित मामला केवल आरोप है, दोष सिद्ध होना नहीं। लंबित और दोषसिद्ध मामले हमेशा अलग दिखाए जाते हैं, कभी जोड़े नहीं जाते।',
          ],
        },
        {
          h: 'नाम, वर्तनी और दल चिह्न',
          p: [
            'नाम स्रोत में जैसे छपे हैं वैसे ही दिखाए जाते हैं, इसलिए हिंदी वर्तनी सरकारी वर्तनी से अलग हो सकती है। दल चिह्न भारत निर्वाचन आयोग द्वारा आरक्षित हैं और केवल दलों की पहचान के लिए दिखाए गए हैं; आइकन हमारे अपने बनाए हैं, दलों के लोगो नहीं।',
          ],
        },
        {
          h: 'लिंक और नुकसान',
          p: [
            'सरकारी और अन्य वेबसाइटों के लिंक सुविधा के लिए हैं; उनकी सामग्री पर हमारा नियंत्रण नहीं है। यहाँ की जानकारी “जैसी है वैसी” दी गई है, और इसके उपयोग से हुए किसी नुकसान के लिए चुनाव प्लस ज़िम्मेदार नहीं है।',
          ],
        },
      ],
    },
  },

  /* ---------------- Privacy ---------------- */
  privacy: {
    en: {
      title: 'Privacy Policy',
      brief: [
        'You can use every page without an account, a login or giving us any personal details.',
        'A few small settings (your language, recently opened pages) are saved only on your own phone or computer.',
      ],
      blocks: [
        {
          h: 'Your questions, answered',
          qa: [
            ['Do I need to sign up?', 'No. There are no accounts on Chunav Plus.'],
            [
              'What is saved on my device?',
              'Your language choice (English or Hindi) and a short list of pages you opened recently, so you can go back to them. These stay in your browser’s storage, are never sent to us, and are removed when you clear your browser data.',
            ],
            [
              'What happens to what I type in search?',
              'Search runs inside your browser on our public data files. The words you type are not sent to us or stored.',
            ],
            [
              'Does the server see anything?',
              'Like every website, our hosting company keeps standard technical logs (IP address, browser, time, page asked for) for a limited time, for security and to fix problems. We do not use them to identify visitors.',
            ],
            [
              'Do you use cookies, analytics or ads?',
              COUNTING
                ? 'We count visits with Google Analytics, to see which pages help people. It uses cookies and records the page, the rough place (city), the kind of device and the site you came from. Its advertising features are switched off, and we never send it your name or what you type. To opt out, block cookies for this site or use Google’s opt-out add-on (tools.google.com/dlpage/gaoptout). There are no ads.'
                : 'Not at present. If we add a measurement tool (for example Google Analytics) or advertising (for example Google AdSense), this page will be updated first and will explain what those services collect and how to opt out.',
            ],
            [
              'What happens when I tap “Share on WhatsApp”?',
              'It opens WhatsApp on your device with a ready message. What you send goes from your phone to WhatsApp; it never passes through us.',
            ],
          ],
        },
        {
          h: 'Information about leaders',
          p: [
            'Pages about MPs, MLAs and sarpanches show only what election commissions and government offices have already published: name, party, seat, votes, and details from the candidate’s own affidavit. We do not publish phone numbers, home addresses, family details or other private contact information.',
            'If information about you is wrong, write to us with the official document and we will check and correct it.',
          ],
        },
        {
          h: 'Your rights',
          p: [
            'Under the Digital Personal Data Protection Act, 2023 you can ask what personal data we hold about you, and ask us to correct or delete it. Write to ' + mail + '.',
          ],
        },
        {
          h: 'Changes',
          p: ['If this policy changes, the new version will appear on this page with a new date.'],
        },
      ],
    },
    hi: {
      title: 'गोपनीयता नीति',
      brief: [
        'हर पेज बिना खाता, लॉगिन या कोई निजी जानकारी दिए इस्तेमाल किया जा सकता है।',
        'कुछ छोटी सेटिंग्स (आपकी भाषा, हाल में खोले गए पेज) केवल आपके अपने फ़ोन या कंप्यूटर पर सेव होती हैं।',
      ],
      blocks: [
        {
          h: 'आपके सवाल, हमारे जवाब',
          qa: [
            ['क्या साइन अप करना होगा?', 'नहीं। चुनाव प्लस पर कोई खाता नहीं बनता।'],
            [
              'मेरे डिवाइस पर क्या सेव होता है?',
              'आपकी भाषा (हिंदी या अंग्रेज़ी) और हाल में खोले गए कुछ पेजों की सूची, ताकि आप उन पर लौट सकें। ये आपके ब्राउज़र में ही रहते हैं, हमें कभी नहीं भेजे जाते, और ब्राउज़र डेटा साफ़ करने पर हट जाते हैं।',
            ],
            ['खोज में लिखे शब्दों का क्या होता है?', 'खोज आपके ब्राउज़र में ही हमारी सार्वजनिक डेटा फ़ाइलों पर चलती है। आपके लिखे शब्द हमें नहीं भेजे जाते और सेव नहीं होते।'],
            [
              'क्या सर्वर कुछ देखता है?',
              'हर वेबसाइट की तरह हमारी होस्टिंग कंपनी सुरक्षा और तकनीकी कारणों से कुछ समय के लिए सामान्य लॉग (IP पता, ब्राउज़र, समय, खोला गया पेज) रखती है। हम इनसे किसी की पहचान नहीं करते।',
            ],
            [
              'क्या कुकी, एनालिटिक्स या विज्ञापन हैं?',
              COUNTING
                ? 'हम Google Analytics से देखते हैं कि कितने लोग आए और कौन-से पेज काम आए। यह कुकी का इस्तेमाल करता है और खोला गया पेज, मोटे तौर पर जगह (शहर), फ़ोन या कंप्यूटर का प्रकार और आप किस साइट से आए, यह दर्ज करता है। इसकी विज्ञापन वाली सुविधाएँ बंद हैं, और आपका नाम या आपके लिखे शब्द हम इसे कभी नहीं भेजते। इससे बचने के लिए इस साइट की कुकी रोक दें या Google का ऑप्ट-आउट ऐड-ऑन लगाएँ (tools.google.com/dlpage/gaoptout)। कोई विज्ञापन नहीं है।'
                : 'अभी नहीं। अगर हम कोई मापने का टूल (जैसे Google Analytics) या विज्ञापन (जैसे Google AdSense) जोड़ते हैं, तो पहले यह पेज बदला जाएगा और बताया जाएगा कि वे क्या जानकारी लेते हैं और उससे कैसे बचें।',
            ],
            ['“WhatsApp पर शेयर करें” दबाने पर क्या होता है?', 'आपके फ़ोन में WhatsApp तैयार संदेश के साथ खुलता है। संदेश आपके फ़ोन से WhatsApp को जाता है; हमारे पास से नहीं गुज़रता।'],
          ],
        },
        {
          h: 'नेताओं से जुड़ी जानकारी',
          p: [
            'सांसद, विधायक और सरपंच के पेजों पर केवल वही जानकारी है जो चुनाव आयोग और सरकारी कार्यालय पहले ही प्रकाशित कर चुके हैं: नाम, दल, सीट, वोट और उम्मीदवार के अपने शपथपत्र की जानकारी। हम फ़ोन नंबर, घर का पता, परिवार की जानकारी या अन्य निजी संपर्क जानकारी नहीं दिखाते।',
            'अगर आपके बारे में कोई जानकारी गलत है, तो सरकारी दस्तावेज़ के साथ हमें लिखें; हम जाँचकर सुधार करेंगे।',
          ],
        },
        {
          h: 'आपके अधिकार',
          p: ['डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के तहत आप पूछ सकते हैं कि हमारे पास आपका कौन-सा व्यक्तिगत डेटा है, और उसे सुधारने या हटाने को कह सकते हैं। लिखें: ' + mail + '।'],
        },
        { h: 'बदलाव', p: ['नीति बदलने पर नया संस्करण नई तारीख के साथ इसी पेज पर दिखेगा।'] },
      ],
    },
  },

  /* ---------------- Terms ---------------- */
  terms: {
    en: {
      title: 'Terms of Use',
      brief: [
        'Reading Chunav Plus is free. By using the site you agree to these simple rules.',
        'Questions or complaints go to our Grievance Officer (details at the bottom of this page).',
      ],
      blocks: [
        {
          h: 'Using the information',
          p: [
            'You may read, share and quote what you find here. When you reuse figures, please say they came from Chunav Plus and link to the page, so others can see the original source too.',
            'Please do not copy the whole website or large parts of it automatically, overload it with automated requests, or present our pages as an official government publication.',
          ],
        },
        {
          h: 'No official status',
          p: [
            'Chunav Plus is not an official website of any commission or government. For any official purpose, use the original document from the office concerned. Our Disclaimer explains this in more detail.',
          ],
        },
        {
          h: 'If something is wrong',
          p: [
            'Tell us, with the official source, and we will check and fix it. Our liability for any loss from using the information is limited as set out in the Disclaimer.',
          ],
        },
        {
          h: 'Who runs this website',
          list: [`Operator: ${O.operatorName}`, `GSTIN: ${O.gstin}`, `Address: ${O.address}`],
        },
        {
          h: 'Law and disputes',
          p: [`These terms follow the laws of India. Any dispute will be heard by the courts of ${O.city}.`],
        },
        {
          h: 'Grievance Officer',
          list: [
            `Name: ${O.grievanceOfficer}`,
            `Email: ${O.email}`,
            `Phone: ${O.grievancePhone}`,
            'We acknowledge a complaint within 24 hours and aim to resolve it within 15 days.',
          ],
        },
      ],
    },
    hi: {
      title: 'उपयोग की शर्तें',
      brief: [
        'चुनाव प्लस पढ़ना मुफ़्त है। साइट का उपयोग करके आप इन सरल नियमों से सहमत होते हैं।',
        'सवाल या शिकायत हमारे शिकायत अधिकारी को भेजें (विवरण इस पेज के नीचे है)।',
      ],
      blocks: [
        {
          h: 'जानकारी का उपयोग',
          p: [
            'आप यहाँ की जानकारी पढ़, शेयर और उद्धृत कर सकते हैं। आंकड़े दोबारा इस्तेमाल करें तो बताएँ कि वे चुनाव प्लस से लिए गए हैं और पेज का लिंक दें, ताकि दूसरे भी मूल स्रोत देख सकें।',
            'कृपया पूरी वेबसाइट या उसके बड़े हिस्से को स्वचालित रूप से कॉपी न करें, बहुत ज़्यादा स्वचालित अनुरोधों से साइट पर बोझ न डालें, और हमारे पेजों को सरकारी प्रकाशन बताकर न दिखाएँ।',
          ],
        },
        {
          h: 'सरकारी दर्जा नहीं',
          p: ['चुनाव प्लस किसी आयोग या सरकार की आधिकारिक वेबसाइट नहीं है। किसी भी सरकारी काम के लिए संबंधित कार्यालय का मूल दस्तावेज़ ही इस्तेमाल करें। विस्तार अस्वीकरण पेज पर है।'],
        },
        {
          h: 'अगर कुछ गलत हो',
          p: ['सरकारी स्रोत के साथ हमें बताएँ; हम जाँचकर सुधार करेंगे। जानकारी के उपयोग से हुए नुकसान पर हमारी ज़िम्मेदारी अस्वीकरण में बताई गई सीमा तक है।'],
        },
        {
          h: 'यह वेबसाइट कौन चलाता है',
          list: [`संचालक: ${O.operatorName}`, `GSTIN: ${O.gstin}`, `पता: ${O.address}`],
        },
        { h: 'कानून और विवाद', p: [`ये शर्तें भारत के कानूनों के अधीन हैं। कोई भी विवाद ${O.cityHi} की अदालतों में सुना जाएगा।`] },
        {
          h: 'शिकायत अधिकारी',
          list: [
            `नाम: ${O.grievanceOfficer}`,
            `ईमेल: ${O.email}`,
            `फ़ोन: ${O.grievancePhone}`,
            'शिकायत मिलने के 24 घंटे में पावती और 15 दिन में समाधान का प्रयास।',
          ],
        },
      ],
    },
  },

  /* ---------------- Corrections ---------------- */
  corrections: {
    en: {
      title: 'Corrections log',
      brief: [
        'When we find a real mistake, we fix the page and record it here with the date. Small spelling fixes are not listed.',
        'Spotted something wrong? Send the page link and the official document to ' + mail + '.',
      ],
      blocks: [
        {
          h: '12 December 2026 — party totals on the MLA lists',
          p: [
            'From the evening of 11 December, the MLA list pages counted every MLA under the party they won for, even after the House had accepted their move to another party. So the Goa list said BJP 18 and “No party has a majority”, and the Manipur list said BJP 30, while the state pages rightly said BJP 26 and BJP 35, both with a majority. The MLA lists now count the way the state pages do, in every state. Each MLA still shows the party they won for, and the party of today.',
          ],
        },
        {
          h: '11 December 2026 — vacant seats shown with a sitting MLA',
          p: [
            '32 assembly seats have no MLA today: the MLA died, resigned or was disqualified, and no by-election has been held. They are 8 in Uttar Pradesh, 6 in Tamil Nadu, 5 in Punjab, 3 in Manipur, 2 in Goa and 1 each in eight other states. We still showed the last winner as “Sitting MLA”. These pages now say that the seat is vacant, since when and why, and the party totals leave these seats out.',
            'For the five states that vote in early 2027 we now also show when an MLA has changed party since winning, for example the eight Congress MLAs of Goa who joined the BJP in September 2022.',
          ],
        },
        {
          h: '11 December 2026 — by-elections of Assam on the wrong seats',
          p: [
            'Assam got a new seat map in 2023, and the old seat numbers now belong to other places. We matched results by seat number, so six by-elections of the old map were listed under “Other results for this seat” on the pages of other seats: Dholai on Mankachar, Sidli on Rangia, Bongaigaon on Kamalpur, Bihali on Dhakuakhana, Samaguri on Dibrugarh (all 2024) and Majuli on Teok (2022). The votes themselves were right. We now match results by the name of the seat, and these six by-elections have their own pages.',
          ],
        },
        {
          h: '10 December 2026 — court cases shown for the wrong MP',
          p: [
            'Three MPs who won by-elections (Priyanka Gandhi Vadra in Wayanad, Chavan Ravindra Vasantrao in Nanded and Devasish Sharma in Nagaon) were shown with the age and declared court cases of the MP who held the seat before them. On the Wayanad MP’s page this meant 18 cases and a conviction that belong to the earlier MP’s affidavit, not to Priyanka Gandhi Vadra. We have removed them. Until we have these three MPs’ own affidavits, their pages say that the information is not in our data.',
          ],
        },
        {
          h: '10 December 2026 — votes in 41 assembly seats',
          p: [
            'For 11 states our 2022 and 2023 assembly figures came from early lists, some made before the count was final. We compared them with the Election Commission’s final Statistical Reports. The winner was right everywhere, but vote counts were wrong in 41 seats, 8 of them by more than 1,000 votes. The largest: Dhuri (Punjab) showed a winning margin of 29,707 and the final figure is 58,206; Devadurga (Karnataka) showed 13,234 and the final figure is 34,256. All 41 now show the final numbers.',
            'The same reports filled what was missing in these states: voters on the list and turnout, the sex of each candidate, the full candidate lists of Gujarat and Himachal Pradesh, and the result of Sohiong (Meghalaya).',
          ],
        },
        {
          h: '10 December 2026 — reserved seats shown as open',
          p: [
            '353 seats reserved for SC or ST candidates were marked “Open seat”. Most were assembly seats in Uttar Pradesh, Nagaland, Meghalaya, Karnataka, Punjab, Tripura, Manipur and Uttarakhand, and three were Lok Sabha seats in Assam (Silchar, Diphu and Kokrajhar). The labels now follow the Election Commission’s reports.',
          ],
        },
        {
          h: '9 December 2026 — Wayanad: who is the sitting MP',
          p: [
            'The Wayanad (Kerala) seat page showed only the 2024 general-election winner. That winner later gave up the seat, and the by-election winner is now the sitting MP. Seat pages now show a notice naming the sitting MP whenever a by-election has changed who holds a Lok Sabha seat, with links to the MP’s profile and the by-election result.',
          ],
        },
        {
          h: '9 December 2026 — party codes, colours and candidate numbering',
          p: [
            'Some candidates showed party codes nobody could read (YGATLSIP, APNDLK); they now show the full party name. One party appeared under two names (SS(UBT) and its long name) and is now merged. Several states had two winning parties in look-alike colours; every party now has its own colour. On the Varanasi page candidates were numbered 1, 2, 3, 5 … with NOTA also numbered; candidates are now numbered 1 to 7 by votes, with NOTA last and unnumbered.',
          ],
        },
        {
          h: '9 December 2026 — village counts',
          p: [
            'The site showed a village count (“6,77,777”) typed in by hand instead of taken from the data. It has been removed. Counts now appear only where they come straight from the data files.',
          ],
        },
        {
          h: '9 December 2026 — old web address in share links',
          p: ['Share and copy-link buttons pointed to an old test address. They now point to chunavplus.com.'],
        },
        {
          h: 'How we handle a report',
          list: [
            'We reply within 24 hours to say we have your report.',
            'We check it against the official record.',
            'If it is a real error, we fix the page — usually within 15 days — and list larger fixes here.',
          ],
        },
      ],
    },
    hi: {
      title: 'सुधार का रिकॉर्ड',
      brief: [
        'जब हमें कोई असली गलती मिलती है, तो हम पेज ठीक करते हैं और तारीख के साथ यहाँ दर्ज करते हैं। छोटे वर्तनी सुधार यहाँ नहीं लिखे जाते।',
        'कुछ गलत दिखा? पेज का लिंक और सरकारी दस्तावेज़ ' + mail + ' पर भेजें।',
      ],
      blocks: [
        {
          h: '12 दिसंबर 2026 — विधायकों की लिस्ट में पार्टियों की गिनती',
          p: [
            '11 दिसंबर की शाम से विधायकों की लिस्ट वाले पेज हर विधायक को उसी पार्टी में गिन रहे थे जिससे वे जीते थे, तब भी जब सदन उनका दूसरी पार्टी में जाना मान चुका था। इसलिए गोवा की लिस्ट में भाजपा 18 और “किसी एक पार्टी के पास अकेले बहुमत नहीं” लिखा था, और मणिपुर की लिस्ट में भाजपा 30, जबकि राज्य के पेज पर सही आंकड़े थे: भाजपा 26 और भाजपा 35, दोनों के पास बहुमत। अब हर राज्य की विधायक लिस्ट वैसे ही गिनती है जैसे राज्य का पेज। हर विधायक के साथ अब भी वह पार्टी दिखती है जिससे वे जीते, और आज की पार्टी भी।',
          ],
        },
        {
          h: '11 दिसंबर 2026 — खाली सीटों पर मौजूदा विधायक दिख रहे थे',
          p: [
            'आज 32 विधानसभा सीटों पर कोई विधायक नहीं है: विधायक का निधन हुआ, उन्होंने इस्तीफ़ा दिया या उनकी सदस्यता रद्द हुई, और उपचुनाव नहीं हुआ। इनमें 8 उत्तर प्रदेश, 6 तमिलनाडु, 5 पंजाब, 3 मणिपुर, 2 गोवा और 1-1 सीट आठ दूसरे राज्यों में हैं। हम पिछले विजेता को ही “मौजूदा विधायक” दिखा रहे थे। अब इन पेजों पर लिखा है कि सीट खाली है, कब से और क्यों, और पार्टियों की गिनती में ये सीटें नहीं हैं।',
            'जिन पाँच राज्यों में 2027 की शुरुआत में चुनाव हैं, वहाँ अब यह भी दिखता है कि जीतने के बाद किस विधायक ने पार्टी बदली, जैसे गोवा के आठ कांग्रेस विधायक जो सितंबर 2022 में भाजपा में गए।',
          ],
        },
        {
          h: '11 दिसंबर 2026 — असम के उपचुनाव गलत सीटों पर',
          p: [
            'असम में 2023 में सीटों का नया नक्शा बना और पुराने सीट नंबर अब दूसरी जगहों के हैं। हम नतीजों को सीट नंबर से जोड़ते थे, इसलिए पुराने नक्शे के छह उपचुनाव दूसरी सीटों के पेज पर “इस सीट के दूसरे नतीजे” में दिख रहे थे: ढोलाई का मानकाचर पर, सिडली का रंगिया पर, बोंगाईगांव का कमालपुर पर, बिहाली का ढकुआखाना पर, सामागुड़ी का डिब्रुगढ़ पर (सभी 2024) और माजुली का तेओक पर (2022)। वोटों के आंकड़े सही थे। अब हम नतीजों को सीट के नाम से जोड़ते हैं, और इन छह उपचुनावों के अपने पेज हैं।',
          ],
        },
        {
          h: '10 दिसंबर 2026 — कोर्ट केस गलत सांसद के नाम पर',
          p: [
            'उपचुनाव जीतने वाले तीन सांसदों (वायनाड से प्रियंका गांधी वाड्रा, नांदेड़ से चव्हाण रवींद्र वसंतराव और नगांव से देवाशीष शर्मा) के पेज पर उनसे पहले के सांसद की उम्र और बताए गए कोर्ट केस दिख रहे थे। वायनाड की सांसद के पेज पर 18 केस और एक सज़ा दिख रही थी, जो पिछले सांसद के हलफ़नामे से थे, प्रियंका गांधी वाड्रा के नहीं। हमने इन्हें हटा दिया है। जब तक इन तीनों के अपने हलफ़नामे हमारे पास नहीं आते, उनके पेज पर लिखा रहेगा कि यह जानकारी हमारे डेटा में नहीं है।',
          ],
        },
        {
          h: '10 दिसंबर 2026 — 41 विधानसभा सीटों के वोट',
          p: [
            '11 राज्यों के 2022 और 2023 के हमारे विधानसभा आंकड़े शुरुआती सूचियों से आए थे, जिनमें से कुछ गिनती पूरी होने से पहले बनी थीं। हमने उन्हें चुनाव आयोग की अंतिम सांख्यिकी रिपोर्ट से मिलाया। विजेता हर जगह सही था, पर 41 सीटों में वोटों की गिनती गलत थी, 8 सीटों में 1,000 से ज़्यादा वोट का फ़र्क था। सबसे बड़ी गलतियाँ: धूरी (पंजाब) में जीत का अंतर 29,707 दिखता था, अंतिम आंकड़ा 58,206 है; देवदुर्ग (कर्नाटक) में 13,234 दिखता था, अंतिम आंकड़ा 34,256 है। अब सभी 41 सीटों पर अंतिम आंकड़े हैं।',
            'इन्हीं रिपोर्टों से इन राज्यों की छूटी हुई जानकारी भी भरी गई: कुल मतदाता और मतदान प्रतिशत, उम्मीदवार महिला हैं या पुरुष, गुजरात और हिमाचल प्रदेश के सभी उम्मीदवारों की सूची, और सोहियोंग (मेघालय) का नतीजा।',
          ],
        },
        {
          h: '10 दिसंबर 2026 — आरक्षित सीटें सामान्य दिख रही थीं',
          p: [
            'अनुसूचित जाति या जनजाति के लिए आरक्षित 353 सीटों पर “सामान्य सीट” लिखा था। ज़्यादातर उत्तर प्रदेश, नागालैंड, मेघालय, कर्नाटक, पंजाब, त्रिपुरा, मणिपुर और उत्तराखंड की विधानसभा सीटें थीं, और तीन असम की लोकसभा सीटें (सिल्चर, दीफू और कोकराझार)। अब लेबल चुनाव आयोग की रिपोर्ट के अनुसार हैं।',
          ],
        },
        {
          h: '9 दिसंबर 2026 — वायनाड: मौजूदा सांसद कौन',
          p: [
            'वायनाड (केरल) सीट के पेज पर केवल 2024 आम चुनाव का विजेता दिखता था। उन्होंने बाद में सीट छोड़ दी और उपचुनाव के विजेता अब सांसद हैं। अब जब भी उपचुनाव से किसी लोकसभा सीट का सांसद बदला हो, सीट पेज पर मौजूदा सांसद का नाम, उनकी प्रोफ़ाइल और उपचुनाव नतीजे का लिंक दिखता है।',
          ],
        },
        {
          h: '9 दिसंबर 2026 — दलों के कोड, रंग और उम्मीदवारों का क्रम',
          p: [
            'कुछ उम्मीदवारों के आगे ऐसे दल कोड थे जो समझ नहीं आते थे (YGATLSIP, APNDLK); अब पूरा दल नाम दिखता है। एक दल दो नामों से दिखता था (SS(UBT) और उसका लंबा नाम); अब एक कर दिया गया है। कई राज्यों में दो जीतने वाले दलों के रंग एक जैसे थे; अब हर दल का अपना रंग है। वाराणसी पेज पर उम्मीदवारों का क्रम 1, 2, 3, 5 … था और NOTA को भी नंबर दिया गया था; अब उम्मीदवार वोटों के हिसाब से 1 से 7 तक हैं और NOTA बिना नंबर के आख़िर में है।',
          ],
        },
        {
          h: '9 दिसंबर 2026 — गाँवों की संख्या',
          p: ['साइट पर गाँवों की संख्या (“6,77,777”) डेटा के बजाय हाथ से लिखी गई थी। इसे हटा दिया गया है। अब संख्याएँ वहीं दिखती हैं जहाँ वे सीधे डेटा फ़ाइलों से आती हैं।'],
        },
        { h: '9 दिसंबर 2026 — शेयर लिंक में पुराना पता', p: ['शेयर और लिंक-कॉपी बटन एक पुराने टेस्ट पते पर जाते थे। अब वे chunavplus.com पर जाते हैं।'] },
        {
          h: 'शिकायत पर हम क्या करते हैं',
          list: [
            '24 घंटे में जवाब देते हैं कि आपकी शिकायत मिल गई है।',
            'सरकारी रिकॉर्ड से मिलान करते हैं।',
            'असली गलती हो तो पेज ठीक करते हैं — आमतौर पर 15 दिन में — और बड़े सुधार यहाँ दर्ज करते हैं।',
          ],
        },
      ],
    },
  },
};

const RELATED: { kind: Kind | 'methodology'; to: string; en: string; hi: string }[] = [
  { kind: 'about', to: '/about', en: 'About us', hi: 'हमारे बारे में' },
  { kind: 'contact', to: '/contact', en: 'Contact', hi: 'संपर्क' },
  { kind: 'methodology', to: '/methodology', en: 'Sources & method', hi: 'स्रोत और तरीका' },
  { kind: 'corrections', to: '/corrections', en: 'Corrections log', hi: 'सुधार का रिकॉर्ड' },
  { kind: 'disclaimer', to: '/disclaimer', en: 'Disclaimer', hi: 'अस्वीकरण' },
  { kind: 'privacy', to: '/privacy', en: 'Privacy Policy', hi: 'गोपनीयता नीति' },
  { kind: 'terms', to: '/terms', en: 'Terms of Use', hi: 'उपयोग की शर्तें' },
];

const LegalPage: React.FC<{ kind: Kind }> = ({ kind }) => {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const doc = DOCS[kind][hi ? 'hi' : 'en'];
  usePageTitle(pageTitle(kind, hi ? 'hi' : 'en'));
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-16 space-y-8 text-[#13233A]">
      <header className="space-y-4">
        <nav aria-label={hi ? 'आप यहाँ हैं' : 'You are here'} className="text-sm text-[#526176]">
          <Link to="/" className="inline-flex items-center min-h-[44px] hover:text-[#C8501F] hover:underline">
            {hi ? 'होम' : 'Home'}
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="font-semibold text-[#13233A]">{doc.title}</span>
        </nav>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight">{doc.title}</h1>
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-2">
          <div className="text-sm font-bold uppercase tracking-wider text-[#C8501F]">{hi ? 'संक्षेप में' : 'In brief'}</div>
          {doc.brief.map((b) => (
            <p key={b} className="text-base leading-relaxed">
              {b}
            </p>
          ))}
        </div>
      </header>

      {doc.blocks.map((b) => (
        <section key={b.h} className="space-y-3">
          <h2 className="text-xl font-bold">{b.h}</h2>
          {b.p?.map((t) => (
            <p key={t} className="text-base leading-relaxed text-[#2A3B52]">
              {t}
            </p>
          ))}
          {b.list && (
            <ul className="list-disc pl-5 space-y-1.5 text-base leading-relaxed text-[#2A3B52]">
              {b.list.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {b.qa && (
            <dl className="space-y-4">
              {b.qa.map(([q, a]) => (
                <div key={q} className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-4">
                  <dt className="font-bold text-base">{q}</dt>
                  <dd className="mt-1 text-base leading-relaxed text-[#2A3B52]">{a}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}

      {/* The licences of the Chief Ministers' photos ask for the credit; it has its place here, closed, and nowhere else on the site */}
      {kind === 'disclaimer' && (
        <details id="photo-credits" className="text-sm text-[#526176]">
          <summary className="min-h-[44px] flex items-center cursor-pointer font-semibold">{hi ? 'फ़ोटो का श्रेय' : 'Photo credits'}</summary>
          <CmCredits lang={hi ? 'hi' : 'en'} className="space-y-3 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1.5 [&_a]:underline" />
        </details>
      )}

      <footer className="pt-6 border-t border-[#E5DFD3] space-y-3">
        <p className="text-sm text-[#526176]">
          {hi ? 'अंतिम बदलाव' : 'Last updated'}: {hi ? O.lastUpdatedHi : O.lastUpdated}
        </p>
        <div className="flex flex-wrap gap-x-4">
          {RELATED.filter((r) => r.kind !== kind).map((r) => (
            <Link key={r.to} to={r.to} className="inline-flex items-center min-h-[44px] text-sm font-semibold text-[#C8501F] hover:underline">
              {hi ? r.hi : r.en} →
            </Link>
          ))}
        </div>
      </footer>
    </article>
  );
};

export const AboutPage: React.FC = () => <LegalPage kind="about" />;
export const ContactPage: React.FC = () => <LegalPage kind="contact" />;
export const DisclaimerPage: React.FC = () => <LegalPage kind="disclaimer" />;
export const PrivacyPage: React.FC = () => <LegalPage kind="privacy" />;
export const TermsPage: React.FC = () => <LegalPage kind="terms" />;
export const CorrectionsPage: React.FC = () => <LegalPage kind="corrections" />;
