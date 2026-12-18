import AsyncStorage from '@react-native-async-storage/async-storage';
import { IUserInfo, UserInitializationCallback, UserProfileInfo } from '../types';
import { userNameManager } from './UserNameManager';

type UserUpdateListener = (user: IUserInfo | null) => void;

class UserManager {
  private static instance: UserManager;
  private currentUser: IUserInfo | null = null;
  private sessionVersion = 0;
  private listeners: Set<UserUpdateListener> = new Set();
  private userInitializationCallback: UserInitializationCallback | null = null;


  private constructor() {}

  static getInstance(): UserManager {
    if (!UserManager.instance) {
      UserManager.instance = new UserManager();
    }
    return UserManager.instance;
  }

  /**
   * Set callback for user-dependent services initialization
   * This allows the main app to initialize app-specific services when user is loaded
   */
  setUserInitializationCallback(callback: UserInitializationCallback | null): void {
    this.userInitializationCallback = callback;
  }

  /**
   * Subscribe to user updates
   */
  subscribe(listener: UserUpdateListener): () => void {
    this.listeners.add(listener);
    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of user updates
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.currentUser);
      } catch (error) {
        console.error('Error in user update listener:', error);
      }
    });
  }

  /**
   * Initialize the user manager by loading user info from storage
   */
  async initialize(): Promise<void> {
    const version = this.sessionVersion;
    try {
      const [storedUserInfo, activeToken] = await Promise.all([
        AsyncStorage.getItem('userInfo'),
        AsyncStorage.getItem('userToken'),
      ]);
      // A remembered profile is not an active session. Logout also invalidates
      // restores that were already reading storage before the account was cleared.
      if (version !== this.sessionVersion) return;
      if (!activeToken || !storedUserInfo) {
        this.currentUser = null;
        return;
      }
      if (storedUserInfo) {
        this.currentUser = JSON.parse(storedUserInfo);

        if (this.currentUser?.photo?.startsWith('file://')) {
          this.currentUser.photo = null;
          await AsyncStorage.setItem('userInfo', JSON.stringify(this.currentUser));
        }

        // Notify listeners after initialization
        this.notifyListeners();
        
        // Initialize user-dependent services
        await this.initializeUserDependentServices();
      }
    } catch (error) {
      console.error('Error initializing UserManager:', error);
      if (version === this.sessionVersion) this.currentUser = null;
    }
  }

  /**
   * Initialize services that depend on user being logged in
   * Calls the app-specific initialization callback if provided
   */
  private async initializeUserDependentServices(): Promise<void> {
    try {
      // Call app-specific user initialization callback if provided
      if (this.userInitializationCallback) {
        await this.userInitializationCallback();
      }
      
      console.log('User-dependent services initialized');
    } catch (error) {
      console.error('Error initializing user-dependent services:', error);
    }
  }

  /**
   * Get the current user information
   */
  getCurrentUser(): IUserInfo | null {
    return this.currentUser;
  }

  /**
   * Get the current user token from storage
   * Used for session validation
   */
  async getUserToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('userToken');
    } catch (error) {
      console.error('Error getting user token:', error);
      return null;
    }
  }

  /**
   * Get the current user's email for storage scoping
   * Returns a sanitized email that can be used as a storage key
   */
  getCurrentUserEmail(): string | null {
    if (!this.currentUser?.email) {
      return null;
    }
    // Sanitize email for use as storage key (remove special characters)
    return this.sanitizeEmail(this.currentUser.email);
  }


  /**
   * Set the current user (called when user logs in)
   * Name and profile photo come from a single onGetUserInfo callback.
   */
  async setCurrentUser(
    user: IUserInfo,
    onGetUserInfo?: () => Promise<UserProfileInfo | null>,
  ): Promise<void> {
    console.log('[UserManager] Starting setCurrentUser for email:', user.email);

    // Step 1: Immediately persist the user object with the token.
    // This makes the token available for any subsequent API calls during this process.
    await AsyncStorage.setItem('userInfo', JSON.stringify(user));
    if (user.idToken) {
      await AsyncStorage.setItem('userToken', user.idToken);
      console.log('[UserManager] Provisional user info with token saved to storage.');
    }

    if (user.email && user.name) {
      await userNameManager.saveOriginalUserName(user.email, user.name);
    }

    // Step 2: Determine the user's name.
    const customName = await userNameManager.getCustomUserName(user.email);
    let finalUserName = customName;
    let profilePhoto: string | null = null;
    let email = user.email;
    console.log(`[UserManager] Found local custom name: "${finalUserName}"`);

    if (user.email && onGetUserInfo) {
      console.log('[UserManager] Calling onGetUserInfo...');
      try {
        const userInfo = await onGetUserInfo();
        console.log('[UserManager] onGetUserInfo returned:', userInfo);
        if (userInfo) {
          // The server email is the account's stable one; Apple may omit or change it.
          if (user.providerId === 'apple.com' && userInfo.email) {
            email = userInfo.email;
          }
          if (userInfo.userName) {
            finalUserName = userInfo.userName;
            await userNameManager.saveCustomUserName(email || user.email, userInfo.userName);
            await userNameManager.saveOriginalUserName(email || user.email, userInfo.userName);
            console.log(`[UserManager] Using server name and saved it locally: "${finalUserName}"`);
          }
          profilePhoto = userInfo.profilePhotoUrl;
        }
      } catch (error) {
        console.error('[UserManager] Error calling onGetUserInfo:', error);
      }
    }

    // Step 3: If no name from local storage or server, use the fallback.
    if (!finalUserName) {
        finalUserName = user.name; // Fallback name from initial login (e.g., email prefix)
        console.log(`[UserManager] No local or server name. Using fallback: "${finalUserName}"`);
    }

    // Step 4: Construct the final user object.
    this.currentUser = {
      ...user,
      name: finalUserName,
      email,
      photo: profilePhoto,
    };
    console.log('[UserManager] Final user object constructed:', this.currentUser);

    // Step 5: Persist the final, complete user object to storage.
    await AsyncStorage.setItem('userInfo', JSON.stringify(this.currentUser));
    console.log('[UserManager] Final user info saved to storage.');
    
    this.notifyListeners();
  }

  /**
   * Sanitize email for use as storage key (remove special characters)
   */
  private sanitizeEmail(email: string): string {
    return email.toLowerCase().replace(/[^a-z0-9]/g, '_');
  }

  /**
   * Replace the email of the active session, e.g. once the host learns the real
   * one. In-memory state changes before the first await, so a host can move its
   * email-scoped data in the same tick.
   */
  async updateCurrentUserEmail(email: string): Promise<void> {
    if (!this.currentUser || this.currentUser.email === email) return;

    this.currentUser = {...this.currentUser, email};
    this.notifyListeners();
    await AsyncStorage.setItem('userInfo', JSON.stringify(this.currentUser));
  }

  /**
   * Update user profile photo from the host upload callback.
   * Only the remote URL returned by the host is persisted.
   */
  async updateProfilePhoto(
    photoUri: string,
    onUploadProfilePhoto?: (photoUri: string) => Promise<string>,
  ): Promise<void> {
    if (!this.currentUser?.email) {
      throw new Error('No user logged in');
    }
    if (!onUploadProfilePhoto) {
      throw new Error('Profile photo upload is not configured');
    }

    try {
      const profilePhotoUrl = await onUploadProfilePhoto(photoUri);

      this.currentUser.photo = profilePhotoUrl;

      await AsyncStorage.setItem('userInfo', JSON.stringify(this.currentUser));

      this.notifyListeners();
    } catch (error) {
      console.error('Error updating profile photo:', error);
      throw error;
    }
  }

  /**
   * Update user name with optional server sync
   */
  async updateUserName(newName: string, onUserNameUpdate?: (newName: string) => Promise<void>): Promise<void> {
    if (!this.currentUser) {
      throw new Error('No user logged in');
    }

    try {
      // First update locally
      this.currentUser.name = newName;
      
      // Store custom name using UserNameManager
      if (this.currentUser.email) {
        await userNameManager.saveCustomUserName(this.currentUser.email, newName);
      }
      
      // Persist to storage
      await AsyncStorage.setItem('userInfo', JSON.stringify(this.currentUser));
      
      // Notify listeners of the change
      this.notifyListeners();

      // If server sync callback is provided, sync with server
      if (onUserNameUpdate) {
        try {
          await onUserNameUpdate(newName);
          console.log('User name synced with server successfully');
        } catch (serverError) {
          console.error('Error syncing user name with server:', serverError);
          // Don't throw error here to keep local update successful
          // The server sync failure shouldn't prevent local update
        }
      }
    } catch (error) {
      console.error('Error updating user name:', error);
      throw error;
    }
  }

  /**
   * Check if user has set a custom profile photo
   * Uses in-memory currentUser data for performance (synchronous)
   */
  hasCustomPhoto(): boolean {
    return (
      this.currentUser?.photo !== null &&
      this.currentUser?.photo !== undefined &&
      this.currentUser?.photo !== ''
    );
  }

  /**
   * Clear the current user (called when user logs out)
   * This clears the active session from memory and removes session token
   */
  async clearCurrentUser(): Promise<void> {
    this.sessionVersion += 1;
    this.currentUser = null;
    
    // Clear session token from storage to end the session
    try {
      await Promise.all([
        AsyncStorage.removeItem('userToken'),
        AsyncStorage.removeItem('userInfo'),
      ]);
    } catch (error) {
      console.error('Error clearing user token during logout:', error);
    }
    
    // Notify listeners of the change
    this.notifyListeners();
  }

  /**
   * Check if user is logged in
   */
  isUserLoggedIn(): boolean {
    return this.currentUser !== null && this.currentUser.email !== null;
  }
}

export const userManager = UserManager.getInstance(); 