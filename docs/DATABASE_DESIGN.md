# Ibadah Islamic App - Database Design & Backend Architecture Plan

## 📊 Database Schema Design

### Core Entities Analysis (Based on Figma Design)

From the Figma design analysis, the following key features and entities have been identified:

#### 1. **User Management System**
- User registration/login with email/phone
- OTP verification system
- Profile management (Parents, Child, Individual account types)
-  

#### 2. **Prayer System**
- Prayer times calculation
- Prayer notifications and reminders
- Prayer tracking and history
- Qibla direction finder
- Islamic calendar integration

#### 3. **Islamic Tools**
- Tasbih counter with progress tracking
- Duas collection and favorites
- Islamic education content

#### 4. **Community Features**
- User posts and interactions
- Comments and social engagement
- Community groups and discussions

#### 5. **Notification System**
- Prayer reminders
- App notifications
- Push notification management

---

## 🗄️ Database Schema

### **Users Table**
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(20) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  account_type ENUM('individual', 'parents', 'child') DEFAULT 'individual',
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE,
  gender ENUM('male', 'female') DEFAULT 'male',
  location_city VARCHAR(100),
  location_country VARCHAR(100),
  timezone VARCHAR(50) DEFAULT 'UTC',
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  parent_id UUID REFERENCES users(id), -- For child accounts
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **User Sessions & OTP**
```sql
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  refresh_token VARCHAR(500) NOT NULL,
  device_info JSONB,
  ip_address INET,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  otp_code VARCHAR(6) NOT NULL,
  otp_type ENUM('registration', 'login', 'password_reset') NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **Prayer System**
```sql
CREATE TABLE prayer_times (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  fajr_time TIME NOT NULL,
  sunrise_time TIME NOT NULL,
  dhuhr_time TIME NOT NULL,
  asr_time TIME NOT NULL,
  maghrib_time TIME NOT NULL,
  isha_time TIME NOT NULL,
  calculation_method VARCHAR(50) DEFAULT 'MWL',
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, date)
);

CREATE TABLE prayer_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  prayer_name ENUM('fajr', 'dhuhr', 'asr', 'maghrib', 'isha') NOT NULL,
  prayer_date DATE NOT NULL,
  prayer_time TIME NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE qibla_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  location_name VARCHAR(100),
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  qibla_direction DECIMAL(5, 2) NOT NULL, -- Degrees from North
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **Islamic Tools**
```sql
CREATE TABLE tasbih_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  tasbih_name VARCHAR(200) NOT NULL,
  target_count INTEGER DEFAULT 33,
  current_count INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT FALSE,
  session_date DATE DEFAULT CURRENT_DATE,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE duas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  arabic_text TEXT NOT NULL,
  transliteration TEXT,
  translation TEXT NOT NULL,
  category VARCHAR(100),
  source VARCHAR(100), -- Quran, Hadith, etc.
  audio_url VARCHAR(500),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_duas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  dua_id UUID REFERENCES duas(id) ON DELETE CASCADE,
  is_favorite BOOLEAN DEFAULT FALSE,
  read_count INTEGER DEFAULT 0,
  last_read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, dua_id)
);
```

### **Community System**
```sql
CREATE TABLE community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200),
  content TEXT NOT NULL,
  post_type ENUM('text', 'image', 'video', 'link') DEFAULT 'text',
  media_urls JSONB, -- Array of media URLs
  tags JSONB, -- Array of tags
  is_public BOOLEAN DEFAULT TRUE,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES post_comments(id), -- For nested comments
  content TEXT NOT NULL,
  likes_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(post_id, user_id)
);

CREATE TABLE comment_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID REFERENCES post_comments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, user_id)
);
```

### **Notification System**
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  notification_type ENUM('prayer_reminder', 'community', 'system', 'achievement') NOT NULL,
  data JSONB, -- Additional notification data
  is_read BOOLEAN DEFAULT FALSE,
  is_sent BOOLEAN DEFAULT FALSE,
  scheduled_at TIMESTAMP,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  prayer_reminders BOOLEAN DEFAULT TRUE,
  community_notifications BOOLEAN DEFAULT TRUE,
  system_notifications BOOLEAN DEFAULT TRUE,
  push_notifications BOOLEAN DEFAULT TRUE,
  email_notifications BOOLEAN DEFAULT FALSE,
  reminder_minutes_before INTEGER DEFAULT 10, -- Minutes before prayer
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

CREATE TABLE push_notification_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  device_token VARCHAR(500) NOT NULL,
  device_type ENUM('ios', 'android', 'web') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **Indexes for Performance**
```sql
-- User indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_account_type ON users(account_type);
CREATE INDEX idx_users_parent_id ON users(parent_id);

-- Prayer system indexes
CREATE INDEX idx_prayer_times_user_date ON prayer_times(user_id, date);
CREATE INDEX idx_prayer_logs_user_date ON prayer_logs(user_id, prayer_date);
CREATE INDEX idx_qibla_locations_user ON qibla_locations(user_id);

-- Islamic tools indexes
CREATE INDEX idx_tasbih_sessions_user_date ON tasbih_sessions(user_id, session_date);
CREATE INDEX idx_user_duas_user_id ON user_duas(user_id);
CREATE INDEX idx_duas_category ON duas(category);

-- Community indexes
CREATE INDEX idx_community_posts_user_created ON community_posts(user_id, created_at DESC);
CREATE INDEX idx_community_posts_public_created ON community_posts(is_public, created_at DESC);
CREATE INDEX idx_post_comments_post_id ON post_comments(post_id, created_at);
CREATE INDEX idx_post_likes_post_user ON post_likes(post_id, user_id);

-- Notification indexes
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_scheduled ON notifications(scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX idx_push_tokens_user_active ON push_notification_tokens(user_id, is_active);
```

---

## 🏗️ Backend Architecture Plan

### **Technology Stack**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT + Refresh Tokens
- **Validation**: Zod
- **File Upload**: Multer + AWS S3/Cloudinary
- **Real-time**: Socket.io (for notifications)
- **Caching**: Redis
- **Task Queue**: Bull Queue (for scheduled prayers)
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI

### **Project Structure**
```
src/
├── config/
│   ├── database.ts
│   ├── redis.ts
│   └── environment.ts
├── controllers/
│   ├── auth.controller.ts
│   ├── user.controller.ts
│   ├── prayer.controller.ts
│   ├── tasbih.controller.ts
│   ├── duas.controller.ts
│   ├── community.controller.ts
│   └── notification.controller.ts
├── middleware/
│   ├── auth.middleware.ts
│   ├── validation.middleware.ts
│   ├── error.middleware.ts
│   └── rate-limit.middleware.ts
├── routes/
│   ├── auth.routes.ts
│   ├── user.routes.ts
│   ├── prayer.routes.ts
│   ├── islamic-tools.routes.ts
│   ├── community.routes.ts
│   └── notification.routes.ts
├── services/
│   ├── auth.service.ts
│   ├── prayer.service.ts
│   ├── notification.service.ts
│   ├── email.service.ts
│   └── push-notification.service.ts
├── utils/
│   ├── prayer-times.util.ts
│   ├── qibla.util.ts
│   ├── validation.schemas.ts
│   └── helpers.ts
├── types/
│   └── index.ts
└── app.ts
```

### **API Endpoints Structure**

#### **Authentication Routes**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-otp` - OTP verification
- `POST /api/auth/refresh-token` - Refresh JWT token
- `POST /api/auth/logout` - User logout
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Password reset confirmation

#### **User Management Routes**
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/children` - Get child accounts (for parents)
- `POST /api/users/children` - Create child account
- `PUT /api/users/settings` - Update user settings

#### **Prayer System Routes**
- `GET /api/prayers/times` - Get prayer times for date/location
- `POST /api/prayers/log` - Log prayer completion
- `GET /api/prayers/history` - Get prayer history
- `GET /api/prayers/qibla` - Get Qibla direction
- `POST /api/prayers/locations` - Save favorite location

#### **Islamic Tools Routes**
- `GET /api/tasbih/sessions` - Get Tasbih sessions
- `POST /api/tasbih/sessions` - Create new Tasbih session
- `PUT /api/tasbih/sessions/:id` - Update Tasbih count
- `GET /api/duas` - Get Duas collection
- `GET /api/duas/favorites` - Get user's favorite Duas
- `POST /api/duas/:id/favorite` - Toggle Dua favorite

#### **Community Routes**
- `GET /api/community/posts` - Get community posts
- `POST /api/community/posts` - Create new post
- `GET /api/community/posts/:id` - Get specific post
- `POST /api/community/posts/:id/like` - Like/unlike post
- `POST /api/community/posts/:id/comments` - Add comment
- `GET /api/community/posts/:id/comments` - Get post comments

#### **Notification Routes**
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `PUT /api/notifications/settings` - Update notification settings
- `POST /api/notifications/device-token` - Register device token

### **Security Features**
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting on sensitive endpoints
- Input validation and sanitization
- CORS configuration
- Helmet.js for security headers
- SQL injection prevention via Prisma
- XSS protection

### **Performance Optimizations**
- Database indexing strategy
- Redis caching for frequently accessed data
- Pagination for large datasets
- Image optimization and CDN integration
- Database connection pooling
- Query optimization with Prisma

### **Monitoring & Logging**
- Winston for structured logging
- Error tracking with Sentry
- Performance monitoring
- Database query monitoring
- API response time tracking

This comprehensive plan provides a solid foundation for building a scalable Islamic app backend that supports all the features identified in the Figma design.