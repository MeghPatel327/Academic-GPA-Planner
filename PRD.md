# Product Requirements Document (PRD)
# Academic GPA Planner - Web Application

---

## 1. Product Overview

### 1.1 Product Name
**Academic GPA Planner Web** - Multi-user academic grade calculation and planning platform

### 1.2 Purpose
Transform the existing single-user desktop GPA calculator into a multi-user web application with cloud synchronization, AI-powered recommendations, and modern glassmorphic UI.

### 1.3 Target Users
- **Primary**: University/college students tracking semester grades
- **Secondary**: Academic advisors (future)
- **Admin**: System administrator (product owner)

---

## 2. Core Functional Requirements

### 2.1 Authentication & Authorization
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-AUTH-01 | Firebase Authentication with Google Sign-In | P0 |
| FR-AUTH-02 | Custom email/password authentication (fallback) | P1 |
| FR-AUTH-03 | Role-based access control (User, Admin) | P0 |
| FR-AUTH-04 | Admin dashboard for user management | P1 |
| FR-AUTH-05 | Session persistence with browser caching | P1 |

### 2.2 Data Management
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DATA-01 | Firebase Firestore for multi-user data isolation | P0 |
| FR-DATA-02 | Real-time sync across devices | P0 |
| FR-DATA-03 | Offline support with local cache | P1 |
| FR-DATA-04 | Data export/import (JSON/CSV) | P2 |
| FR-DATA-05 | Automatic backup and recovery | P2 |

### 2.3 Grade Calculation Engine
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-GRADE-01 | SGPA calculation per semester (weighted by credits) | P0 |
| FR-GRADE-02 | CGPA calculation across all semesters | P0 |
| FR-GRADE-03 | Subject grade calculation with End ≥ 35 rule (theory) | P0 |
| FR-GRADE-04 | Practical vs Theory subject differentiation | P0 |
| FR-GRADE-05 | Real-time grade updates on mark entry | P0 |
| FR-GRADE-06 | Grade prediction for incomplete subjects | P1 |

### 2.4 Subject Management
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-SUBJ-01 | Add/edit/delete subjects per semester | P0 |
| FR-SUBJ-02 | Configure marking scheme (IA, Mid, End max marks) | P0 |
| FR-SUBJ-03 | Set subject type (Practical/Theory) | P0 |
| FR-SUBJ-04 | Mark finalization locking | P1 |
| FR-SUBJ-05 | Bulk subject import | P2 |

### 2.5 Planning & AI Features
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-PLAN-01 | Subject grade prediction based on current marks | P0 |
| FR-PLAN-02 | SGPA target planning with mark distribution | P0 |
| FR-PLAN-03 | AI-powered grade improvement recommendations | P0 |
| FR-PLAN-04 | Study plan generation based on weak subjects | P1 |
| FR-PLAN-05 | "What-if" scenario analysis | P1 |

### 2.6 AI Integration (Gemini)
| ID | Requirement | Priority |
|----|-------------|----------|
| FR-AI-01 | Integrate with deployed Gemini API: `https://gemini-web2api-clone.vercel.app/v1` | P0 |
| FR-AI-02 | Accept any API key value ("anything" literal string) | P0 |
| FR-AI-03 | Server-side proxy to protect API endpoint | P0 |
| FR-AI-04 | Context-aware recommendations using full user data | P0 |
| FR-AI-05 | Fallback recommendations when AI unavailable | P1 |

---

## 3. Non-Functional Requirements

### 3.1 Performance
| ID | Requirement | Target |
|----|-------------|--------|
| NFR-PERF-01 | Initial page load | < 2s |
| NFR-PERF-02 | Grade calculation response | < 100ms |
| NFR-PERF-03 | AI recommendation response | < 5s |
| NFR-PERF-04 | Browser cache utilization | 90%+ cache hit rate |

### 3.2 Security
| ID | Requirement | Details |
|----|-------------|---------|
| NFR-SEC-01 | Data isolation | Firestore security rules per user |
| NFR-SEC-02 | API key protection | Server-side only, never client-exposed |
| NFR-SEC-03 | Admin access | Email-based role verification |
| NFR-SEC-04 | Environment secrets | `.env` gitignored, `.env.example` public |

### 3.3 Usability
| ID | Requirement | Details |
|----|-------------|---------|
| NFR-USE-01 | Theme support | Dark/Light/System with persistence |
| NFR-USE-02 | Glassmorphic UI | Frosted glass effects with backdrop-filter |
| NFR-USE-03 | Responsive design | Mobile-first, desktop optimized |
| NFR-USE-04 | Accessibility | WCAG 2.1 AA compliance |

### 3.4 Reliability
| ID | Requirement | Target |
|----|-------------|--------|
| NFR-REL-01 | Uptime | 99.9% |
| NFR-REL-02 | Data durability | 99.999999999% (Firestore) |
| NFR-REL-03 | Error handling | Graceful degradation, user-friendly messages |

---

## 4. Technical Architecture

### 4.1 Technology Stack
| Layer | Technology | Version |
|-------|------------|---------|
| Frontend | React + TypeScript | 18+ / 5+ |
| Build Tool | Vite | 5+ |
| Styling | Tailwind CSS | 3.4+ |
| Animation | Framer Motion | 11+ |
| Backend | Firebase Functions (Node.js) | 18 LTS |
| Database | Firebase Firestore | Latest |
| Auth | Firebase Authentication | Latest |
| Hosting | Vercel + Firebase Hosting | - |
| AI | Gemini API (Vercel deployed) | Custom endpoint |

### 4.2 Project Structure
```
academic-gpa-planner/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI (glassmorphic)
│   │   ├── pages/          # Route pages
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Grade calculation engine
│   │   ├── config/         # Firebase configuration
│   │   └── types/          # TypeScript interfaces
├── functions/              # Firebase Functions
│   ├── src/
│   │   ├── index.ts        # REST API endpoints
│   │   └── ai-proxy.ts     # Gemini API proxy
├── firebase.json           # Firebase config
├── firestore.rules         # Security rules
├── .env.example            # Public template
└── .env                    # Local (gitignored)
```

### 4.3 Environment Configuration
| Variable | Scope | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_FIREBASE_*` | Client | Firebase SDK config |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | Admin SDK credentials |
| `GEMINI_BASE_URL` | Server | `https://gemini-web2api-clone.vercel.app/v1` |
| `GEMINI_API_KEY` | Server | Literal value: "anything" |
| `ADMIN_EMAILS` | Server | Comma-separated admin emails |

---

## 5. User Interface Requirements

### 5.1 Pages/Routes
| Route | Purpose | Auth Required |
|-------|---------|---------------|
| `/login` | Authentication | No |
| `/dashboard` | CGPA overview, quick stats | Yes |
| `/cgpa` | Semester SGPA entries, CGPA tracking | Yes |
| `/sgpa` | Subject marks entry, real-time calculation | Yes |
| `/planning` | AI recommendations, grade prediction | Yes |
| `/settings` | Theme, profile, data management | Yes |
| `/subjects/editor` | Subject CRUD modal | Yes |

### 5.2 Design System
- **Color Scheme**: Dark (default) / Light mode
- **Glassmorphism**: `backdrop-filter: blur(20px)`, semi-transparent backgrounds
- **Typography**: Inter font family
- **Spacing**: 8px base unit
- **Border Radius**: 12px cards, 8px inputs
- **Shadows**: Layered depth with colored glows

---

## 6. Deployment & Operations

### 6.1 CI/CD Pipeline
| Stage | Trigger | Action |
|-------|---------|--------|
| Build | Push to main | `npm run build` (client + functions) |
| Test | Build success | TypeScript compile check |
| Deploy Client | Build success | Vercel auto-deploy |
| Deploy Functions | Build success | `firebase deploy --only functions` |

### 6.2 Environment Setup
- **Development**: Local `.env` with demo Firebase project
- **Staging**: Vercel preview deployments
- **Production**: Vercel production + Firebase production project

### 6.3 Monitoring
- Vercel Analytics (frontend)
- Firebase Console (backend metrics)
- Error tracking via console logs

---

## 7. Success Criteria

| Metric | Target |
|--------|--------|
| Multi-user registration | 100+ users in 3 months |
| Grade calculation accuracy | 100% match with desktop app |
| AI recommendation relevance | > 80% user satisfaction |
| Page load time | < 2s (p95) |
| Zero data loss incidents | 100% |

---

## 8. Out of Scope (Future Phases)
- Mobile native app (React Native)
- Collaborative study groups
- Grade trend analytics dashboard
- PDF report generation
- LMS integration (Canvas, Moodle)
- Multi-language support

---

## 9. Assumptions & Constraints

| Assumption | Risk if Wrong |
|------------|---------------|
| Firebase free tier sufficient | Cost overrun |
| Gemini API remains accessible | AI features unavailable |
| Vercel auto-deploy works | Manual deployment needed |
| Users have Google accounts | Auth fallback required |

---

## 10. Acceptance Criteria

The product is considered complete when:
- [ ] Multi-user authentication works (Google + email)
- [ ] Data isolated per user in Firestore
- [ ] All grade calculations match Python implementation exactly
- [ ] AI recommendations return contextual responses
- [ ] Dark/Light theme persists across sessions
- [ ] Glassmorphic UI renders correctly on all browsers
- [ ] Zero hardcoded secrets in repository
- [ ] Vercel auto-deploys on GitHub push
- [ ] Admin can view/manage all users
- [ ] Browser caching improves repeat visits

---

**Document Version**: 1.0  
**Last Updated**: 2024-11-27  
**Status**: Approved for Development