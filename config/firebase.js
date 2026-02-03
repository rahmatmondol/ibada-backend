const admin = require('firebase-admin');
const config = require('./environment');
const { ApiError } = require('../utils/apiError');

/**
 * Firebase Admin SDK Configuration
 */
class FirebaseService {
  constructor() {
    this.admin = null;
    this.initialized = false;
  }

  /**
   * Initialize Firebase Admin SDK
   */
  initialize() {
    try {
      // Check if Firebase is already initialized
      if (this.initialized) {
        return this.admin;
      }

      // Validate Firebase configuration
      if (!config.firebase.projectId || !config.firebase.privateKey || !config.firebase.clientEmail) {
        console.warn('[FIREBASE] Firebase configuration is incomplete. Google authentication will be disabled.');
        return null;
      }

      // Check for placeholder values
      if (config.firebase.privateKey.includes('Your-Private-Key-Here')) {
        console.warn('[FIREBASE] Placeholder private key detected. Please update FIREBASE_PRIVATE_KEY in .env with your actual Firebase Service Account private key.');
        return null;
      }

      // Initialize Firebase Admin SDK
      const serviceAccount = {
        type: 'service_account',
        project_id: config.firebase.projectId,
        private_key_id: config.firebase.privateKeyId,
        private_key: config.firebase.privateKey,
        client_email: config.firebase.clientEmail,
        client_id: config.firebase.clientId,
        auth_uri: config.firebase.authUri,
        token_uri: config.firebase.tokenUri,
        auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
        client_x509_cert_url: config.firebase.clientCertUrl
      };

      this.admin = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: config.firebase.projectId,
        storageBucket: config.firebase.storageBucket
      });

      this.initialized = true;
      console.log('[FIREBASE] Firebase Admin SDK initialized successfully');
      return this.admin;
    } catch (error) {
      console.error('[FIREBASE] Error initializing Firebase Admin SDK:', error);
      throw new ApiError(500, 'Failed to initialize Firebase');
    }
  }

  /**
   * Verify Firebase ID token
   */
  async verifyIdToken(idToken) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.admin) {
        throw new ApiError(500, 'Firebase is not properly configured');
      }

      const decodedToken = await this.admin.auth().verifyIdToken(idToken);
      return decodedToken;
    } catch (error) {
      console.error('[FIREBASE] Error verifying ID token:', error);
      if (error.code === 'auth/id-token-expired') {
        throw new ApiError(401, 'Firebase token has expired');
      }
      if (error.code === 'auth/invalid-id-token') {
        throw new ApiError(401, 'Invalid Firebase token');
      }
      throw new ApiError(401, 'Firebase token verification failed');
    }
  }

  /**
   * Get user by UID
   */
  async getUserByUid(uid) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.admin) {
        throw new ApiError(500, 'Firebase is not properly configured');
      }

      const userRecord = await this.admin.auth().getUser(uid);
      return userRecord;
    } catch (error) {
      console.error('[FIREBASE] Error getting user by UID:', error);
      if (error.code === 'auth/user-not-found') {
        throw new ApiError(404, 'Firebase user not found');
      }
      throw new ApiError(500, 'Failed to get Firebase user');
    }
  }

  /**
   * Create custom token
   */
  async createCustomToken(uid, additionalClaims = {}) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.admin) {
        throw new ApiError(500, 'Firebase is not properly configured');
      }

      const customToken = await this.admin.auth().createCustomToken(uid, additionalClaims);
      return customToken;
    } catch (error) {
      console.error('[FIREBASE] Error creating custom token:', error);
      throw new ApiError(500, 'Failed to create custom token');
    }
  }

  /**
   * Check if Firebase is available
   */
  isAvailable() {
    return this.initialized && this.admin !== null;
  }

  /**
   * Get Firebase Admin instance
   */
  getAdmin() {
    if (!this.initialized) {
      this.initialize();
    }
    return this.admin;
  }

  /**
   * Send push notification
   */
  async sendPushNotification(message) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.admin) {
        console.warn('[FIREBASE] Firebase not configured, skipping push notification');
        return null;
      }

      return await this.admin.messaging().send(message);
    } catch (error) {
      console.error('[FIREBASE] Error sending push notification:', error);
      throw error;
    }
  }

  /**
   * Send multicast push notification
   */
  async sendMulticastNotification(message) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.admin) {
        console.warn('[FIREBASE] Firebase not configured, skipping multicast notification');
        return null;
      }

      // Use sendEachForMulticast instead of sendMulticast for newer SDK versions
      if (this.admin.messaging().sendEachForMulticast) {
        return await this.admin.messaging().sendEachForMulticast(message);
      } else {
        return await this.admin.messaging().sendMulticast(message);
      }
    } catch (error) {
      console.error('[FIREBASE] Error sending multicast notification:', error);
      throw error;
    }
  }
}

// Create singleton instance
const firebaseService = new FirebaseService();

// Initialize on module load
try {
  firebaseService.initialize();
} catch (error) {
  console.warn('[FIREBASE] Firebase initialization failed during module load:', error.message);
}

module.exports = firebaseService;