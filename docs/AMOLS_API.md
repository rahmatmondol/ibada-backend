# Amols API

Base URL: `/api/v1/amols`

## Admin
- POST `/admin/amols` — create Amol
- PUT `/admin/amols/:id` — update Amol
- DELETE `/admin/amols/:id` — delete Amol
- GET `/admin/amols` — list Amols
- GET `/admin/amols/:id` — get Amol by ID
- POST `/admin/categories` — create category
- PUT `/admin/categories/:id` — update category
- DELETE `/admin/categories/:id` — delete category
- GET `/admin/categories` — list categories
- POST `/admin/amols/:id/quran-selection` — set Quran selection for Amol
- GET `/admin/amols/:id/quran-selection` — get Quran selection
- DELETE `/admin/amols/:id/quran-selection` — remove Quran selection

## User
- GET `/available` — list available Amols to join
- POST `/:id/join` — join an Amol
- GET `/my-amols` — list user’s Amols
- GET `/today` — list user's active Amols for today (with daily reset logic)
- GET `/my-points` — get total points and completion history
- POST `/:id/complete` — mark Amol complete
- GET `/:id/progress` — get progress status
- DELETE `/:id/leave` — leave an Amol
- POST `/:userAmolId/schedule` — create schedule
- GET `/:userAmolId/schedule` — get schedule
- PUT `/:userAmolId/schedule` — update schedule
- DELETE `/:userAmolId/schedule` — delete schedule
- GET `/user/reminders` — list reminders
- PUT `/user/reminders/:reminderId/complete` — mark reminder complete
- POST `/user/wishlist/:amolId` — add to wishlist
- GET `/user/wishlist` — list wishlist
- PUT `/user/wishlist/:wishlistItemId` — update wishlist item
- DELETE `/user/wishlist/:wishlistItemId` — remove from wishlist
- GET `/user/prayer-times` — user’s prayer times
- GET `/user/current-prayer` — current and next prayer
- POST `/:amolId/groups` — create group
- GET `/:amolId/groups` — list groups for Amol
- GET `/:amolId/user-groups` — user’s groups in Amol
- POST `/groups/:groupId/join` — join group
- GET `/categories` — list public categories
- GET `/:id` — public Amol detail
- PUT `/:id/increment` — increment progress for incremental Amol
- GET `/:userAmolId/duas` — list duas/ayahs for a joined Amol with progress
- POST `/:userAmolId/duas/:duaId/complete` — mark specific dua ayah as completed

