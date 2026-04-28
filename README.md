# Smart Resource Allocation Platform 🌐

A full-stack AI-powered platform for disaster-response volunteer coordination and NGO resource management.

## Tech Stack
- **Frontend**: React + Vite + MUI (dark glassmorphism theme)
- **Backend**: FastAPI + SQLite (SQLAlchemy) + Firebase Admin
- **Database**: SQLite (relational) + Firestore (real-time)
- **AI/ML**: Python scripts (matching engine, crisis NLP, OCR clustering, Prophet prediction)
- **Auth**: Firebase Authentication (email + Google)
- **Notifications**: Firebase Cloud Messaging (FCM)
- **Maps**: Google Maps API with Heatmap

---

## 📁 Project Structure
```
Solution2026/
├── frontend/     ← React + Vite + MUI
├── backend/      ← FastAPI + SQLite + Firebase Admin
└── ai/           ← Python AI/ML scripts
```

---

## 🚀 Setup & Running

### 1. Configure Environment Variables

**Frontend** — copy `.env.example` to `.env` in `frontend/`:
```env
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_MAPS_API_KEY=your_key
VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_VAPID_KEY=your_vapid_key
```

**Backend** — copy `.env.example` to `.env` in `backend/`:
```env
DATABASE_URL=sqlite:///./smart_resource.db
FIREBASE_SERVICE_ACCOUNT=firebase-service-account.json
NEWS_API_KEY=optional_news_api_key
GOOGLE_CLOUD_PROJECT=your_gcp_project_id 
```

Place your Firebase service account JSON at `backend/firebase-service-account.json`.

---

### 2. Start the Backend

```powershell
cd backend
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

API docs → http://localhost:8000/docs

---

### 3. Start the Frontend

```powershell
cd frontend
npm install
npm run dev
```

App → http://localhost:5173

---

### 4. AI Module (optional)

```powershell
cd ai
pip install -r requirements.txt
```

The AI scripts are called automatically by the backend when their endpoints are invoked.

---

## 🔑 Key Features

| Feature | Location |
|---------|----------|
| AI Crisis Map | `/map` |
| Micro-task Marketplace | `/tasks` |
| AI Volunteer Matching | NGO Dashboard → "AI Match" |
| Community Needs OCR | `/survey` |
| Predictive Analytics | `/analytics` |
| Volunteer Dashboard | `/volunteer` |
| NGO Dashboard | `/ngo` |
| Admin Panel | `/admin` |

---

## 👤 User Roles

| Role | Access |
|------|--------|
| volunteer | Dashboard, Marketplace, Crisis Map, Profile |
| ngo | NGO Dashboard, Survey Upload, Analytics, Map |
| admin | Admin Panel + All NGO features |

---

## 📊 Database

- **SQLite tables**: users, skills, user_skills, tasks, assignments, crisis_events, surveys, resource_history, predictions, notifications
- **Firestore collections**: volunteerLocations, taskUpdates, crisisEvents, notifications, microTaskQueue, users

---

## 🧠 AI Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /matching/suggest` | Rank volunteers for task (skill + location + rating) |
| `POST /crisis/detect` | NLP detection from news feeds |
| `POST /survey/analyze/{id}` | OCR + community needs clustering |
| `POST /analytics/predict/run` | Prophet 30-day resource forecast |
