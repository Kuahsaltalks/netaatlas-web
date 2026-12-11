// The About and Contact pages in both languages. Plain JavaScript, because scripts/make-pages.mjs writes the same text
// into the page files. Shown by src/pages/LegalPages.tsx.
export const aboutDocs = (mail) => ({
  /* ---------------- About ---------------- */
  about: {
    en: {
      title: 'About Chunav Plus',
      brief: [
        'Chunav Plus is a free website that shows who won each seat in India, from the gram panchayat to the Lok Sabha, and where every number comes from.',
        'It is private and independent. No party, candidate, government or election commission runs it.',
      ],
      blocks: [
        {
          h: 'What you can find here',
          list: [
            'Every Lok Sabha seat and its MP.',
            'Every assembly seat of 31 Vidhan Sabhas and its MLA, with all candidates and their votes.',
            'Sarpanch results of Rajasthan (2026) and Telangana (2019).',
            'The elections of early 2027 in Uttar Pradesh, Punjab, Uttarakhand, Goa and Manipur: where the dates stand, the seats, the candidates named so far and the voter list.',
          ],
        },
        {
          h: 'Where the facts come from',
          p: [
            'Lok Sabha and Vidhan Sabha results come from the official records of the Election Commission of India. Every page names the source of what it shows. Ages, education and court cases are what the candidates declared in their own affidavits.',
            'Names of 2027 candidates come from a party’s published list or a news report, and each one links to it. Until the Election Commission has checked the nominations, a name here only means that the party has announced it.',
          ],
        },
        {
          h: 'Which side are we on?',
          p: ['None. Every party is shown with the same facts, in the same way. Our order is always votes or seats, never opinion.'],
        },
        {
          h: 'Who runs it',
          p: ['Chunav Plus is a private project from India. The company is being registered (December 2026). Its registered name and address will be shown here and in the Terms.'],
        },
        {
          h: 'When we are wrong',
          p: ['We correct the page and write it down, with the date, in the Corrections log. If you find a mistake, please tell us: the Contact page says what to send.'],
        },
      ],
    },
    hi: {
      title: 'चुनाव प्लस के बारे में',
      brief: [
        'चुनाव प्लस एक मुफ़्त वेबसाइट है। यहाँ ग्राम पंचायत से लोकसभा तक हर सीट का विजेता दिखता है, और यह भी कि हर आंकड़ा कहाँ से आया।',
        'यह निजी और स्वतंत्र है। इसे कोई पार्टी, उम्मीदवार, सरकार या चुनाव आयोग नहीं चलाता।',
      ],
      blocks: [
        {
          h: 'यहाँ क्या मिलेगा',
          list: [
            'लोकसभा की हर सीट और उसके सांसद।',
            '31 विधानसभाओं की हर सीट और उसके विधायक, सभी उम्मीदवारों और उनके वोटों के साथ।',
            'राजस्थान (2026) और तेलंगाना (2019) के सरपंच नतीजे।',
            '2027 की शुरुआत के चुनाव (उत्तर प्रदेश, पंजाब, उत्तराखंड, गोवा, मणिपुर): तारीख, सीटें, अब तक घोषित उम्मीदवार और वोटर लिस्ट।',
          ],
        },
        {
          h: 'जानकारी कहाँ से आती है',
          p: [
            'लोकसभा और विधानसभा के नतीजे भारत निर्वाचन आयोग के आधिकारिक रिकॉर्ड से लिए जाते हैं। हर पेज पर लिखा है कि वहाँ की जानकारी कहाँ से है। उम्र, पढ़ाई और कोर्ट केस वही हैं जो उम्मीदवार ने अपने हलफ़नामे में बताए।',
            '2027 के उम्मीदवारों के नाम पार्टी की प्रकाशित सूची या किसी ख़बर से लिए जाते हैं, और हर नाम के साथ उसका लिंक है। जब तक चुनाव आयोग नामांकन नहीं जाँच लेता, यहाँ नाम होने का मतलब सिर्फ़ इतना है कि पार्टी ने उसे घोषित किया है।',
          ],
        },
        { h: 'हम किसकी तरफ़ हैं?', p: ['किसी की नहीं। हर पार्टी को एक जैसे तथ्यों के साथ, एक ही तरह से दिखाया जाता है। क्रम हमेशा वोट या सीटों से तय होता है, राय से नहीं।'] },
        { h: 'इसे कौन चलाता है', p: ['चुनाव प्लस भारत का एक निजी प्रोजेक्ट है। कंपनी का पंजीकरण चल रहा है (दिसंबर 2026)। पंजीकृत नाम और पता यहाँ और शर्तों वाले पेज पर दिखेगा।'] },
        { h: 'जब हमसे गलती हो', p: ['हम पेज ठीक करते हैं और तारीख के साथ सुधार के रिकॉर्ड में लिखते हैं। कोई गलती दिखे तो हमें ज़रूर बताएँ: क्या भेजना है, यह संपर्क वाले पेज पर लिखा है।'] },
      ],
    },
  },

  /* ---------------- Contact ---------------- */
  contact: {
    en: {
      title: 'Contact Chunav Plus',
      brief: ['Write to ' + mail + '.', 'We cannot help with voter cards, nominations or complaints about an election. For those, call the Election Commission’s free helpline, 1950.'],
      blocks: [
        {
          h: 'Found a wrong number or name?',
          p: ['Please send these three things, so that we can check it against the official record:'],
          list: ['the link of the page', 'what is wrong, and what is right', 'the official document or its link, if you have it'],
        },
        { h: 'A candidate or an MLA?', p: ['If something about you is wrong, write to us from an address we can verify and attach the official document. Pages show only what election commissions and public offices have published.'] },
        { h: 'Press and researchers', p: ['You may quote our figures. Please name Chunav Plus and link to the page, so that readers can see the original source. Tell us what you are working on and we will point you to the right pages.'] },
        { h: 'Company details', p: ['The registered name, address and Grievance Officer will be added here when the registration is complete.'] },
      ],
    },
    hi: {
      title: 'चुनाव प्लस से संपर्क',
      brief: ['हमें लिखें: ' + mail, 'वोटर कार्ड, नामांकन या चुनाव की शिकायत में हम मदद नहीं कर सकते। उसके लिए चुनाव आयोग की मुफ़्त हेल्पलाइन 1950 पर फ़ोन करें।'],
      blocks: [
        {
          h: 'कोई आंकड़ा या नाम गलत दिखा?',
          p: ['ये तीन चीज़ें भेजें, ताकि हम सरकारी रिकॉर्ड से मिला सकें:'],
          list: ['पेज का लिंक', 'क्या गलत है और सही क्या है', 'सरकारी दस्तावेज़ या उसका लिंक, अगर हो'],
        },
        { h: 'आप उम्मीदवार या विधायक हैं?', p: ['अगर आपके बारे में कुछ गलत है तो ऐसे पते से लिखें जिसे हम जाँच सकें, और सरकारी दस्तावेज़ साथ लगाएँ। पेजों पर सिर्फ़ वही है जो चुनाव आयोग और सरकारी दफ़्तर छाप चुके हैं।'] },
        { h: 'पत्रकार और शोधकर्ता', p: ['आप हमारे आंकड़े इस्तेमाल कर सकते हैं। चुनाव प्लस का नाम और पेज का लिंक दें, ताकि पाठक असली स्रोत देख सकें। बताएँ कि आप किस पर काम कर रहे हैं, हम सही पेज बता देंगे।'] },
        { h: 'कंपनी की जानकारी', p: ['पंजीकरण पूरा होने पर पंजीकृत नाम, पता और शिकायत अधिकारी का नाम यहाँ जोड़ा जाएगा।'] },
      ],
    },
  },
});
