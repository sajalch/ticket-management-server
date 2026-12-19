# Ticket Management API — Auth & RBAC

## Setup
1. `npm install`
2. Copy `.env.example` to `.env`; set MongoDB URI, exact frontend origin and a random JWT secret of 32+ characters.
3. Set a strong ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters).
4. Run `npm run seed:admin` once to create the first administrator.
5. Run `npm run dev`.

Never commit `.env`. Do not share the seeded admin password.

## Authentication
Login issues an 8-hour JWT in an HttpOnly, SameSite=Strict cookie. Logout clears it; `/api/auth/me` restores the session. Passwords use bcrypt (12 rounds). There is no public signup endpoint.

## Permissions
Admin: create Members, manage users, assign/update/delete tickets.
Member: view all tickets, create tickets, comment, and update status only when assignedTo matches their account name or email. Members cannot assign or delete tickets.
The API derives createdBy and comment author from the authenticated account.

## Endpoints
- POST `/api/auth/login` `{email,password}`; POST `/api/auth/logout`; GET `/api/auth/me`
- Admin only: GET `/api/users/`; POST `/api/users/` `{name,email,password}` (always creates Member); PATCH `/api/users/:id`
- Authenticated: GET `/api/tickets/`; GET `/api/tickets/stats`; GET `/api/tickets/:id`; POST `/api/tickets/`; PATCH `/api/tickets/:id`; GET/POST `/api/tickets/:id/comments`; DELETE `/api/tickets/:id` (Admin only)

## Before production
Deploy behind HTTPS (Secure cookies require it), set exact CLIENT_ORIGIN, store secrets in a secret manager, configure database backups and monitoring, add automated integration/security tests, and review CSRF protections and cookie settings for your deployment topology. This is a learning starter, not a completed security certification.
