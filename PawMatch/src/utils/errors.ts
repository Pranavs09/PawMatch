export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (
    error !== null &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return 'Something went wrong';
  }
}

/** Extra context for Supabase `signInWithPassword` failures (alerts often swallowed the real message). */
export function describeAuthSignInError(error: unknown): string {
  const msg = getErrorMessage(error);
  const code =
    error !== null && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  if (code === 'email_not_confirmed' || /email.*confirm|not.*confirm/i.test(msg)) {
    return `${msg}\n\nFor development: Supabase Dashboard → Authentication → Providers → Email → disable “Confirm email”, or open the confirmation link in your inbox.`;
  }

  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) {
    return `${msg}\n\nCheck email/password, trim accidental spaces, and confirm the user exists (e.g. run npm run seed:test-users with SUPABASE_SERVICE_ROLE_KEY). New sign-ups must confirm email if that setting is on.`;
  }

  return msg;
}
