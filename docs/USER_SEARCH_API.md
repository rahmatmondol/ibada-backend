# User Search API

Endpoints for searching users by contact information.

## 1. Single User Search
Search for a single user by email or phone number.

- **Endpoint**: `GET /api/v1/users/search`
- **Query Parameters**:
  - `query`: The email address or phone number to search for.
- **Headers**:
  - `Authorization`: `Bearer <token>`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "cl...",
      "firstName": "Ahmed",
      "lastName": "Ali",
      "profilePicture": "https://...",
      "email": "ahmed@example.com",
      "phone": "+1234567890"
    }
  }
  ```
- **Error**: `404 Not Found` if no user matches.

## 2. Bulk Contact Search
Search for multiple users using a list of contacts (phone numbers and emails). This is useful for "Find Friends" features.

- **Endpoint**: `POST /api/v1/users/contacts/search`
- **Headers**:
  - `Authorization`: `Bearer <token>`
- **Body**:
  ```json
  {
    "contacts": [
      { "phone": "+1234567890", "email": "friend1@example.com" },
      { "phone": "+0987654321" },
      { "email": "friend2@example.com" }
    ]
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "message": "2 users found from contact list",
    "data": [
      {
        "id": "cl...",
        "firstName": "Friend",
        "lastName": "One",
        "profilePicture": "https://...",
        "email": "friend1@example.com",
        "phone": "+1234567890"
      },
      ...
    ]
  }
  ```
