const settingsHi = {
  pageTitle: 'दुकान सेटिंग्स',
  loadingLabel: 'दुकान सेटिंग्स लोड हो रही हैं',
  loadError: 'दुकान सेटिंग्स लोड नहीं हो सकीं।',
  updateSuccess: 'दुकान सेटिंग्स सफलतापूर्वक अपडेट हो गईं।',
  updateError: 'दुकान सेटिंग्स अपडेट नहीं की जा सकीं।',
  tabsAriaLabel: 'दुकान सेटिंग्स अनुभाग',
  tabs: {
    general: 'सामान्य एवं संचालन',
    documents: 'दस्तावेज़ और ब्रांडिंग',
  },
  readOnlyBanner:
    'आपकी दुकान अभी केवल-पढ़ने (रीड-ओनली) मोड में है ({{status}})। सदस्यता नवीनीकृत या पुनः सक्रिय होने तक सेटिंग्स नहीं बदली जा सकतीं।',
  sections: {
    businessContact: 'व्यवसाय और संपर्क विवरण',
    upiDetails: 'UPI विवरण (आगामी मासिक रसीदों के लिए)',
    timingsShifts: 'समय और डिलीवरी शिफ्ट',
    billingFinance: 'बिलिंग, चालान और वित्त सेटिंग्स',
    posSettings: 'वॉक-इन बिक्री और POS सेटिंग्स',
  },
  fields: {
    shopName: 'दुकान का नाम',
    ownerName: 'मालिक का नाम',
    contactMobile: 'संपर्क मोबाइल नंबर',
    whatsappNumber: 'WhatsApp बिज़नेस नंबर',
    whatsappPlaceholder: '10 अंकों का WhatsApp नंबर',
    contactEmail: 'संपर्क ईमेल',
    shopLogo: 'दुकान का लोगो',
    managedViaDocuments: 'दस्तावेज़ और ब्रांडिंग टैब से प्रबंधित',
    manageLogo: 'लोगो प्रबंधित करें',
    logoPlaceholder: 'दस्तावेज़ और ब्रांडिंग टैब में सुरक्षित अपलोड करें',
    shopAddress: 'दुकान का पता',
    locality: 'मोहल्ला / क्षेत्र',
    localityPlaceholder: 'उदा., कोथरूड, सेक्टर 14',
    city: 'शहर',
    state: 'राज्य',
    pinCode: 'पिन कोड',
    upiId: 'UPI ID',
    upiIdPlaceholder: 'yourshop@upi',
    upiDisplayName: 'UPI खाता प्रदर्शन नाम',
    upiDisplayNamePlaceholder: 'उदा., कावेरी डेयरी फ़ार्म',
    businessOpeningTime: 'दुकान खुलने का समय',
    businessClosingTime: 'दुकान बंद होने का समय',
    morningDeliveryEnabled: 'सुबह की डिलीवरी सक्रिय',
    morningStartTime: 'सुबह शुरू होने का समय',
    eveningDeliveryEnabled: 'शाम की डिलीवरी सक्रिय',
    eveningStartTime: 'शाम शुरू होने का समय',
    defaultDeliveryInstructions: 'डिफ़ॉल्ट डिलीवरी निर्देश',
    defaultDeliveryInstructionsPlaceholder:
      'जब ग्राहक के पास कस्टम निर्देश न हों, तो डिलीवरी स्टाफ को दिखाया जाने वाला डिफ़ॉल्ट नोट',
    invoicePrefix: 'बिल / चालान उपसर्ग (Prefix)',
    paymentReceiptPrefix: 'भुगतान रसीद उपसर्ग',
    expensePrefix: 'खर्च उपसर्ग',
    defaultInvoiceDueDays: 'डिफ़ॉल्ट बिल देय दिन (0–90)',
    defaultAllocationStrategy: 'डिफ़ॉल्ट भुगतान समायोजन नियम',
    allocationOldestDueFirst: 'सबसे पुराना बकाया पहले (FIFO)',
    allocationManual: 'मैन्युअल समायोजन डिफ़ॉल्ट',
    allowEmployeePaymentCollection:
      'डिलीवरी कर्मचारियों को ग्राहक भुगतान एकत्र करने की अनुमति दें (अधिकृत स्टाफ के लिए)',
    showPreviousBalanceOnInvoice:
      'मासिक दूध बिल पर पिछला बकाया और अग्रिम शेष सारांश दिखाएं',
    showPaymentInstructionsOnInvoice:
      'मासिक दूध बिल पर UPI और बैंक भुगतान निर्देश दिखाएं',
    bankPaymentInstructions: 'बैंक / UPI भुगतान निर्देश (बिल के लिए)',
    bankPaymentInstructionsPlaceholder:
      'ग्राहक के बिल पर छपने वाला वैकल्पिक बैंक खाता / भुगतान नोट',
    invoiceFooterNote: 'मासिक बिल फ़ुटर नोट',
    invoiceFooterNotePlaceholder:
      'उदा., आपके सहयोग के लिए धन्यवाद। कृपया 7 तारीख तक भुगतान करें।',
    openPosOverview: 'POS सारांश खोलें',
    posGatePausedNote:
      'प्लेटफ़ॉर्म वॉक-इन POS रोलआउट अभी रुका हुआ है। अभी नियम सहेजने से आपकी दुकान की तैयारी हो जाती है और काउंटर चेकआउट अभी सक्रिय नहीं होता।',
    posEnabled: 'इस दुकान के लिए वॉक-इन POS बिक्री सक्षम करें',
    posAllowDiscounts: 'काउंटर छूट की अनुमति दें (अधिकृत स्टाफ के लिए)',
    posAllowCustomerAssociation:
      'वॉक-इन बिक्री को पंजीकृत ग्राहकों से जोड़ने की अनुमति दें (वैकल्पिक)',
    posAllowWalkInCredit: 'वॉक-इन उधार / खाता बिक्री की अनुमति दें',
    posReceiptPrefix: 'POS रसीद उपसर्ग (Prefix)',
    posMaxDiscountPercent: 'अधिकतम काउंटर छूट (%)',
    posNotes: 'POS काउंटर नोट्स (वैकल्पिक)',
    posNotesPlaceholder:
      'काउंटर स्टाफ के लिए वैकल्पिक नोट (जैसे नकद/UPI काउंटर नियम)',
  },
  posValidation: {
    invalidPrefix:
      'POS रसीद उपसर्ग 2–12 अक्षर, अंक, अंडरस्कोर या हाइफ़न का होना चाहिए।',
    invalidMaxDiscount: 'अधिकतम POS छूट 0% से 100% के बीच होनी चाहिए।',
    unsafeNotes: 'POS काउंटर नोट्स में कोण कोष्ठक (< या >) नहीं हो सकते।',
  },
  meta: {
    timezone: 'समय क्षेत्र',
    currency: 'मुद्रा',
    customerBilling: 'ग्राहक बिलिंग',
    calendarMonthValue: 'कैलेंडर माह (28/29/30/31 दिन)',
  },
  saveButton: 'दुकान सेटिंग्स सहेजें',
  branding: {
    loadingLabel: 'दस्तावेज़ ब्रांडिंग सेटिंग्स लोड हो रही हैं',
    loadError: 'दस्तावेज़ ब्रांडिंग सेटिंग्स लोड नहीं हो सकीं।',
    saveSuccess:
      'दस्तावेज़ ब्रांडिंग सेटिंग्स सहेजी गईं। आगामी बिल इसी कॉन्फ़िगरेशन का उपयोग करेंगे।',
    saveError: 'दस्तावेज़ ब्रांडिंग सेटिंग्स सहेजी नहीं जा सकीं।',
    resetSuccess:
      'दस्तावेज़ ब्रांडिंग DailyDoodh डिफ़ॉल्ट (टील #00897B और गहरा स्लेट #0F172A) पर रीसेट हो गई।',
    resetError: 'दस्तावेज़ ब्रांडिंग डिफ़ॉल्ट रीसेट नहीं किया जा सका।',
    uploadLogoSuccess: 'दुकान का लोगो अपलोड हुआ और A4 बिल के लिए अनुकूलित किया गया।',
    uploadLogoError: 'दुकान का लोगो अपलोड नहीं किया जा सका।',
    removeLogoSuccess:
      'सक्रिय दुकान लोगो हटा दिया गया। पुराने बिलों में उनका मूल स्नैपशॉट लोगो सुरक्षित रहेगा।',
    removeLogoError: 'दुकान का लोगो हटाया नहीं जा सका।',
    invalidFileFormat:
      'असमर्थित फ़ाइल फ़ॉर्मेट। कृपया PNG, JPEG, या WebP छवि चुनें (SVG की अनुमति नहीं है)।',
    fileTooLarge: 'लोगो फ़ाइल 1 MB या उससे कम होनी चाहिए।',
    invalidPrimaryColor:
      'मुख्य रंग #00897B जैसा मान्य 6-अंकीय हेक्स रंग होना चाहिए।',
    invalidAccentColor:
      'एक्सेंट रंग #0F172A जैसा मान्य 6-अंकीय हेक्स रंग होना चाहिए।',
    unsafeHtmlError:
      '{{label}} में HTML टैग, कोण कोष्ठक (< या >), या स्क्रिप्ट टेक्स्ट शामिल नहीं हो सकता।',
    labelsForSafety: {
      displayName: 'दुकान प्रदर्शन नाम',
      tagline: 'व्यवसाय टैगलाइन',
      businessAddress: 'व्यवसाय पता',
      invoiceFooterNote: 'कस्टम बिल फ़ुटर',
      termsAndConditions: 'नियम और शर्तें',
    },
    logoTitle: 'दुकान का लोगो',
    logoHelper:
      '1 MB तक PNG, JPEG, या WebP। मेटाडेटा हटाकर स्वतः अनुकूलित किया जाता है।',
    uploadedLogoAlt: 'अपलोड किया गया दुकान का लोगो',
    activeLogoLabel: 'सक्रिय लोगो:',
    noLogoPrefix: 'कोई लोगो अपलोड नहीं है। बिल पर आपकी दुकान के आद्याक्षर मोनोग्राम (',
    noLogoSuffix: ') दिखेंगे।',
    uploadInputAria: 'दुकान का लोगो फ़ाइल अपलोड करें',
    uploading: 'अपलोड हो रहा है...',
    replaceLogo: 'लोगो बदलें',
    uploadLogo: 'लोगो अपलोड करें',
    removing: 'हटाया जा रहा है...',
    removeLogo: 'लोगो हटाएं',
    headerSectionTitle: 'बिल पर हेडर और संपर्क विवरण',
    shopDisplayName: 'दुकान प्रदर्शन नाम',
    shopDisplayNamePlaceholder: 'दुकान का प्रदर्शन नाम',
    businessTagline: 'व्यवसाय टैगलाइन (वैकल्पिक)',
    businessTaglinePlaceholder: 'उदा., हर सुबह ताज़ा A2 डेयरी दूध',
    contactNumberOnBills: 'बिल पर संपर्क नंबर',
    contactNumberPlaceholder: '10 अंकों का मोबाइल',
    whatsappNumber: 'WhatsApp नंबर',
    whatsappPlaceholder: '10 अंकों का WhatsApp नंबर',
    businessAddressOnBills: 'बिल पर व्यवसाय का पता',
    brandColorsTitle: 'ब्रांड रंग',
    primaryBrandColor: 'मुख्य ब्रांड रंग',
    primaryColorPickerAria: 'मुख्य रंग चयनकर्ता',
    selectPrimaryColorAria: 'मुख्य रंग {{label}} चुनें',
    accentHeadingColor: 'एक्सेंट शीर्षक रंग',
    accentColorPickerAria: 'एक्सेंट रंग चयनकर्ता',
    selectAccentColorAria: 'एक्सेंट रंग {{label}} चुनें',
    footerTermsTitle: 'फ़ुटर और शर्तें',
    customInvoiceFooter: 'कस्टम बिल फ़ुटर',
    customInvoiceFooterPlaceholder:
      'उदा., स्थानीय डेयरी किसानों का समर्थन करने के लिए धन्यवाद। कृपया 7 तारीख तक भुगतान करें।',
    termsAndConditions: 'नियम और शर्तें (वैकल्पिक)',
    termsPlaceholder:
      'उदा., खाली कांच की बोतलें अगली डिलीवरी पर साफ वापस करनी होंगी।',
    togglesTitle: 'बिल प्रस्तुति विकल्प',
    togglesHelper:
      'अनिवार्य वित्तीय योग, बिल राशि, बकाया और रद्द (VOID) स्थिति हमेशा दिखाई देते हैं।',
    toggles: {
      showLogo: 'बिल पर दुकान का लोगो / मोनोग्राम दिखाएं',
      showCustomerMobileAndAddress: 'ग्राहक का मोबाइल और पता दिखाएं',
      showDeliverySummary: 'बिलिंग और डिलीवरी सारांश बॉक्स दिखाएं',
      showPoweredByDailyDoodh: '"Powered by DailyDoodh" ब्रांडिंग दिखाएं',
      showPreviousBalanceOnInvoice: 'पिछला बकाया और अग्रिम शेष सारांश दिखाएं',
      showPaymentInstructionsOnInvoice: 'UPI और बैंक भुगतान निर्देश दिखाएं',
    },
    confirmResetText:
      'क्या प्रदर्शन ओवरराइड, रंग (#00897B / #0F172A), फ़ुटर, शर्तें और विकल्प डिफ़ॉल्ट पर रीसेट करें?',
    resetting: 'रीसेट हो रहा है...',
    confirmReset: 'रीसेट की पुष्टि करें',
    resetToDefaults: 'डिफ़ॉल्ट पर रीसेट करें',
    saveBrandingButton: 'ब्रांडिंग सेटिंग्स सहेजें',
    presets: {
      dailyDoodhTeal: 'DailyDoodh टील',
      pineGreen: 'पाइन हरा',
      dairyBlue: 'डेयरी नीला',
      indigo: 'इंडिगो',
      warmAmber: 'गर्म एम्बर',
      berryRed: 'बेरी लाल',
      darkSlate: 'गहरा स्लेट',
      charcoal: 'चारकोल',
      deepForest: 'गहरा वन हरा',
      midnight: 'मिडनाइट',
      espresso: 'एस्प्रेसो',
    },
  },
  preview: {
    title: 'लाइव नमूना बिल पूर्वावलोकन',
    subtitle: 'सहेजने से पहले आपके बदलाव करते ही यह तुरंत अपडेट होता है।',
    unsavedBadge: 'असहेजा पूर्वावलोकन',
    logoPreviewAlt: '{{name}} लोगो पूर्वावलोकन',
    defaultShopName: 'दुकान',
    upiQrAlt: 'निश्चित दुकान UPI QR पूर्वावलोकन',
  },
  upiQr: {
    heading: 'UPI भुगतान QR',
    subtitle:
      'बिना पूर्व-भरी राशि के अपनी दुकान का निश्चित UPI QR कोड बनाएं। ग्राहक अपनी देय राशि स्वयं दर्ज करते हैं।',
    activeBadge: 'सक्रिय निश्चित UPI QR',
    inactiveBadge: 'QR निष्क्रिय',
    savedEnabled: 'निश्चित दुकान UPI QR सेटिंग्स सहेजी गईं।',
    savedDisabled: 'UPI QR सेटिंग्स सहेजी गईं (UPI QR अभी निष्क्रिय है)।',
    saveError: 'UPI भुगतान QR सेटिंग्स सहेजी नहीं जा सकीं।',
    missingUpiIdError: 'UPI QR सक्रिय करने से पहले मान्य दुकान UPI ID दर्ज करें।',
    invalidUpiFormatError:
      'बिना रिक्त स्थान के handle@bank प्रारूप में मान्य UPI ID दर्ज करें (उदाहरण के लिए, kaveridairy@okicici)।',
    unsafeTextError:
      'प्राप्तकर्ता नाम और भुगतान निर्देशों में HTML टैग या कोण कोष्ठक नहीं हो सकते।',
    downloadError: 'UPI QR PNG डाउनलोड नहीं किया जा सका।',
    clipboardError: 'इस ब्राउज़र संदर्भ में क्लिपबोर्ड कॉपी अवरुद्ध है।',
    enableTitle: 'UPI QR सक्षम करें',
    enableSubtitle:
      'आपके निश्चित दुकान UPI QR को डाउनलोड, प्रिंट और प्रदर्शित करने की अनुमति देता है।',
    showOnInvoicesTitle: 'मासिक बिलों पर QR दिखाएं',
    showOnInvoicesSubtitle:
      'केवल अदत्त या आंशिक रूप से भुगतान किए गए बिलों पर दिखाया जाता है (भुगतान हो चुके या VOID बिलों पर कभी नहीं)।',
    shopUpiIdLabel: 'दुकान UPI ID',
    shopUpiIdPlaceholder: 'उदा., gokuldairy@okicici',
    upiFormatHint: 'प्रारूप: handle@bank (बिना रिक्त स्थान के)।',
    payeeDisplayNameLabel: 'प्राप्तकर्ता प्रदर्शन नाम',
    payeeDefaultsHint: 'खाली छोड़ने पर डिफ़ॉल्ट रूप से {{name}} रहेगा।',
    paymentInstructionsLabel: 'वैकल्पिक भुगतान निर्देश',
    paymentInstructionsPlaceholder:
      'उदा., UPI टिप्पणी में ग्राहक कोड लिखें और भुगतान की पुष्टि साझा करें।',
    unsavedHint:
      'अपना QR कोड और मासिक बिल PDF अपडेट करने के लिए बदलाव सहेजें।',
    allSavedHint: 'सभी UPI QR सेटिंग्स सहेजी गईं।',
    saveButton: 'UPI QR सेटिंग्स सहेजें',
    cardBadge: 'स्कैन करें और भुगतान करें · निश्चित दुकान QR',
    qrAlt: '{{name}} के लिए UPI QR कोड',
    previewStaleNotice:
      'पूर्वावलोकन अंतिम सहेजी गई UPI सेटिंग्स दिखाता है। QR अपडेट करने के लिए सहेजें।',
    enterManuallyHint: 'किसी भी UPI ऐप में देय राशि मैन्युअल रूप से दर्ज करें',
    downloadPng: 'PNG डाउनलोड करें',
    copiedUpiId: 'UPI ID कॉपी हुई',
    copyUpiId: 'UPI ID कॉपी करें',
    printQr: 'QR प्रिंट करें',
    noQrTitle: 'कोई सक्रिय QR नहीं बना है',
    noQrFallbackHint:
      'अपना निश्चित स्कैन और पे QR बनाने के लिए मान्य दुकान UPI ID के साथ "UPI QR सक्षम करें" चालू करें और सहेजें।',
  },
  whatsapp: {
    heading: 'WhatsApp शेयरिंग और संदेश टेम्प्लेट',
    subtitle:
      'बिल, रसीद, अनुस्मारक और अग्रिम शेष अपडेट के लिए मैन्युअल WhatsApp संदेश टेम्प्लेट कॉन्फ़िगर करें। WhatsApp खोलने से पहले संदेश हमेशा पूर्वावलोकन में खुलते हैं।',
    saveSuccess: 'WhatsApp शेयरिंग सेटिंग्स और संदेश टेम्प्लेट सहेजे गए।',
    saveError: 'WhatsApp टेम्प्लेट सेटिंग्स सहेजी नहीं जा सकीं।',
    maxLengthError: 'टेम्प्लेट 1,000 वर्णों या उससे कम होने चाहिए।',
    unsafeHtmlError:
      'टेम्प्लेट में HTML टैग, कोण कोष्ठक (< या >), या स्क्रिप्ट शामिल नहीं हो सकते।',
    unclosedBracesError:
      'टेम्प्लेट में बिना बंद {{token}} कोष्ठक हैं।',
    unsupportedPlaceholdersError: 'असमर्थित प्लेसहोल्डर: {{list}}',
    includeUpiTitle:
      'बिल और अनुस्मारक में UPI भुगतान निर्देश शामिल करें',
    includeUpiActiveHint:
      'शुद्ध बकाया धनात्मक होने पर {{upiId}} ({{payee}}) जोड़ता है।',
    includeUpiMissingHint:
      'UPI भुगतान विवरण जोड़ने के लिए ऊपर निश्चित दुकान UPI QR सेटिंग्स में मान्य दुकान UPI ID जोड़ें।',
    placeholdersTitle:
      'समर्थित प्लेसहोल्डर (चयनित टेम्प्लेट में जोड़ने के लिए क्लिक करें)',
    defaultButton: 'डिफ़ॉल्ट',
    resetAllButton: 'सभी टेम्प्लेट डिफ़ॉल्ट पर रीसेट करें',
    savingButton: 'टेम्प्लेट सहेजे जा रहे हैं...',
    saveButton: 'WhatsApp टेम्प्लेट सहेजें',
    templates: {
      monthlyInvoice: {
        label: 'मासिक बिल (चालान)',
        description:
          'बिल PDF साझा करते समय उपयोग होता है। मूल बिल राशि और वर्तमान बकाया शेष को अलग रखता है।',
      },
      paymentReceipt: {
        label: 'भुगतान रसीद',
        description:
          'वर्तमान बकाया और अग्रिम क्रेडिट के साथ दर्ज भुगतान रसीद PDF साझा करते समय उपयोग होता है।',
      },
      refundReceipt: {
        label: 'रिफंड रसीद',
        description:
          'दर्ज ग्राहक रिफंड रसीद PDF साझा करते समय उपयोग होता है।',
      },
      outstandingReminder: {
        label: 'बकाया भुगतान अनुस्मारक',
        description:
          'जिन ग्राहकों पर सक्रिय शुद्ध बकाया शेष है उन्हें याद दिलाने के लिए उपयोग होता है।',
      },
      advanceBalance: {
        label: 'अग्रिम शेष सूचना',
        description:
          'जिन ग्राहकों के खाते में अप्रयुक्त अग्रिम शेष है उन्हें सूचित करने के लिए उपयोग होता है।',
      },
      accountStatement: {
        label: 'ग्राहक खाता विवरण (Statement)',
        description:
          'अवधि सारांश और अंतिम शेष के साथ तिथि-सीमा खाता विवरण PDF साझा करते समय उपयोग होता है।',
      },
    },
  },
  modules: {
    posNotEntitledTitle: 'वॉक-इन POS प्लेटफ़ॉर्म अधिकार: {{status}}',
    posNotEntitledBody:
      'काउंटर संचालन सक्रिय होने से पहले DailyDoodh प्लेटफ़ॉर्म एडमिन द्वारा आपकी दुकान के लिए वॉक-इन POS सक्षम करना आवश्यक है। आप सदस्यता और प्लान पृष्ठ पर अपने अधिकार देख सकते हैं।',
    viewModuleAccessLink: 'सदस्यता और मॉड्यूल देखें →',
  },
} as const;

export default settingsHi;
