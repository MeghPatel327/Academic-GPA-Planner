# Academic GPA Planner - Web Application

A modern multi-user web application for calculating CGPA/SGPA with AI-powered grade recommendations.

## 🚀 Features

- **Multi-user authentication** with Firebase Auth (Google, Email/Password)
- **Real-time grade calculation** using TypeScript port of Python algorithm
- **AI recommendations** via Gemini API for study planning
- **Glassmorphic UI** with dark/light theme support
- **Auto-save** with Firestore persistence
- **Responsive design** for all devices

## 🏗️ Architecture

```
┌─────────────────┐
│   React Client  │ ◄─── User Interface (Vite + Tailwind CSS)
│  (client/)      │
├─────────────────┤
│   Firebase      │ ◄─── Auth, Firestore, Hosting
│   Functions     │ ◄─── API endpoints (Node.js)
└─────────────────┘
```

## 📁 Project Structure

```
web-app/
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Main application pages
│   │   ├── hooks/            # Custom React hooks
│   │   ├── utils/            # Grade calculation utilities
│   │   ├── config/           # Firebase configuration
│   │   └── types/            # TypeScript type definitions
│   ├── public/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
├── functions/                # Firebase Functions backend
│   ├── src/
│   │   ├── index.ts         # Main API endpoints
│   │   └── ai-proxy.ts      # Gemini AI integration
│   ├── package.json
│   └── tsconfig.json
├── firebase.json             # Firebase configuration
├── firestore.rules           # Firestore security rules
├── firestore.indexes.json    # Firestore indexes
├── .env.example              # Environment template
└── README.md
```

## 🛠️ Setup

### Prerequisites

- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)
- Google Cloud account
- Gemini API key

### 1. Clone and Install

```bash
cd Academic-GPA-Planner-web
npm install
cd client && npm install
cd ../functions && npm install
cd ..
```

### 2. Environment Configuration

```bash
cp .env.example .env
```

Edit `.env` with your values:

```bash
# Firebase Client Config
NEXT_PUBLIC_FIREBASE_API_KEY=your-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id

# Firebase Admin (server-side only)
FIREBASE_SERVICE_ACCOUNT_KEY=...

# Gemini AI
GEMINI_BASE_URL=https://gemini-web2api-clone.vercel.app/v1
GEMINI_API_KEY=your-gemini-key

# Admin Users
ADMIN_EMAILS=admin@example.com,you@example.com
```

### 3. Firebase Setup

```bash
firebase login
firebase init
```

Select:
- Firestore (production mode)
- Functions (TypeScript)
- Hosting (use existing project)

### 4. Deploy

```bash
# Deploy everything
npm run deploy

# Or deploy separately
npm run deploy:functions
npm run build
firebase deploy --only hosting
```

## 🎨 Environment Variables

| Variable | Location | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_FIREBASE_*` | Client & Server | Firebase SDK configuration |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server only | Admin SDK credentials |
| `GEMINI_BASE_URL` | Server | Gemini API endpoint (e.g., https://gemini-web2api-clone.vercel.app/v1) |
| `GEMINI_API_KEY` | Server | API key for Gemini (value is "anything" for hosted endpoint) |
| `ADMIN_EMAILS` | Server | Comma-separated admin emails for user management |

**⚠️ Never commit `.env` to version control!**

## 🧮 Grade Calculation

The TypeScript implementation matches the original Python algorithm:

```typescript
// Grade Scale (10-point system)
O  : 80-100 → 10 points
A+ : 70-79  → 9 points
A  : 60-69  → 8 points
B+ : 55-59  → 7 points
B  : 50-54  → 6 points
C  : 45-49  → 5 points
P  : 40-44  → 4 points
F  : 0-39   → 0 points
NA : Absent/Not Assessed

// End ≥ 35 Rule (Theory subjects)
Theory subjects fail if End exam < 35, regardless of total
```

## 📊 Data Model

### User Document
```json
{
  "profile": {
    "email": "user@example.com",
    "displayName": "John Doe",
    "createdAt": "2024-01-01T00:00:00Z"
  },
  "settings": {
    "appearanceMode": "dark",
    "uiScale": 1.0
  },
  "semesters": {
    "1": {
      "sgpa": 8.5,
      "subjects": [...]
    }
  }
}
```

## 🔐 Security

- Firestore rules restrict users to their own data
- Admin users have elevated access
- API keys stored server-side only
- All writes authenticated

## 🎯 Future Improvements

- [ ] Subject grade prediction AI
- [ ] SGPA optimization recommendations
- [ ] Grade trend analysis
- [ ] Export to PDF/CSV
- [ ] Mobile app (React Native)

## 📜 License

MIT License - Personal Academic Project

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

---

## Development Commands

```bash
# Development
npm run dev              # Start all services

# Build
npm run build            # Build functions and client

# Deploy
npm run deploy           # Deploy everything
npm run deploy:functions # Deploy only functions

# Lint
npm run lint
```