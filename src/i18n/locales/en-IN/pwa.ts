const pwaEn = {
  banners: {
    offlineLead: 'You are offline.',
    offlineDetail:
      'Delivery updates, payments, and bills require an active internet connection and will not save while offline.',
    backOnline: 'Back online — your connection has been restored.',
    connectingLead: 'Connecting to DailyDoodh…',
    connectingDetail: 'The server is waking up; this can take a few seconds.',
    updateReadyTitle: 'App update ready',
    updateDeferred: 'Waiting for active save to finish before reloading.',
    updateReadyDetail: 'Reload when convenient to get the latest DailyDoodh version.',
    savingInProgress: 'Saving in progress...',
    updating: 'Updating...',
    reloadToUpdate: 'Reload to Update',
    dismissUpdateAria: 'Dismiss update notification',
  },
  install: {
    bannerAria: 'Install DailyDoodh App',
    title: 'Install DailyDoodh',
    menuTitle: 'Install DailyDoodh App',
    iosMenuSubtitle: 'Add to iPhone Home Screen via Safari',
    androidMenuSubtitle: 'Quick launch from your home screen',
    iosBannerSubtitle: 'Add to your iPhone Home Screen for fast full-screen access.',
    androidBannerSubtitle: 'Install on your home screen for faster daily deliveries & billing.',
    notNow: 'Not now',
    howToInstall: 'How to Install',
    installApp: 'Install App',
    installShort: 'Install',
    iosModalTitle: 'Install DailyDoodh on iPhone',
    iosModalSubtitle: 'Add to your Home Screen via Safari',
    closeInstructionsAria: 'Close install instructions',
    iosStep1Title: 'Tap the Share button in Safari',
    iosStep1BeforeIcon: 'Look for',
    iosStep1AfterIcon: 'in the bottom or top Safari bar.',
    iosStep2Title: 'Choose “Add to Home Screen”',
    iosStep2BeforeIcon: 'Scroll down and tap',
    iosStep2AfterIcon: 'Add to Home Screen.',
    iosStep3Title: 'Tap “Add” to finish',
    iosStep3Body:
      'DailyDoodh will open in full-screen standalone mode right from your Home Screen.',
    dontShow7Days: "Don't show again for 7 days",
    gotIt: 'Got it',
  },
  router: {
    loadingWorkspace: 'Loading your workspace...',
    loadingTakingLongTitle: 'Taking longer than expected',
    loadingTakingLongBody:
      'The server may be waking up or your connection is slow. You can wait or reload.',
    chunkUpdateTitle: 'App update available',
    pageErrorTitle: 'Unable to open this page',
    chunkUpdateBody: 'A newer version of DailyDoodh was deployed. Please reload to continue.',
    pageErrorBody: 'Something went wrong while loading this screen. Please retry or reload.',
    reloadApp: 'Reload App',
    tryAgain: 'Try Again',
  },
  native: {
    pressBackAgainToExit: 'Press back again to exit',
  },
  nativeDocs: {
    pdfReadyTitle: 'PDF ready on your phone',
    pdfReadyBody:
      'Choose View / Share to open this PDF in a viewer app or send it via WhatsApp, or tap Save to keep a copy on your device.',
    openInViewer: 'View in PDF App',
    shareOrOpen: 'View / Share',
    shareDocument: 'Share Document',
    shareQr: 'Share QR',
    opening: 'Opening...',
    save: 'Save',
    saveToDevice: 'Save to Device',
    savedTo: 'Saved to {{location}}',
    sharedFallback: 'Opened device options to save or view this document.',
    noViewerOrShare:
      'No compatible PDF viewer or share option was found on this device. Try Save to keep a copy.',
  },
  nativeWhatsApp: {
    unavailableFallback:
      'WhatsApp is not available on this device. Copy the message or use Share PDF instead.',
    invalidRecipient:
      'The customer WhatsApp number or message could not be validated.',
  },
  nativeUpi: {
    unavailable:
      'No compatible UPI app was found on this device. Copy the UPI ID above to pay manually.',
    invalidConfig:
      'This shop UPI link is invalid and cannot be opened safely.',
    returnedUnverified:
      'Payment is not verified automatically. Your shop confirms receipt before updating your balance.',
  },
} as const;

export default pwaEn;
