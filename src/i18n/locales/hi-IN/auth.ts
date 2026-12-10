const authHi = {
  login: {
    title: 'अपने खाते में साइन इन करें',
    subtitle: 'अपना पंजीकृत मोबाइल नंबर या ईमेल पता दर्ज करें।',
    identifierLabel: 'मोबाइल नंबर या ईमेल',
    identifierPlaceholder: '9876543210 या owner@dairy.in',
    passwordLabel: 'पासवर्ड',
    passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
    showPassword: 'पासवर्ड दिखाएं',
    hidePassword: 'पासवर्ड छिपाएं',
    submit: 'साइन इन करें',
    submitting: 'साइन इन हो रहा है...',
    provisionedNote: 'दुकान के खाते आपके DailyDoodh प्लेटफ़ॉर्म एडमिनिस्ट्रेटर द्वारा बनाए जाते हैं।',
    errors: {
      identifierRequired: 'कृपया अपना पंजीकृत मोबाइल नंबर या ईमेल दर्ज करें।',
      passwordRequired: 'कृपया अपना पासवर्ड दर्ज करें।',
      signInFailed: 'अभी साइन इन नहीं हो पा रहा है। कृपया पुनः प्रयास करें।',
      cookieIframeHint:
        'ब्राउज़र गोपनीयता सेटिंग्स के कारण एम्बेडेड प्रीव्यू iframe में क्रॉस-साइट कुकीज़ ब्लॉक हो सकती हैं। फ़र्स्ट-पार्टी कुकी लॉगिन के लिए ऐप को अलग टैब में खोलें।',
      cookieBrowserHint: 'कृपया सुनिश्चित करें कि इस साइट के लिए कुकीज़ अनुमति प्राप्त हैं और पुनः प्रयास करें।',
      openStandaloneTab: 'अलग टैब में खोलें',
    },
    dbPendingTitle: 'डेटाबेस कनेक्शन लंबित है',
    dbUnconfigured:
      'MONGODB_URI अभी सेट नहीं है। सर्वर एनवायरनमेंट वेरिएबल्स में MongoDB Atlas कॉन्फ़िगर करें और सुपर एडमिन इनिशियलाइज़ेशन स्क्रिप्ट चलाएं।',
    dbUnreachable:
      'अभी MongoDB से संपर्क नहीं हो पा रहा है। MONGODB_URI और Atlas नेटवर्क एक्सेस जांचें।',
    serverWakingTitle: 'सर्वर शुरू हो रहा है',
    serverWakingDescription:
      'कनेक्शन टाइम आउट हुआ या सर्वर शुरू हो रहा है। कृपया कुछ क्षण प्रतीक्षा करें और पुनः प्रयास करें।',
  },
  forcePassword: {
    title: 'अपना नया पासवर्ड सेट करें',
    subtitleWithName: 'स्वागत है, {{name}}। आगे बढ़ने से पहले कृपया अपना अस्थायी पासवर्ड बदलें।',
    subtitleGeneric: 'स्वागत है। आगे बढ़ने से पहले कृपया अपना अस्थायी पासवर्ड बदलें।',
    currentLabel: 'अस्थायी / वर्तमान पासवर्ड',
    newLabel: 'नया पासवर्ड',
    newPlaceholder: 'कम से कम 8 अक्षर, अक्षर और अंक',
    confirmLabel: 'नए पासवर्ड की पुष्टि करें',
    showPasswords: 'पासवर्ड दिखाएं',
    hidePasswords: 'पासवर्ड छिपाएं',
    submit: 'पासवर्ड सहेजें और आगे बढ़ें',
    submitting: 'पासवर्ड अपडेट हो रहा है...',
    signOutInstead: 'इसके बजाय साइन आउट करें',
    errors: {
      bothRequired: 'वर्तमान और नया पासवर्ड दोनों आवश्यक हैं।',
      minLength: 'नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
      letterAndNumber: 'नए पासवर्ड में कम से कम एक अक्षर और एक अंक होना चाहिए।',
      mismatch: 'नया पासवर्ड और पुष्टि मेल नहीं खाते।',
      updateFailed: 'पासवर्ड अपडेट नहीं हो सका। कृपया पुनः प्रयास करें।',
    },
  },
  changePasswordModal: {
    title: 'पासवर्ड बदलें',
    currentLabel: 'वर्तमान पासवर्ड',
    newLabel: 'नया पासवर्ड',
    newPlaceholder: 'कम से कम 8 अक्षर, अक्षर और अंक',
    confirmLabel: 'नए पासवर्ड की पुष्टि करें',
    submit: 'पासवर्ड अपडेट करें',
    saving: 'सहेजा जा रहा है...',
    errors: {
      allRequired: 'कृपया सभी पासवर्ड फ़ील्ड भरें।',
      mismatch: 'नया पासवर्ड और पुष्टि मेल नहीं खाते।',
      updateFailed: 'पासवर्ड अपडेट नहीं हो सका।',
    },
  },
  shell: {
    collapseSidebar: 'साइडबार समेटें',
    expandSidebar: 'साइडबार फैलाएं',
    changePassword: 'पासवर्ड बदलें',
    signOut: 'साइन आउट',
    shopSettings: 'दुकान सेटिंग्स',
    primaryNavigation: 'मुख्य नेविगेशन',
    mobileNavigation: 'मोबाइल नेविगेशन',
  },
} as const;

export default authHi;
