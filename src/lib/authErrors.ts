export function getAuthError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account was found for this email.',
    'auth/email-already-in-use': 'An account already uses this email. Sign in or reset the password.',
    'auth/weak-password': 'Use a stronger password of at least six characters.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Wait a while and retry.',
    'auth/network-request-failed': 'Network unavailable. Check your connection and retry.',
  };
  return (code && messages[code]) || (error instanceof Error ? error.message : 'Authentication failed. Please retry.');
}
