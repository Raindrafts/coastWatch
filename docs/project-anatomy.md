# CoastWatch — Comprehensive Project Anatomy

```text
========================================================================================
   ____                  _ __          __      __       __ 
  / __ \___  ____ ______(_) /_____    / /_  __/ /______/ /_
 / / / / _ \/ __ `/ ___/ / __/ __ \  / / / / / __/ ___/ __ \
/ /_/ /  __/ /_/ / /  / / /_/ /_/ / / / /_/ / /_/ /__/ / / /
\____/\___/\__,_/_/  /_/\__/\____/ /_/\__,_/\__/\___/_/ /_/ 
========================================================================================
```

An architectural blueprint and system anatomy for **CoastWatch**, an enterprise-grade platform uniting crowdsourced coastal hazard reporting, social media analytics, explainable AI triage, geospatial exploration, and an audited human-in-the-loop review workflow.

---

## 1. System Topology & Monorepo Anatomy

CoastWatch is structured as an npm workspaces monorepo separating shared type contracts from application microservices:

```mermaid
graph TD
    User([Public Citizen / Analyst / Reviewer]) -->|HTTP / HTTPS| WebApp["apps/web<br/>(React 18 + Vite + Tailwind CSS)"]
    WebApp -->|REST JSON / Multipart| API["apps/api<br/>(Express + TypeScript)"]
    API -->|Shared Types & Enums| Contracts["packages/contracts<br/>(Shared TypeScript Schemas)"]
    WebApp -->|Shared Types & Enums| Contracts
    API -->|HTTP REST Internal| AIService["apps/ai<br/>(FastAPI + Python NLP Engine)"]
    API -->|Persistence & Audit| MemoryStore[("In-Memory / MongoDB<br/>Data Store")]
    
    subgraph MultiAgent [Multi-Agent Swarm Framework]
        Orchestrator[coastwatch-orchestrator]
        BackendAgent[coastwatch-backend]
        FrontendAgent[coastwatch-frontend]
        AIAgent[coastwatch-ai-nlp]
        MapsSocialAgent[coastwatch-maps-social]
        QAAgent[coastwatch-qa]
    end
```

### Workspace Matrix

| Workspace | Technology | Responsibility | Entry Point |
|---|---|---|---|
| [`packages/contracts`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/packages/contracts) | TypeScript 5.4 | Single source of truth for DTOs, Enums, API envelopes, and error schemas. | `src/index.ts` |
| [`apps/api`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/apps/api) | Node.js 20+, Express, TypeScript, Zod | Core business logic, status transitions, CSV preview/commit pipeline, incident correlation, audit trails, and data persistence. | `src/index.ts` |
| [`apps/ai`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/apps/ai) | Python 3.11+, FastAPI, Pydantic | Natural Language Processing inference, hazard keyword detection, confidence scoring, and explainability reasoning. | `main.py` |
| [`apps/web`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/apps/web) | React 18, Vite, Tailwind CSS, Leaflet, Recharts | Interactive web client featuring Leaflet geospatial maps, Recharts visual analytics, review triage queue, incident grouping, and citizen reporting forms. | `src/main.tsx` |
| [`.agents/agents`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/.agents/agents) | Markdown Agent Prompts | Domain-specific agent specifications for collaborative development. | `.agents/agents/*.md` |
| [`docs`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/docs) | Markdown | Architecture records, API specifications, QA test matrices, and execution plans. | `docs/*.md` |

---

## 2. Directory & File Anatomy

```
CoastWatch/
├── .agents/                                # Collaborative Multi-Agent Specifications
│   ├── agents/
│   │   ├── coastwatch-orchestrator.md      # Swarm coordinator & contracts enforcer
│   │   ├── coastwatch-backend.md           # Express API, MongoDB, validation specialist
│   │   ├── coastwatch-frontend.md          # React UI, component hierarchy specialist
│   │   ├── coastwatch-ai-nlp.md            # FastAPI NLP classification specialist
│   │   ├── coastwatch-maps-social.md       # Leaflet maps, charts, CSV engine specialist
│   │   └── coastwatch-qa.md                # E2E test matrix, security & verification
│   └── coastwatch-qa.md                    # Root QA prompt link
│
├── apps/
│   ├── ai/                                 # AI / NLP Microservice
│   │   ├── main.py                         # FastAPI application, keyword regex & classifier
│   │   ├── test_main.py                    # Pytest test suite (health, analyze, edge cases)
│   │   └── requirements.txt                # Python dependencies (fastapi, uvicorn, pydantic)
│   │
│   ├── api/                                # Express REST Backend
│   │   ├── src/
│   │   │   ├── seed/
│   │   │   │   └── mockData.ts             # Deterministic seed data (reports, posts, incidents)
│   │   │   └── index.ts                    # Main Express server (routes, state machines, CSV)
│   │   ├── test_api.mjs                    # End-to-end integration test runner
│   │   ├── tsconfig.json                   # TypeScript configuration
│   │   └── package.json                    # API dependencies (@coastwatch/contracts, zod, multer)
│   │
│   └── web/                                # React Frontend Application
│       ├── src/
│       │   ├── features/
│       │   │   ├── map/
│       │   │   │   └── HazardMap.tsx       # Leaflet interactive map with marker popups
│       │   │   ├── incidents/
│       │   │   │   ├── IncidentList.tsx    # Incident clustering & correlation linker
│       │   │   │   └── BroadcastModal.tsx  # Emergency broadcast notification modal
│       │   │   ├── review/
│       │   │   │   └── ReviewQueue.tsx     # Reviewer triage queue with audit history
│       │   │   └── social/
│       │   │       └── SocialAnalytics.tsx # Recharts trends & 2-stage CSV import wizard
│       │   ├── App.tsx                     # Main layout, nav shell, KPI metrics, citizen form
│       │   ├── index.css                   # Tailwind CSS styling directives
│       │   └── main.tsx                    # React DOM root entry point
│       ├── index.html                      # HTML5 template with Leaflet CDN stylesheets
│       ├── tailwind.config.js              # Tailwind styling tokens & theme extensions
│       ├── vite.config.ts                  # Vite build configuration & API reverse proxy
│       └── package.json                    # Web dependencies (leaflet, recharts, lucide-react)
│
├── packages/
│   └── contracts/                          # Shared Type Definitions
│       ├── src/
│       │   └── index.ts                    # DTOs, Enums, API Envelopes, Schemas
│       ├── tsconfig.json                   # Shared TypeScript build configuration
│       └── package.json                    # Contracts package manifest
│
├── docs/                                   # Platform Documentation
│   ├── architecture.md                     # Architectural decisions & system boundaries
│   ├── api-contract.md                     # Detailed API endpoint & schema specifications
│   ├── implementation-plan.md              # Phased rollout and dependency roadmap
│   ├── agent-task-table.md                 # Exclusive file ownership & responsibilities
│   ├── qa-test-matrix.md                   # Traceable test cases and verification results
│   └── project-anatomy.md                  # Comprehensive system anatomy (this document)
│
├── .env.example                            # Sanitized environment variable configuration
├── firebase.json                           # Firebase deployment rules
├── package.json                            # Monorepo root scripts & workspace declarations
└── README.md                               # Project overview, quickstart & build guide
```

---

## 3. Data Model & State Machine Anatomy

CoastWatch organizes observations into a strictly typed, audited hierarchy:

```mermaid
erDiagram
    REPORT ||--o| INCIDENT : "correlated to"
    SOCIAL_POST ||--o| INCIDENT : "associated with"
    REPORT ||--o{ AUDIT_EVENT : "audited by"
    INCIDENT ||--o{ AUDIT_EVENT : "audited by"
    REPORT ||--|| AI_ANALYSIS : "triaged by"
    
    REPORT {
        string id PK
        string publicId "RPT-xxxxxx"
        string title
        string description
        string hazardType
        json location
        string reportedSeverity
        string status
        string source
        string createdAt
    }

    SOCIAL_POST {
        string id PK
        string externalId
        string platform
        string sourceMode
        string text
        string predictedHazardType
        float confidence
        string sentiment
        string analysisStatus
    }

    INCIDENT {
        string id PK
        string publicId "INC-xxxxxx"
        string title
        string hazardType
        string[] reportIds
        string[] socialPostIds
        string reviewStatus
        float priorityScore
        string[] priorityReasons
    }

    AUDIT_EVENT {
        string id PK
        string timestamp
        string actorId
        string actorRole
        string action
        string targetType
        string targetId
        string reason
    }
```

### Identifier Standards
- **Reports**: `RPT-` prefix followed by 6 random alphanumeric characters (e.g., `RPT-a7f92b`).
- **Incidents**: `INC-` prefix followed by 6 random alphanumeric characters (e.g., `INC-83c1e4`).
- **Audit Events**: `EVT-` prefix followed by 8 random alphanumeric characters (e.g., `EVT-4b82c19e`).

### State Machine Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending_review: Citizen Report Created (AI analysis queued)
    pending_review --> under_review: Analyst / Reviewer begins review
    pending_review --> rejected: Spam / Fabricated report (requires reason)
    pending_review --> needs_information: Insufficient evidence
    
    under_review --> verified: Human Reviewer confirms hazard (requires reason)
    under_review --> rejected: Debunked / Non-hazard (requires reason)
    under_review --> needs_information: Awaiting field report
    
    needs_information --> under_review: Additional context provided
    needs_information --> rejected: Information expired / Invalid
    
    verified --> under_review: Admin re-evaluation (requires reason)
    rejected --> under_review: Admin re-evaluation (requires reason)
```

---

## 4. API & Communication Anatomy

All REST endpoints adhere to the envelope pattern defined in [`@coastwatch/contracts`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/packages/contracts/src/index.ts):
- **Success Envelope**: `{ "data": T, "meta"?: { "page": number, "limit": number, "total": number, "hasMore": boolean } }`
- **Error Envelope**: `{ "error": { "code": string, "message": string, "details"?: Array<{ path: string, message: string }>, "requestId": string } }`

### Endpoints Surface

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              COASTWATCH API SURFACE                                     │
├────────────────────┬───────────────┬──────────────────┬────────────────────────────────┤
│ Group              │ Method & Path │ Auth Role        │ Primary Operation              │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Health & Diagnostic│ GET  /health  │ Public           │ Service health & dependency    │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Citizen Reports    │ POST /reports │ Public (Rate-ltd)│ Submit validated report        │
│                    │ GET  /reports │ Analyst / Review │ Query, filter & paginate       │
│                    │ GET  /reports/:id│ Analyst       │ Report details & related items │
│                    │ PATCH /reports/:id/status│ Review│ Status transition & audit log  │
│                    │ GET  /reports/:id/audit │ Review │ Historical status audit trail  │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Incident Triage    │ GET  /incidents│ Analyst         │ List active incident clusters  │
│                    │ GET  /incidents/:id│ Analyst     │ Clustered reports & posts      │
│                    │ POST /incidents/:id/link-report│ Review│ Associate report to incident│
│                    │ POST /incidents/:id/link-social-post│ Review│ Corroborate social post│
│                    │ PATCH /incidents/:id/status│Review│ Transition review status      │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Dashboard & Queue  │ GET  /dashboard/summary│ Analyst │ Real-time KPI aggregation      │
│                    │ GET  /analytics/reports-over-time│ Analyst│ Daily UTC report trends│
│                    │ GET  /analytics/hazards│ Analyst │ Breakdown by hazard category   │
│                    │ GET  /analytics/priority-queue│ Review│ Priority-scored triage list│
│                    │ GET  /analytics/social │ Analyst │ Aggregated social metrics      │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Social CSV Ingest  │ POST /social/import/preview│ Admin│ Sanitize & return previewToken │
│                    │ POST /social/import/commit │ Admin│ Atomically persist valid posts │
│                    │ GET  /social/posts   │ Analyst   │ Paginated social post stream   │
├────────────────────┼───────────────┼──────────────────┼────────────────────────────────┤
│ Notifications      │ GET  /notifications  │ Auth      │ Reviewer alerts & warnings     │
│                    │ PATCH /notifications/:id/read│ Auth│ Mark notification read       │
│                    │ POST /notifications/broadcast│ Admin│ Dispatch emergency alerts   │
└────────────────────┴───────────────┴──────────────────┴────────────────────────────────┘
```

---

## 5. AI Service & Intelligence Anatomy

The AI microservice ([`apps/ai`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/apps/ai)) serves as an explainable intelligence copilot:

```mermaid
flowchart TD
    ReportText[Citizen Report or Social Post Text] --> Clean[Text Normalization & Lowercasing]
    Clean --> Matcher[Hazard Keyword Regex Engine]
    
    subgraph Taxonomies [Hazard Taxonomies]
        T1["coastal_flooding: flood, surge, high tide..."]
        T2["high_waves: rough sea, swell, tsunami..."]
        T3["oil_spill: petroleum, slick, crude oil..."]
        T4["coastal_erosion: cliff collapse, rockfall..."]
        T5["marine_debris: ghost net, plastic, trash..."]
    end
    
    Matcher -.-> Taxonomies
    Matcher --> Scoring[Confidence & Sentiment Scorer]
    Scoring --> Result["AIAnalysisResult:<br/>• hazardType<br/>• confidence (0.00 - 0.99)<br/>• extracted keywords<br/>• explainability rationale<br/>• needsReview flag"]
    
    subgraph SafetyRules [Advisory Safety Guarantees]
        S1[Never auto-broadcast official tsunami warning]
        S2[Low confidence triggers mandatory human triage]
        S3[AI timeout or 503 falls back without blocking report creation]
    end
    Result --- SafetyRules
```

---

## 6. Frontend Architecture & Sensory Anatomy

The React web application ([`apps/web`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/apps/web)) utilizes modular, feature-oriented slices:

```mermaid
graph TD
    App[App.tsx - Application Shell] --> Header[Header: Branding, Role Selector, Notifications Dropdown]
    App --> KPI[Summary KPI Grid: Total Reports, Active Incidents, Awaiting Review, High Priority]
    App --> Tabs{Active Tab Switcher}
    
    Tabs -->|'map'| HazardMap[HazardMap: Leaflet OpenStreetMap, Category Filters, Marker Popups, Missing Coords Drawer]
    Tabs -->|'report'| ReportWizard[Citizen Report Form: Input Validation, HTML5 Geolocation, Disclaimer Acknowledgement]
    Tabs -->|'incidents'| IncidentsView[IncidentList: Cluster Detail, Report Linker, BroadcastModal Trigger]
    Tabs -->|'social'| SocialView[SocialAnalytics: Recharts Charts, Keyword Clouds, 2-Stage CSV Ingestion Engine]
    Tabs -->|'review'| ReviewView[ReviewQueue: Priority Score Sorting, Status Machine Transitions, Audit Trail Viewer]
```

---

## 7. Security, Privacy & Boundary Anatomy

```text
+---------------------------------------------------------------------------------------+
|                              DEFENSE-IN-DEPTH POSTURE                                 |
+-----------------------------------+---------------------------------------------------+
| Security Layer                    | Implementation Details                            |
+-----------------------------------+---------------------------------------------------+
| 1. CSV Formula Injection Defense  | Cells starting with '=', '+', '-', or '@' are     |
|                                   | prepended with an apostrophe (') during import.   |
| 2. PII Redaction                  | Reporter phone/email and internal IDs are stripped|
|                                   | from public read endpoints.                       |
| 3. Rate Limiting                  | Public POST /reports is restricted to prevent     |
|                                   | automated spam or DoS floods.                     |
| 4. Audit Trail Immutability       | Every status transition records an actor ID, role,|
|                                   | timestamp, and mandatory rationale.               |
| 5. Service Token Isolation        | Internal AI endpoints require AI_SERVICE_TOKEN;   |
|                                   | browser never communicates with Python AI directly|
| 6. Graceful Fault Tolerance       | If Python AI fails or times out (3000ms), report  |
|                                   | ingestion still succeeds with an advisory flag.   |
+-----------------------------------+---------------------------------------------------+
```

---

## 8. Multi-Agent Development Swarm

The project defines collaborative specialized agent prompts under [`.agents/agents`](file:///c:/Users/admin/OneDrive/Desktop/CoastWatch/.agents/agents):

```mermaid
flowchart LR
    Orchestrator["Lead Orchestrator<br/>(Architecture, Contracts)"]
    Backend["Backend Specialist<br/>(Express, MongoDB, API)"]
    Frontend["Frontend Specialist<br/>(React, UI, Accessibility)"]
    AINLP["AI/NLP Specialist<br/>(FastAPI, Classification)"]
    MapsSocial["Maps & Social Specialist<br/>(Leaflet, Recharts, CSV)"]
    QA["QA & Release Specialist<br/>(E2E, Security, Matrix)"]

    Orchestrator --> Backend
    Orchestrator --> Frontend
    Orchestrator --> AINLP
    Orchestrator --> MapsSocial
    Backend & Frontend & AINLP & MapsSocial --> QA
```

---

## 9. Verification & Runtime Choreography

To run the complete system locally:

```bash
# 1. Compile Shared Contracts and Apps
npm run build --workspaces

# 2. Run Test Suites
# Backend REST integration test suite (covers all contract endpoints)
npm test --workspace=@coastwatch/api

# Python FastAPI unit test suite (health, keywords, edge cases)
py -m pytest apps/ai/test_main.py

# 3. Launch Development Servers
# Terminal 1: FastAPI AI Microservice (Port 8000)
py -m uvicorn apps.ai.main:app --port 8000 --reload

# Terminal 2: Express Backend (Port 4000)
npm run dev --workspace=@coastwatch/api

# Terminal 3: Vite React Web Client (Port 5173 / 3000)
npm run dev --workspace=@coastwatch/web
```

