const posHi = {
  pageTitle: 'वॉक-इन POS',
  loadingLabel: 'वॉक-इन POS आधारभूत सेटअप लोड हो रहा है',
  loadError: 'वॉक-इन POS कॉन्फ़िगरेशन लोड नहीं किया जा सका।',
  shopHeading: 'वॉक-इन बिक्री और POS आधार',
  shopSubtitle:
    'काउंटर नियम, स्टाफ अनुमतियां और कैटलॉग तैयारी कॉन्फ़िगर करें। वॉक-इन चेकआउट और बिलिंग अगले चरण तक रुके हुए हैं।',
  configureSettingsBtn: 'POS नियम कॉन्फ़िगर करें',
  manageStaffBtn: 'स्टाफ पहुंच प्रबंधित करें',
  platformGateClosedNotice:
    'प्लेटफ़ॉर्म फ़ीचर गेट ENABLE_POS_SALES वर्तमान में रुका हुआ है। आप रोलआउट से पहले दुकान के नियम और स्टाफ अनुमतियां सुरक्षित रूप से तैयार कर सकते हैं।',
  shopOptInDisabledNotice:
    'प्लेटफ़ॉर्म POS सक्षम है, लेकिन दुकान सेटिंग्स में आपका दुकान काउंटर ऑप्ट-इन अभी बंद है।',
  foundationReadyNotice:
    'आधारभूत सत्यापन के लिए वॉक-इन POS काउंटर नियम और स्टाफ अनुमतियां सक्रिय हैं। चेकआउट लेनदेन अगले चरण में खुलेंगे।',
  statusEnabled: 'सक्षम',
  statusPaused: 'रुका हुआ',
  statusDisabled: 'अक्षम',
  statusActive: 'सक्रिय',
  statusLocked: 'लॉक',
  cards: {
    platformGate: 'प्लेटफ़ॉर्म फ़ीचर गेट',
    shopOptIn: 'दुकान काउंटर ऑप्ट-इन',
    effectivePrefix: 'प्रभावी काउंटर स्थिति:',
    catalogReadiness: 'मानक-दर कैटलॉग',
    catalogSub: '{{unpriced}} बिना दर · प्रभावी {{date}}',
    teamReadiness: 'अधिकृत POS स्टाफ',
    teamSub: 'वॉक-इन POS अनुमति वाले सक्रिय कर्मचारी',
  },
  rulesHeading: 'काउंटर कॉन्फ़िगरेशन नियम',
  editRulesLink: 'दुकान सेटिंग्स में संपादित करें',
  rules: {
    receiptPrefix: 'POS रसीद उपसर्ग',
    allowDiscounts: 'काउंटर छूट',
    discountsAllowedWithCap: 'अनुमत (अधिकतम {{percent}}%)',
    customerAssociation: 'वैकल्पिक ग्राहक लिंक',
    walkInCredit: 'वॉक-इन उधार / खाता',
    counterNotes: 'काउंटर नोट्स',
  },
  isolationHeading: 'वित्तीय पृथक्करण और जीवनचक्र',
  isolationDesc:
    'वॉक-इन POS बिक्री आवर्ती सदस्यताओं, मासिक दूध बिलों, ग्राहक खाता बकाया और रूट डिलीवरी शीट से पूरी तरह अलग रहती है।',
  isolatedTag: 'पृथक',
  isolation: {
    subscriptions: 'आवर्ती दूध सदस्यताएं',
    invoices: 'मासिक ग्राहक चालान',
    ledger: 'ग्राहक खाता / बकाया बही',
    deliveries: 'होम डिलीवरी और पिकअप शीट',
  },
  architectureSummaryTitle: 'नियोजित चरण 8.14 जीवनचक्र',
  statusesLine: 'बिक्री स्थितियां',
  paymentMethodsLine: 'भुगतान माध्यम',
  counter: {
    sectionAria: 'वॉक-इन POS काउंटर कैटलॉग और बिलिंग पूर्वावलोकन',
    offlineNotice:
      'आप ऑफ़लाइन हैं। ड्राफ्ट कार्ट आइटम इस सत्र के लिए सुरक्षित हैं, और नेटवर्क लौटने पर सर्वर बिलिंग कुल की पुनः गणना होगी।',
    viewOnlyCatalogNotice:
      'आपके खाते में केवल पठनीय POS कैटलॉग पहुंच है। काउंटर बिलिंग पूर्वावलोकन के लिए POS बिक्री अनुमति आवश्यक है।',
    priceChangedTitle: 'मानक उत्पाद दर अपडेट की गई',
    priceChangedBody:
      'आपके ड्राफ्ट बिल में एक या अधिक आइटम अब आज से प्रभावी अपडेटेड सर्वर मूल्य का उपयोग कर रहे हैं:',
    dismissBtn: 'हटाएं',
    catalogTitle: 'काउंटर उत्पाद कैटलॉग',
    catalogSubtitle:
      'न्यूनतम मात्रा जोड़ने या निर्धारित चरण इकाइयों में बढ़ाने के लिए उत्पाद पर टैप करें।',
    searchPlaceholder: 'POS उत्पाद नाम या कोड खोजें...',
    categoryFilterAria: 'श्रेणी द्वारा POS उत्पाद फ़िल्टर करें',
    loadingCatalog: 'POS काउंटर कैटलॉग लोड हो रहा है',
    catalogError: 'POS काउंटर कैटलॉग लोड नहीं हो सका।',
    emptyCatalogTitle: 'कोई POS-योग्य उत्पाद नहीं मिला',
    emptyCatalogDesc:
      'अपना खोज फ़िल्टर जांचें या सुनिश्चित करें कि उत्पाद सक्रिय हैं और वॉक-इन POS बिक्री के लिए सक्षम हैं।',
    rateMissing: 'दर गायब',
    minLabel: 'न्यूनतम:',
    inBillQty: 'बिल में: {{qty}}',
    unpricedItemHint: 'बिलिंग से पहले उत्पाद पृष्ठ में आज की सक्रिय दर सेट करें।',
    addStepBtn: 'जोड़ें +{{step}}',
    addToBillBtn: 'बिल में जोड़ें',
    billPreviewTitle: 'ड्राफ्ट बिल और पूर्वावलोकन',
    clearBillBtn: 'ड्राफ्ट साफ़ करें',
    customerHeading: 'ग्राहक',
    walkInMode: 'वॉक-इन',
    registeredMode: 'पंजीकृत',
    walkInOnlyRule: 'केवल वॉक-इन मोड',
    walkInLabelPlaceholder: 'वैकल्पिक वॉक-इन नोट / नाम (उदा., काउंटर #1)',
    clearCustomerAria: 'चयनित ग्राहक बदलें',
    changeCustomerBtn: 'बदलें',
    searchCustomerPlaceholder: 'ग्राहक नाम, कोड, मोबाइल खोजें...',
    searchingCustomers: 'दुकान के ग्राहक खोजे जा रहे हैं...',
    noMatchingCustomers: 'कोई मेल खाने वाला सक्रिय या रोका गया ग्राहक नहीं मिला।',
    emptyCartTitle: 'आपका काउंटर ड्राफ्ट बिल खाली है',
    emptyCartDesc:
      'कुल राशि देखने के लिए कैटलॉग से दूध, दही, पनीर, घी या अन्य उत्पाद चुनें।',
    pricedPerUnit: 'प्रति {{unit}} मूल्य',
    removeItemAria: 'ड्राफ्ट बिल से {{name}} हटाएं',
    decreaseQtyAria: '{{name}} की मात्रा घटाएं',
    qtyInputAria: '{{unit}} में {{name}} की मात्रा',
    increaseQtyAria: '{{name}} की मात्रा बढ़ाएं',
    discountHeading: 'काउंटर छूट',
    discountMaxHint: 'अधिकतम {{percent}}%',
    discountsDisabledByShop:
      'दुकान POS सेटिंग्स में काउंटर छूट बंद हैं।',
    discountsPermissionRestricted:
      'आपके खाते को POS काउंटर छूट लागू करने की अनुमति नहीं है।',
    discountNone: 'कोई नहीं',
    discountFixed: 'निश्चित (₹)',
    discountPercent: 'प्रतिशत (%)',
    discountFixedPlaceholder: '₹ में छूट दर्ज करें (उदा., 10 या 5.50)',
    discountPercentPlaceholder: 'छूट % दर्ज करें (उदा., 5)',
    discountValueAria: 'छूट मान',
    subtotalLabel: 'उप-योग',
    discountLabel: 'लागू छूट',
    totalPayableLabel: 'पूर्वावलोकन कुल',
    calculatingShort: 'गणना हो रही है...',
    refreshPreviewBtn: 'सर्वर पूर्वावलोकन रीफ़्रेश करें',
    previewOnlyDisclaimer:
      'केवल सर्वर-सत्यापित पूर्वावलोकन। इस चरण में कोई बिक्री, भुगतान, चालान या बही प्रविष्टि दर्ज नहीं की जाती है।',
    mobileBarItems: 'ड्राफ्ट बिल में {{count}} आइटम',
    viewBillBtn: 'बिल देखें',
    errors: {
      invalidQty: 'मान्य धनात्मक मात्रा दर्ज करें।',
      belowMin: 'न्यूनतम अनुमत मात्रा {{min}} है।',
      invalidStep:
        'मात्रा {{min}} से {{step}} के गुणज में बढ़नी चाहिए।',
      invalidDiscountPercent:
        'अधिकतम 2 दशमलव स्थानों के साथ मान्य प्रतिशत (0 से 100) दर्ज करें।',
      discountExceedsCap:
        'छूट दुकान की {{percent}}% सीमा से अधिक नहीं हो सकती।',
      previewFailed: 'सर्वर बिलिंग पूर्वावलोकन की गणना नहीं हो सकी।',
    },
  },
  entitlement: {
    blockedNotice: 'प्लेटफ़ॉर्म वॉक-इन POS अधिकार {{status}} है: {{reason}}',
    defaultBlockedReason:
      'यह मॉड्यूल आपके प्लेटफ़ॉर्म अधिकारों में सक्रिय नहीं है।',
    upcomingNotice:
      'वॉक-इन POS अधिकार {{date}} को सक्रिय होने के लिए निर्धारित है।',
    viewSubscriptionLink: 'मॉड्यूल अधिकार देखें',
    platformModuleLine: 'प्लेटफ़ॉर्म अधिकार: {{status}}',
    expiresShort: 'समाप्ति {{date}}',
  },
} as const;

export default posHi;
