import {useCallback, useMemo, useState} from 'react';
import {SocialAuthService} from '../services/SocialAuthService';
import {EmailAuthService} from '../services/EmailAuthService';
import {LoginKitConfig, SignInOptions, SignInResult} from '../types';

interface UseHeadlessSignInProps {
  config: LoginKitConfig;
}

export type HeadlessSignInRequest =
  | {loginMethod: 'google'}
  | {loginMethod: 'apple'}
  | {loginMethod: 'email'; email: string; password: string};

/**
 * Sign-in for an app's own UI (no kit screen or form state). Uses the same
 * services as the kit screens and calls `navigation.onLoginSuccess` only on
 * success, exactly like `useSocialAuth` / `useSignIn`.
 *
 * Pass `options.beforeBackendAuth` to run a check between the provider step
 * and the backend login request; without it sign-in runs as before.
 */
export const useHeadlessSignIn = ({config}: UseHeadlessSignInProps) => {
  const [loading, setLoading] = useState(false);

  const socialAuthService = useMemo(() => {
    return new SocialAuthService(
      config.socialAuth,
      config.apiConfig,
      config.navigation.onGetUserInfo,
    );
  }, [config.socialAuth, config.apiConfig, config.navigation.onGetUserInfo]);

  const emailAuthService = useMemo(() => new EmailAuthService(config), [config]);

  const signIn = useCallback(
    async (
      request: HeadlessSignInRequest,
      options?: SignInOptions,
    ): Promise<SignInResult> => {
      setLoading(true);
      try {
        let result: SignInResult;
        if (request.loginMethod === 'google') {
          result = await socialAuthService.signInWithGoogle(options);
        } else if (request.loginMethod === 'apple') {
          result = await socialAuthService.signInWithApple(options);
        } else {
          result = await emailAuthService.signInWithEmail(
            'tempName',
            request.email,
            'tempName',
            request.password,
            options,
          );
        }

        if (result.success && result.user) {
          config.navigation.onLoginSuccess();
        }
        return result;
      } catch (error) {
        return {
          success: false,
          error: (error as Error)?.message || 'Sign-in failed',
        };
      } finally {
        setLoading(false);
      }
    },
    [socialAuthService, emailAuthService, config.navigation],
  );

  return {loading, signIn};
};
