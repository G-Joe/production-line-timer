const sqlite3 = require("sqlite3").verbose();
const path = require("path");

//Database file path
const dbPath = path.join(__dirname, "database.db");

//initialize the database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Error opening database:", err.message);
  } else {
    console.log("Connected to the database");
    initializeTables();
  }
});

function initializeTables() {
  db.run(
    `CREATE TABLE IF NOT EXISTS builds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        buildNumber TEXT UNIQUE NOT NULL,
        numberOfParts INTEGER NOT NULL,
        timePerPart INTEGER NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    (err) => {
      if (err) {
        console.error("Error creating builds table:", err.message);
      } else {
        console.log("Builds table is ready");
        seedBuilds();
      }
    }
  );

  //Create sessions table - FIXED: removed trailing comma
  db.run(
    `CREATE TABLE IF NOT EXISTS sessions (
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
    )`,
    (err) => {
      if (err) {
        console.error("Error creating sessions table:", err.message);
      } else {
        console.log("Sessions table is ready");
      }
    }
  );

  //create pause_logs table for detailed tracking
  db.run(
    `CREATE TABLE IF NOT EXISTS pause_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sessionId TEXT NOT NULL,
        pauseTime DATETIME NOT NULL,
        resumeTime DATETIME DEFAULT NULL,
        duration INTEGER DEFAULT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sessionId) REFERENCES sessions(sessionId)
    )`,
    (err) => {
      if (err) {
        console.error("Error creating pause_logs table:", err.message);
      } else {
        console.log("Pause logs table is ready");
      }
    }
  );
}

//Seed initial builds data
function seedBuilds() {
  const builds = [
    { buildNumber: "B001", numberOfParts: 10, timePerPart: 5 },
    { buildNumber: "B002", numberOfParts: 15, timePerPart: 4 },
    { buildNumber: "B003", numberOfParts: 20, timePerPart: 3 },
    { buildNumber: "B004", numberOfParts: 35, timePerPart: 2 },
  ];

  builds.forEach((build) => {
    db.run(
      `INSERT OR IGNORE INTO builds (buildNumber, numberOfParts, timePerPart) VALUES (?, ?, ?)`,
      [build.buildNumber, build.numberOfParts, build.timePerPart],
      function (err) {
        if (err) {
          console.error("Error seeding builds:", err.message);
        } else if (this.changes > 0) {
          console.log(`Build ${build.buildNumber} seeded successfully`);
        }
      }
    );
  });
}

// FIXED: Properly structured dbHelpers object
const dbHelpers = {
  getBuild: (buildNumber) => {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM builds WHERE buildNumber = ?`,
        [buildNumber],
        (err, row) => {
          if (err) {
            console.error("Error fetching build:", err.message);
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  },

  //Create new session
  createSession: (sessionData) => {
    return new Promise((resolve, reject) => {
      const {
        sessionId,
        loginId,
        buildNumber,
        numberOfParts,
        timePerPart,
        startTime,
      } = sessionData;
      db.run(
        `INSERT INTO sessions (sessionId, loginId, buildNumber, numberOfParts, timePerPart, startTime) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          loginId,
          buildNumber,
          numberOfParts,
          timePerPart,
          startTime,
        ],
        function (err) {
          if (err) {
            console.error("Error creating session:", err.message);
            reject(err);
          } else {
            resolve({ id: this.lastID, sessionId });
          }
        }
      );
    });
  },

  //Get session by sessionId
  getSession: (sessionId) => {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM sessions WHERE sessionId = ?`,
        [sessionId],
        (err, row) => {
          if (err) {
            console.error("Error fetching session:", err.message);
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  },

  //Update session
  updateSession: (sessionId, updates) => {
    return new Promise((resolve, reject) => {
      const fields = Object.keys(updates)
        .map((key) => `${key} = ?`)
        .join(", ");
      const values = Object.values(updates);
      values.push(sessionId);
      db.run(
        `UPDATE sessions SET ${fields}, updatedAt = CURRENT_TIMESTAMP WHERE sessionId = ?`,
        values,
        function (err) {
          if (err) {
            console.error("Error updating session:", err.message);
            reject(err);
          } else {
            resolve(this.changes);
          }
        }
      );
    });
  },

  //Complete session - FIXED: typo "seeions" -> "sessions"
  completeSession: (sessionId, totalParts, isAutoSubmitted = false) => {
    return new Promise((resolve, reject) => {
      db.run(
        `UPDATE sessions
              SET totalParts = ?, isCompleted = 1, isAutoSubmitted = ?, updatedAt = CURRENT_TIMESTAMP
              WHERE sessionId = ?`,
        [totalParts, isAutoSubmitted ? 1 : 0, sessionId],
        function (err) {
          if (err) {
            console.error("Error completing session:", err.message);
            reject(err);
          } else {
            resolve({ changes: this.changes });
          }
        }
      );
    });
  },

  //Log pause
  logPause: (sessionId, pauseTime) => {
    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO pause_logs (sessionId, pauseTime) VALUES (?, ?)`,
        [sessionId, pauseTime],
        function (err) {
          if (err) {
            console.error("Error logging pause:", err.message);
            reject(err);
          } else {
            resolve({ id: this.lastID });
          }
        }
      );
    });
  },

  // //Log resume - FIXED: removed trailing comma in SQL
  // logResume: (sessionId, resumeTime) => {
  //   return new Promise((resolve, reject) => {

  //     db.run(
  //       `UPDATE pause_logs SET resumeTime = ?, duration = strftime('%s', ?) - strftime('%s', pauseTime)
  //             WHERE sessionId = ? AND resumeTime IS NULL
  //             ORDER BY id DESC LIMIT 1`,
  //       [resumeTime, resumeTime, sessionId],
  //       function (err) {
  //         if (err) {
  //           console.error("Error logging resume:", err.message);
  //           reject(err);
  //         } else {
  //           resolve({ changes: this.changes });
  //         }
  //       }
  //     );
  //   });
  // },

  logResume: (sessionId, resumeTime) => {
    return new Promise((resolve, reject) => {
      // First, find the most recent pause record without a resume time
      const findQuery = `
        SELECT id FROM pause_logs 
        WHERE sessionId = ? 
        AND resumeTime IS NULL 
        ORDER BY pauseTime DESC 
        LIMIT 1
      `;

      db.get(findQuery, [sessionId], (err, row) => {
        if (err) {
          console.error("Error finding pause record:", err);
          reject(err);
          return;
        }

        if (!row) {
          console.warn(
            `No pause record found to resume for session ${sessionId}`
          );
          resolve(0);
          return;
        }

        // Now update that specific record
        const updateQuery = `
          UPDATE pause_logs 
          SET resumeTime = ? 
          WHERE id = ?
        `;

        db.run(updateQuery, [resumeTime, row.id], function (err) {
          if (err) {
            console.error("Error updating pause record:", err);
            reject(err);
          } else {
            resolve(this.changes);
          }
        });
      });
    });
  },

  //Get total paused time for a session
  getTotalPausedTime: (sessionId) => {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT COALESCE(SUM(duration), 0) as totalPausedTime 
              FROM pause_logs 
              WHERE sessionId = ? AND duration IS NOT NULL`,
        [sessionId],
        (err, row) => {
          if (err) {
            console.error("Error fetching total paused time:", err.message);
            reject(err);
          } else {
            resolve(row.totalPausedTime || 0);
          }
        }
      );
    });
  },

  //Get active session for user
  getActiveSession: (loginId) => {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM sessions 
              WHERE loginId = ? AND isCompleted = 0 
              ORDER BY createdAt DESC LIMIT 1`,
        [loginId],
        (err, row) => {
          if (err) {
            console.error("Error fetching active session:", err.message);
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  },

  //Get all sessions for reporting
  getAllSessions: () => {
    return new Promise((resolve, reject) => {
      db.all(`SELECT * FROM sessions ORDER BY createdAt DESC`, (err, rows) => {
        if (err) {
          console.error("Error fetching all sessions:", err.message);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  },
};

module.exports = { db, dbHelpers };

// Close the database connection gracefully on exit
process.on("SIGINT", () => {
  db.close((err) => {
    if (err) {
      console.error("Error closing database:", err.message);
    } else {
      console.log("Database connection closed");
    }
    process.exit(0);
  });
});
