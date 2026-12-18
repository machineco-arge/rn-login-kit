// Main Screens
export {LoginScreen} from './screens/LoginScreen';
export {RegisterScreen} from './screens/RegisterScreen';
export {AccountScreen} from './screens/AccountScreen';
export {LanguageScreen} from './screens/LanguageScreen';
export {DarkLightModeScreen} from './screens/DarkLightModeScreen';
export {SignInScreen} from './screens/SignInScreen';
export {HelpsFAQsScreen} from './screens/HelpsFAQsScreen';
export {ProfileSettingsScreen} from './screens/ProfileSettingsScreen';
export {TermsPoliciesScreen} from './screens/TermsPoliciesScreen';

// Main Components
export {SocialLogin} from './components/SocialLogin';
export {PrivacyPolicy} from './components/PrivacyPolicy';
export {TextInputsLogin} from './components/TextInputsLogin';
export {LoadingIndicator} from './components/LoadingIndicator';
export {HaveAnAccount} from './components/HaveAnAccount';
export {OrComponent} from './components/OrComponent';
export {ProfilePhotoCropper} from './components/ProfilePhotoCropper';
export {IconSet} from './components/IconSet';
export {CustomAlert} from './components/CustomAlert';
export {CustomBottomSheet} from './components/CustomBottomSheet';
export {TextInputModal} from './components/TextInputModal';
export {DualPasswordInputModal} from './components/DualPasswordInputModal';
export type {DualPasswordSubmitValues} from './components/DualPasswordInputModal';
export {resolveAuthErrorMessage, extractAuthApiError} from './utils/authApiErrors';
export type {AuthApiErrorPayload} from './utils/authApiErrors';
export {MenuItems} from './components/MenuItems';

// Configuration and I18n
export {initializeI18nWithCdn, loginKitI18n} from './config/i18n';

// Services
export {SocialAuthService} from './services/SocialAuthService';
export {EmailAuthService} from './services/EmailAuthService';
export {UserLogoutService} from './services/UserLogoutService';
export {
  TranslationService,
  translationService,
} from './services/TranslationService';

// Managers
export {userManager} from './managers/UserManager';
export {userNameManager} from './managers/UserNameManager';
export {profilePhotoManager} from './managers/ProfilePhotoManager';
export {uriManager} from './managers/UriManager';

// Hooks
export {useAuthBottomSheet, AuthBottomSheetProvider} from './hooks/AuthBottomSheetContext';
export {useSignIn} from './hooks/useSignIn';
export {useRegister} from './hooks/useRegister';
export {useForgotPassword} from './hooks/useForgotPassword';
export {useSocialAuth} from './hooks/useSocialAuth';
export {useAccountSettings} from './hooks/useAccountSettings';
export {useProfilePhotoCropper} from './hooks/useProfilePhotoCropper';
export {useCurrentUser} from './hooks/useCurrentUser';
export {useLoginKitTranslation} from './hooks/useLoginKitTranslation';
export {useAutoTranslation} from './hooks/useAutoTranslation';
export {useDarkLightMode} from './hooks/useDarkLightMode';
export {useThemeContext, ThemeProvider} from './hooks/useThemeContext';
export {useProfileSettings} from './hooks/useProfileSettings';
export {usePrivacyCheck} from './hooks/usePrivacyCheck';
export {usePrivacyCheckSocial} from './hooks/usePrivacyCheckSocial';
export {useHeadlessSignIn} from './hooks/useHeadlessSignIn';
export type {HeadlessSignInRequest} from './hooks/useHeadlessSignIn';

// Apple sign-in without an email
export {NO_EMAIL_PROVIDED} from './utils/appleEmail';

// Pre-auth gate
export {PRE_AUTH_REJECTED, PRE_AUTH_FAILED} from './utils/preAuth';

// Types
export type {
  LoginKitConfig,
  LoginKitTheme,
  LoginKitThemeColors,
  ThemeOverrides,
  SocialAuthConfig,
  NavigationConfig,
  LogoConfig,
  PrivacyConfig,
  LocalizationConfig,
  ScreenProps,
  IUserInfo,
  UserProfileInfo,
  AppTranslationResources,
  TranslationConfig,
  EmailAuthConfig,
  IMenuItemsProps,
  ProfileSettigsProps,
  TermsPoliciesProps,
  PreAuthCredential,
  BeforeBackendAuth,
  SignInOptions,
  SignInResult,
} from './types';
export type { Theme, ThemeContextType } from './hooks/useThemeContext';

// Utility functions
export {
  createDefaultTheme,
  createLightTheme,
  createDarkTheme,
} from './utils/themes';
export {createDefaultConfig} from './utils/config';
export {
  createLoginScreenStyles,
  createSignInScreenStyles,
  createRegisterScreenStyles,
  createAccountScreenStyles,
  createStyleProfilePhotoCropper,
  createLanguageScreenStyles,
  createDarkLightModeScreenStyles,
  createCustomAlertStyles,
  createHelpsFAQsScreenStyles,
  createStyleProfileSettings,
  createTermsPolicyStyles,
  createCustomBottomSheetStyles,
  createTextInputModalStyles,
} from './utils/styles';
