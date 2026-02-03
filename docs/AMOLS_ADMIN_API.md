# Amols Admin API

Base URL: `/api/v1/amols`

## Auth & Rate Limits
- Requires `authenticateToken` and `requireAdmin` on all endpoints.
- Admin rate limit: 50 requests / 15 minutes.

## Create Amol
- POST `/admin/amols`
- Request: `multipart/form-data`
- Fields:
  - `image` (file, optional) — JPEG/PNG/GIF/WebP, max 5MB
  - Body fields (as text fields):
    - `title` (string, required)
    - `description` (string, required)
    - `categoryId` (string, required)
    - `type` (string) — domain type if used
    - `amolType` (string) — e.g., `daily`, `goal`, etc.
    - `completionType` (string) — `incremental` or `single`
    - `rewardPoints` (int)
    - `targetCount` (int)
    - `isActive` (bool)
- Response: 201
  - Body: Created Amol with embedded `category` and `imageUrl` if uploaded

## Update Amol
- PUT `/admin/amols/:id`
- Request: `multipart/form-data`
- Fields: same as Create Amol; unspecified fields remain unchanged
- Response: 200
  - Body: Updated Amol

## Delete Amol
- DELETE `/admin/amols/:id`
- Response: 200
  - Body: `{ "success": true }`

## List Amols
- GET `/admin/amols`
- Query (optional):
  - `page` (int), `limit` (int), `category` (string), `type` (string), `search` (string), `status` (string)
- Response: 200
  - Body: array of Amols with `category` and `imageUrl`

## Get Amol by ID
- GET `/admin/amols/:id`
- Response: 200
  - Body: Amol with `category` details and `imageUrl`

## Create Category
- POST `/admin/categories`
- Request: `multipart/form-data`
- Fields:
  - `image` (file, optional) — JPEG/PNG/GIF/WebP, max 5MB
  - Body fields:
    - `name` (string, required)
    - `description` (string, optional)
    - `isActive` (bool, default true)
- Response: 201

## Update Category
- PUT `/admin/categories/:id`
- Request: `multipart/form-data`
- Fields: same as Create Category
- Response: 200

## Delete Category
- DELETE `/admin/categories/:id`
- Response: 200

## List Categories
- GET `/admin/categories`
- Response: 200 — array of active categories

## Get Category by ID
- GET `/admin/categories/:id`
- Response: 200 — category detail

## Juz Selection
- POST `/admin/amols/:id/juz-selection`
- Request: `application/json`
- Body:
  ```json
  { "juzNumber": 1 }
  ```
- Response: 201
- GET `/admin/amols/:id/juz-selection` → returns `{ amolId, juzNumber }`
- DELETE `/admin/amols/:id/juz-selection` → removes selection

## Quran Metadata
- PUT `/admin/quran/surah/:number/metadata`
  - Body: `{ name?, englishName?, englishNameTranslation?, numberOfAyahs?, revelationType? }`
- PUT `/admin/quran/juz/:number/metadata`
  - Body: `{ name?, surahCount? }`
- PUT `/admin/quran/ayahs/:surahNumber/:ayahNumber/metadata`
  - Body: `{ number?, text?, juz?, manzil?, page?, ruku?, sajda?, hizbQuarter?, point? }`

## Ayah Audio & Translations
- POST `/admin/quran/ayahs/:surahNumber/:ayahNumber/audio` (form-data `ayahAudio`)
- PUT `/admin/quran/ayahs/:surahNumber/:ayahNumber/translations`
  - Body: `{ translations: [{ lang, text }, ...] }`

## Related Models (Prisma)
- Amol: `title`, `description`, `categoryId`, `amolType`, `completionType`, `rewardPoints`, `targetCount`, `imageUrl`, `isActive`
- AmolCategory: `name`, `description`, `isActive`
- AmolJuzSelection: `amolId`, `juzNumber`
- QuranSurah: `number`, `name`, `englishName`, `englishNameTranslation`, `numberOfAyahs`, `revelationType`
- QuranAyah: `number`, `surahNumber`, `numberInSurah`, `text`, `juz`, `manzil`, `page`, `ruku`, `sajda`, `hizbQuarter`, `point`, `audioUrl?`, `translations?`
