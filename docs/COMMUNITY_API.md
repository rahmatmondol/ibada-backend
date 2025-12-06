# Community API Documentation

Base URL: `/api/v1/community`

This API handles all community-related operations including posts, comments, likes, and user activity feeds.

## Authentication
All endpoints require a valid Bearer Token in the Authorization header.
`Authorization: Bearer <your_token>`

---

## 1. Posts

### Get All Posts
Retrieve a list of community posts with optional filtering.

- **Endpoint:** `GET /posts`
- **Query Parameters:**
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 20)
  - `type` (optional): Filter by post type (e.g., 'TEXT', 'IMAGE')
  - `userId` (optional): Filter by specific user ID

### Create Post
Create a new post in the community. Requires user verification.

- **Endpoint:** `POST /posts`
- **Body:**
```json
{
  "title": "My Reflection",
  "content": "This is a beautiful verse...",
  "postType": "TEXT",
  "mediaUrls": ["http://example.com/image.jpg"],
  "tags": ["quran", "reflection"],
  "isPublic": true
}
```

### Get Single Post
Retrieve detailed information about a specific post.

- **Endpoint:** `GET /posts/:id`

### Update Post
Update an existing post. Only the author can perform this action.

- **Endpoint:** `PUT /posts/:id`
- **Body:**
```json
{
  "title": "Updated Title",
  "content": "Updated content..."
}
```

### Delete Post
Delete a post. Only the author can perform this action.

- **Endpoint:** `DELETE /posts/:id`

---

## 2. Likes

### Toggle Post Like
Like or unlike a specific post.

- **Endpoint:** `POST /posts/:id/like`
- **Response:**
```json
{
  "success": true,
  "message": "Post liked successfully",
  "data": {
    "liked": true,
    "likesCount": 5
  }
}
```

### Get Post Likes
Get a list of users who liked a post.

- **Endpoint:** `GET /posts/:id/likes`

---

## 3. Comments

### Get Post Comments
Retrieve comments for a specific post.

- **Endpoint:** `GET /posts/:id/comments`
- **Query Parameters:**
  - `page`: Page number
  - `limit`: Items per page

### Add Comment
Add a new comment to a post.

- **Endpoint:** `POST /posts/:id/comments`
- **Body:**
```json
{
  "content": "This is a great post!",
  "parentCommentId": "optional_parent_id_for_reply"
}
```

### Reply to Comment
Reply directly to a specific comment.

- **Endpoint:** `POST /comments/:id/reply`
- **Body:**
```json
{
  "content": "I agree with you."
}
```

### Update Comment
Update an existing comment.

- **Endpoint:** `PUT /comments/:id`

### Delete Comment
Delete a comment.

- **Endpoint:** `DELETE /comments/:id`

### Toggle Comment Like
Like or unlike a comment.

- **Endpoint:** `POST /comments/:id/like`

---

## 4. User Activity & Feeds

### Get My Posts
Retrieve all posts created by the authenticated user.

- **Endpoint:** `GET /my-posts`

### Get My Activity
Retrieve a summary of the user's community activity.

- **Endpoint:** `GET /my-activity`

### Get Community Feed
Get a personalized feed of posts.

- **Endpoint:** `GET /feed`

### Get Trending Posts
Get currently trending posts based on engagement.

- **Endpoint:** `GET /trending`
