# DailyDoodh — Customer Delivery Location Architecture (Phase 9.7.1A)

- **Status**: **Architecture & Documentation Only** — No dependencies installed, no permissions added to `AndroidManifest.xml`, no indexes created, no rollout flags enabled, no production data changed, no deployment performed.
- **Explicit Exclusions**: **No** continuous/background GPS tracking, **no** geofencing, **no** automated route optimization, **no** live rider tracking, and **no** GPS proof-of-delivery tracking.

---

## 1. Current Baseline

From inspection of `server/src/models/Customer.ts`, `server/src/models/Shop.ts`, and `android/app/src/main/AndroidManifest.xml`:
- `Customer` **already contains** optional `addressLine1`, `addressLine2`, `flatNumber`, `buildingName`, `locality`, `landmark`, `city`, `state`, `postalCode`, `deliveryInstructions`, `latitude` (`-90..90`), and `longitude` (`-180..180`).
- `Customer` does **not** yet have a GeoJSON `Point` field, accuracy metadata, capture source, last-updated timestamp, or customer-initiated location change request workflow.
- `Shop` has address text fields (`address`, `locality`, `city`, `state`, `postalCode`) but **no** coordinates yet (noted below for future Phase 10 nearby shop discovery).
- `AndroidManifest.xml` requests **zero** location permissions today (`ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION` are absent).

---

## 2. Independent Disabled-by-Default Rollout Flags

| Env Flag | Default | Purpose |
|---|---|---|
| `ENABLE_CUSTOMER_DELIVERY_LOCATION` | `false` | Enables GeoJSON delivery location capture (GPS + manual map pin), Google Maps navigation links, and customer location-change requests. |
| `ENABLE_OWNER_LOCATION_MAP` | `false` | Enables the Shop Owner MapLibre customer location map with employee and route filters. |

When disabled, existing text addresses and optional legacy `latitude`/`longitude` continue functioning unchanged.

---

## 3. Proposed Data Models (Strictly Additive & Backward-Compatible)

> Do **not** alter Mongoose schemas or create indexes in Phase 9.7.1A.

### 3.1 Additive Optional Fields on `Customer`

Existing customer addresses **remain 100% valid without coordinates**. Keep existing `latitude`/`longitude` synchronized for backward compatibility whenever `deliveryLocation` is set.

| Field | Type | Constraints / Notes |
|---|---|---|
| `deliveryLocation` | `{ type: 'Point', coordinates: [number, number] } \| undefined` | **GeoJSON Point in `[longitude, latitude]` order!** (Note: MongoDB strictly requires `[lng, lat]`, opposite of `[lat, lng]` display order.) Sparse — omitted when no pin is set. |
| `locationAccuracyMeters` | `number \| null` | Finite positive number (0..50000); recorded only for GPS captures (`null` for manual pin). |
| `locationSource` | `'GPS_OWNER' \| 'GPS_CUSTOMER' \| 'MANUAL_PIN_OWNER' \| 'MANUAL_PIN_CUSTOMER' \| 'MIGRATED_LEGACY' \| null` | Audit clarity on how pin was captured. |
| `locationUpdatedAt` | `Date \| null` | Timestamp of last confirmed pin update. |
| `locationUpdatedByRole` | `'SHOP_OWNER' \| 'DELIVERY_EMPLOYEE' \| 'CUSTOMER' \| null` | Who last updated the confirmed pin (note: employees only read, never overwrite unless explicitly granted later). |
| `locationVerifiedByOwner` | `boolean` | `true` once confirmed by owner or accepted from owner-side capture. |

**Validation Rules (Server-Side Zod + Mongoose):**
- `longitude` must be a finite number in `[-180, 180]`.
- `latitude` must be a finite number in `[-90, 90]`.
- Reject `(0, 0)` ("Null Island") accidental default pins unless explicitly confirmed, `NaN`, `Infinity`, or string-typed coordinates.
- If `deliveryLocation` is present, mirror `latitude = coordinates[1]` and `longitude = coordinates[0]` atomically so existing readers stay consistent.
- Address text fields (`addressLine1`, `flatNumber`, `buildingName`, `locality`, `landmark`, `deliveryInstructions`, `city`, `state`, `postalCode`) remain editable and validated identically to today.

**Index Strategy (Future Phase):**
- **Sparse `2dsphere` index**: `{ shopId: 1, 'deliveryLocation': '2dsphere' }` (or `{ deliveryLocation: '2dsphere' }` with `partialFilterExpression: { 'deliveryLocation.type': 'Point' }`). Because `partialFilterExpression` excludes customers without coordinates, index size stays minimal!

### 3.2 `CustomerLocationChangeRequest` (Owner Approval Workflow)

When a **customer** updates their delivery location:
- **Minor refinement** (e.g., pin adjusted ≤ 200 m within the same locality, address text unchanged or only flat/landmark/instructions updated): auto-apply or lightweight confirmation depending on shop policy.
- **Material relocation** (distance > 200 m, **or** locality/city/postalCode changed, **or** customer already has an active `assignedEmployeeId` / `routeId`): create a **`PENDING` `CustomerLocationChangeRequest`** for Shop Owner review — preventing silent route disruption or misdelivery to an unserviced area!

| Field | Type | Notes |
|---|---|---|
| `shopId` | `ObjectId` | Strict tenant scope |
| `customerId` | `ObjectId` | Owning customer |
| `status` | `'PENDING' \| 'APPROVED' \| 'REJECTED' \| 'CANCELLED'` | Mirrors `CustomerMilkRequest` pattern |
| `previousAddressSnapshot` | compact object | Only changed/relevant fields (`addressLine1`, `flatNumber`, `landmark`, `locality`, `postalCode`, `deliveryLocation`) |
| `proposedAddress` | compact object | New address + `deliveryInstructions` |
| `proposedLocation` | GeoJSON `Point \| null` | Validated `[lng, lat]` |
| `proposedAccuracyMeters` | `number \| null` | GPS accuracy if captured |
| `distanceDeltaMeters` | `number \| null` | Server-computed Haversine delta vs previous pin (drives approval policy!) |
| `affectsAssignment` | `boolean` | `true` if `distanceDeltaMeters > 200` or locality/pincode changed while assigned to route/employee |
| `reviewedBy` / `reviewedAt` / `rejectionReason` | `ObjectId?`, `Date?`, `string?` | Owner audit trail (supports optional route/employee reassignment upon approval!) |
| `createdAt` | `Date` | With optional TTL cleanup of resolved requests after 180 days |

**Indexes (future phase):** `{ shopId: 1, status: 1, createdAt: -1 }` and `{ shopId: 1, customerId: 1, createdAt: -1 }`.

### 3.3 Future Shop Coordinate Readiness (Phase 10 Compatibility)

Reserve (do not add yet) optional sparse `shopLocation: { type: 'Point', coordinates: [lng, lat] }` and `serviceabilityRadiusMeters` / `serviceablePostalCodes` on `Shop` for Phase 10 nearby shop discovery and serviceability checks — strictly **opt-in** per shop.

---

## 4. GPS Capture & Manual Pin UX (Web, PWA & Android)

| Platform | Mechanism | Permission Model |
|---|---|---|
| **Web / PWA** | Browser `navigator.geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })` | One-shot **foreground only** triggered by explicit **"Use Current Location"** button click (never on page load!). |
| **Android (Capacitor)** | Official `@capacitor/geolocation` *(pinned to Capacitor 8.7.1-compatible version in future phase — NOT installed now)* | Declare **`ACCESS_COARSE_LOCATION` + `ACCESS_FINE_LOCATION` ONLY** (never `ACCESS_BACKGROUND_LOCATION`!). Contextual pre-prompt before OS dialog; one-shot foreground read only. |
| **Manual Map Pin (All Platforms)** | Interactive **MapLibre GL JS** map picker with draggable center pin | **Zero location permission required!** Always available as first-class fallback when permission is denied, GPS is inaccurate (`> 100 m`), or owner is setting a customer's pin remotely. |

### Accuracy & Fallback Guidance
- Display clear accuracy badge on capture:
  - `≤ 30 m`: High accuracy (good for doorstep pin)
  - `31–100 m`: Moderate — suggest verifying pin on map
  - `> 100 m`: Low — prompt user to drag pin to exact building entrance
- If permission is denied or times out, immediately keep the form usable with **manual address entry + optional map pin** (zero blocking errors).

---

## 5. Map Rendering & Commercial Tile Provider Evaluation

**Rendering Library**: **MapLibre GL JS** (BSD-3-Clause open-source WebGL vector map library; works seamlessly in React/Vite, PWA, and Android WebView — no vendor lock-in, no mandatory Google Maps JS API key).

> **Critical Licensing Warning**: **Never** use public `tile.openstreetmap.org` servers in production apps or commercial SaaS (OSM Foundation Tile Usage Policy strictly prohibits commercial/heavy app traffic without explicit hosting). Always use a commercially permitted tile provider with **proper visible attribution (`© OpenStreetMap contributors`)**.

| Provider | Commercial Use / Terms | Typical Free Tier *(Verify Current Terms)* | Notes |
|---|---|---|---|
| **Protomaps (PMTiles self-hosted / CDN)** | Open-source BSD/CC-BY (`© OSM`) | Free software; tiny object-storage/CDN egress (~₹0–low/mo for single city/state extract) | Best long-term cost predictability; requires periodic regional PMTiles build. |
| **MapTiler Cloud** | Commercial allowed on paid plans (free tier limited/attribution required) | ~100k map loads/mo free *(verify current commercial-SaaS allowance)* | Polished India vector tiles (EN/HI/TE labels available on select styles), super easy API key integration. |
| **Stadia Maps** | Commercial requires paid Starter plan | Free dev/non-commercial tier; paid starts ~$20/mo *(verify)* | Clean OSM-derived vector tiles, fast CDN. |
| **LocationIQ / Geoapify** | Commercial plans available | Low free daily quota *(verify commercial limits)* | Offers optional geocoding/address search later if needed. |
| **Google Maps Navigation Deep Link** *(no embedded SDK!)* | External handoff URL `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>` | **Free** (standard external URL handoff) | Zero API key, zero billing, works offline-aware in user's installed Google Maps app! |

**Recommendation for Pilot**:
- **Owner Map**: MapLibre GL JS + **MapTiler Cloud** (or self-hosted India PMTiles once traffic grows) — load tile style URL via server-provided config or scoped public referrer-restricted key (respecting domain restrictions on Web/Android).
- **Employee Turn-by-Turn Navigation**: External **Google Maps navigation link** (`https://www.google.com/maps/dir/?api=1&destination={lat},{lng}`) validated through existing `src/services/nativeNavigationSafety.ts` HTTPS allowlist — **never** embed a paid Maps SDK on every delivery row!

---

## 6. Role-Based Permissions & Data Isolation

| Role | View Customer Location | Edit / Set Location | View Customer Location Map |
|---|---|---|---|
| **`SHOP_OWNER`** | All customers strictly within own `shopId` | Direct edit for own shop's customers; approve/reject `CustomerLocationChangeRequest` (with optional route/employee reassignment) | **Yes** — full own-shop map with **Employee filter**, **Route filter**, **Has Pin / Missing Pin filter**, and shift filter |
| **`DELIVERY_EMPLOYEE`** | **Strictly assigned customers only** (active assignment **or** active temporary leave-coverage assignment for today's shift!) — includes flat/building/landmark/instructions, coordinates (if pinned), and **"Open in Maps"** link | **No** (read-only; prevents unauthorized tampering) | No full-shop map (reduces unintended PII exposure; list/stop cards carry direct navigation links) |
| **`CUSTOMER`** | **Own record only** | Edit delivery instructions/landmark directly; submit pin/address change (`PENDING` approval when `affectsAssignment=true`) | Own pin picker only (never sees other customers or shop's full map) |
| **`SUPER_ADMIN`** | **Not exposed** by default in list/analytics views (operational privacy; platform SaaS admin does not need individual household GPS pins) | No | No |

### Strict Privacy & Notification Protections
- **Never** include street addresses, flat numbers, or GPS coordinates in **FCM push payloads**, URLs sent to third parties (except explicit user-tapped Google Maps navigation), public endpoints, or server logs.
- **Never** expose customer coordinates in public APIs or CSV exports unless explicitly authorized by `SHOP_OWNER`.
- **No** cross-shop queries: every query strictly filters by `shopId` from verified `req.auth`.
- Store-only minimal rounding? Full precision stored in DB for doorstep delivery; mask/omit coordinates completely from non-authorized endpoints.

---

## 7. Proposed API Endpoints

| Method | Path | Role | Purpose |
|---|---|---|---|
| `PATCH` | `/api/shop/customers/:id/location` | `SHOP_OWNER` | Direct update of address + optional validated GeoJSON Point (`[lng, lat]`) & accuracy/source. |
| `GET` | `/api/shop/customers/locations/map` | `SHOP_OWNER` | Lightweight bounded projection (`_id`, `customerCode`, `fullName`, `locality`, `routeId`, `assignedEmployeeId`, `deliveryLocation`, `locationAccuracyMeters`) with `?employeeId=&routeId=&shift=&hasPin=`. Never returns mobile/financial data! |
| `GET` | `/api/shop/location-change-requests` | `SHOP_OWNER` | List pending/historical location-change requests for the shop. |
| `POST` | `/api/shop/location-change-requests/:id/approve` | `SHOP_OWNER` | Approve & atomically apply location + optional `assignedEmployeeId`/`routeId` update. Triggers non-blocking notification (when Phase 9.7.2 is enabled). |
| `POST` | `/api/shop/location-change-requests/:id/reject` | `SHOP_OWNER` | Reject with sanitized reason. |
| `GET` | `/api/customer/profile/location` | `CUSTOMER` | Own address, pin, accuracy, and any active pending change request. |
| `POST` | `/api/customer/profile/location/change-request` | `CUSTOMER` | Submit new address/pin (auto-applied for minor non-disruptive refinements or `PENDING` when `affectsAssignment=true`). |
| *(existing)* | `/api/employee/deliveries` & `/api/employee/customers/:id` | `DELIVERY_EMPLOYEE` | Additive optional fields: `deliveryLocation` (`[lng, lat]`) and `googleMapsUrl` strictly for assigned/covered customers only. |

---

## 8. Google Play Permission & Data Safety Implications

| Play Store Area | Impact When Phase 9.7.3+ Adds Foreground GPS | Required Action |
|---|---|---|
| **Android Permissions** | Add `ACCESS_COARSE_LOCATION` + `ACCESS_FINE_LOCATION` **only**. **Do NOT add `ACCESS_BACKGROUND_LOCATION`.** | Avoids Play Store's strict Background Location video review & policy rejections! |
| **Runtime Consent UX** | OS permission dialog triggered strictly on user tap (*"Use Current Location"*). App remains fully usable via manual entry if denied. | Include brief rationale copy explaining *"Used once to pin your milk delivery doorstep."* |
| **Data Safety Form** | Declare **Precise Location** (and Approximate Location) as **Optional**, collected for **App Functionality** (milk delivery address accuracy), **Encrypted in transit**, **Not shared** for ads/analytics. | Update Play Console Data Safety **before** shipping the release that adds `@capacitor/geolocation`. |
| **Privacy Policy** | Must disclose one-time foreground GPS capture, manual pin alternative, tile provider requests (IP/viewport sent to tile CDN — **not** customer name/phone!), retention, and deletion. | Update Privacy Policy before release. |

---

## 9. Future Compatibility (Phase 10 Marketplace)

- **Public Registration**: Customer can create a `GlobalCustomerIdentity` with an optional delivery location (`deliveryLocation` + pincode/locality) before linking to any shop.
- **Multiple Shop Memberships**: Each shop-scoped `Customer` record stores its own confirmed delivery location (or copies the customer's saved address at subscription time with explicit consent), keeping tenant isolation absolute — Shop A's route changes never alter Shop B's delivery pin!
- **Nearby Shop Discovery**: Reuses the same GeoJSON `[lng, lat]` convention and sparse `2dsphere` index pattern against opt-in `Shop.shopLocation` coordinates (`$near` / `$geoWithin` with max radius cap).

---

## 10. Migration Strategy & Phased Implementation Sequence

1. **Migration**: **Zero backfill required.** Existing customers without coordinates stay completely valid (`deliveryLocation: undefined`). Existing legacy `latitude`/`longitude` pairs (if any) can be lazily reflected or optionally backfilled via a dry-run, idempotent script in a later approved phase.
2. **Phased Plan**:
   - **Phase 9.7.2L (Schema & API Foundation)**: Sparse `Customer.deliveryLocation` fields + `CustomerLocationChangeRequest` + Zod `[lng, lat]` validation + role-scoped APIs + `googleMapsUrl` helper behind `ENABLE_CUSTOMER_DELIVERY_LOCATION=false`.
   - **Phase 9.7.3L (Web/PWA Pin Picker & Owner Map)**: MapLibre GL JS + commercially licensed tile provider (env-configured style URL) + Owner map with employee/route filters behind `ENABLE_OWNER_LOCATION_MAP=false` + Customer profile location change request UI.
   - **Phase 9.7.4L (Android Foreground GPS)**: Pin Capacitor `8.7.1`-compatible `@capacitor/geolocation`, add foreground-only permissions, update Privacy Policy & Play Store Data Safety form, QA permission-granted / denied / manual fallback on physical device.
   - **Phase 9.7.5L (Controlled Pilot)**: Enable for one shop, verify employee navigation links and route reassignment UX, then monitor tile usage & API latency.
