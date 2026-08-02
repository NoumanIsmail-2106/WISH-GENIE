# WishGenie Backend

Express 5 + MongoDB/Mongoose REST API for the WishGenie React application. It provides JWT authentication, role-protected admin APIs, catalogue CRUD, reviews, wishlist persistence, plans, bookings, and local image uploads.

## Setup (Windows PowerShell)

```powershell
cd C:\Users\DELL\OneDrive\Desktop\Documents\WIshGenie\backend
Copy-Item .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

Set `MONGODB_URI` and JWT secrets in `.env`. MongoDB must be running locally or the URI must point to MongoDB Atlas. The local seeded administrator is `admin@wishgenie.local` / `Admin123!`; change it outside local development.

Frontend configuration:

```powershell
cd ..\frontend
Copy-Item .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000/api
npm install
npm run dev
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start API with nodemon. |
| `npm start` | Start API normally. |
| `npm run migrate` | Apply registered MongoDB index migrations. |
| `npm run migrate:status` | Show migration state. |
| `npm run migrate:rollback` | Roll back the last registered migration when supported. |
| `npm run seed` | Seed development admin, user, catalogue samples, and review. |
| `npm run seed:admin` | Seed only the administrator. |
| `npm run seed:reset` | Clear seeded collections then seed again. |

Uploads are written to `UPLOAD_DIR` and served at `/uploads/<filename>`. Production should replace local files with object storage.
