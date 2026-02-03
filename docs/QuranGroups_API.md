# Quran Group API Documentation

Base URL: `/api/v1/quran-groups`

Authentication: Bearer Token required for all endpoints.

## 1. Create Group
Create a new Quran reading group.

- **Endpoint**: `POST /`
- **Body**:
  ```json
  {
    "name": "Ramadan 2024 Khatam",
    "description": "Daily reading group for Ramadan",
    "maxMembers": 30,
    "assignmentMode": "AUTO", // or "MANUAL"
    "isPrivate": false
  }
  ```
- **Response**: `201 Created`

## 2. Get All Public Groups
Get a paginated list of all public groups.

- **Endpoint**: `GET /all`
- **Query Params**:
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 20)
  - `search`: Search by name or description
- **Response**: `200 OK`

## 14. Remove Assignment (Admin Only)
Remove a specific Juz assignment from a member.

- **Endpoint**: `DELETE /:groupId/members/:targetMemberId/assignments/:juzNumber`
- **Response**: `200 OK`

## 15. Remove Member (Admin Only)
Remove (kick) a member from the group.

- **Endpoint**: `DELETE /:groupId/members/:targetMemberId`
- **Response**: `200 OK`

## 16. Disable Member (Admin Only)
Disable (ban/reject) a member from the group. They will be removed from the active member list and their assignments cleared.

- **Endpoint**: `PUT /:groupId/members/:targetMemberId/disable`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "groups": [
        {
          "id": "...",
          "name": "...",
          "adminName": "John Doe",
          "groupImage": "https://cdn.ibada.app/assets/quran-group-default.png",
          "members": ...
        }
      ],
      "pagination": { ... }
    }
  }
  ```

## 3. Get My Groups
Get all groups the current user has joined.

- **Endpoint**: `GET /my`
- **Query Params**:
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 20)
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "groups": [
        {
          "id": "...",
          "name": "...",
          "adminName": "John Doe",
          "groupImage": "http://localhost:3000/uploads/quran.png",
          "members": ...
        }
      ],
      "pagination": { ... }
    }
  }
  ```

## 4. Get My Sent Requests
Get a list of all pending or rejected join requests sent by the current user.

- **Endpoint**: `GET /requests/sent`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "...",
        "status": "REQUESTED", // or "REJECTED"
        "joinedAt": "2024-03-10T...",
        "group": {
          "id": "...",
          "name": "Group Name",
          ...
        }
      }
    ]
  }
  ```

## 5. Get Group Join Requests (Admin Only)
Get all pending join requests for a specific group.

- **Endpoint**: `GET /:groupId/requests`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "...",
        "status": "REQUESTED",
        "user": {
          "id": "...",
          "firstName": "John",
          "lastName": "Doe",
          ...
        }
      }
    ]
  }
  ```

## 6. Get Group Details
Get details of a specific group, including members and their assignments.

- **Endpoint**: `GET /:groupId`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "...",
      "name": "...",
      "adminName": "John Doe",
      "groupImage": "http://localhost:3000/uploads/quran.png",
      "completedAyahs": 74,
      "totalAyahs": 6236,
      "percentageCompleted": 1.19,
      "juzAssignments": [
        {
          "juzNumber": 1,
          "totalAyahs": 148,
          "isAssigned": true,
          "completedAyahs": 74,
          "percentageCompleted": 50.0,
          "assignedTo": {
            "userId": "...",
            "name": "John Doe",
            "profilePicture": null
          }
        },
        {
          "juzNumber": 2,
          "totalAyahs": 111,
          "isAssigned": false,
          "completedAyahs": 0,
          "percentageCompleted": 0,
          "assignedTo": null
        }
        // ... up to Juz 30
      ],
      "members": [
        {
          "user": { "firstName": "...", "lastName": "..." },
          "assignments": [ 
            { 
              "juzNumber": 1, 
              "completedAyahs": 74,
              "totalAyahs": 148,
              "percentageCompleted": 50.0,
              "isCompleted": false
            } 
          ]
        }
      ]
    }
  }
  ```

## 7. Get My Group Details (User Specific)
Get group details focused on the authenticated user's participation, but includes ALL members for context. Similar to `Get Group Details` but strictly requires the user to be a member of the group.

- **Endpoint**: `GET /my/:groupId`
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "...",
      "name": "...",
      "adminName": "John Doe",
      "groupImage": "http://localhost:3000/uploads/quran.png",
      "completedAyahs": 74,
      "totalAyahs": 6236,
      "percentageCompleted": 1.19,
      "juzAssignments": [
        {
          "juzNumber": 1,
          "totalAyahs": 148,
          "isAssigned": true,
          "completedAyahs": 10,
          "percentageCompleted": 6.75,
          "assignedTo": {
            "userId": "...",
            "name": "Me User",
            "profilePicture": null
          }
        }
        // ... up to Juz 30
      ],
      "members": [
        {
          "user": { "firstName": "Me", "lastName": "User" },
          "assignments": [ ... ]
        },
        {
          "user": { "firstName": "Other", "lastName": "Member" },
          "assignments": [ ... ]
        }
      ]
    }
  }
  ```

## 8. Invite User (Admin Only)
Invite a user to join the group.

- **Endpoint**: `POST /:groupId/invite`
- **Body**:
  ```json
  {
    "inviteeId": "user_uuid_here"
  }
  ```
- **Response**: `200 OK`

## 8. Request to Join
User requests to join a public group.

- **Endpoint**: `POST /:groupId/join`
- **Response**: `200 OK`

## 9. Respond to Invitation
User accepts or rejects an invitation to join a group.

- **Endpoint**: `POST /:groupId/invite/respond`
- **Body**:
  ```json
  {
    "action": "ACCEPT" // or "REJECT"
  }
  ```
- **Response**: `200 OK`

## 10. Handle Join Request (Admin Only)
Admin approves or rejects a user's request to join.

- **Endpoint**: `POST /:groupId/requests/:targetUserId`
- **Body**:
  ```json
  {
    "action": "APPROVE" // or "REJECT"
  }
  ```
- **Response**: `200 OK`

## 11. Auto-Distribute Juzs (Admin Only)
Automatically distributes Juzs among current members (1 Juz per member initially). Clears existing assignments.

- **Endpoint**: `POST /:groupId/distribute`
- **Response**: `200 OK`

## 12. Manual Assign Juz (Admin Only)
Manually assign specific Juzs to a member.

- **Endpoint**: `POST /:groupId/assign`
- **Body**:
  ```json
  {
    "targetMemberId": "member_uuid_here", // ID from quran_group_members table, NOT userId
    "juzNumbers": [1, 2, 30]
  }
  ```
- **Response**: `200 OK`

## 13. Update Progress
Update reading progress for an assigned Juz. If `isCompleted` is true, the system will automatically assign the next available Juz to the user.

- **Endpoint**: `PATCH /:groupId/progress`
- **Body**:
  ```json
  {
    "juzNumber": 1,
    "completedAyahs": 148,
    "lastReadAyah": 148,
    "isCompleted": true
  }
  ```
- **Response**: `200 OK`
