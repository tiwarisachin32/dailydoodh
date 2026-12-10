const authEn = {
  login: {
    title: 'Sign in to your account',
    subtitle: 'Use your registered mobile number or email address.',
    identifierLabel: 'Mobile Number or Email',
    identifierPlaceholder: '9876543210 or owner@dairy.in',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    submit: 'Sign In',
    submitting: 'Signing in...',
    provisionedNote: 'Shop accounts are provisioned by your DailyDoodh platform administrator.',
    errors: {
      identifierRequired: 'Please enter your registered mobile number or email.',
      passwordRequired: 'Please enter your password.',
      signInFailed: 'Unable to sign in right now. Please try again.',
      cookieIframeHint:
        'Embedded preview iframes can block cross-site cookies depending on browser privacy settings. Open the app in a standalone tab for first-party cookie login.',
      cookieBrowserHint: 'Please ensure cookies are allowed for this site and try again.',
      openStandaloneTab: 'Open Standalone Tab',
    },
    dbPendingTitle: 'Database connection pending',
    dbUnconfigured:
      'MONGODB_URI is not set yet. Configure MongoDB Atlas in server environment variables and run the Super Admin initialization script.',
    dbUnreachable:
      'Unable to reach MongoDB right now. Verify MONGODB_URI and Atlas network access.',
    serverWakingTitle: 'Server is starting up',
    serverWakingDescription:
      'Connection timed out or the server is waking up. Please wait a moment and retry.',
  },
  forcePassword: {
    title: 'Set your new password',
    subtitleWithName: 'Welcome, {{name}}. Please change your temporary password before continuing.',
    subtitleGeneric: 'Welcome. Please change your temporary password before continuing.',
    currentLabel: 'Temporary / Current Password',
    newLabel: 'New Password',
    newPlaceholder: 'Min 8 characters, letters & numbers',
    confirmLabel: 'Confirm New Password',
    showPasswords: 'Show passwords',
    hidePasswords: 'Hide passwords',
    submit: 'Save Password & Continue',
    submitting: 'Updating Password...',
    signOutInstead: 'Sign out instead',
    errors: {
      bothRequired: 'Both current and new passwords are required.',
      minLength: 'New password must be at least 8 characters long.',
      letterAndNumber: 'New password must include at least one letter and one number.',
      mismatch: 'New password and confirmation do not match.',
      updateFailed: 'Unable to update password. Please try again.',
    },
  },
  changePasswordModal: {
    title: 'Change Password',
    currentLabel: 'Current Password',
    newLabel: 'New Password',
    newPlaceholder: 'Min 8 chars, letters & numbers',
    confirmLabel: 'Confirm New Password',
    submit: 'Update Password',
    saving: 'Saving...',
    errors: {
      allRequired: 'Please complete all password fields.',
      mismatch: 'New password and confirmation do not match.',
      updateFailed: 'Unable to update password.',
    },
  },
  shell: {
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    changePassword: 'Change Password',
    signOut: 'Sign Out',
    shopSettings: 'Shop Settings',
    primaryNavigation: 'Primary Navigation',
    mobileNavigation: 'Mobile Navigation',
  },
} as const;

export default authEn;
