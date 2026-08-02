# WishGenie API

Base URL: `http://localhost:5000/api`. Successful responses use `{ "success": true, "data": ... }`; failures use `{ "success": false, "message": "...", "errors": [] }`.

Send protected requests with `Authorization: Bearer <accessToken>`.

## Authentication

| Method | URL | Access | Body |
|---|---|---|---|
| POST | `/auth/register` | Public | `{ name, email, password, eventType? }` |
| POST | `/auth/login` | Public | `{ email, password }` |
| POST | `/auth/logout` | User | `{ refreshToken? }` |
| GET | `/auth/me` | User | - |
| PATCH | `/auth/me` | User | `{ name?, eventType?, location?, profileImage? }` |
| PATCH | `/auth/me/password` | User | `{ currentPassword, newPassword }` |

Login/register responses contain `{ user, accessToken, refreshToken }`. Passwords require six or more characters.

## Catalogues

`GET /events`, `/gallery`, `/services`, and `/cakes` are public and return only `published` records. Query parameters: `page`, `limit`, `search`, `sort`, and each resource’s category/status fields. `GET /:resource/:id` fetches one record. Admin users can `POST`, `PATCH /:id`, and `DELETE /:id` for all four resources.

Event write fields: `title`, `description`, `category`, `tradition`, `occasion`, `mode`, `city`, `country`, `guestCapacity`, `defaultGuests`, `price`, `menuPriceDelta`, `images`, `tags`, `features`, `status`, `featured`.

Gallery write fields: `title`, `description`, `prompt`, `image`, `category`, `eventType`, `tags`, `status`. Service write fields: `name`, `category`, `description`, `images`, `price`, `availability`, `featured`, `status`, `metadata`. Cake write fields: `name`, `description`, `occasion`, `theme`, `flavor`, `weight`, `price`, `image`, `tags`, `status`.

## Uploads

`POST /uploads/image` is admin-only multipart form data with one `image` field. JPEG, PNG, WebP, and GIF are accepted. Default max size is 5 MB. Response returns `{ url, filename }`.

## Reviews

| Method | URL | Access | Body |
|---|---|---|---|
| GET | `/reviews?eventType=` | Public | - |
| POST | `/reviews` | User | `{ rating, title?, comment, eventType?, targetType?, target? }` |
| PATCH | `/reviews/:id` | Owner/Admin | Editable review fields |
| DELETE | `/reviews/:id` | Owner/Admin | - |
| POST | `/reviews/:id/helpful` | User | - |
| PATCH | `/reviews/:id/reply` | Admin | `{ adminReply, status? }` |

Ratings must be 1-5. Public listing only shows approved reviews.

## Wishlist

| Method | URL | Access | Body |
|---|---|---|---|
| GET | `/wishlist` | User | - |
| POST | `/wishlist` | User | `{ type: "events|services|cakes", itemId, metadata? }` |
| DELETE | `/wishlist/:type/:itemId` | User | - |
| DELETE | `/wishlist` | User | - |

The GET result is grouped as `{ events: [], services: [], cakes: [] }` to match the frontend context.

## Plans and bookings

| Method | URL | Access | Body |
|---|---|---|---|
| GET/POST | `/plans` | User | Full SavedPlan payload on POST |
| PATCH/DELETE | `/plans/:id` | Owner | Partial SavedPlan / - |
| GET | `/bookings` | User/Admin | - |
| POST | `/bookings` | User | `{ planId?, customer, eventDate, specialRequest?, subtotal? }` |
| PATCH | `/bookings/:id` | Admin | `{ status }` or allowed booking patch |

Booking totals are recalculated with the current 18% tax rule.

## Administration

* `GET /admin/dashboard` returns counts and recent users.
* `GET /admin/users?search=&role=&active=` lists users.
* `PATCH /admin/users/:id` accepts `{ role, isActive }`.

All admin endpoints require a JWT belonging to a user with `role: "admin"`.
