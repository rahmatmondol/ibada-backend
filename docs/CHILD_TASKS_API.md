# Child Task & Activity API Requirements

To support the Child Details and Task Assignment features, the following API endpoints are required.

## 1. Assign Task to Child

**Endpoint:** `POST /users/children/:childId/assign-amol`

**Description:** Assigns a specific Amol (task) to a child account.

**Request Body:**
```json
{
  "amolId": "string (UUID)",
  "date": "string (ISO 8601 Date)",
  "note": "string (Optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Task assigned successfully",
  "data": {
    "id": "task_id",
    "childId": "child_id",
    "amolId": "amol_id",
    "status": "PENDING",
    "dueDate": "2024-03-20T00:00:00.000Z",
    "note": "Complete this after school"
  }
}
```

## 2. Get Child Statistics

**Endpoint:** `GET /users/children/:childId/stats`

**Description:** Retrieves summary statistics for the child's profile header.

**Response:**
```json
{
  "success": true,
  "data": {
    "points": 150,
    "streak": 12,
    "badges": 5
  }
}
```

## 3. Get Child Recent Activities

**Endpoint:** `GET /users/children/:childId/activities`

**Description:** Retrieves a list of recent activities/tasks for the child.

**Query Parameters (Optional):**
- `limit`: Number of activities to return (default: 10)
- `page`: Page number

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "Completed Fajr Prayer",
      "type": "PRAYER",  // Options: 'PRAYER', 'QURAN', 'DHIKR', 'OTHER'
      "timestamp": "Today, 5:30 AM", // or ISO date string
      "status": "COMPLETED", // Options: 'COMPLETED', 'PENDING'
      "points": 10
    },
    {
      "id": 2,
      "title": "Recited Surah Al-Fatiha",
      "type": "QURAN",
      "timestamp": "Today, 2:00 PM",
      "status": "COMPLETED",
      "points": 15
    }
  ]
}
```
