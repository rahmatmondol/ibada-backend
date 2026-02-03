# MASJID COMMUNITY — FULL SPECIFICATION

## 1. OVERVIEW
The Masjid Community feature serves as a comprehensive digital hub for local masjids. It empowers the community with social engagement tools, financial support capabilities (donations), event management, and direct communication channels between the administration and members.

## 2. ROLES & PERMISSIONS

| Feature | Regular User (Member) | Masjid Admin |
| :--- | :--- | :--- |
| **Join Community** | ✅ Yes | N/A (Assigned via IBADAH Pro) |
| **View Feed** | ✅ All Public/Member Posts | ✅ All Posts (incl. Pending) |
| **Create Post** | ✅ Submit (Auto or Approval) | ✅ Direct Publish |
| **Edit/Delete Post** | ✅ Own Posts Only | ✅ Any Post |
| **Comments** | ✅ Comment & Reply | ✅ Moderate Comments |
| **Reactions** | ✅ Like, Love, Dua | ✅ All Reactions |
| **Donations** | ✅ Give Donation | ✅ Manage Funds/Campaigns |
| **Chat/Messaging** | ✅ Join Groups / DM Admin | ✅ Manage Groups / Broadcast |
| **Events** | ✅ RSVP & Sync to Calendar | ✅ Create & Manage Events |

## 3. POST TYPES

1.  **Announcement**
    *   *Purpose:* General news, Khutbah summaries, community updates.
    *   *Interaction:* Comments, Reactions, Share.
2.  **Prayer Update**
    *   *Purpose:* Notification of changed Iqama/Jummah times.
    *   *Action:* "Sync to Calendar" button.
3.  **Event / Activity**
    *   *Purpose:* Lectures, Halaqas, Social gatherings.
    *   *Features:* RSVP (Going/Maybe/Not Going), Add to Calendar, Map View.
4.  **Volunteer Request**
    *   *Purpose:* Recruit help for specific tasks.
    *   *Features:* Interactive Sign-Up slots, waitlist, automated reminders.
5.  **Fundraising Campaign**
    *   *Purpose:* Collection for Masjid construction, Zakat, or Relief.
    *   *Features:* Progress bar, "Donate Now" button (Apple Pay/Google Pay/Card), Donor list (optional).
6.  **Ramadan Iftar Sign-Up**
    *   *Purpose:* Coordinate daily iftar sponsorship.
    *   *Features:* Calendar view, dietary notes, recurring sponsorship options.

## 4. POST STATUS LIFECYCLE

| Status | Description |
| :--- | :--- |
| **DRAFT** | Saved locally for the author. |
| **PENDING** | Awaiting Admin approval (configurable: Trusted members can bypass). |
| **PUBLISHED** | Visible to the community. |
| **ARCHIVED** | Removed from feed but kept in history. |

---

## 5. USER FLOWS — COMMUNITY MEMBER

### Flow 1: Join & Discover
1.  **Search:** Find masjid by location, name, or map.
2.  **Preview:** View public feed and info before joining.
3.  **Join:** Tap **Join Community**. User is added to the "General" chat group automatically.

### Flow 2: Social Engagement (Feed)
*   **Interact:** User can **Like**, **Comment**, and **Reply** to threads.
*   **Share:** Share posts to external social media (WhatsApp, etc.).
*   **Media:** View high-res images and video attachments in posts.

### Flow 3: Create Content
1.  **Action:** Tap **+ Create Post**.
2.  **Select Type:** Discussion, Question, or Announcement (if allowed).
3.  **Media:** Attach photos/videos.
4.  **Publish:** Post goes live immediately (if trusted) or to Pending (if new).

### Flow 4: Donations & Payments
1.  **Entry:** "Donation" tab or "Donate" button on a Campaign post.
2.  **Select Fund:** Construction, Operations, Zakat, Sadaqah.
3.  **Amount:** Choose preset or custom amount.
4.  **Payment:** Complete via Integrated Payment Gateway (Stripe/native).
5.  **Receipt:** Receive digital receipt instantly via email/app.

### Flow 5: Communication (Chat)
1.  **Groups:** Access "Brothers", "Sisters", "Volunteers", or "General" channels.
2.  **Direct Message:** Option to DM Masjid Admin for private inquiries (Fatwa, counseling).
3.  **Push:** Receive real-time notifications for mentions and announcements.

### Flow 6: Volunteer & Events
1.  **Sign Up:** One-tap sign-up for volunteer slots.
2.  **Manage:** View "My Commitments" tab.
3.  **Calendar:** "Add to System Calendar" integration for all events/shifts.

---

## 6. ADMIN FLOWS — MASJID MANAGEMENT

### Flow 7: Comprehensive Dashboard
*   **Overview:** Analytics on engagement, total donations raised, new members.
*   **Quick Actions:** Create Campaign, Broadcast Alert, Manage Roles.

### Flow 8: Content Moderation
1.  **Queue:** Review "Pending" posts and reported comments.
2.  **Action:** Approve, Edit, or Ban user.
3.  **Automations:** Set keyword filters to auto-hide inappropriate content.

### Flow 9: Financial Management
1.  **Create Campaign:** Set Goal ($), Title, End Date.
2.  **Track:** View real-time donor list and payout status.
3.  **Export:** Download CSV reports for accounting.

### Flow 10: Event & Iftar Management
*   **Recurring Events:** Set up weekly Jumu'ah or Halaqa schedules once.
*   **Iftar Logistics:** Manage menu details, sponsor contact info, and automated "Thank You" messages.

---

## 7. API DOCUMENTATION & ROUTES

This section details the backend API implementation for the Masjid Community feature.

### Base URL
`/api/v1/masjids`

### Authentication
All routes require a valid Bearer Token in the header:
`Authorization: Bearer <your_jwt_token>`

### **A. MASJID MANAGEMENT**

#### 1. Create a Masjid
*   **Endpoint:** `POST /`
*   **Description:** Create a new masjid profile.
*   **Headers:** `Content-Type: multipart/form-data` (if uploading image) or `application/json`
*   **Body Parameters:**
    *   `name` (string, required): Name of the masjid.
    *   `description` (string): Description/About.
    *   `address` (string): Street address.
    *   `city` (string): City.
    *   `country` (string): Country.
    *   `location` (string/JSON): Geo-coordinates `{ "lat": 123.45, "lng": 67.89 }`.
    *   `masjidCover` (file): Image file for masjid cover.
*   **Response:** `201 Created` with Masjid object.

#### 2. Join a Masjid
*   **Endpoint:** `POST /:masjidId/join`
*   **Description:** Join a specific masjid as a member.
*   **Path Parameters:**
    *   `masjidId` (string, required): The ID of the masjid.
*   **Response:** `200 OK` with Membership details.

#### 3. Leave a Masjid
*   **Endpoint:** `POST /:masjidId/leave`
*   **Description:** Leave a masjid community.
*   **Path Parameters:**
    *   `masjidId` (string, required): The ID of the masjid.
*   **Response:** `200 OK`.

#### 4. Get My Masjids
*   **Endpoint:** `GET /my-masjids`
*   **Description:** Get a list of masjids the current user has joined.
*   **Response:** `200 OK` Array of membership objects including Masjid details.

### **B. FEED & POSTS**

#### 5. Get Community Feed
*   **Endpoint:** `GET /posts`
*   **Description:** Fetch posts for the feed. Can be global or filtered by specific masjid.
*   **Query Parameters:**
    *   `page` (int, default=1): Pagination page number.
    *   `limit` (int, default=20): Items per page.
    *   `masjidId` (string, optional): Filter posts by specific masjid.
    *   `type` (string, optional): Filter by post type (e.g., `ANNOUNCEMENT`, `EVENT`).
    *   `userId` (string, optional): Filter posts by a specific author.
*   **Response:** `200 OK` Object containing `posts` array and `pagination` metadata.

#### 6. Create a Post
*   **Endpoint:** `POST /posts`
*   **Description:** Create a new post (Announcement, Event, Campaign, etc.).
*   **Headers:** `Content-Type: multipart/form-data`
*   **Body Parameters:**
    *   `masjidId` (string, required): Target masjid ID.
    *   `title` (string, optional): Post title.
    *   `content` (string, required*): Text content (*optional if Event type).
    *   `postType` (string, default="ANNOUNCEMENT"): `ANNOUNCEMENT`, `EVENT`, `CAMPAIGN`, `VOLUNTEER`.
    *   `isPublic` (boolean, default=true): Visibility.
    *   `masjidImage` (file, optional): Image attachment.
    *   **For Events (`postType="EVENT"`):**
        *   `eventData` (JSON string): `{ "startTime": "ISO-Date", "endTime": "ISO-Date", "location": "Hall A", "isOnline": false }`
    *   **For Campaigns (`postType="CAMPAIGN"`):**
        *   `campaignData` (JSON string): `{ "targetAmount": 1000, "startDate": "ISO-Date", "endDate": "ISO-Date" }`
*   **Response:** `201 Created` with Post object.

#### 7. Get Single Post
*   **Endpoint:** `GET /posts/:postId`
*   **Description:** Get full details of a post, including comments, likes, and related event/campaign data.
*   **Path Parameters:**
    *   `postId` (string, required): ID of the post.
*   **Response:** `200 OK` Post object with nested relations.

---

## 8. SUCCESS CRITERIA (FULL VERSION)

*   [ ] **Vibrant Community:** Active daily discussions and interactions (comments/likes).
*   [ ] **Financial Growth:** Seamless in-app donation flow increasing masjid revenue.
*   [ ] **Operational Efficiency:** Automated volunteer/iftar management reducing manual admin work.
*   [ ] **Real-time Communication:** Instant reach via push notifications and chat groups.
*   [ ] **User Retention:** Users return for social connection, not just prayer times.
