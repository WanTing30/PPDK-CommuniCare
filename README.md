# PPDK CommuniCare — Quality-Driven Software Prototype

**Course:** CKS221 / CSE341 Software Architecture and Design (Semester I, 2026/2027)  
**Group:** Group 8

A web and tablet learning platform for children with special needs at **PPDK USM**, enabling children to express needs, feelings and choices with picture symbols and instant audio feedback while teachers manage profiles, personalise media and track progress.

| Name | Matric No |
|---|---|
| Noor Farah Mahnisa Binti Saleh | 23303662 |
| Nur Irdina Binti Zamzuri | 23303964 |
| Shafiqa Aliya Binti Shahrul Azmi | 22306913 |
| Afiza Syahirah Binti Saharuddin | 23302422 |
| Ooi Wan Ting | 23302517 |

---

## 1. System Architecture
Implements the **Three-Tier Architecture** from Assignment 1:
- **Presentation Tier (`/client` — React + Vite + PWA):** Separate distraction-free **Child Client** (with Local Cache) and JWT-protected **Teacher Client**.
- **Application Tier (`/server` — Express REST API):** Organized into 5 modules:
  1. `authProfile` — Teacher login/register (JWT + bcrypt), student profiles & communication preferences.
  2. `communicationBoard` — Picture symbols, audio playback, Sentence Builder, favourites & offline sync.
  3. `feelingsChoices` — *Learn Feelings* & *Make a Choice* activities with star rewards & offline sync.
  4. `mediaLibrary` — Symbol & category management, audio upload/recording & per-student personalisation.
  5. `progressMonitoring` — Class overview, pluggable progress metrics, history & PDF report generation.
- **Data Tier (`server/config/database/`):** Turso cloud SQLite database (`@libsql/client`, `schema.sql`), which also stores uploaded symbol images and audio files. The server keeps a local copy in `/uploads`.

### Changes from Assignment 1
- **Tablet registration:** Assignment 1 planned to register and assign each tablet to a student. In this prototype, any tablet on the same network can open the app, and the student chooses their own profile.
- **Database:** Uses Turso (cloud SQLite). Uploaded pictures and audio are stored there too, so every copy of the server can access them.

---

## 2. Quality Attributes Demonstrated
1. **Usability & Accessibility:** Distraction-free Child Client, `>= 44px` touch targets, configurable symbol sizes (`Small`/`Medium`/`Large`), communication levels, always-on voice feedback and star rewards.
2. **Modularity & Extensibility:** Decoupled 5-module structure; new progress metrics auto-load from `server/modules/progressMonitoring/metrics/` without editing core code (demo metric in `demo/symbolCategories.js`).
3. **Fault Tolerance / Offline Resilience:** Caches profiles, symbols, and media locally; queues selections, favourites and activity attempts offline and auto-syncs on reconnect.
4. **Performance (`<100ms` Feedback):** Pre-warmed local TTS voices, preloaded audio blobs, cached images, and SQLite composite indexes for fast progress queries.
5. **Security (RBAC):** Role-based access control separating Child routes from JWT-protected Teacher routes, password hashing (`bcryptjs`), input validation, and upload/path checks.

---

## 3. Setup & Running Instructions

### Prerequisites
- Node.js v18+
- Turso database URL and auth token

### Installation
1. Install dependencies:
   ```bash
   npm install
   npm install --prefix client
   ```
2. Create a `.env` file in the project root:
   ```env
    PORT=5000
    TURSO_DATABASE_URL=libsql://your-database.turso.io
    TURSO_AUTH_TOKEN=your_turso_auth_token
    JWT_SECRET=your_jwt_secret_key
   ```
3. *(First-time database setup only)* Seed activity records and create performance indexes:
   ```bash
   node server/modules/feelingsChoices/setupFeelingsChoices.js --apply
   node server/modules/progressMonitoring/setupProgressMonitoring.js --apply
   ```

### Run on Laptop (Online & Offline)
```bash
npm start
```
Open the **Local** URL shown in the terminal (`http://localhost:5173`). For offline testing, open a student's board once while online first.

### Run on Tablet over Wi-Fi (Offline PWA Demo)
Stop `npm start` first (`Ctrl+C`), then run:
```bash
# Terminal 1 (Backend)
npm run server

# Terminal 2 (Production PWA Build & Preview)
npm run build --prefix client
npm run preview --prefix client
```
- Open the **Network** URL on port **`4173`** (`http://<laptop-IP>:4173`) on a tablet connected to the same Wi-Fi.
- In Chrome on the tablet, enable `chrome://flags/#unsafely-treat-insecure-origin-as-secure` with `http://<laptop-IP>:4173`, open the board and refresh once while online, then turn off Wi-Fi to test offline mode.

---

## 4. Automated Tests
```bash
# Module 5: Functions, Security, Modularity, Fault Tolerance, PDF Safety & Performance
npm run test:module5

# Module 3: Offline Activity Storage & Sync Queue
node --test client/src/modules/feelingsChoices/activityStorage.test.mjs
```
