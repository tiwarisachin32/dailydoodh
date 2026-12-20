const onboardingHi = {
  checklist: {
    dismissError: 'अभी सेटअप सूची बंद नहीं की जा सकी।',
    resumeError: 'अभी सेटअप सूची दोबारा नहीं खोली जा सकी।',
    pausedBanner:
      'दुकान सेटअप सूची रोकी गई ({{percent}}% तैयार)। कभी भी पुनः शुरू करें।',
    restoring: 'पुनः लोड हो रहा है...',
    showChecklist: 'सूची दिखाएं',
    openWizard: 'विज़ार्ड खोलें',
    sectionAria: 'दुकान सेटअप चेकलिस्ट',
    progressLine:
      'गाइडेड सेटअप · {{total}} में से {{completed}} पूर्ण · {{percent}}% तैयार',
    finishHeading: '{{shopName}} का सेटअप पूरा करें',
    finishSubtitle:
      'उत्पाद, डिलीवरी कर्मचारी, ग्राहक और दैनिक दूध शेड्यूल सेट करने के लिए नीचे दिए गए मुख्य चरण पूरे करें या चरण-दर-चरण विज़ार्ड खोलें।',
    continueStepBtn: 'सेटअप जारी रखें (चरण {{step}})',
    dismissAria: 'सेटअप सूची छुपाएं',
    dismissTitle: 'अभी के लिए सूची छुपाएं',
    actionReview: 'समीक्षा करें',
    actionRevisit: 'दोबारा देखें',
    actionSetup: 'सेटअप करें',
  },
  wizard: {
    pageTitle: 'गाइडेड दुकान सेटअप',
    loadingLabel: 'गाइडेड दुकान सेटअप लोड हो रहा है',
    loadError: 'दुकान सेटअप प्रगति लोड नहीं हो सकी।',
    progressLine:
      '{{code}} · चरण {{step}} / {{total}} · {{percent}}% तैयार',
    heading: '{{shopName}} सेटअप गाइड',
    subtitle:
      'आपके वास्तविक दुकान रिकॉर्ड के आधार पर प्रगति स्वतः सहेजी जाती है। आप वैकल्पिक चरण छोड़ सकते हैं या कभी भी रोककर पुनः शुरू कर सकते हैं।',
    saveAndResumeLater: 'सहेजें और बाद में जारी रखें',
    readOnlyBanner:
      'आपकी सदस्यता अभी केवल-पढ़ने (रीड-ओनली) मोड में है ({{status}})। व्यवसाय में बदलाव करने के लिए चरण 2 में अपना DailyDoodh प्लान नवीनीकृत करें।',
    saveProgressError:
      'सेटअप प्रगति सहेजी नहीं जा सकी। आपकी प्रविष्टियां सुरक्षित हैं — कृपया पुनः प्रयास करें।',
    saveProfileError:
      'दुकान प्रोफ़ाइल विवरण सहेजा नहीं जा सका। आपका ड्राफ्ट सुरक्षित है — कृपया जांचें और पुनः प्रयास करें।',
    missingProfileRequired:
      'आगे बढ़ने से पहले कृपया सभी आवश्यक दुकान प्रोफ़ाइल फ़ील्ड भरें।',
    duplicateRouteError:
      '"{{name}}" नाम का डिलीवरी रूट पहले से मौजूद है।',
    routeCreatedSuccess: 'डिलीवरी रूट बनाया गया और आपके सेटअप में जोड़ा गया।',
    routeCreateError: 'डिलीवरी रूट बनाया नहीं जा सका।',
    missingRouteFields: 'रूट का नाम और मोहल्ला/क्षेत्र दोनों दर्ज करें।',
    employeeAddedSuccess: 'डिलीवरी कर्मचारी {{name}} जोड़ा गया।',
    employeeAddError: 'डिलीवरी कर्मचारी जोड़ा नहीं जा सका।',
    missingEmployeeFields:
      'डिलीवरी राइडर का नाम और 10 अंकों का मोबाइल नंबर दर्ज करें।',
    launchError:
      'अभी ऑनबोर्डिंग पूरी नहीं हो सकी। कृपया सुनिश्चित करें कि बिक्री दर के साथ कम से कम एक सक्रिय उत्पाद कॉन्फ़िगर किया गया हो।',
    loadProductsError: 'उत्पाद लोड नहीं हो सके।',
    stepMetaLine: 'चरण {{step}}',
    coreStep: 'मुख्य चरण',
    optionalStep: 'वैकल्पिक चरण',
    stepStatus: {
      COMPLETED: 'पूर्ण',
      IN_PROGRESS: 'प्रगति पर',
      SKIPPED: 'छोड़ा गया',
      PENDING: 'लंबित',
    },
    shortTabs: {
      1: 'प्रोफ़ाइल',
      2: 'प्लान व ट्रायल',
      3: 'उत्पाद',
      4: 'टीम व रूट',
      5: 'ग्राहक',
      6: 'सदस्यताएं',
      7: 'ब्रांडिंग व शुरू',
    },
    stepTitles: {
      SHOP_PROFILE: 'दुकान प्रोफ़ाइल और शिफ्ट की पुष्टि करें',
      SUBSCRIPTION_REVIEW: 'प्लान और निःशुल्क ट्रायल की समीक्षा करें',
      MILK_PRODUCTS: 'दूध उत्पाद और दरें कॉन्फ़िगर करें',
      TEAM_AND_ROUTES: 'डिलीवरी टीम और रूट जोड़ें',
      CUSTOMERS: 'ग्राहक जोड़ें (मैन्युअल या CSV)',
      MILK_SUBSCRIPTIONS: 'दैनिक दूध सदस्यताएं असाइन करें',
      BRANDING_AND_LAUNCH: 'ब्रांडिंग, UPI QR और लॉन्च',
    },
    step1: {
      shopName: 'दुकान का नाम *',
      ownerName: 'मालिक का नाम *',
      contactMobile: 'संपर्क मोबाइल नंबर *',
      whatsappNumber: 'WhatsApp बिज़नेस नंबर (वैकल्पिक)',
      whatsappPlaceholder: '10 अंकों का WhatsApp नंबर',
      streetAddress: 'दुकान का सड़क पता *',
      locality: 'मोहल्ला / क्षेत्र (वैकल्पिक)',
      localityPlaceholder: 'उदा., कोथरूड, सेक्टर 14',
      city: 'शहर *',
      state: 'राज्य *',
      pinCode: 'पिन कोड *',
      morningShift: 'सुबह की डिलीवरी शिफ्ट',
      morningStartTime: 'सुबह शुरू होने का समय',
      eveningShift: 'शाम की डिलीवरी शिफ्ट',
      eveningStartTime: 'शाम शुरू होने का समय',
      openFullSettings: 'पूरी दुकान सेटिंग्स खोलें →',
      confirmAndContinue: 'प्रोफ़ाइल की पुष्टि करें और आगे बढ़ें',
    },
    step2: {
      selectedPlan: 'चयनित प्लान',
      perMonthAfterTrial: '/माह ट्रायल के बाद',
      subscriptionStatus: 'सदस्यता स्थिति',
      daysRemaining: '{{days}} दिन शेष',
      endsSuffix: ' · समाप्त {{date}}',
      planCapacity: 'प्लान क्षमता',
      customersCount: '{{count}} ग्राहक',
      employeesCount: '{{count}} डिलीवरी कर्मचारी',
      upiNoteTitle: 'प्लेटफ़ॉर्म सदस्यता बनाम आपकी दुकान का UPI संग्रह',
      upiNoteBodyPrefix:
        'आपकी DailyDoodh प्लेटफ़ॉर्म सदस्यता DailyDoodh एडमिन द्वारा सेट प्लेटफ़ॉर्म UPI का उपयोग करती है (केवल नवीनीकरण या अपग्रेड के समय)। आपके ग्राहक मासिक दूध बिलों पर सीधे ',
      upiNoteBodyStrong: 'आपकी दुकान की अपनी UPI ID',
      upiNoteBodySuffix:
        ' पर भुगतान करते हैं, जिसे चरण 7 में अलग से कॉन्फ़िगर किया जाता है।',
      viewBillingBtn: 'SaaS बिलिंग और UPI नवीनीकरण देखें',
      skipForNow: 'अभी छोड़ें',
      acknowledgeContinue: 'स्वीकार करें और आगे बढ़ें',
    },
    step3: {
      configuredCount:
        'बिक्री दर के साथ {{count}} सक्रिय उत्पाद कॉन्फ़िगर हैं',
      addAtLeastOne:
        'बिक्री दर के साथ कम से कम 1 सक्रिय दूध या डेयरी उत्पाद जोड़ें',
      examplesHint:
        'उदाहरण: भैंस का दूध (लीटर), गाय का दूध (लीटर), A2 दूध, दही (किलो), पनीर।',
      addProductBtn: 'दूध उत्पाद और दर जोड़ें',
      fullCatalogBtn: 'पूरा कैटलॉग',
      colProduct: 'उत्पाद',
      colUnit: 'इकाई',
      colCurrentRate: 'वर्तमान दर',
      rateMissing: 'दर अनुपलब्ध',
      productsWithoutRateWarning:
        '{{count}} उत्पाद(ओं) के लिए आज कोई प्रभावी बिक्री दर नहीं है।',
      setRateCardLink: 'दर कार्ड सेट करें',
      continueBtn: 'टीम और रूट पर आगे बढ़ें',
    },
    step4: {
      quickAddEmployeeTitle:
        'त्वरित डिलीवरी कर्मचारी जोड़ें ({{active}}/{{limit}})',
      manageStaffLink: 'स्टाफ प्रबंधित करें',
      riderNamePlaceholder: 'राइडर का पूरा नाम *',
      riderMobilePlaceholder: '10 अंकों का मोबाइल *',
      shiftMorning: 'सुबह की शिफ्ट',
      shiftEvening: 'शाम की शिफ्ट',
      shiftBoth: 'दोनों शिफ्ट',
      addingRider: 'जोड़ा जा रहा है...',
      addRiderBtn: 'डिलीवरी राइडर जोड़ें',
      credentialsTitle: 'एक-बार लॉगिन क्रेडेंशियल ({{name}})',
      credentialsMobileLabel: 'मोबाइल:',
      credentialsTempPasswordLabel: 'अस्थायी पासवर्ड:',
      copyCredentialsText:
        'DailyDoodh राइडर लॉगिन\nमोबाइल: {{mobile}}\nअस्थायी पासवर्ड: {{password}}',
      copiedBtn: 'कॉपी हुआ',
      copyCredentialsBtn: 'क्रेडेंशियल कॉपी करें',
      quickAddRouteTitle: 'त्वरित डिलीवरी रूट जोड़ें ({{count}})',
      manageRoutesLink: 'रूट प्रबंधित करें',
      routeNamePlaceholder: 'रूट का नाम (उदा., मॉर्निंग रूट A) *',
      routeLocalityPlaceholder: 'कवर की गई कॉलोनी / क्षेत्र *',
      addRouteBtn: 'डिलीवरी रूट जोड़ें',
      optionalHolidaysLabel: 'वैकल्पिक दुकान अवकाश: {{count}}',
      configureHolidaysLink: 'अवकाश कॉन्फ़िगर करें →',
      configuredStaffTitle: 'कॉन्फ़िगर किया गया स्टाफ ({{count}})',
      noStaffYet:
        'अभी तक कोई डिलीवरी राइडर नहीं जोड़ा गया (अकेले मालिक के लिए वैकल्पिक)।',
      configuredRoutesTitle: 'कॉन्फ़िगर किए गए रूट ({{count}})',
      noRoutesYet: 'अभी तक कोई रूट नहीं जोड़ा गया।',
      routesNotRequiredTitle: 'डिलीवरी रूट आवश्यक नहीं हैं',
      routesNotRequiredBody:
        'आपकी दुकान के लिए अभी होम डिलीवरी मॉड्यूल सक्रिय नहीं है। आप डोरस्टेप रूट बनाए बिना स्टोर पिकअप या POS स्टाफ प्रबंधित कर सकते हैं।',
      continueBtn: 'ग्राहकों पर आगे बढ़ें',
    },
    step5: {
      customersRegisteredCount:
        '{{count}} / {{limit}} ग्राहक पंजीकृत',
      subtitle:
        'आप एक-एक करके परिवार जोड़ सकते हैं (प्रारंभिक बकाया या अग्रिम शेष सहित) या CSV के माध्यम से अपना रजिस्टर आयात कर सकते हैं।',
      addCustomerBtn: 'ग्राहक जोड़ें',
      importCsvBtn: 'CSV आयात करें',
      colCustomer: 'ग्राहक',
      colMobile: 'मोबाइल',
      colShift: 'शिफ्ट',
      colOpeningBalance: 'प्रारंभिक शेष',
      openingNone: 'कोई नहीं',
      openRegisterLink: 'ग्राहक रजिस्टर खोलें →',
      continueBtn: 'दूध सदस्यताओं पर आगे बढ़ें',
    },
    step6: {
      summaryCount:
        '{{customers}} ग्राहक(ओं) में {{lines}} सदस्यता पंक्तियां',
      subtitle:
        'प्रति परिवार दैनिक, एक दिन छोड़कर, या सप्ताह के दिनों के लिए दूध डिलीवरी मात्रा तय करें।',
      viewAllLink: 'सभी सदस्यताएं देखें →',
      needProductWarning:
        'पहले कम से कम एक मूल्य वाला दूध उत्पाद कॉन्फ़िगर करें।',
      goToStep3: 'चरण 3 पर जाएं',
      needCustomerWarning:
        'सदस्यता असाइन करने से पहले कम से कम एक ग्राहक जोड़ें।',
      goToStep5: 'चरण 5 पर जाएं',
      selectCustomerAria: 'सदस्यता के लिए ग्राहक चुनें',
      assignSubscriptionBtn: 'दूध सदस्यता असाइन करें',
      reviewFinalizeBtn: 'समीक्षा करें और अंतिम रूप दें',
      posOnlyNotRequiredTitle: 'आवर्ती दूध सदस्यताएं आवश्यक नहीं हैं',
      posOnlyNotRequiredBody:
        'आपकी दुकान अभी केवल वॉक-इन POS के साथ संचालित होती है। आप आवर्ती दूध सदस्यताएं जोड़े बिना सीधे ब्रांडिंग और लॉन्च पर आगे बढ़ सकते हैं।',
    },
    step7: {
      optionalTitle:
        'वैकल्पिक लोगो, ग्राहक UPI QR और WhatsApp टेम्प्लेट',
      logoUploaded: 'लोगो अपलोड किया गया',
      noLogoYet: 'अभी कोई लोगो नहीं',
      upiQrReady: 'दुकान UPI QR तैयार',
      upiOptional: 'दुकान UPI ID वैकल्पिक',
      customWaActive: 'कस्टम WhatsApp टेम्प्लेट',
      defaultWaActive: 'डिफ़ॉल्ट WhatsApp टेम्प्लेट सक्रिय',
      hideBrandingEditor: 'ब्रांडिंग संपादक छुपाएं',
      customizeBrandingBtn: 'लोगो, UPI QR और WhatsApp कस्टमाइज़ करें',
      openDocSettingsLink: 'दस्तावेज़ सेटिंग्स खोलें →',
      launchBlockedWarning:
        'दैनिक संचालन शुरू करने से पहले कृपया चरण 3 में सक्रिय बिक्री दर के साथ कम से कम एक दूध उत्पाद कॉन्फ़िगर करें।',
      finishingSetup: 'सेटअप पूरा हो रहा है...',
      completeSetupBtn: 'सेटअप पूरा करें और दैनिक संचालन शुरू करें',
    },
  },
} as const;

export default onboardingHi;
