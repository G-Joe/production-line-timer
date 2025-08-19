# 🏭 Production Line Timer Tracking System

A full-stack web application for tracking production line work sessions with precise time management, defect tracking, and session persistence.

## 📋 Project Overview

This application simulates a production line time tracking system that allows workers to:

- Start timed work sessions based on build specifications
- Track defects encountered during work
- Pause and resume work with accurate time tracking
- Handle overtime scenarios with automated popups
- Submit final work completion data
- Maintain session state across browser refreshes and closures

## 🛠️ Tech Stack

- **Frontend**: React.js 18 with modern hooks
- **Backend**: Node.js with Express.js
- **Database**: SQLite (for easy setup and portability)
- **Session Storage**: localStorage + backend validation
- **Styling**: Custom CSS with responsive design

## ⚡ Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- Git

### Installation

1. **Clone the repository:**

```bash
git clone https://github.com/G-Joe/production-line-timer.git
cd production-line-timer
```

2. **Set up the backend:**

```bash
cd backend

# Install dependencies
npm install

# Start the backend server
npm run dev
```

The server will start on http://localhost:5001

3. **Set up the frontend (in a new terminal):**

```bash
cd frontend

# Install dependencies
npm install

# Start the React development server
npm start
```

The React app will start on http://localhost:3000

## 🚀 Alternative One-Command Setup

You can also provide a setup script. Create `setup.sh` in the root:

```bash
#!/bin/bash
echo "🏭 Setting up Production Line Timer..."

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ Setup complete!"
echo ""
echo "To start the application:"
echo "1. Backend: cd backend && npm run dev"
echo "2. Frontend: cd frontend && npm start (in a new terminal)"
```

Then users can run:

```bash
git clone https://github.com/G-Joe/production-line-timer.git
cd production-line-timer
chmod +x setup.sh
./setup.sh
```

## 📱 First Run Verification

After setup, verify everything works:

1. **Backend Health Check**: Visit http://localhost:5001/api/health
2. **Frontend**: Visit http://localhost:3000
3. **Test Login**: Use build number `B001`, `B002`, or `B003`

## 🚀 Usage Guide

### 1. Login & Build Selection

- Enter any Login ID (e.g., "John Doe")
- Enter a valid build number from the test data:
  - `B001` - 10 parts, 5 minutes each (50 minutes total)
  - `B002` - 15 parts, 4 minutes each (60 minutes total)
  - `B003` - 20 parts, 3 minutes each (60 minutes total)
  - `B004` - 30 parts, 35 minute each (70 minutes total)

### 2. Timer Page

- **Timer Display**: Shows countdown in HH:MM:SS format
- **Pause/Resume**: Click pause to stop timer, resume to continue
- **Defects**: Track defects encountered using +/- buttons or direct input
- **Next**: Navigate to submission page

### 3. Time Exceeded Scenarios

- When timer reaches 00:00:00, a modal popup appears
- 10-minute countdown for user response
- Options: "Yes, Continue" or "No, I'll Finish Soon"
- Auto-submit if no response within 10 minutes
- Popup repeats every 10 minutes after each response

### 4. Final Submission

- Review session summary
- Enter total parts completed
- Submit to complete the session

## 🔧 Key Features

### ✅ Session Persistence

- **Browser Refresh**: Session continues exactly where it left off
- **Browser Closure**: Session recovers on next visit
- **Time Accuracy**: Server-based time calculations prevent tampering
- **Pause Tracking**: Paused time doesn't count toward work time

### ✅ Real-time Timer Management

- Countdown timer with visual feedback
- Red color and negative display when overtime
- Accurate time calculation considering pauses
- Server-side validation of all time operations

### ✅ Automated Overtime Handling

- Modal popup at 00:00:00
- 10-minute response countdown
- Automatic session submission if no response
- Repeated popups every 10 minutes

### ✅ Comprehensive Data Tracking

- Session start/end times
- Total active work time
- Total paused time
- Defects encountered
- Parts completed
- Auto-submit vs manual submit tracking

## 📁 Project Structure

```
production-line-timer/
├── backend/
│   ├── package.json              # Backend dependencies and scripts
│   ├── server.js                 # Express server setup
│   ├── database.js               # SQLite database configuration
│   └── .gitignore               # Ignore node_modules, database.db
├── frontend/
│   ├── package.json              # Frontend dependencies and scripts
│   ├── public/
│   │   └── index.html           # Main HTML template
│   ├── src/
│   │   ├── App.js               # Main application component
│   │   ├── App.css              # Global styles
│   │   ├── index.js             # React DOM entry point
│   │   ├── components/
│   │   │   ├── Login.js         # Login and build selection page
│   │   │   ├── Time.js          # Main timer and work tracking page
│   │   │   ├── Submission.js    # Final submission page
│   │   │   └── TimeExceededModal.js # Overtime popup modal
│   │   └── utils/
│   │       └── sessionManager.js # Session management utilities
│   └── .gitignore               # Ignore node_modules, build
├── README.md
└── .gitignore                   # Root level gitignore
```

## 📦 Required Package.json Files

### Backend package.json

```json
{
  "name": "production-line-timer-backend",
  "version": "1.0.0",
  "description": "Backend for Production Line Timer",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "dependencies": {
    "express": "^4.18.0",
    "sqlite3": "^5.1.6",
    "cors": "^2.8.5",
    "body-parser": "^1.20.0"
  },
  "devDependencies": {
    "nodemon": "^2.0.20"
  }
}
```

### Frontend package.json

```json
{
  "name": "production-line-timer-frontend",
  "version": "1.0.0",
  "private": true,
  "proxy": "http://localhost:5001",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-scripts": "5.0.1"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "browserslist": {
    "production": [">0.2%", "not dead", "not op_mini all"],
    "development": [
      "last 1 chrome version",
      "last 1 firefox version",
      "last 1 safari version"
    ]
  }
}
```

## 🔧 Required .gitignore Files

### Root .gitignore

```
# Dependencies
node_modules/

# Production builds
build/
dist/

# Database
*.db

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# OS generated files
.DS_Store
Thumbs.db
```

### Backend .gitignore

```
node_modules/
database.db
.env
npm-debug.log*
```

### Frontend .gitignore

```
node_modules/
build/
.env
npm-debug.log*
```

## 🔍 API Endpoints

### Build Management

- `GET /api/builds/:buildNumber` - Get build information

### Session Management

- `POST /api/sessions/start` - Start new session
- `GET /api/sessions/:sessionId` - Get session data
- `PUT /api/sessions/:sessionId` - Update session
- `POST /api/sessions/:sessionId/pause` - Log pause event
- `POST /api/sessions/:sessionId/resume` - Log resume event
- `POST /api/sessions/:sessionId/complete` - Complete session
- `GET /api/sessions/:sessionId/time-remaining` - Get remaining time
- `GET /api/users/:loginId/active-session` - Get user's active session

### Utility

- `GET /api/health` - Health check endpoint

## 💾 Database Schema

### builds Table

```sql
CREATE TABLE builds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    buildNumber TEXT UNIQUE NOT NULL,
    numberOfParts INTEGER NOT NULL,
    timePerPart INTEGER NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### sessions Table

```sql
CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sessionId TEXT UNIQUE NOT NULL,
    loginId TEXT NOT NULL,
    buildNumber TEXT NOT NULL,
    numberOfParts INTEGER NOT NULL,
    timePerPart INTEGER NOT NULL,
    startTime DATETIME NOT NULL,
    totalPausedTime INTEGER DEFAULT 0,
    defects INTEGER DEFAULT 0,
    totalParts INTEGER DEFAULT NULL,
    isCompleted BOOLEAN DEFAULT 0,
    isAutoSubmitted BOOLEAN DEFAULT 0,
    sessionData TEXT DEFAULT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### pause_logs Table

```sql
CREATE TABLE pause_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sessionId TEXT NOT NULL,
    pauseTime DATETIME NOT NULL,
    resumeTime DATETIME DEFAULT NULL,
    duration INTEGER DEFAULT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 🧪 Testing Scenarios

### Basic Flow Testing

1. **Happy Path**: Complete a session within allocated time
2. **Pause/Resume**: Test multiple pause/resume cycles
3. **Page Refresh**: Refresh during active session
4. **Browser Closure**: Close browser and reopen

### Overtime Testing

1. **Time Exceeded**: Let timer reach 00:00:00
2. **Modal Response**: Test both "Yes" and "No" responses
3. **Auto Submit**: Wait 10 minutes without responding
4. **Repeated Popups**: Test multiple 10-minute cycles

### Edge Cases

1. **Invalid Build Numbers**: Test with non-existent builds
2. **Network Issues**: Test offline/online scenarios
3. **Multiple Sessions**: Test session management per user
4. **Data Validation**: Test invalid inputs

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the frontend directory:

```
REACT_APP_API_URL=http://localhost:5001/api
```

### Backend Configuration

The server runs on port 5001 by default. To change:

```javascript
const PORT = process.env.PORT || 5001;
```

## 📱 Responsive Design

The application is fully responsive and works on:

- Desktop computers (1200px+)
- Tablets (768px - 1199px)
- Mobile phones (320px - 767px)

## 🔒 Security Considerations

- **Input Validation**: All inputs are validated on both client and server
- **SQL Injection Prevention**: Parameterized queries used throughout
- **Session Security**: Session IDs are generated securely
- **CORS Protection**: Configured for development environment

## 🚀 Deployment

### Development

Both servers run locally as described in Quick Start.

### Production

1. **Build Frontend:**

```bash
cd frontend
npm run build
```

2. **Deploy Backend:** The server can serve static files in production mode
3. **Environment Setup:** Configure production database and environment variables

## 🔄 Development Workflow

```bash
# Pull latest changes
git pull origin main

# Install any new dependencies
cd backend && npm install
cd ../frontend && npm install

# Start development servers
npm run dev  # in backend/
npm start    # in frontend/
```

## 🐛 Troubleshooting

### Common Issues

**Backend won't start:**

- Check Node.js version (v14+)
- Verify all dependencies installed: `npm install`
- Check port 5001 is available

**Frontend won't connect:**

- Ensure backend is running on port 5001
- Check proxy configuration in package.json
- Verify CORS settings in backend

**Timer not accurate:**

- Check system time is correct
- Verify server time calculations
- Test network connectivity

**Session not persisting:**

- Check browser localStorage support
- Verify session validation API calls
- Check backend database connectivity

### Port Conflicts

If port 5001 is in use:

```bash
# Backend - change port in server.js
const port = process.env.PORT || 5002;

# Frontend - update proxy in package.json
"proxy": "http://localhost:5002"
```

### Permission Issues (macOS/Linux)

```bash
# If you get permission errors:
sudo npm install -g nodemon
# Or use npx instead:
npx nodemon server.js
```

### Windows Users

Use Git Bash or PowerShell, not Command Prompt for best compatibility.

### Development Tips

1. **Use browser dev tools** to monitor network requests
2. **Check console** for JavaScript errors
3. **Monitor backend logs** for server errors
4. **Test localStorage** manually in browser
5. **Verify database** using SQLite browser tools

## 🤝 Contributing

1. Follow the existing code style and structure
2. Test all timer functionality thoroughly
3. Ensure session persistence works correctly
4. Validate all API endpoints
5. Test responsive design on multiple devices

## 📄 License

This project is created for KPM Power Inc. as per the interview requirements.

---

**Contact:** georgejoenketa@gmail.com  
**Project:** Interview test - Production Line Timer Tracking System for KPM Power v1.0
