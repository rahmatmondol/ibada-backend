# Admin Panel Planning

This document outlines the admin panel scope, pages, workflows, and backend API mapping for the Ibadah application. It is grounded in the current backend implementation and identifies missing endpoints that should be added to fully support admin operations.

## Context Snapshot

- Backend: Node.js + Express (`server.js`), Prisma + PostgreSQL (`prisma/schema.prisma`), Redis cache (`config/redis.js`), JWT auth (`middleware/auth.js`)
- Core modules: Auth, Users, Amol (categories, tasks, schedules, groups), Community (posts, comments, likes), Notifications, Preferences, Subscriptions & Payments, AI Chat
- Admin role: `accountType === 'ADMIN'` enforced in `middleware/auth.js` via `requireAdmin`

## Admin Roles & Permissions

- Super Admin: Full access to all modules, system settings, feature flags, and audit logs
- Moderator: Community moderation (posts/comments), user reports, limited user actions (soft-delete/ban)

## Navigation & Pages

### Dashboard

- User KPIs: total users, active users, verified users, new users this month
- Activity: active sessions, amol participation, completed amols, group activity
- Community: pending moderation items, trending posts
- Subscriptions: active subscriptions, MRR/ARR, failed payments
- System health: DB/Redis status, queue backlog, error rate

### Users

- List/search/filter by status, role, verification, created date
- View profile and activity (amols, tasbih, community posts/comments)
- Actions: change account type, deactivate/reactivate, verify, password reset trigger
- Parent–Child: view and manage child accounts for `PARENTS`
- Sessions & tokens: revoke refresh tokens, blacklist JWTs

### Amols

- Categories: list, create, update, delete, image upload
- Amols: list, create, update, delete, image upload
- Participation: view user progress, mark/adjust completion, revoke abuse
- Groups: list groups, manage members, close/complete groups, invitations oversight

### Community

- Posts: list/search, view details, delete/hide, pin, mark trending
- Comments: list/manage, delete/hide, lock on posts
- Reports: queue of flagged content, resolution actions

### Subscriptions & Payments

- Plans: list/create/update/deactivate plan definitions
- User subscriptions: status changes (cancel/reactivate), auto-renew toggles
- Transactions: view payment history, filter failed/refunded, initiate refunds
- Webhooks: monitor recent Stripe events & signatures

### Notifications & Announcements

- Broadcast: compose and send app notifications (push/email), audience targeting
- Templates: save and reuse message templates
- Delivery: monitor delivery stats, retries

### Preferences & Settings

- Feature flags: enableRegistration, enableEmailVerification, enablePushNotifications
- Defaults: reminder minutes, screen time defaults
- Rate limits: view and adjust per-module limits (documentation-first, code guarded)

### Audit Logs

- Timeline of admin actions: who did what, when, from which IP/device
- Filter by module/user/action type; export CSV

## API Mapping (Existing)

- Users
  - Admin stats: `GET /api/v1/users/admin/stats` (controller checks admin)
  - Change account type: `PUT /api/v1/users/admin/:userId/account-type` (controller checks admin)
- Amols (admin-guarded in routes)
  - Categories: `GET/POST/PUT/DELETE /api/v1/amols/admin/categories`
  - Amols: `GET/POST/PUT/DELETE /api/v1/amols/admin/amols`
- Subscriptions (user-facing today)
  - Plans: `GET /api/v1/subscriptions/plans`
  - User ops: subscribe, cancel, reactivate, payment process/history, Stripe webhook
- Community (user-facing today)
  - Posts/comments/likes CRUD, trending, feed
- Notifications (user-facing placeholders)
  - Notifications list, mark as read, settings CRUD

## Gaps & Proposed Admin Endpoints

To fully power the admin panel, add these endpoints with `authenticateToken` + `requireAdmin` + appropriate rate limits:

- Users
  - `GET /api/v1/admin/users` list/search/filter users
  - `GET /api/v1/admin/users/:userId` user detail (profile + activity)
  - `PUT /api/v1/admin/users/:userId/status` deactivate/reactivate
  - `PUT /api/v1/admin/users/:userId/verify` manual verification toggle
  - `POST /api/v1/admin/users/:userId/sessions/revoke` revoke refresh sessions
  - `POST /api/v1/admin/users/:userId/tokens/blacklist` blacklist JWT

- Community
  - `GET /api/v1/community/admin/posts` list/filter posts (include flags)
  - `PUT /api/v1/community/admin/posts/:id/hide` hide/unhide
  - `DELETE /api/v1/community/admin/posts/:id` delete
  - `GET /api/v1/community/admin/comments` list/filter comments
  - `DELETE /api/v1/community/admin/comments/:id` delete
  - `GET /api/v1/community/admin/reports` flagged content queue
  - `PUT /api/v1/community/admin/reports/:id/resolve` resolution

- Subscriptions & Payments
  - Plans CRUD: `POST/PUT/DELETE /api/v1/subscriptions/admin/plans`
  - Transactions: `GET /api/v1/subscriptions/admin/transactions` (filter status/date)
  - Refunds: `POST /api/v1/subscriptions/admin/transactions/:id/refund`
  - Webhooks: `GET /api/v1/subscriptions/admin/webhooks/recent`

- Amols (admin)
  - Stats: `GET /api/v1/amols/admin/stats` (totals, completions, points, groups)
  - Participation admin ops: `PUT /api/v1/amols/admin/user-amols/:id` adjust/revoke
  - Groups moderation: `PUT /api/v1/amols/admin/groups/:id/close`

- Notifications
  - Broadcast: `POST /api/v1/notifications/admin/broadcast`
  - Templates: `GET/POST/PUT/DELETE /api/v1/notifications/admin/templates`

- Settings & Feature Flags
  - `GET/PUT /api/v1/admin/settings` persist settings (feature flags, defaults)

- Audit Logs
  - `GET /api/v1/admin/audit-logs` list/filter/export
  - `POST /api/v1/admin/audit-logs` internal write API from backend services

## Data Model References

- `User` (roles, status, verification, parent/child relationships)
- `AmolCategory`, `Amol`, `UserAmol`, `AmolGroup`, `GroupMember`, `GroupInvitation`
- `CommunityPost`, `PostComment`, `PostLike`, `CommentLike`
- `SubscriptionPlan`, `UserSubscription`, `PaymentTransaction`
- `Notification`, `UserNotificationSettings`, `PushNotificationToken`

Additions recommended:

- `AdminActionLog`: id, adminUserId, actionType, targetType, targetId, payload (JSON), ip, userAgent, createdAt
- `ContentReport`: id, reporterUserId, targetType (post/comment), targetId, reason, status, createdAt, resolvedAt, resolverUserId
- `SystemSettings`: id, key, value (JSON), updatedBy, updatedAt

## Dashboard Metrics (Queries)

- Users: total, active, verified, newThisMonth
- Amols: total amols, active amols, completions (daily/weekly/monthly), points awarded
- Community: posts/comments created, pending reports, deletions
- Subscriptions: active subs, churn rate, MRR/ARR, failed payments
- System: DB/Redis health, rate-limit violations, error counts

## Moderation Workflow

1. Content flagged (auto via filters or user reports)
2. Appears in moderation queue
3. Moderator reviews, applies actions (hide, delete, warn, ban)
4. Audit entry logged
5. Optional notify author

## Settings & Feature Flags

- Backed by `SystemSettings` + `config/environment.js` defaults
- UI toggles for registration, email verification, push notifications
- Rate-limit policy visible (documentation-first; code remains authoritative)

## Security & Compliance

- Auth: JWT + `requireAdmin` guard; sensitive operations rate-limited
- Input: validate + sanitize
- Secrets: never logged; environment-only
- Audit: every admin action logged with IP & UA

## Rollout Plan

- Phase 1: Admin dashboard, Users (list/detail/actions), Amols (categories & CRUD)
- Phase 2: Community moderation, Subscriptions plans CRUD, Transactions view
- Phase 3: Notifications broadcast/templates, Settings & feature flags, Audit logs
- Phase 4: Advanced analytics, refunds workflow, reports & escalations

## Testing Strategy

- Unit: services (filters, calculators, permission checks)
- Integration: admin endpoints (Jest + Supertest), RBAC enforcement, rate limits
- E2E: permissioned flows (Moderator vs Admin), audit trail integrity

## Notes for Implementation

- Reuse existing middleware: `authenticateToken`, `requireAdmin`, `rateLimit`
- Keep admin endpoints under `/api/v1/<module>/admin/...` or `/api/v1/admin/...` consistently
- Centralize audit logging utility; emit on every admin action
- Document rate limits per admin route; expose them in UI (read-only)