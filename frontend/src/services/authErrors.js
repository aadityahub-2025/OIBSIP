const authErrorMessages = {
  "auth/email-already-in-use": "An account already exists with this email address.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Use a stronger password with at least 8 characters.",
  "auth/password-does-not-meet-requirements":
    "Password does not meet Firebase security requirements.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/user-not-found": "No account was found with this email address.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/network-request-failed": "A network error occurred. Check your connection and try again.",
  "auth/too-many-requests": "Too many attempts were made. Please wait and try again.",
  "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase Authentication.",
  "auth/configuration-not-found":
    "Firebase Authentication is not configured for this project.",
  "auth/unauthorized-domain":
    "This domain is not authorized in Firebase Authentication settings.",
  "permission-denied":
    "Database permission denied. Check Firestore rules or backend configuration.",
  unavailable: "The service is temporarily unavailable. Please try again.",
};

export function getAuthErrorMessage(error, fallback = "Authentication failed. Please try again.") {
  if (error?.code && authErrorMessages[error.code]) {
    return authErrorMessages[error.code];
  }
  if (error?.status && error?.message) {
    return error.message;
  }
  return fallback;
}
