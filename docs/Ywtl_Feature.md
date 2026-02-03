
# YWTL (Short Videos) Feature API Documentation

The YWTL feature allows admins to post short videos (similar to Facebook Reels) and users to interact with them via likes and comments.

## Base URL
`/api/v1/ywtl`

## Endpoints

### 1. Create Video (Admin Only)
**POST** `/`
- **Auth**: Required (Admin)
- **Content-Type**: `multipart/form-data`
- **Body**:
  - `video`: File (Required, Video format: mp4, mpeg, mov, webm)
  - `title`: String (Required)
  - `description`: String (Optional)
  - `thumbnailUrl`: String (Optional)
  - `duration`: Number (Optional)
- **Response**:
  ```json
  {
    "success": true,
    "message": "Video created successfully",
    "data": { ...videoObject }
  }
  ```

### 2. Get All Videos
**GET** `/?page=1&limit=10`
- **Auth**: Optional
- **Query Params**: `page`, `limit`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "videos": [ ... ],
      "pagination": { ... }
    }
  }
  ```

### 3. Get Video Details
**GET** `/:videoId`
- **Auth**: Optional (If authenticated, `isLiked` field indicates user status)
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      ...videoObject,
      "isLiked": true/false
    }
  }
  ```

### 4. Delete Video (Admin Only)
**DELETE** `/:videoId`
- **Auth**: Required (Admin)
- **Response**:
  ```json
  {
    "success": true,
    "message": "Video deleted successfully"
  }
  ```

### 5. Toggle Like
**POST** `/:videoId/like`
- **Auth**: Required
- **Response**:
  ```json
  {
    "success": true,
    "message": "Liked" / "Unliked",
    "data": { "isLiked": true/false }
  }
  ```

### 6. Add Comment
**POST** `/:videoId/comments`
- **Auth**: Required
- **Body**:
  ```json
  {
    "content": "Nice video!"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Comment added",
    "data": { ...commentObject }
  }
  ```

### 7. Get Comments
**GET** `/:videoId/comments?page=1&limit=20`
- **Auth**: Optional
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "comments": [ ... ],
      "pagination": { ... }
    }
  }
  ```

### 8. Delete Comment
**DELETE** `/comments/:commentId`
- **Auth**: Required (Owner)
- **Response**:
  ```json
  {
    "success": true,
    "message": "Comment deleted successfully"
  }
  ```
