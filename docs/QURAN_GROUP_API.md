# Quran Group API Documentation

Base URL: `/api/v1/quran-groups`

This API manages independent Quran reading groups where members are automatically assigned a Juz (1-30) upon joining.

## 1. Create a Group

Creates a new Quran reading group. The creator is automatically added as the first member and assigned **Juz 1**.

- **Endpoint:** `POST /`
- **Authentication:** Required (Bearer Token)

### Request Body
```json
{
  "name": "Ramadan Khatam 2025",
  "description": "Let's complete the Quran together this Ramadan",
  "maxMembers": 30
}
```
*Note: `maxMembers` defaults to 30 if not provided.*

### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Quran group created successfully",
  "data": {
    "id": "cm7...",
    "name": "Ramadan Khatam 2025",
    "description": "Let's complete the Quran together this Ramadan",
    "createdBy": "user_id_here",
    "maxMembers": 30,
    "currentMembers": 1,
    "isActive": true,
    "isPrivate": false,
    "isCompleted": false,
    "members": [
      {
        "id": "member_id...",
        "userId": "user_id...",
        "assignedJuz": 1,
        "isCompleted": false,
        "user": {
          "id": "user_id...",
          "firstName": "John",
          "lastName": "Doe",
          "profilePicture": "url..."
        }
      }
    ]
  }
}
```

---

## 2. Join a Group

Joins an existing group. The user is automatically assigned the **next available Juz** (e.g., if Juz 1 is taken, they get Juz 2).
If the group reaches `maxMembers`, it automatically becomes private (`isPrivate: true`).

- **Endpoint:** `POST /:groupId/join`
- **Authentication:** Required (Bearer Token)

### Path Parameters
- `groupId`: The ID of the group to join.

### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Joined group successfully",
  "data": {
    "id": "member_id...",
    "groupId": "group_id...",
    "userId": "user_id...",
    "assignedJuz": 2,
    "isCompleted": false,
    "joinedAt": "2025-03-06T...",
    "user": {
      "id": "user_id...",
      "firstName": "Jane",
      "lastName": "Smith",
      "profilePicture": null
    }
  }
}
```

### Error Responses
- `400 Bad Request`: "Group is full" or "You are already a member of this group".
- `404 Not Found`: "Group not found".

---

## 3. Get Group Details

Retrieves full details of a group, including all members and their assigned Juz/completion status.

- **Endpoint:** `GET /:groupId`
- **Authentication:** Required (Bearer Token)

### Path Parameters
- `groupId`: The ID of the group.

### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": "group_id...",
    "name": "Ramadan Khatam 2025",
    "description": "...",
    "currentMembers": 2,
    "maxMembers": 30,
    "isCompleted": false,
    "creator": {
      "id": "creator_id...",
      "firstName": "John",
      "lastName": "Doe"
    },
    "members": [
      {
        "id": "m1...",
        "userId": "u1...",
        "assignedJuz": 1,
        "isCompleted": true,
        "completedAt": "2025-03-06T...",
        "user": { ... }
      },
      {
        "id": "m2...",
        "userId": "u2...",
        "assignedJuz": 2,
        "isCompleted": false,
        "completedAt": null,
        "user": { ... }
      }
    ]
  }
}
```

---

## 4. Mark Juz as Completed

Marks the authenticated user's assigned Juz in the specific group as completed.
If this was the last incomplete Juz in the group, the entire group is marked as completed.

- **Endpoint:** `POST /:groupId/complete`
- **Authentication:** Required (Bearer Token)

### Path Parameters
- `groupId`: The ID of the group.

### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Juz marked as completed",
  "data": {
    "id": "member_id...",
    "isCompleted": true,
    "completedAt": "2025-03-06T..."
  }
}
```

---

## 5. Leave Group

Allows a user to leave the group. Their assigned Juz becomes free for new members.

- **Endpoint:** `POST /:groupId/leave`
- **Authentication:** Required (Bearer Token)

### Path Parameters
- `groupId`: The ID of the group.

### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Left group successfully"
}
```
