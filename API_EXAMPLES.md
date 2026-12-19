# Ticket Management System – API Examples

## 1. Base URL

```text
http://localhost:5000
```

All endpoints use the `/api` prefix.

## 2. Authentication

Authentication uses a JWT stored in an **HttpOnly cookie**. You do not need to manually send the JWT in an `Authorization` header.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/auth/me` | Authenticated | Get logged-in user |
| POST | `/api/auth/logout` | Public | Log out |

### Login

**POST** `/api/auth/login`

Request:

```json
{
  "email": "admin@example.com",
  "password": "YourStrongPassword123!"
}
```

Success response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "USER_ID",
      "name": "System Admin",
      "email": "admin@example.com",
      "role": "Admin"
    }
  }
}
```

The server also sets an HttpOnly authentication cookie.

### Get current user

**GET** `/api/auth/me`

Success response:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "USER_ID",
      "name": "System Admin",
      "email": "admin@example.com",
      "role": "Admin"
    }
  }
}
```

### Logout

**POST** `/api/auth/logout`

Success response:

```json
{
  "success": true,
  "message": "Logged out"
}
```

## 3. User Management

All user management endpoints require Admin authentication.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users/` | Admin | Get all users |
| POST | `/api/users/` | Admin | Create Member account |
| PATCH | `/api/users/:id` | Admin | Update user role or activation status |

### Get all users

**GET** `/api/users/`

Success response:

```json
{
  "success": true,
  "data": [
    {
      "_id": "USER_ID",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "Member",
      "isActive": true
    }
  ]
}
```

### Create Member

**POST** `/api/users/`

Request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "MemberPassword123!"
}
```

The backend automatically assigns the `Member` role. Passwords must contain at least 10 characters.

### Update user

**PATCH** `/api/users/:id`

Deactivate a user:

```json
{
  "isActive": false
}
```

Reactivate a user:

```json
{
  "isActive": true
}
```

Change a user's role:

```json
{
  "role": "Admin"
}
```

The current backend supports changing roles through this Admin-only endpoint.

## 4. Ticket Management

Both Admins and Members can view all tickets.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/tickets/` | Admin, Member | Get all tickets |
| GET | `/api/tickets/:id` | Admin, Member | Get ticket by ID |
| POST | `/api/tickets/` | Admin, Member | Create ticket |
| PATCH | `/api/tickets/:id` | Admin, assigned Member | Update ticket |
| DELETE | `/api/tickets/:id` | Admin | Delete ticket |
| GET | `/api/tickets/stats` | Admin, Member | Get dashboard statistics |

### Get all tickets

**GET** `/api/tickets/`

Optional query parameters:

```text
/api/tickets/?status=Open
/api/tickets/?priority=High
/api/tickets/?category=Hardware
/api/tickets/?search=laptop
/api/tickets/?page=1&limit=10
```

Success response:

```json
{
  "success": true,
  "data": [
    {
      "_id": "TICKET_ID",
      "title": "Laptop not starting",
      "description": "Laptop does not turn on.",
      "category": "Hardware",
      "priority": "High",
      "status": "Open",
      "assignedTo": "John Doe",
      "createdBy": "System Admin"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "pages": 1
  }
}
```

### Get ticket by ID

**GET** `/api/tickets/:id`

Example:

```text
GET /api/tickets/65f123456789abcdef123456
```

### Create ticket

**POST** `/api/tickets/`

Request:

```json
{
  "title": "Laptop not starting",
  "description": "Laptop does not turn on after pressing the power button.",
  "category": "Hardware",
  "priority": "High"
}
```

Allowed categories:

- Technical
- Network
- Hardware
- Software

Allowed priorities:

- Low
- Medium
- High
- Critical

Allowed statuses:

- Open
- In Progress
- Resolved
- Closed

The backend automatically sets `createdBy` to the logged-in user's name.

Members cannot assign tickets when creating them. Admins can optionally include:

```json
{
  "assignedTo": "john@example.com"
}
```

The assignment value must match the assigned Member's name or email for that Member to update the ticket.

### Update ticket

**PATCH** `/api/tickets/:id`

Admin request:

```json
{
  "title": "Laptop not starting",
  "priority": "Critical",
  "status": "In Progress",
  "assignedTo": "john@example.com"
}
```

Assigned Member request:

```json
{
  "status": "In Progress"
}
```

**Permission rules:**

- Admin can update all ticket fields.
- Member can update only tickets assigned to their name or email.
- Member can update only the status field.
- Other Members receive `403 Forbidden` when attempting to update an unassigned ticket.

### Delete ticket

**DELETE** `/api/tickets/:id`

Admin only.

Success response:

```json
{
  "success": true,
  "message": "Ticket deleted"
}
```

## 5. Dashboard Statistics

**GET** `/api/tickets/stats`

Authenticated users can access this endpoint.

Example response:

```json
{
  "success": true,
  "data": {
    "total": 10,
    "byStatus": [
      {
        "_id": "Open",
        "count": 4
      },
      {
        "_id": "In Progress",
        "count": 3
      },
      {
        "_id": "Resolved",
        "count": 3
      }
    ],
    "byPriority": [
      {
        "_id": "High",
        "count": 5
      },
      {
        "_id": "Medium",
        "count": 3
      },
      {
        "_id": "Low",
        "count": 2
      }
    ]
  }
}
```

## 6. Ticket Comments

All authenticated users can view and add comments to tickets.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/tickets/:id/comments` | Authenticated | Get ticket comments |
| POST | `/api/tickets/:id/comments` | Authenticated | Add comment |

### Get comments

**GET** `/api/tickets/:id/comments`

### Add comment

**POST** `/api/tickets/:id/comments`

Request:

```json
{
  "message": "I have started investigating this issue."
}
```

The backend automatically derives the comment author from the logged-in user.

## 7. Testing with Postman

1. Start the backend server.
2. Send a login request to `POST /api/auth/login`.
3. Save the authentication cookie returned by the server.
4. Enable Postman's cookie handling for `localhost`.
5. Send requests to protected endpoints using the saved cookie.
6. Test the same endpoints with Admin and Member accounts.
7. Verify that Members can update only their assigned tickets.

For frontend requests, Axios should use:

```typescript
axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true
});
```

## 8. Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request or missing required fields |
| 401 | Authentication required or invalid credentials |
| 403 | Insufficient permissions or inactive account |
| 404 | Resource not found |
| 500 | Internal server error |

## 9. Important Security Notes

- JWT is stored in an HttpOnly cookie, not localStorage.
- Passwords are hashed using bcrypt before storage.
- Only Admins can create Member accounts.
- Members can view all tickets but update only their assigned tickets.
- Only Admins can delete tickets.
- Keep `.env` out of version control.
- Use a strong, randomly generated `JWT_SECRET`.
