# Social Authentication API Documentation

This document describes the API endpoints for social authentication (Google and Apple Sign-In) using Firebase.

## Base URL
```
/api/v1/auth
```

## Authentication Flow

### Google Sign-In Flow
1. Frontend obtains Google ID token using Firebase Auth SDK
2. Frontend sends ID token to backend `/auth/google` endpoint
3. Backend verifies token with Firebase Admin SDK
4. Backend creates/updates user and returns JWT tokens

### Apple Sign-In Flow
1. Frontend obtains Apple identity token
2. Frontend sends identity token to backend `/auth/apple` endpoint
3. Backend verifies token (implementation pending)
4. Backend creates/updates user and returns JWT tokens

## Endpoints

### Google Authentication

#### Authenticate with Google
```http
POST /api/v1/auth/google
```

**Access:** Public

**Request Body:**
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6IjE2NzAyN...",
  "deviceInfo": "iPhone 15 Pro - iOS 17.1"
}
```

**Request Fields:**
- `idToken` (required): Firebase ID token obtained from Google Sign-In
- `deviceInfo` (optional): Device information for session tracking

**Response (Success):**
```json
{
  "success": true,
  "message": "Google authentication successful",
  "data": {
    "user": {
      "id": "clx1234567890",
      "email": "user@gmail.com",
      "phone": null,
      "firstName": "John",
      "lastName": "Doe",
      "accountType": "INDIVIDUAL",
      "isVerified": true,
      "profilePicture": "https://lh3.googleusercontent.com/a/...",
      "createdAt": "2024-01-15T10:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },
    "requiresVerification": false
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": {
    "message": "Invalid Google token",
    "code": "AUTHENTICATION_ERROR",
    "timestamp": "2024-01-15T10:00:00.000Z"
  }
}
```

### Apple Authentication

#### Authenticate with Apple
```http
POST /api/v1/auth/apple
```

**Access:** Public

**Request Body:**
```json
{
  "identityToken": "eyJraWQiOiJmaDZCczhDIiwiYWxnIjoiUlMyNTYifQ...",
  "deviceInfo": "iPhone 15 Pro - iOS 17.1"
}
```

**Request Fields:**
- `identityToken` (required): Apple identity token from Sign in with Apple
- `deviceInfo` (optional): Device information for session tracking

**Response (Success):**
```json
{
  "success": true,
  "message": "Apple authentication successful",
  "data": {
    "user": {
      "id": "clx1234567890",
      "email": "user@privaterelay.appleid.com",
      "phone": null,
      "firstName": "John",
      "lastName": "Doe",
      "accountType": "INDIVIDUAL",
      "isVerified": true,
      "profilePicture": null,
      "createdAt": "2024-01-15T10:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },
    "requiresVerification": false
  }
}
```

**Response (Error - Not Implemented):**
```json
{
  "success": false,
  "error": {
    "message": "Apple authentication not implemented yet",
    "code": "NOT_IMPLEMENTED",
    "timestamp": "2024-01-15T10:00:00.000Z"
  }
}
```

## User Account Handling

### New Users
When a user signs in with Google/Apple for the first time:
- A new user account is created automatically
- User information is extracted from the social provider
- Account is marked as verified (social providers handle email verification)
- Default account type is set to "INDIVIDUAL"
- Profile picture is set from Google (if available)

### Existing Users
When a user with an existing email signs in:
- Existing account is used
- Profile information is updated if needed
- Verification status is updated if the social provider confirms email
- Profile picture is updated from Google (if available)

### Account Linking
- Users can sign in with Google even if they previously registered with email/password
- The same email address links the accounts
- Social sign-in doesn't require a password

## Error Responses

### Validation Errors
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": {
      "errors": [
        "Google ID token is required",
        "Google ID token must be a non-empty string"
      ]
    }
  }
}
```

### Authentication Errors
```json
{
  "success": false,
  "error": {
    "message": "Firebase token has expired",
    "code": "AUTHENTICATION_ERROR",
    "timestamp": "2024-01-15T10:00:00.000Z"
  }
}
```

### Firebase Configuration Errors
```json
{
  "success": false,
  "error": {
    "message": "Firebase is not properly configured",
    "code": "CONFIGURATION_ERROR",
    "timestamp": "2024-01-15T10:00:00.000Z"
  }
}
```

### Rate Limit Errors
```json
{
  "success": false,
  "error": {
    "message": "Too many authentication attempts, please try again later.",
    "code": "AUTH_RATE_LIMIT_EXCEEDED"
  }
}
```

## Rate Limiting

- **Window**: 15 minutes
- **Limit**: 5 requests per IP
- **Scope**: All authentication endpoints including social auth

## Firebase Configuration

### Required Environment Variables
```env
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour-Private-Key-Here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_CLIENT_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project.iam.gserviceaccount.com
```

### Firebase Project Setup
1. Create a Firebase project
2. Enable Authentication
3. Configure Google Sign-In provider
4. Configure Apple Sign-In provider (optional)
5. Generate service account key
6. Add service account credentials to environment variables

## Frontend Integration

### Google Sign-In (React Native)
```javascript
import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: 'your-web-client-id.googleusercontent.com',
});

// Sign in with Google
const signInWithGoogle = async () => {
  try {
    // Get the users ID token
    const { idToken } = await GoogleSignin.signIn();
    
    // Send to backend
    const response = await fetch('/api/v1/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idToken,
        deviceInfo: 'iPhone 15 Pro - iOS 17.1'
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Store tokens and navigate to app
      await AsyncStorage.setItem('accessToken', result.data.tokens.accessToken);
      await AsyncStorage.setItem('refreshToken', result.data.tokens.refreshToken);
      navigation.navigate('Home');
    }
  } catch (error) {
    console.error('Google Sign-In error:', error);
  }
};
```

### Apple Sign-In (React Native)
```javascript
import { appleAuth } from '@invertase/react-native-apple-authentication';

// Sign in with Apple
const signInWithApple = async () => {
  try {
    // Perform the request
    const appleAuthRequestResponse = await appleAuth.performRequest({
      requestedOperation: appleAuth.Operation.LOGIN,
      requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
    });
    
    // Send to backend
    const response = await fetch('/api/v1/auth/apple', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        identityToken: appleAuthRequestResponse.identityToken,
        deviceInfo: 'iPhone 15 Pro - iOS 17.1'
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Store tokens and navigate to app
      await AsyncStorage.setItem('accessToken', result.data.tokens.accessToken);
      await AsyncStorage.setItem('refreshToken', result.data.tokens.refreshToken);
      navigation.navigate('Home');
    }
  } catch (error) {
    console.error('Apple Sign-In error:', error);
  }
};
```

## Security Considerations

1. **Token Verification**: All social tokens are verified with the respective providers
2. **Rate Limiting**: Prevents brute force attacks on authentication endpoints
3. **Session Management**: Proper session tracking with device information
4. **Error Handling**: Secure error messages that don't leak sensitive information
5. **HTTPS Only**: All authentication should be performed over HTTPS in production
6. **Token Expiry**: Firebase tokens have built-in expiry mechanisms
7. **Account Linking**: Secure linking of social accounts with existing email accounts

## Implementation Status

- ✅ **Google Sign-In**: Fully implemented with Firebase verification
- ❌ **Apple Sign-In**: Endpoint created but verification not implemented
- ✅ **User Management**: Automatic user creation and account linking
- ✅ **Token Generation**: JWT tokens generated for authenticated users
- ✅ **Session Management**: Device tracking and session storage
- ✅ **Error Handling**: Comprehensive error responses
- ✅ **Rate Limiting**: Protection against abuse
- ✅ **Validation**: Input validation for all endpoints

## Next Steps

1. **Apple Sign-In Implementation**: Complete Apple identity token verification
2. **Frontend Integration**: Update frontend to use new endpoints
3. **Testing**: Comprehensive testing of authentication flows
4. **Documentation**: Update main API documentation
5. **Monitoring**: Add logging and monitoring for social authentication