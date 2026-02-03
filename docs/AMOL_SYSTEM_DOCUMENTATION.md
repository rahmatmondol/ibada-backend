# Amol System Documentation

This document provides a detailed overview of the Amol (Worship Act) system, including data models, business logic, and API usage for specialized Amol types like Dhikr and Dua.

## 1. Overview

"Amol" represents a unit of worship or good deed in the Ibada app. It can range from reading Quran, performing Dhikr, reciting Duas, to custom tasks. The system tracks user participation (`UserAmol`), progress, completion history, and rewards (points).

## 2. Core Concepts & Data Models

### 2.1 Amol (Definition)
The `Amol` model defines the template for the act.
- **Types**: `one_time`, `daily`, `weekly`, `dhikr`, `dua`.
- **Completion Types**:
  - `incremental`: Progress 0-100% (e.g., Reading a book).
  - `daily_reset`: Progress resets every day (e.g., Daily Prayers, Daily Dhikr).
  - `one_time`: Done once and finished.
- **Relations**:
  - `dhikr`: One-to-one relation for Dhikr-specific settings (target count).
  - `duas`: One-to-many relation for a collection of Duas/Ayahs.

### 2.2 UserAmol (Participation)
Tracks a user's engagement with an Amol.
- **Fields**: `currentProgress`, `isCompleted`, `isCompletedToday` (derived), `streakCount`, `pointsEarned`.
- **Logic**:
  - Uniqueness: A user can join an Amol only once (Unique `[userId, amolId]`).
  - Progress: Stored as 0-100 integer.

### 2.3 Specialized Models

#### Dhikr
- **Table**: `dhikrs`
- **Fields**: `targetCount`, `title`, `description`.
- **Logic**: Auto-creates/joins `UserAmol` when a user performs a Dhikr if they haven't joined explicitly.

#### Dua
- **Table**: `amol_duas`
  - Stores content: `arabic_text`, `translation`, `orderIndex`.
- **Table**: `user_dua_progress`
  - Tracks individual Dua completion per UserAmol.
  - Fields: `isCompleted`, `completedAt`.

## 3. How to Create a Dua Amol

To create a Dua Amol, you must use the Admin API. This allows you to define the Amol metadata and the list of Duas/Ayahs it contains.

### API Endpoint
**POST** `/api/v1/admin/amols`

### Request Headers
```http
Authorization: Bearer <ADMIN_TOKEN>
Content-Type: application/json
```

### Request Body Example
```json
{
  "title": "Daily Morning Adhkar",
  "description": "Essential supplications for the morning.",
  "categoryId": "category_id_here",
  "amolType": "duas",                     // MUST be 'dua'
  "completionType": "daily_reset",   // Recommended for daily routines
  "rewardPoints": 50,
  "isActive": true,
  "duas": [
    {
      "orderIndex": 0,
      "label": "Ayatul Kursi",
      "text": "Allahu la ilaha illa Huwa...",
      "translation": "Allah! There is no god but He...",
      "reference": "Al-Baqarah 2:255",
      "surahNumber": 2,              // Optional: Links to Quran feature
      "ayahNumber": 255              // Optional
    },
    {
      "orderIndex": 1,
      "label": "Surah Al-Ikhlas",
      "text": "Qul Huwa Allahu Ahad...",
      "translation": "Say, He is Allah, [who is] One...",
      "reference": "Al-Ikhlas",
      "surahNumber": 112,
      "ayahNumber": 1
    }
  ]
}
```

### Fields Explanation
- **type**: Must be set to `dua` (or `duas`) to trigger the Dua creation logic.
- **completionType**: `daily_reset` is standard for daily routines. `incremental` can be used for one-off lists.
- **duas**: An array of objects.
  - **text**: The Arabic text (Required).
  - **translation**: Translation in user's language (Optional).
  - **reference**: Source reference (e.g., Hadith or Quran verse).
  - **quranAyahId** / **surahNumber** / **ayahNumber**: Optional fields to link directly to the app's Quran database for audio/metadata.

## 4. Business Logic

### 4.1 Daily Reset Mechanism
For Amols with `completionType: 'daily_reset'` (and implicitly `dhikr` and `dua` types):
- The system does **not** physically reset the `currentProgress` in the database at midnight.
- Instead, the **`GET /today`** endpoint calculates the status dynamically:
  - If `lastCompletedDate` is **not** today -> `isCompletedToday = false`.
  - If `updatedAt` is **not** today -> `currentProgress` is displayed as `0` (even if DB has 100).
- This ensures users see a fresh progress bar every morning without running expensive cron jobs for millions of rows.

### 3.2 Dhikr Logic
- **Endpoint**: `POST /api/amols/:id/complete` (or specialized Dhikr endpoints).
- **Auto-Join**: If a user tries to complete a Dhikr they haven't joined, the system automatically creates a `UserAmol` record for them.
- **Completion**: When `count >= targetCount`, the Amol is marked completed for the day, and points are awarded.

### 3.3 Dua Logic
- **Structure**: An Amol of type `dua` contains multiple `AmolDua` items (Ayahs/Supplications).
- **Progress**: Users complete individual Ayahs/Duas.
- **Amol Completion**: The parent Amol is only marked `isCompleted` (and points awarded) when **ALL** associated Duas are marked as completed.

## 5. API Reference

### 5.1 Get Today's Amols
Fetches active Amols for the current day with daily-reset logic applied.

- **Endpoint**: `GET /api/amols/today`
- **Auth**: Required
- **Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "user_amol_id",
      "amolId": "amol_id",
      "title": "Daily Dhikr",
      "type": "dhikr",
      "currentProgress": 0,       // Reset for display if last update was yesterday
      "isCompletedToday": false,  // Calculated based on lastCompletedDate
      "targetCount": 100,
      "dhikr": { ... }
    },
    {
      "id": "user_amol_id_2",
      "title": "Morning Dua",
      "type": "dua",
      "duas": [
        { "id": "dua_1", "text": "...", "isCompleted": true },
        { "id": "dua_2", "text": "...", "isCompleted": false }
      ],
      "duaProgressSummary": { "total": 2, "completed": 1 }
    }
  ]
}
```

### 5.2 Dua Endpoints

#### Get User Amol Duas
Fetches the list of Duas for a joined Amol with progress.

- **Endpoint**: `GET /api/amols/:userAmolId/duas`
- **Response**:
```json
{
  "success": true,
  "data": {
    "duas": [ ... ],
    "totalDuas": 10,
    "completedDuas": 5,
    "progressPercentage": 50,
    "isAmolCompleted": false
  }
}
```

#### Complete Dua Ayah
Marks a specific Dua/Ayah as completed. Triggers parent Amol completion if it's the last one.

- **Endpoint**: `POST /api/amols/:userAmolId/duas/:duaId/complete`
- **Response**:
```json
{
  "success": true,
  "data": {
    "success": true,
    "duaId": "...",
    "isCompleted": true,
    "amolProgress": {
      "total": 10,
      "completed": 10,
      "isAmolCompleted": true // True if this was the last one
    }
  }
}
```

## 6. Implementation Details

### Database Schema Snippets

```prisma
model UserAmol {
  id                String   @id @default(cuid())
  lastCompletedDate DateTime? // Key for daily reset check
  duaProgress       UserDuaProgress[]
  // ...
}

model AmolDua {
  id          String @id @default(cuid())
  amolId      String
  orderIndex  Int
  text        String
  // ...
}

model UserDuaProgress {
  userAmolId  String
  amolDuaId   String
  isCompleted Boolean
  // ...
  @@unique([userAmolId, amolDuaId])
}
```

### Key Service Functions (`AmolService.js`)
- `getTodayAmols(userId)`: Aggregates UserAmols, applies daily reset logic, and formats response.
- `completeDuaAyah(userId, userAmolId, duaId)`: Updates individual progress and checks for total completion.
