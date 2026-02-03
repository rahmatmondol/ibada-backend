# Subscription API Documentation

This document describes the API endpoints for managing user subscriptions, payment processing, and subscription plans.

## Base URL
```
/api/v1/subscriptions
```

## Authentication
Most endpoints require authentication via Bearer token in the Authorization header.

## Endpoints

### Subscription Plans

#### Get All Subscription Plans
```http
GET /api/v1/subscriptions/plans
```

**Access:** Public

**Response:**
```json
{
  "success": true,
  "message": "Subscription plans retrieved successfully",
  "data": {
    "plans": [
      {
        "planId": "free",
        "name": "Free",
        "description": "Free with limited features",
        "price": null,
        "period": null,
        "features": [
          "Basic prayer times",
          "Limited duas",
          "Basic tasbih counter"
        ]
      },
      {
        "planId": "monthly",
        "name": "Monthly",
        "description": "$3.99 / month",
        "price": 3.99,
        "period": "month",
        "features": [
          "All prayer features",
          "Complete duas collection",
          "Advanced tasbih counter",
          "Community features",
          "Prayer analytics"
        ]
      },
      {
        "planId": "yearly",
        "name": "1 Yearly",
        "description": "$49.99 / year",
        "price": 49.99,
        "period": "year",
        "features": [
          "All monthly features",
          "Priority support",
          "Advanced analytics",
          "Family sharing",
          "Offline mode"
        ]
      },
      {
        "planId": "lifetime",
        "name": "Lifetime",
        "description": "$149.99 / single purchase",
        "price": 149.99,
        "period": "lifetime",
        "features": [
          "All features forever",
          "Priority support",
          "Early access to new features",
          "Advanced customization",
          "No recurring payments"
        ]
      }
    ]
  }
}
```

### User Subscriptions

#### Get Current Subscription
```http
GET /api/v1/subscriptions/current
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Current subscription retrieved successfully",
  "data": {
    "subscription": {
      "id": "clx1234567890",
      "planId": "monthly",
      "status": "active",
      "startDate": "2024-01-15T10:00:00.000Z",
      "endDate": "2024-02-15T10:00:00.000Z",
      "autoRenew": true,
      "plan": {
        "planId": "monthly",
        "name": "Monthly",
        "description": "$3.99 / month",
        "price": 3.99,
        "period": "month",
        "features": [
          "All prayer features",
          "Complete duas collection",
          "Advanced tasbih counter",
          "Community features",
          "Prayer analytics"
        ]
      }
    }
  }
}
```

#### Subscribe to a Plan
```http
POST /api/v1/subscriptions/subscribe
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "planId": "monthly",
  "paymentMethod": "stripe",
  "paymentToken": "tok_1234567890"
}
```

**For Free Plan:**
```json
{
  "planId": "free"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription created successfully",
  "data": {
    "subscription": {
      "id": "clx1234567890",
      "planId": "monthly",
      "status": "active",
      "startDate": "2024-01-15T10:00:00.000Z",
      "endDate": "2024-02-15T10:00:00.000Z",
      "autoRenew": true,
      "plan": {
        "planId": "monthly",
        "name": "Monthly",
        "description": "$3.99 / month",
        "price": 3.99,
        "period": "month"
      }
    }
  }
}
```

#### Cancel Subscription
```http
PUT /api/v1/subscriptions/cancel
```

**Headers:** `Authorization: Bearer <token>`

**Request Body (Optional):**
```json
{
  "reason": "Too expensive"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Subscription cancelled successfully",
  "data": {
    "subscription": {
      "id": "clx1234567890",
      "planId": "monthly",
      "status": "cancelled",
      "autoRenew": false,
      "endDate": "2024-02-15T10:00:00.000Z"
    }
  }
}
```

#### Reactivate Subscription
```http
PUT /api/v1/subscriptions/reactivate
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Subscription reactivated successfully",
  "data": {
    "subscription": {
      "id": "clx1234567890",
      "planId": "monthly",
      "status": "active",
      "autoRenew": true,
      "endDate": "2024-02-15T10:00:00.000Z"
    }
  }
}
```

#### Get Subscription History
```http
GET /api/v1/subscriptions/history?page=1&limit=10
```

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:**
```json
{
  "success": true,
  "message": "Subscription history retrieved successfully",
  "data": {
    "subscriptions": [
      {
        "id": "clx1234567890",
        "planId": "monthly",
        "status": "active",
        "startDate": "2024-01-15T10:00:00.000Z",
        "endDate": "2024-02-15T10:00:00.000Z",
        "plan": {
          "planId": "monthly",
          "name": "Monthly",
          "description": "$3.99 / month",
          "price": 3.99,
          "period": "month"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 5,
      "pages": 1
    }
  }
}
```

### Payment Processing

#### Process Payment
```http
POST /api/v1/subscriptions/payment/process
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "amount": 3.99,
  "currency": "USD",
  "paymentMethod": "stripe",
  "paymentToken": "tok_1234567890",
  "subscriptionId": "clx1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": {
    "transaction": {
      "id": "clx9876543210",
      "amount": 3.99,
      "currency": "USD",
      "paymentMethod": "stripe",
      "transactionId": "txn_1234567890",
      "status": "completed",
      "createdAt": "2024-01-15T10:00:00.000Z"
    }
  }
}
```

#### Get Payment History
```http
GET /api/v1/subscriptions/payment/history?page=1&limit=10&status=completed
```

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `status` (optional): Filter by transaction status

**Response:**
```json
{
  "success": true,
  "message": "Payment history retrieved successfully",
  "data": {
    "transactions": [
      {
        "id": "clx9876543210",
        "amount": 3.99,
        "currency": "USD",
        "paymentMethod": "stripe",
        "transactionId": "txn_1234567890",
        "status": "completed",
        "createdAt": "2024-01-15T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 3,
      "pages": 1
    }
  }
}
```

### Webhooks

#### Stripe Webhook
```http
POST /api/v1/subscriptions/webhook/stripe
```

**Headers:** 
- `stripe-signature: <signature>`
- `Content-Type: application/json`

**Access:** Public (verified via Stripe signature)

**Response:**
```json
{
  "success": true,
  "message": "Webhook processed successfully"
}
```

## Data Types

### Plan IDs
- `free` - Free plan with limited features
- `monthly` - Monthly subscription ($3.99/month)
- `yearly` - Yearly subscription ($49.99/year)
- `lifetime` - One-time purchase ($149.99)

### Subscription Status
- `active` - Subscription is active and valid
- `cancelled` - Subscription has been cancelled
- `expired` - Subscription has expired
- `pending` - Subscription is pending payment

### Payment Methods
- `stripe` - Stripe payment processing
- `apple_pay` - Apple Pay
- `google_pay` - Google Pay

### Transaction Status
- `pending` - Payment is being processed
- `completed` - Payment was successful
- `failed` - Payment failed
- `refunded` - Payment was refunded

### Subscription Periods
- `month` - Monthly recurring
- `year` - Yearly recurring
- `lifetime` - One-time purchase, no expiration

## Error Responses

### Validation Error
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": {
      "errors": [
        "Plan ID is required",
        "Payment method is required for paid plans"
      ]
    }
  }
}
```

### Not Found Error
```json
{
  "success": false,
  "error": {
    "message": "Subscription plan not found",
    "code": "NOT_FOUND"
  }
}
```

### Payment Error
```json
{
  "success": false,
  "error": {
    "message": "Payment processing failed",
    "code": "PAYMENT_ERROR",
    "details": {
      "paymentError": "Card was declined"
    }
  }
}
```

### Rate Limit Error
```json
{
  "success": false,
  "error": {
    "message": "Too many subscription requests, please try again later.",
    "code": "SUBSCRIPTION_RATE_LIMIT_EXCEEDED"
  }
}
```

## Rate Limiting

### Subscription Operations
- **Window**: 15 minutes
- **Limit**: 20 requests per IP
- **Scope**: Subscribe, cancel, reactivate endpoints

### Payment Operations
- **Window**: 15 minutes
- **Limit**: 5 requests per IP
- **Scope**: Payment processing endpoints

## Notes

1. **Free Plan**: Users start with a free plan by default
2. **Auto-Renewal**: Monthly and yearly plans auto-renew unless cancelled
3. **Lifetime Plans**: No expiration date, one-time purchase
4. **Payment Processing**: Currently simulated, integrate with real payment processors
5. **Webhooks**: Handle payment processor events for real-time updates
6. **Cancellation**: Cancelled subscriptions remain active until end date
7. **Reactivation**: Only possible for non-expired cancelled subscriptions
8. **Currency**: Currently supports USD, EUR, GBP
9. **Security**: All payment tokens should be handled securely
10. **Timestamps**: All dates are in ISO 8601 format (UTC)

## Integration Notes

### Frontend Integration
The frontend Subscription screen can integrate with these endpoints:
1. Load plans from `GET /plans`
2. Subscribe to selected plan via `POST /subscribe`
3. Handle payment processing through payment providers
4. Check subscription status via `GET /current`

### Payment Provider Integration
- **Stripe**: Use Stripe SDK for payment token generation
- **Apple Pay**: Integrate with Apple Pay SDK
- **Google Pay**: Integrate with Google Pay SDK
- **Webhooks**: Set up webhook endpoints for real-time payment updates