# Quran Admin API

Base URL: `/api/v1/amols`

## Ayah Audio Upload
- POST `/admin/quran/ayahs/:surahNumber/:ayahNumber/audio`
- Request: `multipart/form-data`
- Fields:
  - `ayahAudio` (file, required) — allowed: `audio/mpeg`, `audio/mp3`, `audio/x-m4a`, `audio/aac`, `audio/ogg`, `audio/wav`; max 20MB
- Response: 201
  - Body:
    ```json
    {
      "success": true,
      "message": "Ayah audio uploaded",
      "data": {
        "id": "cuid",
        "surahNumber": 2,
        "ayahNumber": 255,
        "arabicText": "",
        "audioUrl": "https://host/uploads/ayah-audio/ayah_...mp3",
        "translations": null,
        "juzNumber": 3,
        "pageNumber": 50,
        "isSajda": false,
        "createdAt": "ISODate",
        "updatedAt": "ISODate"
      }
    }
    ```

## Ayah Translations
- PUT `/admin/quran/ayahs/:surahNumber/:ayahNumber/translations`
- Request: `application/json`
- Body:
  - `translations` (array, required, non-empty) — items:
    - `lang` (string) — e.g., `en`, `ar`, `ur`
    - `text` (string) — translation text
- Example:
  ```json
  {
    "translations": [
      { "lang": "en", "text": "The example translation." },
      { "lang": "ur", "text": "مثال ترجمہ" }
    ]
  }
  ```
- Response: 200
  - Body:
    ```json
    {
      "success": true,
      "message": "Ayah translations updated",
      "data": {
        "id": "cuid",
        "surahNumber": 2,
        "ayahNumber": 255,
        "arabicText": "",
        "audioUrl": null,
        "translations": [
          { "lang": "en", "text": "The example translation." },
          { "lang": "ur", "text": "مثال ترجمہ" }
        ],
        "juzNumber": 3,
        "pageNumber": 50,
        "isSajda": false,
        "createdAt": "ISODate",
        "updatedAt": "ISODate"
      }
    }
    ```

## Import from alquran.cloud
- POST `/admin/quran/import/editions/:editionId/surah/:number`
  - Params: `editionId` (string), `number` (1–114)
  - Response: 201
    - Body:
      ```json
      {
        "success": true,
        "message": "Surah imported",
        "data": { "surahNumber": 2, "ayahCount": 286 }
      }
      ```
- POST `/admin/quran/import/editions/:editionId/juz/:number`
  - Params: `editionId` (string), `number` (1–30)
  - Response: 201
    - Body:
      ```json
      {
        "success": true,
        "message": "Juz imported",
        "data": { "juzNumber": 1, "ayahCount": 148 }
      }
      ```

## Browse Editions
- GET `/admin/quran/editions/languages`
  - Response: array of language codes available
- GET `/admin/quran/editions/language/:language`
  - Param: `language` (2 letters)
  - Response items: `{ identifier, language, name, type, format, direction? }`
- GET `/admin/quran/editions/types`
  - Response: list of types (e.g., `translation`, `tafsir`)
- GET `/admin/quran/editions/type/:type`
  - Param: `type`
  - Response: editions filtered by type
- GET `/admin/quran/editions/formats`
  - Response: list of formats (`audio`, `text`)
- GET `/admin/quran/editions/format/:format`
  - Param: `format` (`audio` or `text`)
  - Response: editions filtered by format

## Persistence Model
- Surah (`QuranSurah`)
  - `number` Int, `nameArabic` String, `nameEnglish` String?, `revelationPlace` String?, `ayahCount` Int
- Ayah (`QuranAyah`)
  - `surahNumber` Int, `ayahNumber` Int, `arabicText` String, `audioUrl` String?, `translations` JSON string?, `juzNumber` Int?, `pageNumber` Int?, `isSajda` Bool
- Juz (`QuranJuz`)
  - `number` Int, `name` String?, `startSurahNumber` Int, `startAyahNumber` Int, `endSurahNumber` Int, `endAyahNumber` Int

## Errors
- 400: Validation errors (missing file, bad params, empty translations)
- 404: Not found
- 5xx: Import or database failures
