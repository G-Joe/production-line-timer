import React from "react";
import { useState, useEffect } from "react";
import { sessionManager } from "./utils/sessionManager";
import Login from "./components/Login";
import Timer from "./components/Time";
import Submission from "./components/Submission";
import "./App.css";

const PAGES = {
  LOGIN: "login",
  TIMER: "time",
  SUBMISSION: "submission",
};

function App() {
  const [currentPage, setCurrentPage] = useState(PAGES.LOGIN);
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    //check for active session
    checkExistingSession();
  }, []);

  const checkExistingSession = async () => {
    setLoading(true);
    try {
      const existingSession = await sessionManager.getLocalSession();

      if (existingSession) {
        const serverSession = await sessionManager.validateSession(
          existingSession.sessionId
        );

        if (serverSession && !serverSession.isCompleted) {
          setSessionData(serverSession);

          const localState = sessionManager.getLocalSessionState();
          if (localState && localState.currentPage) {
            setCurrentPage(localState.currentPage);
          } else {
            setCurrentPage(PAGES.TIMER);
          }
        } else {
          sessionManager.clearSession();
        }
      }
    } catch (error) {
      console.error("Error checking existing session:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSessionStart = (session) => {
    setSessionData(session);
    setCurrentPage(PAGES.TIMER);

    //save session to local storage
    sessionManager.saveSession(session);
    sessionManager.saveSessionState({ currentPage: PAGES.TIMER });
  };

  const handleNavigateToSubmission = () => {
    setCurrentPage(PAGES.SUBMISSION);
    sessionManager.saveSessionState({
      currentPage: PAGES.SUBMISSION,
      sessionData,
    });
  };

  const handleBackToTimer = () => {
    setCurrentPage(PAGES.TIMER);
    sessionManager.saveSessionState({ currentPage: PAGES.TIMER, sessionData });
  };

  const handleSessionComplete = () => {
    setCurrentPage(PAGES.LOGIN);
    setSessionData(null);
    sessionManager.clearSession();
  };

  const handleAutoSubmit = async () => {
    try {
      if (sessionData) {
        await sessionManager.completeSession(sessionData.sessionId, 0, true);
        handleSessionComplete(); //0 parts, auto-submitted
      }
    } catch (error) {
      console.error("Error during auto-submit:", error);
      handleSessionComplete();
    }
  };

  const updateSessionData = (updates) => {
    const updatedSession = { ...sessionData, ...updates };
    setSessionData(updatedSession);
    sessionManager.saveSession(updatedSession);
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="app-header">
        <h1>KPM Power Production Line Timer System</h1>
        {sessionData && (
          <div className="session-info">
            <span className="user-info">User: {sessionData.loginId}</span>
            <span className="build-info">Build: {sessionData.buildNumber}</span>
          </div>
        )}
      </header>

      <main className="app-main">
        {currentPage === PAGES.LOGIN && (
          <Login onSessionStart={handleSessionStart} />
        )}

        {currentPage === PAGES.TIMER && sessionData && (
          <Timer
            sessionData={sessionData}
            onNavigateToSubmission={handleNavigateToSubmission}
            onSessionUpdate={updateSessionData}
            onAutoSubmit={handleAutoSubmit}
          />
        )}

        {currentPage === PAGES.SUBMISSION && sessionData && (
          <Submission
            sessionData={sessionData}
            onBackToTimer={handleBackToTimer}
            onSessionComplete={handleSessionComplete}
          />
        )}
      </main>
      <footer className="app-footer">
        <p>&copy; 2024 KPM Power Inc. | Production Line Timer v1.0</p>
      </footer>
    </div>
  );
}

export default App;
