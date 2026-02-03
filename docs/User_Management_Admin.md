# User Management Admin API Documentation

This document outlines the API endpoints available for administrators to manage users in the Ibadah application. These endpoints allow for listing users, viewing statistics, and modifying user account types.

## Authentication & Authorization

All endpoints in this section require:
1.  **Authentication**: A valid Bearer Token (JWT).
2.  **Authorization**: The user must have the `ADMIN` account type.

## Endpoints

### 1. Get All Users

Retrieve a paginated list of all users in the system, with optional filtering and sorting.

*   **URL**: `/api/v1/users/admin/list`
*   **Method**: `GET`
*   **Query Parameters**:
    *   `page` (optional): Page number (default: 1).
    *   `limit` (optional): Items per page (default: 20).
    *   `accountType` (optional): Filter by account type (`INDIVIDUAL`, `PARENTS`, `CHILD`, `ADMIN`).
    *   `sortBy` (optional): Field to sort by (e.g., `createdAt`, `username`).
    *   `sortOrder` (optional): Sort direction (`asc` or `desc`).
    *   `search` (optional): Search term for username, email, or name.

#### Request Example
```http
GET /api/v1/users/admin/list?page=1&limit=10&accountType=INDIVIDUAL&search=john
Authorization: Bearer <admin_token>
```

#### Response Example
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "users": [
      {
        "id": "uuid-1",
        "username": "john_doe",
        "email": "john@example.com",
        "accountType": "INDIVIDUAL",
        "createdAt": "2023-01-01T00:00:00.000Z",
        "isActive": true
      },
      ...
    ],
    "pagination": {
      "total": 50,
      "page": 1,
      "limit": 10,
      "pages": 5
    }
  }
}
```

### 2. Get User Statistics

Retrieve aggregate statistics about the user base.

*   **URL**: `/api/v1/users/admin/stats`
*   **Method**: `GET`

#### Request Example
```http
GET /api/v1/users/admin/stats
Authorization: Bearer <admin_token>
```

#### Response Example
```json
{
  "success": true,
  "message": "User statistics retrieved successfully",
  "data": {
    "totalUsers": 1250,
    "activeUsers": 1100,
    "byAccountType": {
      "INDIVIDUAL": 800,
      "PARENTS": 300,
      "CHILD": 150
    },
    "newUsersLast30Days": 120
  }
}
```

### 3. Change Account Type

Change the account type of a specific user.

*   **URL**: `/api/v1/users/admin/:userId/account-type`
*   **Method**: `PUT`
*   **URL Parameters**:
    *   `userId`: The ID of the user to update.
*   **Body Parameters**:
    *   `accountType` (required): New account type. Valid values: `INDIVIDUAL`, `PARENTS`, `CHILD`, `ADMIN`.

#### Request Example
```http
PUT /api/v1/users/admin/user-uuid-123/account-type
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "accountType": "ADMIN"
}
```

#### Response Example
```json
{
  "success": true,
  "message": "Account type changed successfully",
  "data": {
    "user": {
      "id": "user-uuid-123",
      "username": "target_user",
      "accountType": "ADMIN",
      "updatedAt": "2023-10-27T10:00:00.000Z"
    }
  }
}
```

## Error Handling

Common error responses:

*   **401 Unauthorized**: Missing or invalid token.
*   **403 Forbidden**: User does not have `ADMIN` privileges.
*   **404 Not Found**: User not found (for update operations).
*   **400 Bad Request**: Invalid parameters (e.g., invalid account type).

```json
{
  "success": false,
  "error": {
    "code": 403,
    "message": "Admin access required"
  }
}
```
