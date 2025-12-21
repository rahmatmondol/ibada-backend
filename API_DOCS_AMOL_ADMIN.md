# Amol Admin API Documentation

This document outlines the endpoints available in the Amol Admin routes (`routes/amolAdminRoutes.js`) and their corresponding controller functions (`controllers/amolAdminController.js`).

## Authentication & Authorization
All endpoints require authentication (`authenticateToken`) and admin privileges (`requireAdmin`).

## Endpoints

### 1. Amol Management

#### Create Amol
- **Endpoint:** `POST /amols`
- **Controller:** `createAmol`
- **Description:** Creates a new Amol.
- **Body Parameters:**
    - `amolType` (string, default: 'one_time')
    - `targetCount` (number)
    - `rewardPoints` (number)
    - `isActive` (boolean)
    - `canGroup` (boolean)
    - `image` (file, optional)
    - ...other valid amol data

#### Update Amol
- **Endpoint:** `PUT /amols/:id`
- **Controller:** `updateAmol`
- **Description:** Updates an existing Amol.
- **Parameters:** `id` (Amol ID)
- **Body Parameters:** Fields to update (supports file upload for `image`).

#### Delete Amol
- **Endpoint:** `DELETE /amols/:id`
- **Controller:** `deleteAmol`
- **Description:** Deletes an Amol.
- **Parameters:** `id` (Amol ID)

#### Get Amols
- **Endpoint:** `GET /amols`
- **Controller:** `getAmols`
- **Description:** Retrieves a list of Amols with pagination and filtering.
- **Query Parameters:**
    - `page` (default: 1)
    - `limit` (default: 20)
    - `category`
    - `type`
    - `search`
    - `status`

#### Get Single Amol
- **Endpoint:** `GET /amols/:id`
- **Controller:** `getAmol`
- **Description:** Retrieves a specific Amol by ID.
- **Parameters:** `id` (Amol ID)

### 2. Category Management

#### Create Category
- **Endpoint:** `POST /categories`
- **Controller:** `createAmolCategory`
- **Description:** Creates a new Amol category.
- **Body Parameters:** Category data (supports file upload for `image`).

#### Update Category
- **Endpoint:** `PUT /categories/:id`
- **Controller:** `updateAmolCategory`
- **Description:** Updates an existing category.
- **Parameters:** `id` (Category ID)

#### Delete Category
- **Endpoint:** `DELETE /categories/:id`
- **Controller:** `deleteAmolCategory`
- **Description:** Deletes a category.
- **Parameters:** `id` (Category ID)

#### Get Categories
- **Endpoint:** `GET /categories`
- **Controller:** `getAmolCategories`
- **Description:** Retrieves Amol categories.
- **Query Parameters:** `includeChildren` (boolean)

#### Get Single Category
- **Endpoint:** `GET /categories/:id`
- **Controller:** `getAmolCategory`
- **Description:** Retrieves a specific category.
- **Parameters:** `id` (Category ID)

### 3. Subcategory Management

#### Create Subcategory
- **Endpoint:** `POST /subcategories`
- **Controller:** `createAmolSubCategory`
- **Description:** Creates a new subcategory.
- **Body Parameters:** Subcategory data (supports file upload).

#### Update Subcategory
- **Endpoint:** `PUT /subcategories/:id`
- **Controller:** `updateAmolSubCategory`
- **Description:** Updates a subcategory.
- **Parameters:** `id` (Subcategory ID)

#### Delete Subcategory
- **Endpoint:** `DELETE /subcategories/:id`
- **Controller:** `deleteAmolSubCategory`
- **Description:** Deletes a subcategory.
- **Parameters:** `id` (Subcategory ID)

#### Get Subcategories by Parent
- **Endpoint:** `GET /categories/:categoryId/subcategories`
- **Controller:** `getAmolSubCategories`
- **Description:** Retrieves subcategories for a specific category.
- **Parameters:** `categoryId`

#### Get All Subcategories
- **Endpoint:** `GET /subcategories`
- **Controller:** `getAllAmolSubCategories`
- **Description:** Retrieves all subcategories.

### 4. Quran / Juz Management

#### Set Juz Selection for Amol
- **Endpoint:** `POST /amols/:id/juz-selection`
- **Controller:** `setJuzSelection`
- **Description:** Sets a Juz selection for an Amol.
- **Parameters:** `id` (Amol ID)
- **Body Parameters:** `juzNumber` (number)

#### Get Juz Selection
- **Endpoint:** `GET /amols/:id/juz-selection`
- **Controller:** `getJuzSelection`
- **Description:** Retrieves Juz selection for an Amol.
- **Parameters:** `id` (Amol ID)

#### Get All Juzs
- **Endpoint:** `GET /quran/juzs`
- **Controller:** `getJuzs`

#### Get All Surahs
- **Endpoint:** `GET /quran/surahs`
- **Controller:** `getSurahs`

#### Update/Delete Juz/Surah
- **Delete Juz:** `DELETE /quran/juzs/:id`
- **Delete Surah:** `DELETE /quran/surahs/:id`
- **Update Juz:** `PUT /quran/juzs/:id`
- **Update Surah:** `PUT /quran/surahs/:id`

#### Get Ayahs (by Surah)
- **Endpoint:** `GET /quran/ayahs/:surahNumber`
- **Controller:** `getAyah` (Note: Retrieves ayahs for the surah)
- **Parameters:** `surahNumber`

#### Upload Ayah Audio
- **Endpoint:** `POST /quran/ayahs/:surahNumber/:ayahNumber/audio`
- **Controller:** `uploadAyahAudio`
- **Parameters:** `surahNumber`, `ayahNumber`
- **Body:** Audio file

#### Set Ayah Translations
- **Endpoint:** `PUT /quran/ayahs/:surahNumber/:ayahNumber/translations`
- **Controller:** `setAyahTranslations`
- **Parameters:** `surahNumber`, `ayahNumber`
- **Body Parameters:** `translations` (array)

#### Metadata Updates
- **Surah Metadata:** `PUT /quran/surah/:number/metadata`
- **Juz Metadata:** `PUT /quran/juz/:number/metadata`
- **Ayah Metadata:** `PUT /quran/ayahs/:surahNumber/:ayahNumber/metadata`

### 5. Quran Import & Editions

#### Import From Edition
- **Import Surah:** `POST /quran/import/editions/:editionId/surah/:number`
- **Import Juz:** `POST /quran/import/editions/:editionId/juz/:number`

#### List Editions
- **Languages:** `GET /quran/editions/languages`
- **By Language:** `GET /quran/editions/language/:language`
- **Types:** `GET /quran/editions/types`
- **By Type:** `GET /quran/editions/type/:type`
- **Formats:** `GET /quran/editions/formats`
- **By Format:** `GET /quran/editions/format/:format`
