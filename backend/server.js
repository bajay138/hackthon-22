const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./database");
const authRouter = require("./auth");
const { authenticateToken } = require("./auth");

const app = express();
const PORT = process.env.PORT || 5000;

// ======================================
// MIDDLEWARE
// ======================================

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRouter);

// ======================================
// SONG DATABASE
// ======================================

const songs = [
  {
    id: 1,
    title: "Midnight Dreams",
    artist: "Alex Morgan",
    album: "Night Collection",
    mood: "Chill",
    duration: "3:45",
    image: "https://picsum.photos/seed/pulse1/400/400",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "Ocean Eyes",
    artist: "Luna",
    album: "Blue Waves",
    mood: "Romantic",
    duration: "4:12",
    image: "https://picsum.photos/seed/pulse2/400/400",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "Neon Lights",
    artist: "The Waves",
    album: "Electric Nights",
    mood: "Energy",
    duration: "3:55",
    image: "https://picsum.photos/seed/pulse3/400/400",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  },
  {
    id: 4,
    title: "Lost in Space",
    artist: "Nova",
    album: "Galaxy",
    mood: "Focus",
    duration: "4:05",
    image: "https://picsum.photos/seed/pulse4/400/400",
    audio: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
  }
];

// ======================================
// HELPER FUNCTIONS
// ======================================

function findSong(songId) {
  return songs.find(song => song.id === Number(songId));
}

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function sendServerError(res, error, message) {
  console.error(message, error);

  return res.status(500).json({
    success: false,
    message
  });
}

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to PULSE API!",
    status: "Running"
  });
});

// ======================================
// HEALTH CHECK
// ======================================

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    app: "PULSE"
  });
});

// ======================================
// GET ALL SONGS
// ======================================

app.get("/api/songs", (req, res) => {
  res.json({
    success: true,
    total: songs.length,
    songs
  });
});

// ======================================
// GET SINGLE SONG
// ======================================

app.get("/api/songs/:id", (req, res) => {
  const song = findSong(req.params.id);

  if (!song) {
    return res.status(404).json({
      success: false,
      message: "Song not found."
    });
  }

  res.json({
    success: true,
    song
  });
});

// ======================================
// SEARCH SONGS
// ======================================

app.get("/api/search", (req, res) => {
  const query = String(req.query.q || "").toLowerCase();

  const results = songs.filter(song =>
    `${song.title} ${song.artist} ${song.album}`
      .toLowerCase()
      .includes(query)
  );

  res.json({
    success: true,
    total: results.length,
    songs: results
  });
});

// ======================================
// GET AVAILABLE MOODS
// ======================================

app.get("/api/moods", (req, res) => {
  res.json({
    success: true,
    moods: ["Chill", "Romantic", "Energy", "Focus"]
  });
});

// ======================================
// GET SONGS BY MOOD
// ======================================

app.get("/api/mood/:mood", (req, res) => {
  const requestedMood = req.params.mood.toLowerCase();

  const results = songs.filter(
    song => song.mood.toLowerCase() === requestedMood
  );

  res.json({
    success: true,
    mood: req.params.mood,
    total: results.length,
    songs: results
  });
});

// ======================================
// CLOUD LIBRARY
// All routes below require login.
// ======================================

// GET COMPLETE USER LIBRARY

app.get("/api/library", authenticateToken, (req, res) => {
  try {
    const userId = req.userId;

    // Liked songs
    const likedRows = db.prepare(`
      SELECT song_id
      FROM liked_songs
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(userId);

    const likedSongs = likedRows
      .map(row => findSong(row.song_id))
      .filter(Boolean);

    // User playlists
    const playlistRows = db.prepare(`
      SELECT id, name, created_at
      FROM playlists
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(userId);

    const getPlaylistSongs = db.prepare(`
      SELECT song_id
      FROM playlist_songs
      WHERE playlist_id = ?
      ORDER BY created_at ASC, id ASC
    `);

    const playlists = playlistRows.map(playlist => {
      const playlistSongRows = getPlaylistSongs.all(playlist.id);

      return {
        id: playlist.id,
        name: playlist.name,
        created_at: playlist.created_at,
        songs: playlistSongRows
          .map(row => findSong(row.song_id))
          .filter(Boolean)
      };
    });

    // Recently played
    const recentRows = db.prepare(`
      SELECT song_id, played_at
      FROM recent_plays
      WHERE user_id = ?
      ORDER BY played_at DESC, id DESC
      LIMIT 50
    `).all(userId);

    const recentlyPlayed = recentRows
      .map(row => {
        const song = findSong(row.song_id);

        return song
          ? { ...song, playedAt: row.played_at }
          : null;
      })
      .filter(Boolean);

    res.json({
      success: true,
      library: {
        likedSongs,
        playlists,
        recentlyPlayed
      }
    });

  } catch (error) {
    sendServerError(res, error, "Unable to load library.");
  }
});

// ======================================
// ADD LIKED SONG
// ======================================

app.post(
  "/api/library/likes/:songId",
  authenticateToken,
  (req, res) => {
    try {
      const songId = validId(req.params.songId);

      if (!songId || !findSong(songId)) {
        return res.status(404).json({
          success: false,
          message: "Song not found."
        });
      }

      db.prepare(`
        INSERT OR IGNORE INTO liked_songs (user_id, song_id)
        VALUES (?, ?)
      `).run(req.userId, songId);

      res.json({
        success: true,
        message: "Song added to liked songs."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to like song.");
    }
  }
);

// ======================================
// REMOVE LIKED SONG
// ======================================

app.delete(
  "/api/library/likes/:songId",
  authenticateToken,
  (req, res) => {
    try {
      const songId = validId(req.params.songId);

      if (!songId) {
        return res.status(400).json({
          success: false,
          message: "Invalid song ID."
        });
      }

      db.prepare(`
        DELETE FROM liked_songs
        WHERE user_id = ? AND song_id = ?
      `).run(req.userId, songId);

      res.json({
        success: true,
        message: "Song removed from liked songs."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to remove liked song.");
    }
  }
);

// ======================================
// CREATE PLAYLIST
// ======================================

app.post(
  "/api/library/playlists",
  authenticateToken,
  (req, res) => {
    try {
      const { name } = req.body;

      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Playlist name is required."
        });
      }

      const playlistName = name.trim();

      if (playlistName.length > 60) {
        return res.status(400).json({
          success: false,
          message: "Playlist name must be 60 characters or less."
        });
      }

      const result = db.prepare(`
        INSERT INTO playlists (user_id, name)
        VALUES (?, ?)
      `).run(req.userId, playlistName);

      res.status(201).json({
        success: true,
        message: "Playlist created successfully.",
        playlist: {
          id: result.lastInsertRowid,
          name: playlistName,
          songs: []
        }
      });

    } catch (error) {
      sendServerError(res, error, "Unable to create playlist.");
    }
  }
);

// ======================================
// DELETE PLAYLIST
// ======================================

app.delete(
  "/api/library/playlists/:playlistId",
  authenticateToken,
  (req, res) => {
    try {
      const playlistId = validId(req.params.playlistId);

      if (!playlistId) {
        return res.status(400).json({
          success: false,
          message: "Invalid playlist ID."
        });
      }

      const result = db.prepare(`
        DELETE FROM playlists
        WHERE id = ? AND user_id = ?
      `).run(playlistId, req.userId);

      if (result.changes === 0) {
        return res.status(404).json({
          success: false,
          message: "Playlist not found."
        });
      }

      res.json({
        success: true,
        message: "Playlist deleted successfully."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to delete playlist.");
    }
  }
);

// ======================================
// ADD SONG TO PLAYLIST
// ======================================

app.post(
  "/api/library/playlists/:playlistId/songs/:songId",
  authenticateToken,
  (req, res) => {
    try {
      const playlistId = validId(req.params.playlistId);
      const songId = validId(req.params.songId);

      if (!playlistId || !songId) {
        return res.status(400).json({
          success: false,
          message: "Invalid playlist or song ID."
        });
      }

      if (!findSong(songId)) {
        return res.status(404).json({
          success: false,
          message: "Song not found."
        });
      }

      const playlist = db.prepare(`
        SELECT id
        FROM playlists
        WHERE id = ? AND user_id = ?
      `).get(playlistId, req.userId);

      if (!playlist) {
        return res.status(404).json({
          success: false,
          message: "Playlist not found."
        });
      }

      db.prepare(`
        INSERT OR IGNORE INTO playlist_songs
        (playlist_id, song_id)
        VALUES (?, ?)
      `).run(playlistId, songId);

      res.json({
        success: true,
        message: "Song added to playlist."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to add song to playlist.");
    }
  }
);

// ======================================
// REMOVE SONG FROM PLAYLIST
// ======================================

app.delete(
  "/api/library/playlists/:playlistId/songs/:songId",
  authenticateToken,
  (req, res) => {
    try {
      const playlistId = validId(req.params.playlistId);
      const songId = validId(req.params.songId);

      if (!playlistId || !songId) {
        return res.status(400).json({
          success: false,
          message: "Invalid playlist or song ID."
        });
      }

      const result = db.prepare(`
        DELETE FROM playlist_songs
        WHERE playlist_id = ?
          AND song_id = ?
          AND playlist_id IN (
            SELECT id
            FROM playlists
            WHERE user_id = ?
          )
      `).run(playlistId, songId, req.userId);

      if (result.changes === 0) {
        return res.status(404).json({
          success: false,
          message: "Playlist song not found."
        });
      }

      res.json({
        success: true,
        message: "Song removed from playlist."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to remove playlist song.");
    }
  }
);

// ======================================
// RECORD RECENTLY PLAYED SONG
// ======================================

app.post(
  "/api/library/recent/:songId",
  authenticateToken,
  (req, res) => {
    try {
      const songId = validId(req.params.songId);

      if (!songId || !findSong(songId)) {
        return res.status(404).json({
          success: false,
          message: "Song not found."
        });
      }

      db.prepare(`
        INSERT INTO recent_plays (user_id, song_id)
        VALUES (?, ?)
      `).run(req.userId, songId);

      // Keep only the latest 100 plays per user.
      db.prepare(`
        DELETE FROM recent_plays
        WHERE user_id = ?
          AND id NOT IN (
            SELECT id
            FROM recent_plays
            WHERE user_id = ?
            ORDER BY played_at DESC, id DESC
            LIMIT 100
          )
      `).run(req.userId, req.userId);

      res.json({
        success: true,
        message: "Recently played song saved."
      });

    } catch (error) {
      sendServerError(res, error, "Unable to save listening history.");
    }
  }
);

// ======================================
// START SERVER
// ======================================

app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("       PULSE BACKEND STARTED");
  console.log("----------------------------------");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`API: http://localhost:${PORT}/api`);
  console.log("Authentication: Enabled");
  console.log("Cloud Library: Enabled");
  console.log("----------------------------------");
});