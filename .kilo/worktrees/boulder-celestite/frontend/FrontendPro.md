# WishGenie Frontend Contract

## Purpose and Scope

This document describes the behavior that exists in the React frontend today, from the perspective of a backend developer. It is intentionally implementation-oriented: it distinguishes durable product data that should be backed by APIs from current browser-only/demo behavior.

The app is a Vite + React SPA using React Router, Tailwind CSS, Framer Motion, React Hot Toast, React Icons/Lucide, and localStorage. There is no authenticated backend integration yet. Several catalogue pages intentionally use mock records and timers; those should be replaced by API responses without changing the frontend flow.

## Application Shell

### Routes

| Route | Page | Current purpose |
|---|---|---|
| `/` | Home | Landing page and mandatory country/city selection. |
| `/plan-event` | PlanEvent | AI-assisted and guided event planner. |
| `/events` | Events | Browse, filter, view, and save event plans. |
| `/services` | Services | Service catalogue and category-specific configuration wizards. |
| `/cake-builder` | CakeBuilder | Mock cake inspiration generator and cake selection. |
| `/booking` | Booking | Booking confirmation form with mock availability. |
| `/wishlist` | Wishlist | Saved events, services, and cake designs. |
| `/dashboard` | Dashboard | Mock account dashboard, bookings, cakes, and services. |
| `/gallery` | Gallery | Image gallery with category/search/modal interaction. |
| `/reviews` | Reviews | Client-side reviews, filtering, create/edit/delete interactions. |
| `/contact` | Contact | Contact/support form. |
| `/login`, `/register` | LoginRegister | Demo login and registration UI. |

The desktop navbar is hidden on auth pages. Mobile uses `BottomNav`. A 3-second brand loader appears on initial load, Home, Login, and Register. Desktop route transitions use `PageTransition`.

### Shared UI behavior

* Toasts use `react-hot-toast` at top center and are generally used for success, validation, and temporary status.
* Modals close on their backdrop unless their internal click handler stops propagation.
* All interactive data is currently held in component state and/or localStorage; there is no global query cache or API client.
* Localization is client-only through `LanguageContext`; supported codes are `EN`, `UR`, and `AR`.

## Current Browser Storage Contract

These keys are the actual integration points already used across pages. Backend work should eventually hydrate/replace them while retaining compatible object shapes during migration.

| Key | Producer | Consumers | Shape |
|---|---|---|---|
| `wishgenie_location` | Home | Events, PlanEvent, Services | `{ country, countryCode, city }` |
| `wishgenie_user` | LoginRegister | LoginRegister only today | `{ name, email, role, eventType?, isLoggedIn }` |
| `wishgenie_language` | LanguageContext | App shell/Navbar | `"EN"`, `"UR"`, or `"AR"` |
| `wishgenie_wishlist` | WishlistContext | Navbar, Events, Services, Wishlist | `{ events: Item[], services: Item[], cakes: Item[] }` |
| `wishgenie_saved_plan` | Events | Events, Services | Selected event-plan object |
| `wishgenie_saved_plans` | PlanEvent | PlanEvent | Array of saved planning records |
| `wishgenie_services_progress` | Services, CakeBuilder | Services, CakeBuilder | Service wizard and selected-service state (below) |
| `wishgenie_demo_seen` | PlanEvent | PlanEvent | Demo-onboarding flag |

### Selected service object

Services and Cake Builder store a selection in `wishgenie_services_progress.selectedServices`.

```json
{
  "id": "stable-service-id",
  "name": "Visible service name",
  "category": "dressup | jewellery | footwear | makeup | henna | couple-entry | cakes | photographer | facial | dj | sound",
  "price": 25000,
  "selectedPrice": 25000,
  "image": "optional image URL",
  "customization": {}
}
```

Prices are PKR integers. A backend should preserve the stable `id` rule: update/replace a category selection rather than appending duplicate selected items.

## Authentication and Account UI

### Current frontend behavior

`/login` accepts only demo credentials:

* `user@wishgenie.com` / `user123`
* `admin@wishgenie.com` / `admin123`

Registration requires name, email, password, confirmation, and event type. Validation requires non-empty fields, matching passwords, and password length of at least 6. Successful login/registration saves `wishgenie_user` and navigates to `/dashboard` after a toast. Logout removes the key.

### Required backend replacement

| Endpoint | Method | Request | Response |
|---|---|---|---|
| `/api/auth/register` | `POST` | `{ name, email, password, password_confirmation, event_type }` | `{ user, token }` |
| `/api/auth/login` | `POST` | `{ email, password, remember }` | `{ user, token }` |
| `/api/auth/logout` | `POST` | authenticated | `204` |
| `/api/me` | `GET` | authenticated | `{ user }` |

`user` must include at least `id`, `name`, `email`, `role`, and optional `event_type`. The frontend currently has no token interceptor; add one before switching auth from localStorage to API tokens.

## Home Location Flow

Home presents a country picker, then a city picker. Selecting a city immediately persists:

```json
{ "country": "Pakistan", "countryCode": "PK", "city": "Karachi" }
```

The selected city is reused by Events and Services. India is absent from the current country options. A location can be reopened through the Change Location action.

### Backend expectations

For a signed-in user, expose and persist location:

* `GET /api/me/location` -> location object or `null`
* `PUT /api/me/location` with the object above
* Optional `GET /api/locations/countries` and `GET /api/locations/countries/{code}/cities` when locations become server-managed.

## Events Page

### Implemented behavior

Events is a mock plan catalogue with an Events-only 2.5-second loader. Users can:

* Choose category, tradition, home/venue mode, and occasion.
* Search event plans, sort, filter by budget, paginate, and open a plan detail modal.
* Adjust guest count and package options.
* Toggle menu inclusion for home events; displayed pricing changes with the toggle.
* Save items through `WishlistContext`.
* Select a plan and open a planned-summary modal.
* Download the current estimate as an HTML document (`wishgenie-event-estimate.html`).
* Choose `I Planned My Event`, then Save or Discard. Save stores the selected plan in `wishgenie_saved_plan` and exposes navigation to Services or Cake Builder. Discard clears current selected plan state.

The city rendered on cards comes from `wishgenie_location.city` when present.

### Backend API contract

Replace the plan array with:

* `GET /api/event-plans?category=&tradition=&mode=&occasion=&q=&budget=&sort=&page=`
* `GET /api/event-plans/{id}`
* `POST /api/event-plans/{id}/estimate` with `{ guests, package_name, with_menu, home_area }`
* `POST /api/event-plans/{id}/select` to create/update the user’s current event context.

Suggested plan response:

```json
{
  "id": "royal-ivory-nikkah",
  "title": "Royal Ivory Nikkah",
  "type": "wedding",
  "tradition": "muslim",
  "occasion": "nikkah",
  "city": "Karachi",
  "country": "Pakistan",
  "guests": 180,
  "price": 350000,
  "menu_price_delta": 25000,
  "images": ["/images/events/..."],
  "description": "...",
  "features": []
}
```

Estimate responses should return authoritative line items and total; the frontend should not rely on a client-calculated total once backend support exists.

## Plan Event

### Implemented flows

This is the largest page. It contains both a legacy free-form planner and a persisted guided flow.

#### Guided flow

1. Religion: `Muslim` or `Christian`.
2. Event mode: signature event or home event.
3. Event selection is constrained by religion.
4. One global budget is confirmed and then reused.
5. Signature event: choose existing venue/address or Genie venue suggestions, then decor, then catering.
6. Home event: select one or more areas (`Garden Area`, `Roof`, `Indoor Hall`, `Entrance Gate`, `Dining Area`), then decor, optional catering, and summary.
7. Selected venue, decor, and catering are accumulated internally; final save/discard flows are available.

The guided flow persists its current step, religion, mode, event, budget, prompt fields, selected suggestions, and selected areas. It supports back navigation. Confetti is intended for major section completion only. Image uploads show a reference preview; generated images can open a lightbox.

#### AI-facing frontend calls

`src/apis/index.js` provides:

| Function | Input | Expected result |
|---|---|---|
| `callDeepSeekAI(prompt)` | text | `{ result: "JSON string", source? }` |
| `callHuggingFaceSTT(audioBlob)` | recorded blob | `{ text, error? }` |
| `callFluxImageGeneration(prompt)` | text | `{ image }` |
| `callImageAnalysis(file)` | image file | `{ result: { theme, colors, elements, vibe, description } }` |
| `callImageToImage(file, prompt)` | reference image and instruction | object URL or `null` |

The page uses these to parse event prompts, transcribe voice input, suggest venue/decor/catering, generate decor images, analyze reference images, and edit a reference image. If a configured AI provider fails, the general API wrapper currently falls back to mock data/placeholders; backend integrations should return explicit error statuses instead.

### Backend endpoints

Suggested endpoints:

| Endpoint | Use |
|---|---|
| `POST /api/ai/event-analysis` | Parse free text into event type, city, guests, budget, theme. |
| `POST /api/ai/transcribe` | Multipart/streamed audio -> `{ text }`. |
| `POST /api/ai/decor/generate` | Prompt and optional reference image -> image URL/asset object. |
| `POST /api/ai/decor/analyze` | Image upload -> analysis object. |
| `POST /api/ai/decor/edit` | Image + prompt -> generated image. |
| `POST /api/planner/venues/suggest` | `{ city, country, event, guests, budget, prompt }` -> venue array. |
| `POST /api/planner/catering/suggest` | `{ event, guests, budget, prompt }` -> package array. |
| `POST /api/planner/plans` | Persist final selected plan and services. |
| `GET /api/planner/plans` | Saved planner plans for current user. |

Venue suggestions must include `id`, `name`, `description`, `price`, `capacity`, `location`, and `image`. Catering suggestions must include `id`, `menu`, `description`, `price`, and optional image. Decor output must include image URL, description, and price.

## Services Page

### State and persistence

Services stores an extensive wizard snapshot in `wishgenie_services_progress`: active category, selected package, selected services, comparison list, event context, and per-category configuration. It reads `wishgenie_saved_plan` and `wishgenie_location` for event date/city/country.

Active categories are:

`DressUp`, `Jewellery`, `Footwear`, `Photographer`, `Makeup`, `Henna`, `Couple Entry`, `Facial`, `Cakes`, `DJ`, `Sound`.

Each selected service is added once by stable id. The selected-services drawer supports edit, remove, total estimate, HTML estimate download, Cake Builder navigation, and Events navigation.

### Category behavior

| Category | Current frontend configuration behavior |
|---|---|
| DressUp | Guided gender -> Muslim/Christian tradition -> occasion flow. Cards support wishlist, detail modal, size/color/quantity, delivery estimate based on event date, and selection. |
| Jewellery | Product detail selection and customization including metal, gemstone, color, quantity, and optional jhoomar. |
| Footwear | Gender/category path and size/color/quantity selection. |
| Makeup | Intro gate followed by one open step at a time: look, brand tier/one brand, multi-select finishing touches, date/time/service location, final review. Pricing uses base look, tier, brand, additions, and location; travel is not double-counted. |
| Henna | Guided configuration using the makeup-style workflow and separate reasonable mock pricing. |
| Couple Entry | Guided entry package and configuration selection. |
| Cakes | Signature cake cards, detail wizard for weight/tier/flavor/frosting/dietary/allergies/message/delivery, live mock price calculation, and Cake Builder CTA. Dietary is a multi-select with `No Preference` mutually exclusive. |
| Facial | Intro analysis card and guided skin tone/type/concern/preferences/recommendation/review flow; mock recommendation cards and add-ons. |
| DJ | Guided pack, genre multi-select, duration, lighting/effects multi-select, city and requests. |
| Sound | Guided program, venue, guests, wired/wireless microphones, equipment multi-select, duration, and final price estimate. |
| Photographer | Uses standard catalogue/detail/selection behavior. |

### Service backend requirements

Implement generic catalogue and selection APIs first, then category-specific configuration validation:

* `GET /api/services?category=&event_id=&city=`
* `GET /api/services/{id}`
* `POST /api/event-services` with `{ event_id, service_id, category, configuration }`
* `PATCH /api/event-services/{id}`
* `DELETE /api/event-services/{id}`
* `GET /api/events/{eventId}/services`
* `POST /api/services/estimate` with `{ service_id, configuration, event_context }`

`configuration` must be opaque JSON at first because each service wizard has different fields. Store backend validated normalized fields alongside it. Return `{ id, service_id, category, name, image, price, selected_price, configuration, availability }`.

## Cake Builder

The current Cake Builder is mock-data based despite the retained Hugging Face helper. It contains:

* Hero card and standard header.
* Occasion selector: wedding, birthday, engagement.
* Free-text cake prompt and 30 clickable demo prompts.
* Generate ranks mock cake records against prompt words, displays six matching designs, and automatically sets the first as the large preview.
* Image/card click opens a modal containing image, title, description, theme, mock flavor, mock weight, Customize, and Select.
* Customize reveals an allergy notes textarea only.
* Select writes `cake-builder-custom` into `wishgenie_services_progress.selectedServices`.
* If a service category `cakes`/`cake` or the Cake Builder id exists, a Yes/No replacement modal is shown. Yes replaces the existing cake; No preserves it.
* The legacy Save to My Event button still routes to `/booking` after a mock save.

### Cake backend contract

* `GET /api/cake-designs?occasion=&q=` for catalog/demo designs.
* `POST /api/cake-designs/suggest` with `{ prompt, occasion }` -> `{ preview, suggestions }`.
* `POST /api/events/{eventId}/cake` creates/replaces the event cake. Return 409 or `{ existing_cake }` when a replacement decision is required.
* `PUT /api/events/{eventId}/cake` replaces existing selection.

Suggested response:

```json
{
  "id": "cake-123",
  "name": "Luxury White Floral Cake",
  "description": "...",
  "theme": "Luxury",
  "flavor": "Vanilla",
  "weight": "3 kg",
  "price": 16000,
  "image": "https://..."
}
```

## Wishlist

The global wishlist has `events`, `services`, and `cakes` arrays. `toggle(type, item)` adds/removes by `item.id`; `remove(type, id)` removes one; `clear()` clears all. Wishlist page supports tab filtering, text search, remove with toast/undo behavior, clear confirmation, and selecting up to three event cards for a mock compare toast.

Backend endpoints:

* `GET /api/wishlist`
* `POST /api/wishlist` with `{ type: "events|services|cakes", item_id, metadata? }`
* `DELETE /api/wishlist/{id}`
* `DELETE /api/wishlist`

Return a grouped object compatible with the current context or migrate the context atomically.

## Booking

Booking currently starts from hardcoded mock services/cake and mock availability. It supports removing/editing a service, changing cake, contact/address fields, optional special request, and date selection. Required fields: full name, email, phone, address, and a selected available date. Tax is client-calculated at 18%.

Backend replacement:

* `GET /api/availability?event_id=&date_from=&date_to=`
* `POST /api/bookings` with `{ event_id, service_selections, cake_selection, customer: { full_name, email, phone, address }, event_date, special_request }`
* `GET /api/bookings/{id}`

The backend must calculate subtotal, tax, total, availability, and booking status. Do not trust client prices.

## Contact, Reviews, Gallery, Dashboard

### Contact

Fields: `name`, `email`, `subject`, `message`, and query type (`general`, `collaboration`, `support`, `feedback`). Validation: name required, email contains `@`, message required/minimum 20 chars. Current submission is a timer only.

`POST /api/contact-messages` request:

```json
{ "name": "", "email": "", "subject": "", "message": "", "query_type": "general" }
```

### Reviews

Client-side review listing supports newest sorting, event-type filters, helpful clicks, write/edit/delete modals, star ratings, and review text. Backend APIs: `GET /api/reviews`, `POST /api/reviews`, `PATCH /api/reviews/{id}`, `DELETE /api/reviews/{id}`, `POST /api/reviews/{id}/helpful`.

### Gallery

Gallery uses client-side category/search filtering and an image detail modal. Selecting a gallery item navigates to Plan Event after a mock toast. Backend API: `GET /api/gallery?category=&q=`.

### Dashboard

Dashboard currently uses hardcoded profile, upcoming/past events, cake designs, saved services, and booking history. Actions (cancel booking, write review, replan, reuse/delete cake, like/book service, profile/password/account actions, invoice/receipt) are visual/mock operations. Required backend aggregation endpoint: `GET /api/dashboard`, plus normal bookings, events, services, reviews, profile, password, and account deletion endpoints.

## AI Service Configuration

Environment variables currently recognized:

```env
VITE_DEEPSEEK_API_KEY=
VITE_HUGGINGFACE_TOKEN=
VITE_AI_SERVICE_API_KEY=
VITE_TEXT_TO_IMAGE_API_URL=
VITE_TEXT_TO_IMAGE_MODEL=krea/Krea-2-Turbo
VITE_SPEECH_TO_TEXT_API_URL=
VITE_TEXT_TO_SPEECH_API_URL=
```

`huggingFaceCakeService.js` supports either a custom proxy URL or direct Hugging Face `InferenceClient` routing with `provider: "auto"`. In production, the browser must not hold provider secrets. Prefer Laravel endpoints that own credentials and return public/temporary asset URLs.

## Integration and Migration Rules

1. Preserve stable frontend identifiers during the initial migration; current UI relies on them for replacement and wishlist toggling.
2. Return prices as integer PKR amounts, plus backend-calculated `selected_price` and line items.
3. Return validation failures as `422` with field errors; frontend currently shows toast text and can map field errors later.
4. Return `401` for expired sessions and `403` for ownership/role failures.
5. Store uploaded/generated assets behind URLs; do not return raw blobs in normal business responses.
6. Add API endpoints behind a versioned `/api` prefix and migrate localStorage one domain at a time: auth, location, wishlist, event context, services, planner, booking.
7. Keep current UI-only mock data available as a loading/empty-state fallback only until each corresponding API is live.
