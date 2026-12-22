import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import {
  Home,
  Search,
  Library,
  Heart,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  Plus,
  Music2,
  ListMusic,
  Trash2,
  Compass,
  Clock3,
  Headphones,
  Disc3,
  Sparkles,
  ChevronRight,
  LogOut,
  Loader2,
  X,
  Maximize2,
} from "lucide-react";

import Auth from "./Auth";

// TYPES

type AuthUser = {
  id: number;
  name: string;
  email: string;
};

type Song = {
  id: number;
  title: string;
  artist: string;
  album: string;
  mood: string;
  duration: string;
  image: string;
  audio: string;
};

type Playlist = {
  id: number;
  name: string;
  songs: Song[];
};

type View =
  | "home"
  | "search"
  | "discover"
  | "library"
  | "liked"
  | "recent"
  | "playlist";

// API URL

const API_URL =
  import.meta.env.VITE_API_URL || "https://clone-hackthon.onrender.com";

// INITIAL MUSIC

const initialSongs: Song[] = [
  {
    id: 1,
    title: "Midnight Dreams",
    artist: "Alex Morgan",
    album: "Night Collection",
    mood: "Chill",
    duration: "3:45",
    image: "https://picsum.photos/seed/pulse1/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "Ocean Eyes",
    artist: "Luna",
    album: "Blue Waves",
    mood: "Romantic",
    duration: "4:12",
    image: "https://picsum.photos/seed/pulse2/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "Neon Lights",
    artist: "The Waves",
    album: "Electric Nights",
    mood: "Energy",
    duration: "3:58",
    image: "https://picsum.photos/seed/pulse3/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  },
  {
    id: 4,
    title: "Lost in Space",
    artist: "Nova",
    album: "Galaxy",
    mood: "Focus",
    duration: "4:05",
    image: "https://picsum.photos/seed/pulse4/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  },
  {
    id: 5,
    title: "Golden Hour",
    artist: "Chris James",
    album: "Sunset",
    mood: "Chill",
    duration: "3:32",
    image: "https://picsum.photos/seed/pulse5/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
  },
  {
    id: 6,
    title: "Electric Heart",
    artist: "Mia Rose",
    album: "Electric Nights",
    mood: "Energy",
    duration: "3:49",
    image: "https://picsum.photos/seed/pulse6/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
  },
  {
    id: 7,
    title: "Slow Motion",
    artist: "Daniel",
    album: "Relax",
    mood: "Romantic",
    duration: "4:20",
    image: "https://picsum.photos/seed/pulse7/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
  },
  {
    id: 8,
    title: "After Dark",
    artist: "The Midnight",
    album: "Night Collection",
    mood: "Focus",
    duration: "4:10",
    image: "https://picsum.photos/seed/pulse8/400/400",
    audio:
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
  },
];

// CLOUD API HELPER

async function libraryRequest(
  path: string,
  token: string,
  options: RequestInit = {}
) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message ||
        data.error ||
        `Request failed: ${response.status}`
    );
  }

  return data;
}

// NORMALIZE SONG

function normalizeSong(song: Partial<Song>, index = 0): Song {
  const id = Number(song.id ?? index + 1);

  return {
    id,
    title: song.title ?? "Unknown Song",
    artist: song.artist ?? "Unknown Artist",
    album: song.album ?? "Unknown Album",
    mood: song.mood ?? "Chill",
    duration: song.duration ?? "0:00",
    image:
      song.image ??
      `https://picsum.photos/seed/pulse${id}/400/400`,
    audio:
      song.audio ??
      "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  };
}

// APP

function App() {
  // AUTHENTICATION

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // MUSIC

  const [songs, setSongs] = useState<Song[]>(initialSongs);

  // NAVIGATION

  const [activeView, setActiveView] = useState<View>("home");

  const [activePlaylistId, setActivePlaylistId] =
    useState<number | null>(null);

  // SEARCH AND MOOD

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState("All");

  // CLOUD LIBRARY

  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recentSongs, setRecentSongs] = useState<Song[]>([]);

  // MUSIC PLAYER

  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  // MODALS

  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  // AUDIO REF

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // VERIFY LOGIN

  useEffect(() => {
    const verifyLogin = async () => {
      const token = localStorage.getItem("pulse_token");

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.ok && data.success && data.user) {
          setAuthUser(data.user);
        } else {
          localStorage.removeItem("pulse_token");
        }
      } catch (error) {
        console.error("Login verification failed:", error);
        localStorage.removeItem("pulse_token");
      } finally {
        setAuthLoading(false);
      }
    };

    verifyLogin();
  }, []);

  // LOGIN

  const handleLogin = (token: string, user: AuthUser) => {
    localStorage.setItem("pulse_token", token);

    setAuthUser(user);
  };

  // LOGOUT

  const handleLogout = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setIsPlaying(false);
    setCurrentSong(null);
    setShowNowPlaying(false);

    setLikedSongs([]);
    setPlaylists([]);
    setRecentSongs([]);

    setActivePlaylistId(null);
    setActiveView("home");

    localStorage.removeItem("pulse_token");

    setAuthUser(null);
  };

  // LOAD SONGS FROM BACKEND

  useEffect(() => {
    if (!authUser) return;

    let cancelled = false;

    const loadSongs = async () => {
      try {
        const response = await fetch(`${API_URL}/api/songs`);

        if (!response.ok) return;

        const data = await response.json();

        const backendSongs = Array.isArray(data)
          ? data
          : data.songs;

        if (
          !Array.isArray(backendSongs) ||
          backendSongs.length === 0
        ) {
          return;
        }

        const formattedSongs: Song[] = backendSongs.map(
          (song: Partial<Song>, index: number) =>
            normalizeSong(song, index)
        );

        if (!cancelled) {
          setSongs(formattedSongs);
        }
      } catch (error) {
        console.log("Using local PULSE music library:", error);
      }
    };

    loadSongs();

    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // LOAD CLOUD LIBRARY FROM SQLITE

  useEffect(() => {
    if (!authUser) return;

    let cancelled = false;

    const loadCloudLibrary = async () => {
      const token = localStorage.getItem("pulse_token");

      if (!token) return;

      try {
        const data = await libraryRequest(
          "/api/library",
          token
        );

        if (cancelled) return;

        const library = data.library || {};

        const loadedLikes = Array.isArray(library.likedSongs)
          ? library.likedSongs.map(
              (song: Partial<Song>, index: number) =>
                normalizeSong(song, index)
            )
          : [];

        const loadedPlaylists: Playlist[] = Array.isArray(
          library.playlists
        )
          ? library.playlists.map((playlist: any) => ({
              id: Number(playlist.id),
              name: playlist.name,
              songs: Array.isArray(playlist.songs)
                ? playlist.songs.map(
                    (song: Partial<Song>, index: number) =>
                      normalizeSong(song, index)
                  )
                : [],
            }))
          : [];

        const loadedRecent = Array.isArray(
          library.recentlyPlayed
        )
          ? library.recentlyPlayed.map(
              (song: Partial<Song>, index: number) =>
                normalizeSong(song, index)
            )
          : [];

        setLikedSongs(loadedLikes);
        setPlaylists(loadedPlaylists);
        setRecentSongs(loadedRecent);

        console.log("PULSE cloud library loaded successfully!");
      } catch (error) {
        console.error("Cloud library loading failed:", error);
      }
    };

    loadCloudLibrary();

    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // LOAD AUDIO WHEN SONG CHANGES

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio || !currentSong) return;

    audio.pause();
    audio.src = currentSong.audio;
    audio.volume = volume;
    audio.load();

    setCurrentTime(0);
    setDuration(0);

    if (isPlaying) {
      audio.play().catch((error) => {
        console.error("Audio playback failed:", error);
        setIsPlaying(false);
      });
    }
  }, [currentSong]);

  // PLAY AND PAUSE AUDIO

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = volume;

    if (isPlaying && currentSong) {
      audio.play().catch((error) => {
        console.error("Audio playback failed:", error);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, volume, currentSong]);

  // CURRENT SONG INDEX

  const currentIndex = currentSong
    ? songs.findIndex((song) => song.id === currentSong.id)
    : -1;

  // PLAY SONG

  const playSong = (song: Song) => {
    if (currentSong?.id === song.id) {
      setIsPlaying((previous) => !previous);
      return;
    }

    setCurrentSong(song);
    setIsPlaying(true);

    setRecentSongs((previous) =>
      [
        song,
        ...previous.filter((item) => item.id !== song.id),
      ].slice(0, 30)
    );

    // SAVE RECENTLY PLAYED SONG IN SQLITE

    const token = localStorage.getItem("pulse_token");

    if (token) {
      libraryRequest(
        `/api/library/recent/${song.id}`,
        token,
        {
          method: "POST",
        }
      ).catch((error) => {
        console.error(
          "Could not save recently played song:",
          error
        );
      });
    }
  };

  // TOGGLE PLAYBACK

  const togglePlay = () => {
    if (!currentSong && songs.length > 0) {
      playSong(songs[0]);
      return;
    }

    setIsPlaying((previous) => !previous);
  };

  // NEXT SONG

  const playNext = () => {
    if (songs.length === 0) return;

    let nextIndex: number;

    if (shuffle && songs.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * songs.length);
      } while (nextIndex === currentIndex);
    } else {
      nextIndex =
        currentIndex < songs.length - 1
          ? currentIndex + 1
          : 0;
    }

    playSong(songs[nextIndex]);
  };

  // PREVIOUS SONG

  const playPrevious = () => {
    if (!audioRef.current) return;

    if (audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }

    const previousIndex =
      currentIndex > 0
        ? currentIndex - 1
        : songs.length - 1;

    if (songs[previousIndex]) {
      playSong(songs[previousIndex]);
    }
  };

  // LIKE / UNLIKE SONG

  const toggleLike = async (song: Song) => {
    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    const exists = likedSongs.some(
      (item) => item.id === song.id
    );

    try {
      if (exists) {
        await libraryRequest(
          `/api/library/likes/${song.id}`,
          token,
          {
            method: "DELETE",
          }
        );

        setLikedSongs((previous) =>
          previous.filter((item) => item.id !== song.id)
        );
      } else {
        await libraryRequest(
          `/api/library/likes/${song.id}`,
          token,
          {
            method: "POST",
          }
        );

        setLikedSongs((previous) => [...previous, song]);
      }
    } catch (error) {
      console.error("Like operation failed:", error);

      alert(
        "Unable to update liked songs. Please try again."
      );
    }
  };

  // CHECK IF SONG IS LIKED

  const isLiked = (song: Song) =>
    likedSongs.some((item) => item.id === song.id);

  // CREATE PLAYLIST

  const createPlaylist = async () => {
    const name = newPlaylistName.trim();

    if (!name) return;

    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    try {
      const data = await libraryRequest(
        "/api/library/playlists",
        token,
        {
          method: "POST",
          body: JSON.stringify({ name }),
        }
      );

      const created = data.playlist || data;

      if (!created.id) {
        throw new Error(
          "Playlist ID was not returned by the server."
        );
      }

      const playlist: Playlist = {
        id: Number(created.id),
        name: created.name || name,
        songs: [],
      };

      setPlaylists((previous) => [
        ...previous,
        playlist,
      ]);

      setNewPlaylistName("");
      setShowPlaylistModal(false);

      setActivePlaylistId(playlist.id);
      setActiveView("playlist");
    } catch (error) {
      console.error("Playlist creation failed:", error);

      alert(
        "Unable to create playlist. Please try again."
      );
    }
  };

  // DELETE PLAYLIST

  const deletePlaylist = async (id: number) => {
    if (!window.confirm("Delete this playlist?")) return;

    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    try {
      await libraryRequest(
        `/api/library/playlists/${id}`,
        token,
        {
          method: "DELETE",
        }
      );

      setPlaylists((previous) =>
        previous.filter((playlist) => playlist.id !== id)
      );

      if (activePlaylistId === id) {
        setActivePlaylistId(null);
        setActiveView("library");
      }
    } catch (error) {
      console.error("Playlist deletion failed:", error);

      alert("Unable to delete playlist.");
    }
  };

  // ADD SONG TO PLAYLIST

  const addSongToPlaylist = async (
    playlistId: number,
    song: Song
  ) => {
    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    const playlist = playlists.find(
      (item) => item.id === playlistId
    );

    if (!playlist) return;

    if (
      playlist.songs.some(
        (item) => item.id === song.id
      )
    ) {
      return;
    }

    try {
      await libraryRequest(
        `/api/library/playlists/${playlistId}/songs/${song.id}`,
        token,
        {
          method: "POST",
        }
      );

      setPlaylists((previous) =>
        previous.map((item) =>
          item.id === playlistId
            ? {
                ...item,
                songs: [...item.songs, song],
              }
            : item
        )
      );
    } catch (error) {
      console.error("Adding song failed:", error);

      alert("Unable to add song to playlist.");
    }
  };

  // REMOVE SONG FROM PLAYLIST

  const removeSongFromPlaylist = async (
    playlistId: number,
    songId: number
  ) => {
    const token = localStorage.getItem("pulse_token");

    if (!token) return;

    try {
      await libraryRequest(
        `/api/library/playlists/${playlistId}/songs/${songId}`,
        token,
        {
          method: "DELETE",
        }
      );

      setPlaylists((previous) =>
        previous.map((playlist) =>
          playlist.id === playlistId
            ? {
                ...playlist,
                songs: playlist.songs.filter(
                  (song) => song.id !== songId
                ),
              }
            : playlist
        )
      );
    } catch (error) {
      console.error("Removing song failed:", error);

      alert("Unable to remove song from playlist.");
    }
  };

  // SEARCH

  const filteredSongs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return songs.filter(
      (song) =>
        song.title.toLowerCase().includes(query) ||
        song.artist.toLowerCase().includes(query) ||
        song.album.toLowerCase().includes(query)
    );
  }, [songs, searchQuery]);

  // MOODS

  const moods = [
    "All",
    "Chill",
    "Romantic",
    "Energy",
    "Focus",
  ];

  const moodSongs = songs.filter(
    (song) =>
      selectedMood === "All" ||
      song.mood === selectedMood
  );

  // ACTIVE PLAYLIST

  const activePlaylist = playlists.find(
    (playlist) => playlist.id === activePlaylistId
  );

  // AUDIO PROGRESS

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  // SEEK

  const handleSeek = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const time = Number(event.target.value);

    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // FORMAT TIME

  const formatTime = (time: number) => {
    if (!Number.isFinite(time)) return "0:00";

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);

    return `${minutes}:${seconds
      .toString()
      .padStart(2, "0")}`;
  };

  // LOADING SCREEN

  if (authLoading) {
    return (
      <div className="auth-page">
        <Loader2 size={35} className="animate-spin" />
        <p>Loading PULSE...</p>
      </div>
    );
  }

  // LOGIN SCREEN

  if (!authUser) {
    return <Auth onLogin={handleLogin} />;
  }

  // SONG CARD

  const renderSongCard = (song: Song) => (
    <div className="song-card" key={song.id}>
      <div className="song-image-wrap">
        <img src={song.image} alt={song.title} />

        <button
          className="song-play-button"
          onClick={() => playSong(song)}
          aria-label={`Play ${song.title}`}
        >
          {currentSong?.id === song.id && isPlaying ? (
            <Pause size={20} />
          ) : (
            <Play size={20} fill="currentColor" />
          )}
        </button>
      </div>

      <div className="song-card-info">
        <div>
          <h3>{song.title}</h3>
          <p>{song.artist}</p>
        </div>

        <button
          className={`like-button ${
            isLiked(song) ? "liked" : ""
          }`}
          onClick={() => toggleLike(song)}
          aria-label="Like song"
        >
          <Heart
            size={19}
            fill={
              isLiked(song)
                ? "currentColor"
                : "none"
            }
          />
        </button>
      </div>

      <div className="song-card-actions">
        <span>{song.mood}</span>

        <select
          aria-label={`Add ${song.title} to playlist`}
          value=""
          onChange={(event) => {
            const id = Number(event.target.value);

            if (id) {
              addSongToPlaylist(id, song);
            }
          }}
        >
          <option value="">+ Playlist</option>

          {playlists.map((playlist) => (
            <option
              key={playlist.id}
              value={playlist.id}
            >
              {playlist.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  // MAIN UI

  return (
    <div className="pulse-app">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => {
          if (repeat && audioRef.current) {
            audioRef.current.currentTime = 0;

            audioRef.current.play().catch((error) => {
              console.error(
                "Audio playback failed:",
                error
              );

              setIsPlaying(false);
            });
          } else {
            playNext();
          }
        }}
      />

      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="auth-logo">
            <Music2 size={27} />
          </div>

          <h1>
            PULSE<span>.</span>
          </h1>
        </div>

        <nav className="sidebar-nav">
          <button
            className={
              activeView === "home" ? "active" : ""
            }
            onClick={() => setActiveView("home")}
          >
            <Home size={20} />
            Home
          </button>

          <button
            className={
              activeView === "search" ? "active" : ""
            }
            onClick={() => setActiveView("search")}
          >
            <Search size={20} />
            Search
          </button>

          <button
            className={
              activeView === "discover" ? "active" : ""
            }
            onClick={() => setActiveView("discover")}
          >
            <Compass size={20} />
            Discover
          </button>

          <button
            className={
              activeView === "library" ? "active" : ""
            }
            onClick={() => setActiveView("library")}
          >
            <Library size={20} />
            My Library
          </button>

          <button
            className={
              activeView === "liked" ? "active" : ""
            }
            onClick={() => setActiveView("liked")}
          >
            <Heart size={20} />
            Liked Songs
          </button>

          <button
            className={
              activeView === "recent" ? "active" : ""
            }
            onClick={() => setActiveView("recent")}
          >
            <Clock3 size={20} />
            Recently Played
          </button>
        </nav>

        {/* PLAYLISTS */}

        <div className="sidebar-playlists">
          <div className="sidebar-heading">
            <span>Your Playlists</span>

            <button
              onClick={() => setShowPlaylistModal(true)}
              aria-label="Create playlist"
            >
              <Plus size={19} />
            </button>
          </div>

          {playlists.map((playlist) => (
            <div
              className="sidebar-playlist-row"
              key={playlist.id}
            >
              <button
                className={
                  activeView === "playlist" &&
                  activePlaylistId === playlist.id
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setActivePlaylistId(playlist.id);
                  setActiveView("playlist");
                }}
              >
                <ListMusic size={17} />
                {playlist.name}
              </button>

              <button
                className="delete-playlist-button"
                onClick={() =>
                  deletePlaylist(playlist.id)
                }
                aria-label={`Delete ${playlist.name}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        {/* USER */}

        <div className="sidebar-user">
          <div className="user-avatar">
            {authUser.name.charAt(0).toUpperCase()}
          </div>

          <div className="user-details">
            <strong>{authUser.name}</strong>
            <span>Music Lover</span>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={19} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search songs, artists and albums..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setActiveView("search");
              }}
            />
          </div>

          <div className="topbar-profile">
            <div className="user-avatar">
              {authUser.name.charAt(0).toUpperCase()}
            </div>

            <span>{authUser.name}</span>
          </div>
        </header>

        {/* HOME */}

        {activeView === "home" && (
          <>
            <section className="hero">
              <div className="hero-content">
                <span className="hero-tag">
                  <Sparkles size={16} />
                  YOUR MUSIC. YOUR WORLD.
                </span>

                <h1>
                  Feel every beat.
                  <br />
                  Discover every moment.
                </h1>

                <p>
                  Your favourite sounds, all in one place.
                  Discover music that matches your mood.
                </p>

                <button
                  className="hero-button"
                  onClick={() => {
                    if (songs.length > 0) {
                      playSong(songs[0]);
                    }
                  }}
                >
                  <Play size={19} fill="currentColor" />
                  Start Listening
                </button>
              </div>
            </section>

            <section className="content-section">
              <div className="section-header">
                <div>
                  <h2>Trending Music</h2>
                  <p>Popular sounds picked for you</p>
                </div>

                <button
                  onClick={() => setActiveView("library")}
                >
                  View All <ChevronRight size={17} />
                </button>
              </div>

              <div className="song-grid">
                {songs.slice(0, 4).map(renderSongCard)}
              </div>
            </section>

            <section className="content-section">
              <div className="section-header">
                <div>
                  <h2>Explore by Mood</h2>
                  <p>
                    Find music that matches how you feel
                  </p>
                </div>

                <button
                  onClick={() => setActiveView("discover")}
                >
                  Explore <ChevronRight size={17} />
                </button>
              </div>

              <div className="mood-grid">
                {moods.slice(1).map((mood) => (
                  <button
                    key={mood}
                    className={`mood-card mood-${mood.toLowerCase()}`}
                    onClick={() => {
                      setSelectedMood(mood);
                      setActiveView("discover");
                    }}
                  >
                    <Headphones size={27} />
                    <span>{mood}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="content-section">
              <div className="section-header">
                <div>
                  <h2>Made for You</h2>
                  <p>Your personal music collection</p>
                </div>
              </div>

              <div className="featured-card">
                <div className="featured-card-icon">
                  <Disc3 size={43} />
                </div>

                <div>
                  <h3>Your Daily Mix</h3>
                  <p>
                    A collection of music selected from your
                    PULSE library.
                  </p>
                </div>

                <button
                  onClick={() => {
                    const song = songs[3] || songs[0];

                    if (song) playSong(song);
                  }}
                >
                  <Play size={20} fill="currentColor" />
                </button>
              </div>
            </section>
          </>
        )}

        {/* SEARCH */}

        {activeView === "search" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>Search Music</h2>
                <p>
                  Find your favourite songs and artists
                </p>
              </div>
            </div>

            <div className="large-search">
              <Search size={22} />

              <input
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                placeholder="What do you want to listen to?"
                autoFocus
              />
            </div>

            <div className="song-grid">
              {filteredSongs.map(renderSongCard)}
            </div>

            {filteredSongs.length === 0 && (
              <div className="empty-state">
                <Search size={40} />
                <h3>No songs found</h3>
                <p>
                  Try searching for another song or artist.
                </p>
              </div>
            )}
          </section>
        )}

        {/* DISCOVER */}

        {activeView === "discover" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>Discover Music</h2>
                <p>
                  Explore music based on your mood
                </p>
              </div>
            </div>

            <div className="mood-filter">
              {moods.map((mood) => (
                <button
                  key={mood}
                  className={
                    selectedMood === mood ? "selected" : ""
                  }
                  onClick={() => setSelectedMood(mood)}
                >
                  {mood}
                </button>
              ))}
            </div>

            <div className="song-grid">
              {moodSongs.map(renderSongCard)}
            </div>

            {moodSongs.length === 0 && (
              <div className="empty-state">
                <Music2 size={40} />
                <h3>No music in this mood</h3>
              </div>
            )}
          </section>
        )}

        {/* LIBRARY */}

        {activeView === "library" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>My Library</h2>
                <p>Your complete music collection</p>
              </div>

              <button
                onClick={() => setShowPlaylistModal(true)}
              >
                <Plus size={18} />
                Create Playlist
              </button>
            </div>

            <div className="song-grid">
              {songs.map(renderSongCard)}
            </div>
          </section>
        )}

        {/* LIKED SONGS */}

        {activeView === "liked" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>Liked Songs</h2>
                <p>
                  {likedSongs.length} songs in your favourites
                </p>
              </div>
            </div>

            <div className="song-grid">
              {likedSongs.map(renderSongCard)}
            </div>

            {likedSongs.length === 0 && (
              <div className="empty-state">
                <Heart size={42} />
                <h3>No liked songs yet</h3>
                <p>
                  Press the heart button on any song to save
                  it here.
                </p>
              </div>
            )}
          </section>
        )}

        {/* RECENTLY PLAYED */}

        {activeView === "recent" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>Recently Played</h2>
                <p>Your listening history</p>
              </div>
            </div>

            <div className="song-grid">
              {recentSongs.map(renderSongCard)}
            </div>

            {recentSongs.length === 0 && (
              <div className="empty-state">
                <Clock3 size={42} />
                <h3>No recently played songs</h3>
                <p>
                  Start listening to see your history here.
                </p>
              </div>
            )}
          </section>
        )}

        {/* PLAYLIST */}

        {activeView === "playlist" && (
          <section className="content-section page-section">
            <div className="section-header">
              <div>
                <h2>
                  {activePlaylist?.name || "Playlist"}
                </h2>

                <p>
                  {activePlaylist?.songs.length || 0} songs
                  in this playlist
                </p>
              </div>

              <button
                onClick={() => setShowPlaylistModal(true)}
              >
                <Plus size={18} />
                New Playlist
              </button>
            </div>

            <div className="song-grid">
              {activePlaylist?.songs.map((song) => (
                <div key={song.id}>
                  {renderSongCard(song)}

                  <button
                    className="remove-playlist-song"
                    onClick={() =>
                      removeSongFromPlaylist(
                        activePlaylist.id,
                        song.id
                      )
                    }
                  >
                    <X size={15} />
                    Remove from playlist
                  </button>
                </div>
              ))}
            </div>

            {activePlaylist &&
              activePlaylist.songs.length === 0 && (
                <div className="empty-state">
                  <ListMusic size={42} />
                  <h3>This playlist is empty</h3>
                  <p>
                    Choose a song and use its + Playlist
                    option to add it.
                  </p>
                </div>
              )}
          </section>
        )}
      </main>

      {/* MUSIC PLAYER */}

      <footer className="music-player">
        <div className="player-song">
          {currentSong ? (
            <>
              <button
                className="player-artwork-button"
                onClick={() => setShowNowPlaying(true)}
                title="Open Now Playing"
              >
                <img
                  src={currentSong.image}
                  alt={currentSong.title}
                />
              </button>

              <div>
                <strong>{currentSong.title}</strong>
                <span>{currentSong.artist}</span>
              </div>

              <button
                className={`like-button ${
                  isLiked(currentSong) ? "liked" : ""
                }`}
                onClick={() => toggleLike(currentSong)}
              >
                <Heart
                  size={19}
                  fill={
                    isLiked(currentSong)
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>

              <button
                className="now-playing-open"
                onClick={() => setShowNowPlaying(true)}
                title="Now Playing"
              >
                <Maximize2 size={17} />
              </button>
            </>
          ) : (
            <>
              <div className="player-placeholder">
                <Music2 size={25} />
              </div>

              <div>
                <strong>Choose a song</strong>
                <span>Nothing playing</span>
              </div>
            </>
          )}
        </div>

        <div className="player-center">
          <div className="player-controls">
            <button
              className={
                shuffle ? "control-active" : ""
              }
              onClick={() => setShuffle(!shuffle)}
              title="Shuffle"
            >
              <Shuffle size={18} />
            </button>

            <button
              onClick={playPrevious}
              title="Previous"
            >
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button
              className="main-play-button"
              onClick={togglePlay}
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause size={21} fill="currentColor" />
              ) : (
                <Play size={21} fill="currentColor" />
              )}
            </button>

            <button
              onClick={playNext}
              title="Next"
            >
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              className={
                repeat ? "control-active" : ""
              }
              onClick={() => setRepeat(!repeat)}
              title="Repeat"
            >
              <Repeat size={18} />
            </button>
          </div>

          <div className="player-progress">
            <span>{formatTime(currentTime)}</span>

            <input
              type="range"
              min="0"
              max={duration || 100}
              value={Math.min(
                currentTime,
                duration || 100
              )}
              onChange={handleSeek}
            />

            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="player-volume">
          <Volume2 size={19} />

          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(event) =>
              setVolume(Number(event.target.value))
            }
          />
        </div>
      </footer>

      {/* FULL SCREEN NOW PLAYING */}

      {showNowPlaying && currentSong && (
        <div className="now-playing-screen">
          <button
            className="now-playing-close"
            onClick={() => setShowNowPlaying(false)}
            aria-label="Close Now Playing"
          >
            <X size={25} />
          </button>

          <div className="now-playing-content">
            <div className="now-playing-label">
              <Music2 size={17} />
              NOW PLAYING
            </div>

            <div className="now-playing-artwork">
              <img
                src={currentSong.image}
                alt={currentSong.title}
              />
            </div>

            <div className="now-playing-info">
              <h1>{currentSong.title}</h1>
              <p>{currentSong.artist}</p>
              <span>{currentSong.album}</span>
            </div>

            <button
              className={`now-playing-like ${
                isLiked(currentSong) ? "liked" : ""
              }`}
              onClick={() => toggleLike(currentSong)}
              aria-label="Like current song"
            >
              <Heart
                size={25}
                fill={
                  isLiked(currentSong)
                    ? "currentColor"
                    : "none"
                }
              />
            </button>

            <div className="now-playing-progress">
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={Math.min(
                  currentTime,
                  duration || 100
                )}
                onChange={handleSeek}
              />

              <div>
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="now-playing-controls">
              <button
                className={
                  shuffle ? "control-active" : ""
                }
                onClick={() => setShuffle(!shuffle)}
                title="Shuffle"
              >
                <Shuffle size={22} />
              </button>

              <button
                onClick={playPrevious}
                title="Previous"
              >
                <SkipBack size={27} fill="currentColor" />
              </button>

              <button
                className="now-playing-play"
                onClick={togglePlay}
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause size={30} fill="currentColor" />
                ) : (
                  <Play size={30} fill="currentColor" />
                )}
              </button>

              <button
                onClick={playNext}
                title="Next"
              >
                <SkipForward
                  size={27}
                  fill="currentColor"
                />
              </button>

              <button
                className={
                  repeat ? "control-active" : ""
                }
                onClick={() => setRepeat(!repeat)}
                title="Repeat"
              >
                <Repeat size={22} />
              </button>
            </div>

            <div className="now-playing-volume">
              <Volume2 size={20} />

              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(event) =>
                  setVolume(Number(event.target.value))
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* CREATE PLAYLIST MODAL */}

      {showPlaylistModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowPlaylistModal(false)}
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowPlaylistModal(false)}
            >
              <X size={20} />
            </button>

            <div className="modal-icon">
              <ListMusic size={30} />
            </div>

            <h2>Create Playlist</h2>
            <p>Give your new playlist a name.</p>

            <input
              type="text"
              placeholder="My playlist"
              value={newPlaylistName}
              onChange={(event) =>
                setNewPlaylistName(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  createPlaylist();
                }
              }}
              autoFocus
            />

            <div className="modal-actions">
              <button
                className="modal-cancel"
                onClick={() =>
                  setShowPlaylistModal(false)
                }
              >
                Cancel
              </button>

              <button
                className="modal-create"
                onClick={createPlaylist}
                disabled={!newPlaylistName.trim()}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;