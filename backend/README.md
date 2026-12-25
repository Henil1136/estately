# Estately backend

1. Create a PostgreSQL database, then set `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CLIENT_URL`, and `PORT` in `.env`. The configured admin account is created or updated on backend startup, so its password is reset to `ADMIN_PASSWORD` each time. Tables and discovery indexes are created automatically at startup. A listing needs at least one photo and a location pin. Store uploaded media on persistent storage for deployments; set frontend `VITE_API_URL` to the backend origin when the frontend and backend use different hosts. Signed-in searches and property-page viewing time personalize homepage recommendations; signals older than 180 days are ignored, with at most 100 searches and 300 view sessions retained per user. For local Ollama replies, set `OLLAMA_BASE_URL=http://localhost:11434/v1` and `AI_MODEL=qwen3:8b`. For OpenAI replies, set `OPENAI_API_KEY` and optionally `AI_MODEL`. If neither is configured, the finder still matches listings locally.
2. `npm install`
3. `npm run dev` (http://localhost:4000)

Run the saved-search matching unit checks with `npm test`.

With `DEMO_MODE=true`, startup creates or resets these local walkthrough accounts:

- Seller: `demo@estately.com` / `123456`
- Admin: `admin@estately.com` / `123456`

Turn demo mode off outside local demonstrations. A valid PostgreSQL `DATABASE_URL` is still required before the accounts can be created.

The `ADMIN_EMAIL` / `ADMIN_PASSWORD` account is separate from the demo admin. Use those configured values to sign in to the administrator account.

## API

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Create account, returns token |
| POST | /api/auth/login | public | Sign in, returns token |
| GET | /api/auth/me | user | Current user |
| PUT | /api/auth/profile | user | Update name, phone, buyer/seller/agent profile, agency, location, and bio |
| GET | /api/properties | public | Approved and available listings. Query: purpose, city (exact), area (locality words), type, beds/baths (minimum), minPrice, maxPrice, minArea, maxArea, amenity (exact, case-insensitive), nearby (exact, case-insensitive), q (full-text title/description/city/area search), sort=low\|high\|newest\|popular, featured, page, limit |
| GET | /api/properties/:id | public | One listing (pending ones only for owner/admin) |
| GET | /api/properties/mine | user | My listings with status |
| POST | /api/properties | user | Submit a listing with `images`, `videos`, `amenities`, `nearby_facilities`, and map coordinates (status: pending) |
| POST | /api/properties/images | user | Multipart `images` upload (up to 10 JPG/PNG/WebP/AVIF files, 8 MB each) |
| POST | /api/properties/videos | user | Multipart `videos` upload (up to 5 MP4/WebM/MOV files, 50 MB each) |
| PUT / DELETE | /api/properties/:id | owner/admin | Edit or delete |
| PATCH | /api/properties/:id/availability | owner/admin | `{ availability: "available" \| "sold" \| "rented" }` (does not reset review status) |
| GET | /api/properties/pending | admin | Listings waiting for review |
| PATCH | /api/properties/:id/status | admin | `{ status: "approved" \| "rejected", featured }` |
| POST | /api/viewings | user | `{ propertyId, name, phone, date, time }` |
| GET | /api/viewings/mine | user | My viewing requests |
| GET | /api/viewings | admin | All viewing requests |
| PATCH | /api/viewings/:id/status | admin | `{ status: "confirmed" \| "cancelled" }` |
| POST | /api/enquiries | user | Send a property enquiry; `GET /api/enquiries/mine` and `/received` list buyer/owner history |
| GET | /api/messages | user | List message threads; `POST /api/messages/:propertyId` sends a message |
| GET | /api/contacted | user | Previously contacted properties; `POST /:propertyId` records an owner phone contact |
| POST | /api/contact | public | Send a message to the Estately team |
| GET | /api/saved | user | Saved properties |
| POST | /api/saved/:id | user | Toggle save |
| GET / POST | /api/saved-searches | user | List saved searches or save `{ name, criteria }` using property search query keys |
| DELETE | /api/saved-searches/:id | user | Remove a saved search |
| GET | /api/notifications | user | In-app alerts when newly approved listings match saved searches |
| GET | /api/ai/status | public | Shows whether the finder uses AI replies or local matching |
| POST | /api/ai/chat | public | Chat with the home finder and search approved available listings |
| PATCH | /api/notifications/:id/read | user | Mark an alert as read |
| PATCH | /api/notifications/read-all | user | Mark all alerts as read |
| GET | /api/properties/compare?ids=1,2 | public | Fetch 2–4 approved, available listings for comparison |
| GET | /api/admin/overview | admin | Platform counts and recent activity |
| GET / PATCH | /api/admin/users | admin | List users and update profile type/account activation |
| GET / PATCH | /api/admin/reports | admin | List reports and update report status |
| GET / PATCH | /api/admin/contact-messages | admin | Review website contact form messages |

Send the token as `Authorization: Bearer <token>`.
Register with the email set as `ADMIN_EMAIL` to get an admin account.
