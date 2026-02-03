# Amol Feature - Complete Planning Document

## Overview
The Amol feature allows users to participate in Islamic spiritual activities (like dhikr counting) either individually or in groups, earning points based on their completion and contribution.

## Core Concepts

### 1. Amol (Spiritual Task)
- **Definition**: A spiritual activity with a specific target count and point reward
- **Visual Support**: Each Amol can have an associated image for better user experience
- **Scheduling**: Users can set daily/weekly schedules with reminders
- **Types of Amols**:
  - **Count-based**: Dhikr counting (e.g., "100 Subhanallah", "1000 Istighfar")
  - **Prayer-based**: Daily prayers with time restrictions
  - **Reading-based**: Quran reading (pages, verses, chapters)
  - **Time-based**: Duration activities (e.g., "30 minutes Quran reading")
- **Examples**: 
  - "100 Subhanallah" → 250 points
  - "1000 Istighfar" → 500 points
  - "Daily 5 Prayers" → 100 points per day
  - "Read 5 Pages of Quran" → 150 points
  - "Complete Surah Al-Baqarah" → 1000 points
  - "Read Quran for 30 minutes daily" → 200 points per day
  - "1,000,000 La ilaha illa Allah" → 10,000 points

### 2. Participation Types
- **Individual**: User completes the entire Amol alone
- **Group**: Multiple users collaborate to complete a single Amol

## Feature Requirements

### Admin Features
1. **Amol Management**
   - Create new Amols with categories
   - Upload images for Amols (visual representation)
   - Set target counts and point rewards
   - Configure Amol types (one-time, daily, weekly, custom schedule)
   - Enable/disable Amols
   - View participation statistics

2. **Category Management**
   - Create Amol categories (Dhikr, Dua, Quran, Prayer, etc.)
   - Organize Amols by categories

### User Features

#### Individual Participation
1. **Browse Available Amols**
   - View by category
   - See Amol images and descriptions
   - See target count and reward points
   - Check personal completion status

2. **Participate in Amol**
   - Start an Amol
   - Update progress incrementally
   - Track completion percentage
   - Receive points upon completion

3. **Schedule & Reminders**
   - Set daily/weekly schedules for recurring Amols
   - Configure reminder times (e.g., 5 prayer reminders per day)
   - Receive push notifications for scheduled Amols
   - Mark daily completions (e.g., complete 5 prayers → get daily points)
   - View streak counters for consistent participation

#### Group Participation
1. **Create Group**
   - Select an Amol for group completion
   - Set group name and description
   - Invite other users

2. **Join Group**
   - Receive invitations
   - Accept/decline group invitations
   - View group progress

3. **Group Progress Tracking**
   - See individual contributions
   - View total group progress
   - Monitor remaining target

4. **Points Distribution**
   - Calculate individual contribution percentage
   - Distribute total points proportionally
   - Award points when group completes Amol

## Database Schema

### Tables Required

#### 1. amol_categories
```sql
- id (Primary Key)
- name (VARCHAR) - e.g., "Dhikr", "Dua", "Quran"
- description (TEXT)
- created_at, updated_at
```

#### 2. amols
```sql
- id (Primary Key)
- category_id (Foreign Key → amol_categories)
- title (VARCHAR) - e.g., "100 Subhanallah", "Daily 5 Prayers", "Read 5 Pages Quran"
- description (TEXT)
- image_url (VARCHAR) - Optional image for the Amol
- target_count (INTEGER) - e.g., 100, 5 (for daily prayers), 5 (for pages)
- target_unit (ENUM: 'count', 'pages', 'verses', 'chapters', 'minutes', 'prayers') - Unit of measurement
- reward_points (INTEGER) - e.g., 250, 100, 150
- amol_type (ENUM: 'one_time', 'daily', 'weekly', 'custom') - Scheduling type
- completion_type (ENUM: 'incremental', 'daily_reset', 'time_restricted') - How progress is tracked
- is_active (BOOLEAN)
- created_by (Foreign Key → users) - Admin who created
- created_at, updated_at
```

#### 3. user_amols (Individual Participation)
```sql
- id (Primary Key)
- user_id (Foreign Key → users)
- amol_id (Foreign Key → amols)
- current_count (INTEGER) - Progress count
- is_completed (BOOLEAN)
- points_earned (INTEGER)
- streak_count (INTEGER) - For daily/weekly Amols
- last_completed_date (DATE) - For tracking streaks
- started_at, completed_at
- created_at, updated_at
```

#### 4. user_amol_schedules
```sql
- id (Primary Key)
- user_amol_id (Foreign Key → user_amols)
- schedule_type (ENUM: 'daily', 'weekly', 'custom')
- reminder_times (JSON) - Array of reminder times e.g., ["06:00", "12:00", "15:00", "18:00", "20:00"]
- days_of_week (JSON) - For weekly schedules e.g., [1,2,3,4,5,6,7]
- is_active (BOOLEAN)
- created_at, updated_at
```

#### 5. user_amol_reminders
```sql
- id (Primary Key)
- user_amol_schedule_id (Foreign Key → user_amol_schedules)
- reminder_time (TIME)
- is_sent (BOOLEAN)
- scheduled_date (DATE)
- created_at, updated_at
```

#### 6. amol_groups
```sql
- id (Primary Key)
- amol_id (Foreign Key → amols)
- name (VARCHAR) - Group name
- description (TEXT)
- created_by (Foreign Key → users) - Group creator
- max_members (INTEGER) - Optional limit
- is_active (BOOLEAN)
- is_completed (BOOLEAN)
- total_progress (INTEGER) - Sum of all member contributions
- created_at, updated_at
```

#### 7. group_members
```sql
- id (Primary Key)
- group_id (Foreign Key → amol_groups)
- user_id (Foreign Key → users)
- contribution_count (INTEGER) - Individual contribution
- points_earned (INTEGER) - Points from this group
- status (ENUM: 'invited', 'active', 'left')
- joined_at, left_at
- created_at, updated_at
```

#### 9. daily_prayer_completions
```sql
- id (Primary Key)
- user_amol_id (Foreign Key → user_amols)
- prayer_type (ENUM: 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha')
- completion_date (DATE)
- completed_at (TIMESTAMP)
- prayer_start_time (TIME) - When this prayer time begins
- prayer_end_time (TIME) - When this prayer time ends
- is_completed (BOOLEAN)
- created_at, updated_at
```
#### 11. user_amol_wishlist
```sql
- id (Primary Key)
- user_id (Foreign Key → users)
- amol_id (Foreign Key → amols)
- added_at (TIMESTAMP)
- notes (TEXT) - Optional user notes about why they want to do this Amol
- priority (ENUM: 'high', 'medium', 'low') - User-set priority
- created_at, updated_at
```
#### 12. group_invitations
```sql
- id (Primary Key)
- group_id (Foreign Key → amol_groups)
- inviter_id (Foreign Key → users) - Who sent the invitation
- invitee_id (Foreign Key → users) - Who received the invitation
- status (ENUM: 'pending', 'accepted', 'declined')
- invited_at (TIMESTAMP)
- responded_at (TIMESTAMP)
- created_at, updated_at
```

## API Endpoints Structure

### Admin Endpoints
```
POST   /api/admin/amols/categories          - Create category (implemented)
GET    /api/admin/amols/categories          - List categories (implemented)
PUT    /api/admin/amols/categories/:id      - Update category (implemented)
DELETE /api/admin/amols/categories/:id      - Delete category (implemented)

POST   /api/admin/amols                     - Create Amol (with image upload) (implemented)
GET    /api/admin/amols                     - List all Amols (implemented)
GET    /api/admin/amols/:id                 - Get Amol by ID (implemented)
PUT    /api/admin/amols/:id                 - Update Amol (implemented)
DELETE /api/admin/amols/:id                 - Delete Amol (implemented)
POST   /api/admin/amols/:id/image           - Upload Amol image
GET    /api/admin/amols/:id/stats           - Amol statistics
```

### User Endpoints
```
GET    /api/amols/available                 - Browse available Amols (implemented)
GET    /api/amols/categories                - Get categories (implemented)
GET    /api/amols/:id                       - Get Amol details

POST   /api/amols/:id/join                  - Start individual participation (implemented)
POST   /api/amols/:id/complete              - Mark Amol as complete (implemented)
GET    /api/amols/:id/progress              - Get Amol progress (implemented)
DELETE /api/amols/:id/leave                 - Leave/quit an Amol (implemented)
GET    /api/amols/my-amols                  - Get user's Amol progress (implemented)

POST   /api/amols/:id/participate           - Start individual participation
PUT    /api/amols/:id/progress              - Update individual progress
GET    /api/user/amols                      - Get user's Amol progress

POST   /api/amols/:id/schedule              - Set schedule and reminders for Amol
PUT    /api/amols/:id/schedule              - Update schedule and reminders
DELETE /api/amols/:id/schedule              - Remove schedule
GET    /api/user/reminders                  - Get upcoming reminders
PUT    /api/user/reminders/:id/complete     - Mark reminder as completed (with time validation)
GET    /api/user/prayer-times               - Get current prayer times for user's location
GET    /api/user/current-prayer             - Get which prayer can be completed right now

POST   /api/user/wishlist                   - Add Amol to wishlist
GET    /api/user/wishlist                   - Get user's wishlist
DELETE /api/user/wishlist/:id               - Remove from wishlist
PUT    /api/user/wishlist/:id               - Update wishlist item (notes, priority)
POST   /api/user/wishlist/:id/start         - Start Amol from wishlist

POST   /api/amols/:id/groups                - Create group for Amol
GET    /api/amols/:id/groups                - List groups for Amol
POST   /api/groups/:id/join                 - Request to join group
POST   /api/groups/:id/invite               - Invite user to group
PUT    /api/groups/:id/invitation/:inviteId - Accept/decline invitation
PUT    /api/groups/:id/progress             - Update group progress
GET    /api/groups/:id                      - Get group details
GET    /api/user/groups                     - Get user's groups
```

## Business Logic

### Individual Participation Flow
1. User selects an Amol
2. System creates `user_amols` record
3. **Optional**: User sets up schedule and reminders
4. User updates progress incrementally (or marks daily completion)
5. **For scheduled Amols**: System tracks streaks and sends reminders
6. When `current_count >= target_count` OR daily goal completed:
   - Set `is_completed = true` (or increment streak for daily Amols)
   - Award `reward_points` to user
   - Update user's total points

### Scheduling & Reminder Flow
1. User participates in an Amol
2. User sets schedule (daily/weekly/custom) with reminder times
3. System creates `user_amol_schedules` record
4. **For Prayer Amols**: System calculates daily prayer times based on user's location
5. System generates `user_amol_reminders` for upcoming dates
6. Background service sends push notifications at scheduled times
7. **Time Validation**: User can only mark completion during valid prayer time windows
8. System updates progress and maintains streak counters

### Quran Reading Amol Examples

#### Individual Participation - Quran Reading
**Example 1: "Read 5 Pages of Quran"**
1. User selects "Read 5 Pages of Quran" Amol (150 points)
2. User starts reading and updates progress: 1 page, 2 pages, 3 pages...
3. When user completes 5 pages → gets 150 points
4. Progress tracked incrementally (can be completed over multiple sessions)

**Example 2: "Complete Surah Al-Baqarah"**
1. User selects "Complete Surah Al-Baqarah" Amol (1000 points)
2. User reads verses and updates progress by verses or pages
3. Surah Al-Baqarah has 286 verses
4. User can track: 50 verses, 100 verses, 200 verses...
5. When all 286 verses completed → gets 1000 points

**Example 3: "Read Quran 30 minutes daily"**
1. User selects daily Quran reading Amol (200 points per day)
2. Each day user starts timer and reads for 30 minutes
3. When 30 minutes completed → gets daily 200 points
4. Streak counter for consecutive days
5. Bonus points for maintaining reading streaks

#### Group Participation - Quran Reading
**Example: "Complete Full Quran (30 Juz) - Group Challenge"**
1. **Group Goal**: Complete entire Quran (30 Juz/Parts) → 5000 points total
2. **Group Creation**: User creates group "Quran Completion Circle"
3. **Member Invitation**: Invites 9 friends (10 members total)
4. **Work Distribution**: Each member can choose which Juz to read
   - Member A: Juz 1, 2, 3 (90 pages)
   - Member B: Juz 4, 5, 6 (90 pages)
   - Member C: Juz 7, 8, 9 (90 pages)
   - etc.
5. **Progress Tracking**:
   - Member A completes Juz 1 → updates "3 Juz completed"
   - Member B completes Juz 4 → updates "3 Juz completed"
   - Group progress: 6/30 Juz completed (20%)
6. **Points Distribution**: When all 30 Juz completed:
   - Member A (3 Juz) → (3/30) × 5000 = 500 points
   - Member B (3 Juz) → (3/30) × 5000 = 500 points
   - Member who read 5 Juz → (5/30) × 5000 = 833 points

**Alternative Group Approach: "Read 1000 Pages Together"**
1. **Flexible Contribution**: Members can read any pages/chapters
2. **Progress Updates**: 
   - Member A: "Read 50 pages of Surah Al-Baqarah"
   - Member B: "Read 30 pages of Surah Al-Imran"
   - Member C: "Read 25 pages of Surah An-Nisa"
3. **Total Progress**: 105/1000 pages completed (10.5%)
4. **Points**: Distributed based on individual page contributions

### Wishlist System Flow

#### Adding to Wishlist
1. **Browse Amols**: User browses available Amols
2. **Add to Wishlist**: User clicks "Add to Wishlist" on any Amol
3. **Optional Details**: User can add notes and set priority (high/medium/low)
4. **Save**: Amol added to user's personal wishlist

#### Managing Wishlist
1. **View Wishlist**: User accesses their wishlist page
2. **Filter & Sort**: Filter by priority, category, or date added
3. **Update Items**: Edit notes, change priority, or remove items
4. **Start from Wishlist**: Click "Start Now" to begin participating in wishlisted Amol

#### Wishlist Features
- **Personal Notes**: "Want to do this during Ramadan", "Good for morning routine"
- **Priority Levels**: High (urgent), Medium (planned), Low (someday)
- **Quick Start**: One-click to start participating from wishlist
- **Smart Suggestions**: System suggests wishlisted Amols based on user activity
- **Reminder Integration**: Set reminders for wishlisted Amols

#### Example Wishlist Usage
**User Journey:**
1. User sees "Read Full Quran in 30 Days" but is currently busy
2. Adds to wishlist with note: "Start during next month"
3. Sets priority as "High" 
4. Later, user opens wishlist and clicks "Start Now"
5. System automatically creates participation and sets up schedule
6. User begins the Amol with all previous wishlist notes available

### Daily Prayer Amol Example
- User sets schedule: 5 reminders per day at prayer times
- **Time-Based Completion**: Each prayer can only be completed during its designated time window
- **Individual Prayer Tracking**: Each prayer (Fajr, Dhuhr, Asr, Maghrib, Isha) tracked separately
- **Time Restrictions**:
  - Fajr: Can only be completed during Fajr time (dawn to sunrise)
  - Dhuhr: Can only be completed during Dhuhr time (midday to afternoon)
  - Asr: Can only be completed during Asr time (afternoon to sunset)
  - Maghrib: Can only be completed during Maghrib time (sunset to night)
  - Isha: Can only be completed during Isha time (night to dawn)
- **Examples**:
  - During Fajr time → user can ONLY complete Fajr prayer
  - During Dhuhr time → user can ONLY complete Dhuhr prayer
  - Cannot complete future prayers before their time arrives
- When all 5 prayers completed for the day → user gets daily points (e.g., 100 points)
- Streak counter increases for consecutive days with all 5 prayers completed
- Bonus points for maintaining streaks (e.g., 7-day streak = extra 50 points)

### Group Participation Flow
1. User creates group for specific Amol
2. User invites others via `group_invitations`
3. Invited users accept/decline
4. Accepted users become `group_members`
5. Members update their individual contributions
6. System calculates `total_progress = SUM(contribution_count)`
7. When `total_progress >= amol.target_count`:
   - Mark group as completed
   - Calculate individual point distribution:
     ```
     user_points = (user_contribution / total_progress) * amol.reward_points
     ```
   - Award points to each member

### Points Calculation Example
- Amol: "1,000,000 La ilaha illa Allah" = 10,000 points
- Group of 5 users with contributions:
  - User A: 300,000 (30%) → 3,000 points
  - User B: 250,000 (25%) → 2,500 points
  - User C: 200,000 (20%) → 2,000 points
  - User D: 150,000 (15%) → 1,500 points
  - User E: 100,000 (10%) → 1,000 points

## Security Considerations
1. **Authentication**: All endpoints require valid JWT token
2. **Authorization**: Admin endpoints require admin role
3. **Validation**: Validate progress updates (prevent negative/excessive counts)
4. **Rate Limiting**: Prevent spam progress updates
5. **Group Limits**: Prevent users from joining too many groups

## Additional Features (Future Enhancements)
1. **Wishlist System**: Users can add Amols to wishlist for future participation
2. **Leaderboards**: Top individual and group performers
3. **Achievements**: Badges for milestones and streaks
4. **Notifications**: Progress updates, invitations, completions, reminders
5. **Analytics**: Personal and admin dashboards with streak analytics
6. **Amol Templates**: Pre-defined popular Amols with images
7. **Time-based Amols**: Daily/weekly challenges with automatic reset
8. **Social Features**: Share achievements, group chat
9. **Image Gallery**: Community-uploaded Amol images
10. **Smart Reminders**: AI-powered optimal reminder timing
11. **Offline Mode**: Complete Amols without internet, sync later

## Implementation Priority
1. **Phase 1**: Basic Amol CRUD, individual participation, image upload
2. **Phase 2**: Scheduling system and reminder notifications
3. **Phase 3**: Group creation and invitation system
4. **Phase 4**: Group progress tracking and points distribution
5. **Phase 5**: Enhanced UI/UX, streaks, and advanced notifications
6. **Phase 6**: Advanced features and analytics

## Testing Strategy
1. **Unit Tests**: Individual functions and calculations
2. **Integration Tests**: API endpoints and database operations
3. **Load Tests**: Multiple users updating progress simultaneously
4. **Edge Cases**: Boundary conditions, concurrent updates

This comprehensive plan provides the foundation for implementing a robust Amol feature that supports both individual spiritual practice and community collaboration.