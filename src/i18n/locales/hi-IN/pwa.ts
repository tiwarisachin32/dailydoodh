const pwaHi = {
  banners: {
    offlineLead: 'आप ऑफ़लाइन हैं।',
    offlineDetail:
      'डिलीवरी अपडेट, भुगतान और बिल सहेजने के लिए सक्रिय इंटरनेट कनेक्शन आवश्यक है; ऑफ़लाइन रहने पर ये सहेजे नहीं जाएंगे।',
    backOnline: 'फिर से ऑनलाइन — आपका कनेक्शन बहाल हो गया है।',
    connectingLead: 'DailyDoodh से जुड़ रहा है…',
    connectingDetail: 'सर्वर शुरू हो रहा है; इसमें कुछ सेकंड लग सकते हैं।',
    updateReadyTitle: 'ऐप अपडेट तैयार है',
    updateDeferred: 'रीलोड करने से पहले सक्रिय सेव पूरा होने की प्रतीक्षा हो रही है।',
    updateReadyDetail: 'नवीनतम DailyDoodh संस्करण पाने के लिए सुविधा अनुसार रीलोड करें।',
    savingInProgress: 'सहेजा जा रहा है...',
    updating: 'अपडेट हो रहा है...',
    reloadToUpdate: 'अपडेट के लिए रीलोड करें',
    dismissUpdateAria: 'अपडेट सूचना बंद करें',
  },
  install: {
    bannerAria: 'DailyDoodh ऐप इंस्टॉल करें',
    title: 'DailyDoodh इंस्टॉल करें',
    menuTitle: 'DailyDoodh ऐप इंस्टॉल करें',
    iosMenuSubtitle: 'Safari से iPhone होम स्क्रीन पर जोड़ें',
    androidMenuSubtitle: 'अपनी होम स्क्रीन से तुरंत खोलें',
    iosBannerSubtitle: 'तेज़ फ़ुल-स्क्रीन उपयोग के लिए अपने iPhone होम स्क्रीन पर जोड़ें।',
    androidBannerSubtitle: 'दैनिक डिलीवरी और बिलिंग के लिए अपनी होम स्क्रीन पर इंस्टॉल करें।',
    notNow: 'अभी नहीं',
    howToInstall: 'इंस्टॉल कैसे करें',
    installApp: 'ऐप इंस्टॉल करें',
    installShort: 'इंस्टॉल',
    iosModalTitle: 'iPhone पर DailyDoodh इंस्टॉल करें',
    iosModalSubtitle: 'Safari के माध्यम से होम स्क्रीन पर जोड़ें',
    closeInstructionsAria: 'इंस्टॉल निर्देश बंद करें',
    iosStep1Title: 'Safari में Share बटन दबाएं',
    iosStep1BeforeIcon: 'नीचे या ऊपर Safari बार में',
    iosStep1AfterIcon: 'आइकन देखें।',
    iosStep2Title: '“Add to Home Screen” चुनें',
    iosStep2BeforeIcon: 'नीचे स्क्रॉल करें और टैप करें',
    iosStep2AfterIcon: 'Add to Home Screen।',
    iosStep3Title: 'पूरा करने के लिए “Add” दबाएं',
    iosStep3Body:
      'DailyDoodh सीधे आपकी होम स्क्रीन से फ़ुल-स्क्रीन मोड में खुलेगा।',
    dontShow7Days: '7 दिनों तक फिर न दिखाएं',
    gotIt: 'समझ गया',
  },
  router: {
    loadingWorkspace: 'आपका कार्यक्षेत्र लोड हो रहा है...',
    loadingTakingLongTitle: 'उम्मीद से अधिक समय लग रहा है',
    loadingTakingLongBody:
      'सर्वर शुरू हो रहा है या आपका इंटरनेट धीमा है। आप प्रतीक्षा कर सकते हैं या ऐप रीलोड कर सकते हैं।',
    chunkUpdateTitle: 'ऐप अपडेट उपलब्ध है',
    pageErrorTitle: 'यह पेज खुल नहीं सका',
    chunkUpdateBody: 'DailyDoodh का नया संस्करण जारी किया गया है। जारी रखने के लिए कृपया रीलोड करें।',
    pageErrorBody: 'इस स्क्रीन को लोड करते समय कुछ त्रुटि हुई। कृपया पुनः प्रयास करें या रीलोड करें।',
    reloadApp: 'ऐप रीलोड करें',
    tryAgain: 'पुनः प्रयास करें',
  },
  native: {
    pressBackAgainToExit: 'बाहर निकलने के लिए फिर से बैक दबाएं',
  },
  nativeDocs: {
    pdfReadyTitle: 'PDF आपके फ़ोन पर तैयार है',
    pdfReadyBody:
      'PDF व्यूअर में खोलने या WhatsApp से भेजने के लिए देखें / शेयर करें चुनें, या कॉपी रखने के लिए सेव करें दबाएं।',
    openInViewer: 'PDF ऐप में खोलें',
    shareOrOpen: 'देखें / शेयर करें',
    shareDocument: 'दस्तावेज़ शेयर करें',
    shareQr: 'QR शेयर करें',
    opening: 'खुल रहा है...',
    save: 'सेव करें',
    saveToDevice: 'डिवाइस में सेव करें',
    savedTo: '{{location}} में सेव किया गया',
    sharedFallback: 'इस दस्तावेज़ को सेव करने या देखने के लिए डिवाइस विकल्प खोले गए।',
    noViewerOrShare:
      'इस डिवाइस पर कोई उपयुक्त PDF व्यूअर या शेयर विकल्प नहीं मिला। कॉपी रखने के लिए सेव करें आज़माएं।',
  },
  nativeWhatsApp: {
    unavailableFallback:
      'इस डिवाइस पर WhatsApp उपलब्ध नहीं है। इसके बजाय संदेश कॉपी करें या PDF शेयर करें।',
    invalidRecipient:
      'ग्राहक का WhatsApp नंबर या संदेश सत्यापित नहीं किया जा सका।',
  },
  nativeUpi: {
    unavailable:
      'इस डिवाइस पर कोई उपयुक्त UPI ऐप नहीं मिला। मैन्युअल भुगतान के लिए ऊपर दी गई UPI ID कॉपी करें।',
    invalidConfig:
      'इस दुकान का UPI लिंक अमान्य है और सुरक्षित रूप से खोला नहीं जा सकता।',
    returnedUnverified:
      'भुगतान अपने-आप सत्यापित नहीं होता है। आपकी दुकान प्राप्ति की पुष्टि करने के बाद ही बैलेंस अपडेट करेगी।',
  },
} as const;

export default pwaHi;
