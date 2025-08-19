const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5001/api";

class SessionManager {
  constructor() {
    this.SESSION_KEY = "production_line_session";
    this.SESSION_STATE_KEY = "production_line_session_state";
  }

  //Local Storage methods
  saveSession(sessionData) {
    try {
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(sessionData));
    } catch (error) {
      console.error("Error saving session to localStorage:", error);
    }
  }

  getLocalSession() {
    try {
      const sessionData = localStorage.getItem(this.SESSION_KEY);
      return sessionData ? JSON.parse(sessionData) : null;
    } catch (error) {
      console.error("Error retrieving session from localStorage:", error);
      return null;
    }
  }

  saveSessionState(state) {
    try {
      localStorage.setItem(
        this.SESSION_STATE_KEY,
        JSON.stringify({
          ...state,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error("Error saving session state to localStorage:", error);
    }
  }

  getLocalSessionState() {
    try {
      const stateData = localStorage.getItem(this.SESSION_STATE_KEY);
      return stateData ? JSON.parse(stateData) : null;
    } catch (error) {
      console.error("Error retrieving session state from localStorage:", error);
      return null;
    }
  }

  clearSession() {
    try {
      localStorage.removeItem(this.SESSION_KEY);
      localStorage.removeItem(this.SESSION_STATE_KEY);
    } catch (error) {
      console.error("Error clearing session from localStorage:", error);
    }
  }

  //API methods
  async getBuildData(buildNumber) {
    const response = await fetch(`${API_BASE_URL}/builds/${buildNumber}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to fetch build data");
    }

    return response.json();
  }

  async startSession(loginId, buildNumber) {
    const response = await fetch(`${API_BASE_URL}/sessions/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ loginId, buildNumber }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to start session");
    }

    return response.json();
  }

  async getSession(sessionId) {
    const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to fetch session data");
    }

    return response.json();
  }

  async validateSession(sessionId) {
    try {
      return await this.getSession(sessionId);
    } catch (error) {
      console.error("Error validating session:", error);
      return null;
    }
  }

  async updateSession(sessionId, updates) {
    const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to update session");
    }

    return response.json();
  }

  async pauseSession(sessionId) {
    const response = await fetch(
      `${API_BASE_URL}/sessions/${sessionId}/pause`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to pause session");
    }
    return response.json();
  }

  async resumeSession(sessionId) {
    const response = await fetch(
      `${API_BASE_URL}/sessions/${sessionId}/resume`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to resume session");
    }

    return response.json();
  }

  async completeSession(sessionId, totalParts, isAutoSubmitted = false) {
    const response = await fetch(
      `${API_BASE_URL}/sessions/${sessionId}/complete`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ totalParts, isAutoSubmitted }),
      }
    );
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to complete session");
    }
    return response.json();
  }

  async getRemainingTime(sessionId) {
    const response = await fetch(
      `${API_BASE_URL}/sessions/${sessionId}/time-remaining`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to fetch remaining time");
    }

    return response.json();
  }

  async getActiveSession(loginId) {
    const response = await fetch(
      `${API_BASE_URL}/users/${loginId}/active-session`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to fetch active session");
    }

    return response.json();
  }

  //Utility methods
  formatTime(millisecons) {
    const isNegative = millisecons < 0;
    const absMs = Math.abs(millisecons);

    const hours = Math.floor(absMs / (1000 * 60 * 60));
    const minutes = Math.floor((absMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((absMs % (1000 * 60)) / 1000);

    const formattedTime = `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

    return isNegative ? `-${formattedTime}` : formattedTime;
  }

  calculateElapsedTime(startTime, totalPausedTime = 0) {
    const now = new Date();
    const start = new Date(startTime);
    const elapsed = now - start;
    const pausedMs = totalPausedTime * 1000; // Convert seconds to milliseconds

    return elapsed - pausedMs;
  }

  calculateRemainingTime(startTime, totalAllowedTime, totalPausedTime = 0) {
    const elapsedActiveTime = this.calculateElapsedTime(
      startTime,
      totalPausedTime
    );
    return totalAllowedTime - elapsedActiveTime;
  }

  isTimeExceeded(remainingTime) {
    return remainingTime <= 0;
  }

  //session recovery methods
  async recoverSession() {
    const localSession = this.getLocalSession();
    const localState = this.getLocalSessionState();

    if (!localSession) {
      return null;
    }

    try {
      const serverSession = await this.validateSession(localSession.sessionId);

      if (serverSession && !serverSession.isCompleted) {
        return {
          session: serverSession,
          state: localState,
        };
      } else {
        this.clearSession();
        return null;
      }
    } catch (error) {
      console.error("Error recovering session:", error);
      this.clearSession();
      return null;
    }
  }
}

export const sessionManager = new SessionManager();
