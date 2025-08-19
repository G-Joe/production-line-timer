import { useState, useEffect } from "react";

function TimeExceededModal({ onResponse, onTimeout }) {
  const [countdown, setCountdown] = useState(10 * 60);
  const [isActive, setIsActive] = useState(true);

  // useEffect(() => {
  //   if (!isActive) return;

  //   const interval = setInterval(() => {
  //     setCountdown((prevCountdown) => {
  //       if (prevCountdown <= 1) {
  //         setIsActive(false);
  //         onTimeout();
  //         return 0;
  //       }
  //       return prevCountdown - 1;
  //     });
  //   }, 1000);

  //   return () => clearInterval(interval);
  // }, [isActive, onTimeout]);
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleResponse = (continueWork) => {
    setIsActive(false);
    onResponse(continueWork);
  };

  // const formatCountdown = (seconds) => {
  //   const mins = Math.floor(seconds / 60);
  //   const secs = seconds % 60;
  //   return `${mins.toString().padStart(2, "0")}: ${secs
  //     .toString()
  //     .padStart(2, "0")}`;
  // };
  const formatCountdown = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  if (!isActive && countdown > 0) {
    return null; //Modal dismissed by user action
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content time-exceeded-modal">
        <div className="modal-header">
          <div className="warning-icon"> </div>
          <h2>Time Exceeded</h2>
        </div>

        <div className="modal-body">
          <div className="countdown-display">
            <div className="countdown-timer">{formatCountdown(countdown)}</div>
            <div className="countdown-label">Time remaining to respond</div>
          </div>
        </div>

        <div className="modal-message">
          <p>
            Do you wish to continue working? If you don't respond within the
            countdown time, your session will be automatically submitted.
          </p>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${((10 * 60 - countdown) / (10 * 60)) * 100}%`,
              backgroundColor:
                countdown < 60
                  ? "#ff444"
                  : countdown < 180
                  ? "#ff8800"
                  : "#4caf50",
            }}
          ></div>
        </div>
        <div className="modal-actions">
          <button
            className="btn btn-success btn-large"
            onClick={() => handleResponse(true)}
            disabled={!isActive}
          >
            Yes, Continue Working
          </button>
          <button
            className="btn btn-secondary btn-large"
            onClick={() => handleResponse(false)}
            disabled={!isActive}
          >
            No, I will finish soon
          </button>
        </div>
        <div className="modal-footer">
          <div className="auto-submit-warning">
            <small>
              <strong>Auto-submit in {formatCountdown(countdown)}</strong> If no
              response
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TimeExceededModal;
