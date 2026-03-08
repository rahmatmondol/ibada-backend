# API Documentation

This document outlines the API endpoints for Authentication, Point Transactions, and User Asset Management.

**Base URL**: `https://api.ibadahpro.org/api/v1/`

---

## 1. Authentication

### Login
Authenticate a user and receive access tokens.

- **URL**: `/auth/login`
- **Method**: `POST`
- **Content-Type**: `application/json`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "your_password",
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_id_here",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "accountType": "INDIVIDUAL"
    },
    "tokens": {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi...",
      "expiresIn": "30d",
      "refreshExpiresIn": "60d"
    }
  }
}
```

### Logout
Invalidate the user's session and tokens.

- **URL**: `/auth/logout`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <access_token>`
- **Content-Type**: `application/json`

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOi..." // The refresh token to invalidate
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## 2. Point System & Transactions

### Purchase Item
Deduct points from the user's balance to purchase an item. This action is logged in the user's activity feed.

- **URL**: `/users/player/purchase`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <access_token>`
- **Content-Type**: `application/json`

**Request Body:**
```json
{
  "itemName": "Golden Tree",
  "cost": 500
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Item purchased successfully",
  "data": {
    "transactionId": "tx_12345",
    "newBalance": 1500,
    "activityId": "act_67890"
  }
}
```

### Get Transactions
Retrieve a paginated list of point transactions (both earned and spent).

- **URL**: `/users/player/transactions`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <access_token>`
- **Query Parameters**:
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 20)

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Transactions retrieved successfully",
  "data": {
    "transactions": [
      {
        "id": "tx_123",
        "amount": 500,
        "type": "SPENT", // or "EARNED"
        "description": "Golden Tree",
        "date": "2024-01-01T12:00:00.000Z",
        "status": "COMPLETED"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "pages": 3
    }
  }
}
```

### Get Total Points (Currency)
Get the current user's total available points.

- **URL**: `/users/player/currency`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <access_token>`

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "currency retrieved successfully",
  "data": 1500
}
```

---

## 3. User Asset Management (3D World)

### Create Assets
Add one or more assets to the user's inventory/world. Supports both single object and batch array creation.

- **URL**: `/users/player/assets`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <access_token>`
- **Content-Type**: `application/json`

**Request Body (Single):**
```json
{
  "treeId": "oak",
  "x": 10,
  "y": 0,
  "z": 5
}
```

**Request Body (Batch):**
```json
[
  { "treeId": "oak", "x": 10, "y": 0, "z": 5 },
  { "treeId": "pine", "x": 4, "y": 0, "z": 8, "metadata": { "color": "green" } }
]
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Asset(s) created successfully",
  "data": [
    {
      "id": "asset_123",
      "userId": "user_456",
      "assetId": "oak",
      "x": 10,
      "y": 0,
      "z": 5,
      "rotation": 0,
      "scale": 1,
      "metadata": null,
      "createdAt": "..."
    }
  ]
}
```

### Get Assets
Retrieve all assets owned by the user.

- **URL**: `/users/player/assets`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <access_token>`

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Assets retrieved successfully",
  "data": [
    {
      "id": "asset_123",
      "assetId": "oak",
      "treeId": "oak", // Alias included for convenience
      "x": 10,
      "y": 0,
      "z": 5,
      "rotation": 0,
      "scale": 1,
      "metadata": { "type": "tree" }
    }
  ]
}
```

### Update Asset
Update the position, rotation, scale, or properties of a specific asset.

- **URL**: `/users/player/assets/:assetId`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <access_token>`
- **Content-Type**: `application/json`

**Request Body:**
```json
{
  "x": 20,
  "y": 5,
  "z": 10,
  "rotation": 90
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Asset updated successfully",
  "data": {
    "id": "asset_123",
    "x": 20,
    "y": 5,
    "z": 10,
    "rotation": 90
    // ... other fields
  }
}
```

### Delete Asset
Remove an asset from the user's world.

- **URL**: `/users/player/assets/:assetId`
- **Method**: `DELETE`
- **Headers**: `Authorization: Bearer <access_token>`

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Asset deleted successfully"
}
```
