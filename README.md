# PPDK-CommuniCare
CSE341-Group8-CommuniCare
# PPDK CommuniCare — Quality-Driven Software Prototype
**Course:** CKS221 / CSE341 Software Architecture and Design (Semester 1, 2026/2027)  
**Group:** Group 8 (PPDK USM Case Study)

## 1. System Architecture Overview
This prototype implements the **Three-Tier Architecture** designed in Assignment 1:
- **Presentation Tier (`/client`):** Separate distraction-free **Child Client** (with Local Cache) and **Teacher Client**.
- **Application Tier (`/server`):** Modular REST API organized into 5 core subsystems (`authProfile`, `communicationBoard`, `feelingsChoices`, `mediaLibrary`, `progressMonitoring`).
- **Data Tier (`/database` & `/server/uploads`):** MySQL relational database and local file storage for picture symbols and audio assets.

## 2. Quality Attributes Demonstrated
1. **Usability & Accessibility:** Dedicated Child Client interface with large touch buttons, minimal clutter, and instant audio playback.
2. **Modularity & Extensibility:** Decoupled 5-module backend architecture allowing new activities and symbol categories to be added dynamically without modifying core code.
3. **Fault Tolerance / Offline Resilience:** Child Client caches symbols and queues `ActivityAttempt` records locally during network loss, automatically syncing once reconnected.
4. **Performance (<100ms Feedback):** Client-side audio preloading ensures sub-100ms visual and audio response on symbol tap.
5. **Security:** Role-based access control separating child screens from authenticated teacher routes.

## 3. Setup Instructions
1. Import `database/schema.sql` and `database/seed.sql` into MySQL.
2. Navigate to `/server`, run `npm install`, configure `.env`, and run `npm start`.
3. Navigate to `/client`, run `npm install`, and run `npm run dev`.
