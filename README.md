# Ibadah Backend - JavaScript Version

🕌 **Simple JavaScript backend for the Ibadah Islamic App**

A clean, straightforward Node.js/Express API for Islamic prayer tracking, community features, and spiritual tools.

## 🚀 Features

- **🔐 Authentication & Authorization** - JWT-based auth with email/phone registration
- **📿 Prayer Management** - Prayer times, logging, and reminders
- **🧭 Qibla Direction** - Accurate Qibla calculation for any location
- **📖 Duas & Dhikr** - Islamic supplications and remembrance
- **👥 Community** - Posts, comments, and social features
- **🔔 Notifications** - Prayer reminders and community updates
- **📊 Progress Tracking** - Tasbih counting and spiritual progress

## 📋 Prerequisites

- **Node.js** >= 18.0.0
- **npm** >= 8.0.0
- **PostgreSQL** >= 12.0
- **Redis** (optional, for caching)

## 🛠️ Installation

1. **Clone or create the project**
   ```bash
   mkdir ibadah-backend-js
   cd ibadah-backend-js
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/ibadah_db?schema=public"
   JWT_SECRET="your-super-secret-jwt-key-here"
   JWT_REFRESH_SECRET="your-refresh-secret-key-here"
   PORT=3000
   
   # Firebase Configuration
   # 1. Go to Firebase Console -> Project Settings -> Service Accounts
   # 2. Click "Generate new private key"
   # 3. Open the downloaded JSON file
   # 4. Copy values to these variables:
   FIREBASE_PROJECT_ID="your-project-id"
   FIREBASE_CLIENT_EMAIL="your-client-email"
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   # Note: For FIREBASE_PRIVATE_KEY, ensure you keep the \n characters as literal characters
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create database (using psql or pgAdmin)
   createdb ibadah_db
   
   # Generate Prisma client and run migrations
   npm run db:generate
   npm run db:migrate
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 📁 Project Structure

```
ibadah-js/
├── server.js                 # Main entry point
├── package.json             # Dependencies and scripts
├── .env.example            # Environment template
├── config/
│   ├── database.js         # Database connection
│   ├── environment.js      # Environment variables
│   ├── redis.js           # Redis configuration
│   └── firebase.js        # Firebase setup (optional)
├── controllers/
│   ├── authController.js  # Authentication logic
│   ├── prayerController.js # Prayer management
│   └── notificationController.js
├── services/
│   ├── authService.js     # Business logic
│   ├── emailService.js    # Email functionality
│   └── prayerService.js   # Prayer calculations
├── middleware/
│   ├── auth.js           # Authentication middleware
│   ├── errorHandler.js   # Error handling
│   └── logger.js         # Request logging
├── routes/
│   ├── authRoutes.js     # Auth endpoints
│   ├── prayerRoutes.js   # Prayer endpoints
│   └── notificationRoutes.js
├── utils/
│   ├── apiError.js       # Error utilities
│   ├── validation.js     # Input validation
│   └── helpers.js        # General helpers
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── migrations/       # Database migrations
└── logs/                # Application logs
```

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start with nodemon (auto-reload)
npm start           # Start production server

# Database
npm run db:generate # Generate Prisma client
npm run db:push     # Push schema to database
npm run db:studio   # Open Prisma Studio (database GUI)
```

## 📚 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user
- `GET /api/v1/auth/me` - Get current user

### Prayers
- `GET /api/v1/prayers/times` - Get prayer times
- `POST /api/v1/prayers/log` - Log completed prayer
- `GET /api/v1/prayers/history` - Get prayer history
- `GET /api/v1/prayers/qibla` - Get Qibla direction

### Notifications
- `GET /api/v1/notifications` - Get notifications
- `PUT /api/v1/notifications/:id/read` - Mark as read
- `GET /api/v1/notifications/settings` - Get settings
- `PUT /api/v1/notifications/settings` - Update settings

## 🔒 Authentication

The API uses JWT (JSON Web Tokens) for authentication:

1. **Register/Login** to get access and refresh tokens
2. **Include Bearer token** in Authorization header:
   ```
   Authorization: Bearer <your-access-token>
   ```
3. **Refresh tokens** when access token expires

## 🗄️ Database

Using **SQLite** for development (easy setup) with **Prisma ORM**:

- **View data**: `npm run db:studio`
- **Reset database**: Delete `prisma/dev.db` and run `npm run db:push`
- **Schema changes**: Edit `prisma/schema.prisma` and run `npm run db:push`

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|----------|
| `DATABASE_URL` | Database connection string | `file:./dev.db` |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_REFRESH_SECRET` | Refresh token secret | Required |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `REDIS_HOST` | Redis host (optional) | `localhost` |
| `EMAIL_SMTP_*` | Email configuration | Optional |

### Features Toggle

```env
ENABLE_REGISTRATION=true
ENABLE_EMAIL_VERIFICATION=true
ENABLE_PUSH_NOTIFICATIONS=false
```

## 📝 Logging

Logs are written to:
- **Console** (development)
- **logs/combined.log** (all logs)
- **logs/error.log** (errors only)

Log levels: `error`, `warn`, `info`, `debug`

## 🛡️ Security Features

- **Rate limiting** on authentication endpoints
- **Input validation** and sanitization
- **JWT token blacklisting** on logout
- **Password hashing** with bcrypt
- **CORS protection**
- **Helmet.js** security headers
- **Request logging** with correlation IDs

## 🚀 Deployment

### Production Setup

1. **Set environment variables**:
   ```env
   NODE_ENV=production
   DATABASE_URL="your-production-db-url"
   JWT_SECRET="strong-production-secret"
   ```

2. **Install dependencies**:
   ```bash
   npm ci --only=production
   ```

3. **Set up database**:
   ```bash
   npm run db:generate
   npm run db:push
   ```

4. **Start server**:
   ```bash
   npm start
   ```

### Docker (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "start"]
```

## 🧪 Testing

### Manual Testing

```bash
# Health check
curl http://localhost:3000/health

# Register user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!","firstName":"John","lastName":"Doe"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}'
```

## 🤝 Contributing

1. **Follow the simple structure** - keep it straightforward
2. **Use consistent naming** - camelCase for variables, PascalCase for classes
3. **Add validation** for all inputs
4. **Handle errors** gracefully
5. **Log important events**
6. **Test your changes**

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Troubleshooting

### Common Issues

**Database connection failed**
- Check `DATABASE_URL` in `.env`
- Run `npm run db:push` to create tables

**JWT errors**
- Ensure `JWT_SECRET` is set and at least 32 characters
- Check token format: `Bearer <token>`

**Port already in use**
- Change `PORT` in `.env`
- Kill existing process: `lsof -ti:3000 | xargs kill`

**Redis connection failed**
- Redis is optional - app will work without it
- Install Redis: `brew install redis` (macOS) or `apt install redis` (Ubuntu)

### Getting Help

1. Check the logs in `logs/` directory
2. Enable debug logging: `LOG_LEVEL=debug`
3. Use Prisma Studio to inspect database: `npm run db:studio`
4. Check API responses for detailed error messages

---

**Built with ❤️ for the Muslim community**

*May Allah accept our efforts and make this beneficial for the Ummah.*