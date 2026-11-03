import {useState, useCallback} from 'react';
import {Platform} from 'react-native';
import {launchImageLibrary, type ImageLibraryOptions} from 'react-native-image-picker';
import {IUserInfo, LoginKitConfig} from '../types';
import {SocialAuthService} from '../services/SocialAuthService';
import {UserLogoutService} from '../services/UserLogoutService';
import {userManager} from '../managers/UserManager';
import {useCurrentUser} from './useCurrentUser';

interface UseAccountSettingsProps {
  config: LoginKitConfig;
}

interface UseAccountSettingsReturn {
  // State
  currentUser: IUserInfo | null;
  isLoading: boolean;
  showProfilePhotoCropper: boolean;
  showEditNameModal: boolean;
  pendingPhotoUri: string | null;

  // Alert states
  visibleNoProfilePhotoAlert: boolean;
  visibleSelectPhotoErrorAlert: boolean;
  visibleInvalidNameAlert: boolean;
  visibleNameUpdateSuccessAlert: boolean;
  visibleNameUpdateErrorAlert: boolean;

  // Handlers
  handleEditProfilePhoto: () => void;
  handleSelectFromGallery: () => void;
  handleUpdateName: (newName: string) => void;
  handleLogout: () => void;

  // Setters
  setShowProfilePhotoCropper: (show: boolean) => void;
  setShowEditNameModal: (show: boolean) => void;
  setPendingPhotoUri: (uri: string | null) => void;
  setVisibleNoProfilePhotoAlert: (visible: boolean) => void;
  setVisibleSelectPhotoErrorAlert: (visible: boolean) => void;
  setVisibleInvalidNameAlert: (visible: boolean) => void;
  setVisibleNameUpdateSuccessAlert: (visible: boolean) => void;
  setVisibleNameUpdateErrorAlert: (visible: boolean) => void;
}

export const useAccountSettings = ({
  config,
}: UseAccountSettingsProps): UseAccountSettingsReturn => {
  // Use custom hook for user management
  const { currentUser } = useCurrentUser();
  
  // State
  const [isLoading, setIsLoading] = useState(false);
  const [showProfilePhotoCropper, setShowProfilePhotoCropper] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);

  // Alert states
  const [visibleNoProfilePhotoAlert, setVisibleNoProfilePhotoAlert] = useState(false);
  const [visibleSelectPhotoErrorAlert, setVisibleSelectPhotoErrorAlert] = useState(false);
  const [visibleInvalidNameAlert, setVisibleInvalidNameAlert] = useState(false);
  const [visibleNameUpdateSuccessAlert, setVisibleNameUpdateSuccessAlert] = useState(false);
  const [visibleNameUpdateErrorAlert, setVisibleNameUpdateErrorAlert] = useState(false);

  // Initialize services
  const socialAuthService = new SocialAuthService(
    config.socialAuth,
    config.apiConfig,
  );

  const userLogoutService = new UserLogoutService(
    config.apiConfig?.baseUrl,
    config.apiConfig?.endpoints.logout,
  );

  /**
   * Handle editing current profile photo (re-crop existing photo)
   */
  const handleEditProfilePhoto = async (): Promise<void> => {
    if (!currentUser?.photo) {
      setVisibleNoProfilePhotoAlert(true);
      return;
    }

    try {
      setPendingPhotoUri(currentUser.photo);
      setShowProfilePhotoCropper(true);
    } catch (error) {
      console.error('Error preparing profile photo for editing:', error);
      setVisibleSelectPhotoErrorAlert(true);
    }
  };

  const handleSelectFromGallery = async (): Promise<void> => {
    // The system picker grants access to the selected file; full-library access
    // is not required, including when the host's gallery permission is denied.
    await handleSelectFromGalleryAccess();
  };
  /**
   * Handle selecting photo from device gallery
   */
  const handleSelectFromGalleryAccess = async (): Promise<void> => {
    try {
      setIsLoading(true);

      // Android supports conversionQuality, but 8.3.0 omits it from its TS types.
      const options: ImageLibraryOptions & {conversionQuality: number} = {
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.8,
        conversionQuality: 0.8,
        assetRepresentationMode: 'compatible',
        includeBase64: false,
        includeExtra: false,
      };
      const result = await launchImageLibrary(options);
      if (result.didCancel) return;
      if (result.errorCode) {
        throw new Error(result.errorMessage || `Gallery picker failed: ${result.errorCode}`);
      }
      const photoUri = result.assets?.[0]?.uri;
      if (!photoUri) throw new Error('Selected gallery photo has no file URI');

      // PHPicker can resolve before its dismissal animation finishes. Let it
      // close before presenting our existing profile cropper modal on iOS.
      if (Platform.OS === 'ios') {
        await new Promise<void>(resolve => setTimeout(resolve, 400));
      }
      setPendingPhotoUri(photoUri);
      setShowProfilePhotoCropper(true);
    } catch (error: unknown) {
      console.error('Error selecting photo from gallery:', error);
      setVisibleSelectPhotoErrorAlert(true);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle updating user name
   */
  const handleUpdateName = async (newName: string): Promise<void> => {
    if (!newName.trim()) {
      setVisibleInvalidNameAlert(true);
      return;
    }

    try {
      setIsLoading(true);
      await userManager.updateUserName(newName.trim(), config.navigation.onUserNameUpdate);
      setShowEditNameModal(false);
      setVisibleNameUpdateSuccessAlert(true);
    } catch (error) {
      console.error('Error updating user name:', error);
      setVisibleNameUpdateErrorAlert(true);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle user logout
   */
  const handleLogout = useCallback(async () => {
    try {
      if (currentUser?.providerId === 'google.com') {
        await socialAuthService.useGoogleAuthOut();
      } else if (currentUser?.providerId === 'apple.com') {
        await socialAuthService.revokeAppleSignIn();
      } else if (
        currentUser?.providerId === 'userSignIn' ||
        currentUser?.providerId === 'userRegister'
      ) {
        if (!currentUser?.idToken) {
          throw new Error('idToken is null! Cannot log out.');
        }
        await userLogoutService.logout(currentUser.idToken);
      }

      // Clear user data (this will also clear the session token)
      await userManager.clearCurrentUser();

      // Call navigation logout callback if provided
      if (config.navigation.onLogout) {
        config.navigation.onLogout();
      }
    } catch (error) {
      console.error('Error signing out:', error);
    }
  }, [
    currentUser,
    socialAuthService,
    userLogoutService,
    config.navigation.onLogout,
  ]);

  return {
    // State
    currentUser,
    isLoading,
    showProfilePhotoCropper,
    showEditNameModal,
    pendingPhotoUri,

    // Alert states
    visibleNoProfilePhotoAlert,
    visibleSelectPhotoErrorAlert,
    visibleInvalidNameAlert,
    visibleNameUpdateSuccessAlert,
    visibleNameUpdateErrorAlert,

    // Handlers
    handleEditProfilePhoto,
    handleSelectFromGallery,
    handleUpdateName,
    handleLogout,

    // Setters
    setShowProfilePhotoCropper,
    setShowEditNameModal,
    setPendingPhotoUri,
    setVisibleNoProfilePhotoAlert,
    setVisibleSelectPhotoErrorAlert,
    setVisibleInvalidNameAlert,
    setVisibleNameUpdateSuccessAlert,
    setVisibleNameUpdateErrorAlert,
  };
};
