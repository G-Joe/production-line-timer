const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const { dbHelpers } = require("./database");

const app = express();
const port = process.env.PORT || 5001;

// CORS configuration - single, comprehensive setup
const corsOptions = {
  origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};

//Middleware - Add manual CORS headers as fallback
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//Helper function to generate session ID
function generateSessionId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 15);
}

//Routes

//Get build data
app.get("/api/builds/:buildNumber", async (req, res) => {
  console.log(`Received request for build: ${req.params.buildNumber}`);
  try {
    const { buildNumber } = req.params;
    console.log(`Fetching build from database: ${buildNumber}`);
    const build = await dbHelpers.getBuild(buildNumber);
    console.log(`Build result:`, build);

    if (!build) {
      console.log(`Build ${buildNumber} not found`);
      return res.status(404).json({ error: "Build not found" });
    }
    res.json(build);
  } catch (error) {
    console.error("Error fetching build:", error.message);
    console.error("Full error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Start a new session
app.post("/api/sessions/start", async (req, res) => {
  try {
    const { loginId, buildNumber } = req.body;
    if (!loginId || !buildNumber) {
      return res
        .status(400)
        .json({ error: "Login ID and Build Number are required" });
    }

    //Check if user has an active session
    const activeSession = await dbHelpers.getActiveSession(loginId);
    if (activeSession) {
      return res.json({
        success: true,
        sessionId: activeSession.sessionId,
        message: "Resuming existing session",
        session: activeSession,
      });
    }

    //Get build details
    const build = await dbHelpers.getBuild(buildNumber);
    if (!build) {
      return res.status(404).json({ error: "Build not found" });
    }
    //Create new session
    const sessionId = generateSessionId();
    const startTime = new Date().toISOString();

    const sessionData = {
      sessionId,
      loginId,
      buildNumber,
      numberOfParts: build.numberOfParts,
      timePerPart: build.timePerPart,
      startTime,
    };

    await dbHelpers.createSession(sessionData);

    res.json({
      success: true,
      sessionId,
      message: "New session started successfully",
      session: sessionData,
    });
  } catch (error) {
    console.error("Error starting session:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Get session data
app.get("/api/sessions/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await dbHelpers.getSession(sessionId);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    //Get total paused time
    const totalPausedTime = await dbHelpers.getTotalPausedTime(sessionId);

    res.json({
      ...session,
      totalPausedTime,
    });
  } catch (error) {
    console.error("Error fetching session:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//update session (for defects, pause, resume)
app.put("/api/sessions/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const updates = req.body;

    const result = await dbHelpers.updateSession(sessionId, updates);

    // Check if session was found and updated
    if (result === 0) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json({ success: true, message: "Session updated successfully" });
  } catch (error) {
    console.error("Error updating session:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Log pause
app.post("/api/sessions/:sessionId/pause", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const pauseTime = new Date().toISOString();

    await dbHelpers.logPause(sessionId, pauseTime);

    res.json({ success: true, pauseTime });
  } catch (error) {
    console.error("Error logging pause:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Log resume
app.post("/api/sessions/:sessionId/resume", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const resumeTime = new Date().toISOString();

    await dbHelpers.logResume(sessionId, resumeTime);

    //Get updated total paused time
    const totalPausedTime = await dbHelpers.getTotalPausedTime(sessionId);

    //update session with new paused time
    await dbHelpers.updateSession(sessionId, { totalPausedTime });

    res.json({ success: true, resumeTime, totalPausedTime });
  } catch (error) {
    console.error("Error logging resume:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Complete session
app.post("/api/sessions/:sessionId/complete", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { totalParts, isAutoSubmitted = false } = req.body;

    //Validate totalParts
    if (totalParts === undefined || totalParts === null) {
      return res.status(400).json({ error: "Total parts are required" });
    }

    //Complete the session
    await dbHelpers.completeSession(sessionId, totalParts, isAutoSubmitted);

    res.json({
      success: true,
      message: isAutoSubmitted
        ? "Session auto-submitted"
        : "Session completed successfully",
    });
  } catch (error) {
    console.error("Error completing session:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Get active session for user (for session recovery)
app.get("/api/sessions/active/:loginId/active-session", async (req, res) => {
  try {
    const { loginId } = req.params;
    const session = await dbHelpers.getActiveSession(loginId);

    if (!session) {
      return res.json({ session: null });
    }

    //Get total paused time
    const totalPausedTime = await dbHelpers.getTotalPausedTime(
      session.sessionId
    );

    res.json({
      session: {
        ...session,
        totalPausedTime,
      },
    });
  } catch (error) {
    console.error("Error fetching active session:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Calculate remaining time for a session
app.get("/api/sessions/:sessionId/time-remaining", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await dbHelpers.getSession(sessionId);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const totalPausedTime = await dbHelpers.getTotalPausedTime(sessionId);
    const currentTime = new Date();
    const startTime = new Date(session.startTime);
    const totalAllottedTime =
      session.numberOfParts * session.timePerPart * 60 * 1000; // in ms

    const elapsedTime = currentTime - startTime;
    const activeTime = elapsedTime - totalPausedTime * 1000; // in ms
    const remainingTime = totalAllottedTime - activeTime;

    res.json({
      remainingTime: Math.max(remainingTime, 0), // Ensure non-negative
      isOvertime: remainingTime < 0,
      overtimeAmount: remainingTime < 0 ? Math.abs(remainingTime) : 0,
      totalPausedTime,
      activeTime,
    });
  } catch (error) {
    console.error("Error calculating remaining time:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

//Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

//Serve static files
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/build")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/build/index.html"));
  });
}

//Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

//404 Not Found handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
  console.log(`Health check at: http://localhost:${port}/api/health`);
  console.log(`API base URL: http://localhost:${port}/api/`);
});
