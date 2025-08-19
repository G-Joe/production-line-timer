import React from "react";
import { useState, useEffect, useRef } from "react";
import { sessionManager } from "../utils/sessionManager";
import TimeExceededModal from "./TimeExceededModal";

function Timer({
  sessionData,
  onNavigateToSubmission,
  onSessionUpdate,
  onAutoSubmit,
}) {
  const [remainingTime, setRemainingTime] = useState(0);
  const [isOvertime, setIsOvertime] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [defects, setDefects] = useState(sessionData.defects || []);
  const [showTimeExceededModal, setShowTimeExceededModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdateTime, setLastUpdateTime] = useState(Date.now());

  const timerIntervalRef = useState(null);
  const modalTimeoutRef = useRef(null);
  const hasShownFirstModal = useRef(false);

  //Calculate total allocate time in milliseconds
  const totalAllowedTime =
    sessionData.numberOfParts * sessionData.timePerPart * 60 * 1000;

  useEffect(() => {
    //initialize timer
    updateRemainingTime();
    startTimer();

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (modalTimeoutRef.current) {
        clearTimeout(modalTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      remainingTime <= 0 &&
      !isPaused &&
      !showTimeExceededModal &&
      !hasShownFirstModal.current
    ) {
      hasShownFirstModal.current = true;
      setShowTimeExceededModal(true);
      setIsOvertime(true);
    }
  }, [remainingTime, isPaused, showTimeExceededModal]);

  const startTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    timerIntervalRef.current = setInterval(() => {
      if (!isPaused) {
        updateRemainingTime();
      }
    }, 1000);
  };

  const updateRemainingTime = async () => {
    try {
      const timeData = await sessionManager.getRemainingTime(
        sessionData.sessionId
      );
      setRemainingTime(timeData.remainingTime);
      setIsOvertime(timeData.isOvetime);
      setLastUpdateTime(Date.now());

      if (timeData.totalPausedTime !== sessionData.totalPausedTime) {
        onSessionUpdate({ totalPausedTime: timeData.totalPausedTime });
      }
    } catch (error) {
      console.error("Error updating remaining time:", error);
      calculateClientSideTime();
    }
  };

  const calculateClientSideTime = () => {
    const now = Date.now();
    const startTime = new Date(sessionData.startTime).getTime();
    const elapsedTime = now - startTime;
    const pausedTime = (sessionData.totalPausedTime || 0) * 1000;
    const activeTime = elapsedTime - pausedTime;
    const remaining = totalAllowedTime - activeTime;

    setRemainingTime(remaining);
    setIsOvertime(remaining <= 0);
  };

  const handlePause = async () => {
    if (loading) return;

    setLoading(true);
    try {
      await sessionManager.pauseSession(sessionData.sessionId);
      setIsPaused(true);

      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    } catch (error) {
      console.error("Error pausing session:", error);
      setError("Failed to pause session");
    } finally {
      setLoading(false);
    }
  };

  const handleResume = async () => {
    if (loading) return;

    setLoading(true);
    try {
      const response = await sessionManager.resumeSession(
        sessionData.sessionId
      );
      setIsPaused(false);

      //Update session data with new paused time
      onSessionUpdate({ totalPausedTime: response.totalPausedTime });

      //Restart the timer
      startTimer();
    } catch (error) {
      console.error("Error resuming session:", error);
      setError("Failed to resume session");
    } finally {
      setLoading(false);
    }
  };

  const handleDefectsChange = async (newDefects) => {
    if (newDefects < 0) return;

    setDefects(newDefects);

    try {
      await sessionManager.updateSession(sessionData.sessionId, {
        defects: newDefects,
      });
      onSessionUpdate({ defects: newDefects });
    } catch (error) {
      console.error("Error updating defects:", error);
      setError("Failed to update defects");
    }
  };

  const handleModalResponse = (continueWork) => {
    setShowTimeExceededModal(false);

    //Schedule next modal in 10 minutes regardless of response

    modalTimeoutRef.current = setTimeout(() => {
      setShowTimeExceededModal(true);
    }, 10 * 60 * 1000); // 10 minutes
  };

  const handleModalTimeout = async () => {
    //auto-submit the session if no response after 10 minutes
    setShowTimeExceededModal(false);

    try {
      await onAutoSubmit();
    } catch (error) {
      console.error("Error in auto-submit:", error);
    }
  };

  const formatDisplayTime = (timeInMs) => {
    const isNegative = timeInMs < 0;
    const absTime = Math.abs(timeInMs);
    const hours = Math.floor(absTime / (1000 * 60 * 60));
    const minutes = Math.floor((absTime % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((absTime % (1000 * 60)) / 1000);

    const timeStr = `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

    return isNegative ? `-${timeStr}` : timeStr;
  };

  if (isPaused) {
    return (
      <div className="pause-overlay">
        <div className="pause-content">
          <div className="pause-icon">
            <i className="fas fa-pause"></i>
          </div>
          <h2>Work Paused</h2>
          <p>Time is paused. Click resume to continue.</p>

          <button
            className="btn btn-success btn-large"
            onClick={handleResume}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner">Resuming...</span>
              </>
            ) : (
              "Resume Work"
            )}
          </button>

          {error && <div className="error-message">{error}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="timer-container">
      <div className="timer-header">
        <div className="session-details">
          <div className="detail-item">
            <span className="label">User:</span>
            <span className="value">{sessionData.loginId}</span>
          </div>
          <div className="detail-item">
            <span className="label">Build:</span>
            <span className="value">{sessionData.buildNumber}</span>
          </div>
          <div className="detail-item">
            <span className="label">Parts:</span>
            <span className="value">{sessionData.numberOfParts}</span>
          </div>
          <div className="detail-item">
            <span className="label">Time per Part:</span>
            <span className="value">{sessionData.timePerPart} minutes</span>
          </div>
        </div>
      </div>

      <div className="timer-display">
        <div className={`time-circle ${isOvertime ? "overtime" : ""}`}>
          <div className="timer-time">{formatDisplayTime(remainingTime)}</div>
          <div className="timer-label">
            {isOvertime ? "Overtime" : "Remaining Time"}
          </div>
        </div>
      </div>

      <div className="timer-status">
        {isOvertime && (
          <div className="overtime-warning">
            Time exceeded! Please take action as soon as possible.
          </div>
        )}
      </div>

      <div className="timer-controls">
        <div className="control-group">
          <button
            className="btn btn-warning"
            onClick={handlePause}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner">Pausing...</span>
              </>
            ) : (
              "Pause"
            )}
          </button>
        </div>
        <div className="control-group">
          <label htmlFor="defects">Defects Encountered</label>
          <div className="defects-input">
            <button
              type="button"
              className="btn btn-small"
              onClick={() => handleDefectsChange(defects - 1)}
              disabled={defects <= 0}
            >
              -
            </button>
            <input
              id="defects"
              type="number"
              value={defects}
              onChange={(e) =>
                handleDefectsChange(parseInt(e.target.value) || 0)
              }
              min="0"
              className="defects-counter"
            />
            <button
              type="button"
              className="btn btn-small"
              onClick={() => handleDefectsChange(defects + 1)}
            >
              +
            </button>
          </div>
        </div>

        <div className="control-group">
          <button
            className="btn btn-primary btn-large"
            onClick={onNavigateToSubmission}
          >
            Next
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="session-stats">
        <div className="stat-item">
          <span className="stat-label">Total Allocated:</span>
          <span className="stat-value">
            {formatDisplayTime(totalAllowedTime)}
          </span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Paused Time:</span>
          <span className="stat-value">
            {Math.floor((sessionData.totalPausedTime || 0) / 60)}m{" "}
            {(sessionData.totalPausedTime || 0) % 60}s
          </span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Defects:</span>
          <span className="stat-value">{defects}</span>
        </div>
      </div>

      {showTimeExceededModal && (
        <TimeExceededModal
          onResponse={handleModalResponse}
          onTimeout={handleModalTimeout}
        />
      )}
    </div>
  );
}

export default Timer;
