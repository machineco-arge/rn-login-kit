import {PreAuthCredential, SignInOptions, SignInResult} from '../types';

/** `beforeBackendAuth` resolved `false`: the login request was not sent. */
export const PRE_AUTH_REJECTED = 'PRE_AUTH_REJECTED';
/** `beforeBackendAuth` threw or rejected: the login request was not sent. */
export const PRE_AUTH_FAILED = 'PRE_AUTH_FAILED';

/**
 * Runs the optional gate before the backend login request.
 * Returns `null` to continue, or the failed result to return instead.
 */
export const runBeforeBackendAuth = async (
  options: SignInOptions | undefined,
  credential: PreAuthCredential,
): Promise<SignInResult | null> => {
  if (!options?.beforeBackendAuth) return null;

  let allowed: boolean;
  try {
    allowed = await options.beforeBackendAuth(credential);
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || 'Pre-auth check failed',
      errorCode: PRE_AUTH_FAILED,
    };
  }

  return allowed === true
    ? null
    : {success: false, error: 'Pre-auth check rejected', errorCode: PRE_AUTH_REJECTED};
};
