// DÁN ANON PUBLIC KEY TỪ SUPABASE VÀO DÒNG DƯỚI
const SUPABASE_URL = "https://stxexofvniiefcrxdwua.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_iYkFqIKK0Stdk7XMwUoFOA_b0V2TCSJ";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const DEFAULT_COVER = "B.jpg";
const BASE_PATH = "/ban-music/";
const ARTIST_ROUTE_SLUG = "binh-anx";
const USERNAME_STORAGE_KEY = "ban_music_username";
const PLAYER_STATE_KEY = "ban_music_player_state_v1";
const LIKED_SONGS_PREFIX = "ban_music_liked_songs_";
const ARTIST_PROFILE_KEY = "ban_music_artist_profile_v1";
const OFFICIAL_CREATOR_USERNAME = "bình anx";

// Chế độ lặp lại: 0 = tắt, 1 = lặp toàn bộ hàng chờ, 2 = lặp 1 bài
const REPEAT_OFF = 0;
const REPEAT_ALL = 1;
const REPEAT_ONE = 2;

let allSongs = [];
let activeQueue = [];
let activePlaylistId = null;
let currentSongIndex = 0;
let currentSelectedSong = null;
let playlists = [];
let allComments = [];
let searchQuery = "";
let onlyLiked = false;
let isShuffle = false;
let repeatMode = REPEAT_OFF;
let editingPlaylistId = null;
let openMenuSongId = null;
let isArtistRouteActive = false;
let currentUsername = localStorage.getItem(USERNAME_STORAGE_KEY) || "";
let likedSongIds = new Set();
let lastSavedSecond = -1;

let artistProfile = {
  name: "Bình Anx",
  bio: "Tài khoản chính thức trên BAn Music. Nơi chia sẻ các bản nhạc, bản thu mới và cập nhật từ Bình Anx.",
  avatarUrl: DEFAULT_COVER
};

// Phần tử username & lời chào
const usernameModal = document.getElementById("usernameModal");
const usernameInput = document.getElementById("usernameInput");
const usernameOkBtn = document.getElementById("usernameOkBtn");
const usernameError = document.getElementById("usernameError");
const welcomeBanner = document.getElementById("welcomeBanner");
const changeUsernameBtn = document.getElementById("changeUsernameBtn");
const likedFilterBtn = document.getElementById("likedFilterBtn");

// Điều hướng trang chính & trang tác giả /binh-anx
const brandHomeBtn = document.getElementById("brandHomeBtn");
const openArtistPageBtn = document.getElementById("openArtistPageBtn");
const backFromArtistBtn = document.getElementById("backFromArtistBtn");
const homeMainViewEl = document.getElementById("homeMainView");
const artistPageViewEl = document.getElementById("artistPageView");
const artistPageAvatarEl = document.getElementById("artistPageAvatar");
const artistPageNameEl = document.getElementById("artistPageName");
const artistPageBadgeSlotEl = document.getElementById("artistPageBadgeSlot");
const artistPageBioEl = document.getElementById("artistPageBio");
const artistSongCountEl = document.getElementById("artistSongCount");
const artistCommentCountEl = document.getElementById("artistCommentCount");
const playAllArtistBtn = document.getElementById("playAllArtistBtn");
const artistSongListEl = document.getElementById("artistSongList");

// Phần tử giao diện trình phát & mục hiển thị
const releasesHeadingEl = document.getElementById("releasesHeading");
const activeFilterNoteEl = document.getElementById("activeFilterNote");
const songSearchInput = document.getElementById("songSearchInput");
const featuredReleaseEl = document.getElementById("featuredRelease");
const songListEl = document.getElementById("songList");
const showAllReleasesBtn = document.getElementById("showAllReleasesBtn");
const playlistGridEl = document.getElementById("playlistGrid");
const audioPlayer = document.getElementById("audioPlayer");
const shuffleBtn = document.getElementById("shuffleBtn");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const repeatBtn = document.getElementById("repeatBtn");
const playerLikeBtn = document.getElementById("playerLikeBtn");
const playerShareBtn = document.getElementById("playerShareBtn");
const toastEl = document.getElementById("toast");
let toastTimer = null;
const progressBar = document.getElementById("progressBar");
const volumeBar = document.getElementById("volumeBar");
const currentTimeEl = document.getElementById("currentTime");
const durationEl = document.getElementById("duration");
const currentCoverEl = document.getElementById("currentCover");
const currentTitleEl = document.getElementById("currentTitle");
const currentArtistEl = document.getElementById("currentArtist");

// Phần tử bình luận bài hát
const commentHeadingEl = document.getElementById("commentHeading");
const commentFormBox = document.getElementById("commentFormBox");
const commentInput = document.getElementById("commentInput");
const sendCommentBtn = document.getElementById("sendCommentBtn");
const commentStatus = document.getElementById("commentStatus");
const commentListEl = document.getElementById("commentList");

// Phần tử Admin: đăng nhạc, hồ sơ tác giả, quản lý bài, tạo/sửa/quản lý danh sách, quản lý bình luận
const adminPanel = document.getElementById("adminPanel");
const closeAdminBtn = document.getElementById("closeAdminBtn");
const songTitleInput = document.getElementById("songTitle");
const songArtistInput = document.getElementById("songArtist");
const audioFileInput = document.getElementById("audioFile");
const coverFileInput = document.getElementById("coverFile");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");

const artistProfileNameInput = document.getElementById("artistProfileName");
const artistProfileBioInput = document.getElementById("artistProfileBio");
const artistAvatarFileInput = document.getElementById("artistAvatarFile");
const saveArtistProfileBtn = document.getElementById("saveArtistProfileBtn");
const artistProfileStatus = document.getElementById("artistProfileStatus");

const manageSongListEl = document.getElementById("manageSongList");

const playlistFormTitleEl = document.getElementById("playlistFormTitle");
const playlistNameInput = document.getElementById("playlistName");
const playlistCoverFileInput = document.getElementById("playlistCoverFile");
const playlistSongPickerEl = document.getElementById("playlistSongPicker");
const createPlaylistBtn = document.getElementById("createPlaylistBtn");
const cancelEditPlaylistBtn = document.getElementById("cancelEditPlaylistBtn");
const playlistStatus = document.getElementById("playlistStatus");
const managePlaylistListEl = document.getElementById("managePlaylistList");
const adminCommentListEl = document.getElementById("adminCommentList");

// --- Tiện ích chung ---
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isOfficialBanUsername(username) {
  return String(username ?? "").trim().toLowerCase() === OFFICIAL_CREATOR_USERNAME;
}

function getTiltedWhiteCheckBadgeHtml(sizeClass = "") {
  const extraClass = sizeClass ? ` ${sizeClass}` : "";
  return `
    <span class="verified-app-badge${extraClass}" title="Tài khoản chính chủ BAn Music" aria-label="Đã xác minh">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3.5" fill="#ffffff" />
        <path
          d="M7.5 12.3L10.4 15.2L16.7 8.9"
          fill="none"
          stroke="#09090b"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
  `;
}

function sanitizeFileName(filename) {
  const dotIndex = filename.lastIndexOf(".");
  const baseName = dotIndex !== -1 ? filename.slice(0, dotIndex) : filename;
  const ext = dotIndex !== -1 ? filename.slice(dotIndex).toLowerCase() : "";

  const cleanBase = baseName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "file";

  return `${cleanBase}${ext}`;
}

function formatCommentTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit"
  });
}

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function getSongCommentCount(songId) {
  return allComments.filter((c) => Number(c.song_id) === Number(songId)).length;
}

function extractStoragePath(publicUrl) {
  if (!publicUrl) return null;
  const marker = "/object/public/music/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
}

// --- Routing GitHub Pages: /ban-music/ và /ban-music/binh-anx ---
function resolveRouteFromLocation() {
  const params = new URLSearchParams(window.location.search);
  const redirectedPath = params.get("p");

  if (redirectedPath) {
    const cleanRedirect = redirectedPath.replace(/^\/+/, "").split("?")[0].replace(/\/+$/, "");
    const targetRoute = cleanRedirect === ARTIST_ROUTE_SLUG ? `${BASE_PATH}${ARTIST_ROUTE_SLUG}` : BASE_PATH;
    window.history.replaceState({}, "", targetRoute);
    return cleanRedirect === ARTIST_ROUTE_SLUG;
  }

  const pathname = window.location.pathname;
  const relPath = pathname.startsWith(BASE_PATH)
    ? pathname.slice(BASE_PATH.length).replace(/^\/+|\/+$/g, "")
    : pathname.replace(/^\/+|\/+$/g, "");

  return relPath === ARTIST_ROUTE_SLUG;
}

function navigateToArtistPage(push = true) {
  openMenuSongId = null;
  isArtistRouteActive = true;
  if (push) {
    const targetUrl = `${BASE_PATH}${ARTIST_ROUTE_SLUG}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({ view: "artist" }, "", targetUrl);
    }
  }
  syncViewVisibility();
  renderArtistPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigateToHomePage(push = true) {
  openMenuSongId = null;
  isArtistRouteActive = false;
  if (push) {
    if (window.location.pathname !== BASE_PATH) {
      window.history.pushState({ view: "home" }, "", BASE_PATH);
    }
  }
  syncViewVisibility();
  renderReleases();
  renderPlaylists();
}

function syncViewVisibility() {
  if (isArtistRouteActive) {
    homeMainViewEl.classList.add("hidden");
    artistPageViewEl.classList.remove("hidden");
    openArtistPageBtn.classList.add("active");
    document.title = `${artistProfile.name || "Bình Anx"} — BAn Music`;
  } else {
    artistPageViewEl.classList.add("hidden");
    homeMainViewEl.classList.remove("hidden");
    openArtistPageBtn.classList.remove("active");
    document.title = "BAn Music";
  }
}

window.addEventListener("popstate", () => {
  isArtistRouteActive = resolveRouteFromLocation();
  syncViewVisibility();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
});

brandHomeBtn.addEventListener("click", () => navigateToHomePage(true));
backFromArtistBtn.addEventListener("click", () => navigateToHomePage(true));
openArtistPageBtn.addEventListener("click", () => navigateToArtistPage(true));

// --- Hồ sơ tác giả (Bình Anx) ---
function loadArtistProfile() {
  try {
    const raw = localStorage.getItem(ARTIST_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      artistProfile = {
        name: (parsed.name || "").trim() || "Bình Anx",
        bio: typeof parsed.bio === "string" && parsed.bio.trim()
          ? parsed.bio.trim()
          : "Tài khoản chính thức trên BAn Music. Nơi chia sẻ các bản nhạc, bản thu mới và cập nhật từ Bình Anx.",
        avatarUrl: parsed.avatarUrl || DEFAULT_COVER
      };
    }
  } catch {
    // Dùng mặc định
  }
  syncArtistProfileInputs();
  renderArtistPage();
}

function syncArtistProfileInputs() {
  artistProfileNameInput.value = artistProfile.name;
  artistProfileBioInput.value = artistProfile.bio;
}

function renderArtistPage() {
  const displayName = artistProfile.name || "Bình Anx";
  artistPageNameEl.textContent = displayName;
  artistPageBioEl.textContent = artistProfile.bio || "";
  artistPageAvatarEl.src = artistProfile.avatarUrl || DEFAULT_COVER;
  artistPageAvatarEl.alt = displayName;
  openArtistPageBtn.textContent = `Trang ${displayName}`;

  const showBadge = isOfficialBanUsername(displayName) || isOfficialBanUsername("Bình Anx");
  artistPageBadgeSlotEl.innerHTML = showBadge
    ? getTiltedWhiteCheckBadgeHtml("verified-app-badge--lg")
    : "";

  const artistSongs = allSongs;
  const totalComments = artistSongs.reduce((sum, s) => sum + getSongCommentCount(s.id), 0);
  artistSongCountEl.textContent = `${artistSongs.length} bài hát`;
  artistCommentCountEl.textContent = `${totalComments} bình luận`;

  artistSongListEl.innerHTML = "";
  if (artistSongs.length === 0) {
    artistSongListEl.innerHTML = `<p class="status-text">Chưa có bài hát nào trên trang của ${escapeHtml(displayName)}.</p>`;
    return;
  }

  artistSongs.forEach((song) => {
    const row = createSongRowElement(song, artistSongs);
    artistSongListEl.appendChild(row);
  });
}

playAllArtistBtn.addEventListener("click", () => {
  if (allSongs.length === 0) return;
  activePlaylistId = null;
  activeQueue = [...allSongs];
  loadSong(0, true);
});

saveArtistProfileBtn.addEventListener("click", async () => {
  const nextName = artistProfileNameInput.value.trim() || "Bình Anx";
  const nextBio = artistProfileBioInput.value.trim()
    || "Tài khoản chính thức trên BAn Music. Nơi chia sẻ các bản nhạc, bản thu mới và cập nhật từ Bình Anx.";
  const avatarFile = artistAvatarFileInput.files[0];

  saveArtistProfileBtn.disabled = true;
  artistProfileStatus.textContent = "Đang lưu hồ sơ tác giả...";

  let nextAvatarUrl = artistProfile.avatarUrl || DEFAULT_COVER;

  if (avatarFile) {
    const avatarPath = `artist/${Date.now()}-${sanitizeFileName(avatarFile.name)}`;
    const { error: uploadErr } = await supabaseClient.storage
      .from("music")
      .upload(avatarPath, avatarFile);

    if (uploadErr) {
      artistProfileStatus.textContent = `Lỗi tải avatar: ${uploadErr.message}`;
      saveArtistProfileBtn.disabled = false;
      return;
    }

    const oldPath = extractStoragePath(artistProfile.avatarUrl);
    if (oldPath) {
      await supabaseClient.storage.from("music").remove([oldPath]);
    }

    const { data: urlData } = supabaseClient.storage
      .from("music")
      .getPublicUrl(avatarPath);
    nextAvatarUrl = urlData.publicUrl;
  }

  artistProfile = {
    name: nextName,
    bio: nextBio,
    avatarUrl: nextAvatarUrl
  };

  localStorage.setItem(ARTIST_PROFILE_KEY, JSON.stringify(artistProfile));
  artistAvatarFileInput.value = "";
  saveArtistProfileBtn.disabled = false;
  artistProfileStatus.textContent = "Đã lưu hồ sơ tác giả thành công!";
  syncArtistProfileInputs();
  renderArtistPage();
  syncViewVisibility();
});

// --- Yêu thích theo username ---
function getLikedStorageKey() {
  const userKey = (currentUsername || "guest").trim().toLowerCase();
  return `${LIKED_SONGS_PREFIX}${userKey}`;
}

function loadLikedSongs() {
  try {
    const raw = localStorage.getItem(getLikedStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    likedSongIds = new Set(Array.isArray(parsed) ? parsed.map(Number) : []);
  } catch {
    likedSongIds = new Set();
  }
  updateLikedUI();
}

function saveLikedSongs() {
  localStorage.setItem(getLikedStorageKey(), JSON.stringify(Array.from(likedSongIds)));
  updateLikedUI();
}

function toggleLikeSong(songId) {
  const idNum = Number(songId);
  if (!idNum) return;
  if (likedSongIds.has(idNum)) {
    likedSongIds.delete(idNum);
  } else {
    likedSongIds.add(idNum);
  }
  saveLikedSongs();
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
}

function updateLikedUI() {
  const count = likedSongIds.size;
  likedFilterBtn.textContent = `${onlyLiked ? "♥" : "♡"} Đã thích (${count})`;
  likedFilterBtn.classList.toggle("active", onlyLiked);

  const isCurrentLiked = currentSelectedSong ? likedSongIds.has(Number(currentSelectedSong.id)) : false;
  playerLikeBtn.textContent = isCurrentLiked ? "♥" : "♡";
  playerLikeBtn.classList.toggle("liked", isCurrentLiked);
}

playerLikeBtn.addEventListener("click", () => {
  if (!currentSelectedSong) return;
  toggleLikeSong(currentSelectedSong.id);
});

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2200);
}

function getSongShareUrl(song) {
  const url = new URL(window.location.origin + BASE_PATH);
  url.searchParams.set("song", song.id);
  return url.toString();
}

async function shareSong(song) {
  if (!song) return;
  const shareUrl = getSongShareUrl(song);
  const shareData = {
    title: `${song.title} — ${song.artist}`,
    text: `Nghe "${song.title}" của ${song.artist} trên BAn Music`,
    url: shareUrl
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast("Đã sao chép link bài hát!");
  } catch {
    prompt("Copy link bài hát này:", shareUrl);
  }
}

if (playerShareBtn) {
  playerShareBtn.addEventListener("click", () => {
    if (!currentSelectedSong) {
      showToast("Chọn một bài hát trước đã nha.");
      return;
    }
    shareSong(currentSelectedSong);
  });
}


likedFilterBtn.addEventListener("click", () => {
  onlyLiked = !onlyLiked;
  if (isArtistRouteActive) {
    navigateToHomePage(true);
  } else {
    updateLikedUI();
    renderReleases();
  }
});

// --- Lưu trạng thái trình phát gần nhất ---
function savePlayerState() {
  const state = {
    songId: currentSelectedSong ? currentSelectedSong.id : null,
    playlistId: activePlaylistId,
    currentTime: audioPlayer.currentTime || 0,
    volume: audioPlayer.volume,
    isShuffle,
    repeatMode
  };
  localStorage.setItem(PLAYER_STATE_KEY, JSON.stringify(state));
}

function restorePlayerPreferences() {
  try {
    const raw = localStorage.getItem(PLAYER_STATE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (typeof state.volume === "number") {
      audioPlayer.volume = Math.min(1, Math.max(0, state.volume));
      volumeBar.value = audioPlayer.volume;
    }
    isShuffle = Boolean(state.isShuffle);
    repeatMode = [REPEAT_OFF, REPEAT_ALL, REPEAT_ONE].includes(state.repeatMode)
      ? state.repeatMode
      : REPEAT_OFF;
    updatePlaybackModeButtons();
    return state;
  } catch {
    return null;
  }
}

function updatePlaybackModeButtons() {
  shuffleBtn.classList.toggle("active", isShuffle);
  repeatBtn.classList.toggle("active", repeatMode !== REPEAT_OFF);
  if (repeatMode === REPEAT_ONE) {
    repeatBtn.textContent = "🔂";
    repeatBtn.title = "Lặp lại 1 bài";
  } else {
    repeatBtn.textContent = "🔁";
    repeatBtn.title = repeatMode === REPEAT_ALL ? "Lặp lại danh sách" : "Tắt lặp lại";
  }
}

shuffleBtn.addEventListener("click", () => {
  isShuffle = !isShuffle;
  updatePlaybackModeButtons();
  savePlayerState();
});

repeatBtn.addEventListener("click", () => {
  repeatMode = (repeatMode + 1) % 3;
  updatePlaybackModeButtons();
  savePlayerState();
});

// --- Username & Admin Panel ---
function updateUsernameUI() {
  if (currentUsername) {
    welcomeBanner.textContent = `Chào mừng ${currentUsername} tới BAn Music!`;
    changeUsernameBtn.classList.remove("hidden");
    usernameModal.classList.add("hidden");
  } else {
    welcomeBanner.textContent = "";
    changeUsernameBtn.classList.add("hidden");
    usernameModal.classList.remove("hidden");
    usernameInput.value = "";
    usernameError.textContent = "";
    setTimeout(() => usernameInput.focus(), 50);
  }
  loadLikedSongs();
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
}

function submitUsername() {
  const val = usernameInput.value.trim();
  if (!val) {
    usernameError.textContent = "Nhập username trước khi bấm OK nha bro.";
    return;
  }
  currentUsername = val;
  localStorage.setItem(USERNAME_STORAGE_KEY, currentUsername);
  updateUsernameUI();
}

usernameOkBtn.addEventListener("click", submitUsername);
usernameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    submitUsername();
  }
});

changeUsernameBtn.addEventListener("click", () => {
  currentUsername = "";
  updateUsernameUI();
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "u") {
    e.preventDefault();
    adminPanel.classList.toggle("hidden");
  }
});

closeAdminBtn.addEventListener("click", () => {
  adminPanel.classList.add("hidden");
});

document.addEventListener("click", (e) => {
  if (openMenuSongId !== null && !e.target.closest(".row-more-btn") && !e.target.closest(".row-context-menu")) {
    openMenuSongId = null;
    renderReleases();
    if (isArtistRouteActive) {
      renderArtistPage();
    }
  }
});

// --- Dữ liệu Supabase ---
function getSongsForPlaylist(playlist) {
  const ids = Array.isArray(playlist.song_ids) ? playlist.song_ids : [];
  return ids
    .map((id) => allSongs.find((s) => Number(s.id) === Number(id)))
    .filter(Boolean);
}

function syncActiveQueueWithData() {
  if (activePlaylistId === null) {
    activeQueue = [...allSongs];
  } else {
    const currentPl = playlists.find((p) => Number(p.id) === Number(activePlaylistId));
    if (currentPl) {
      activeQueue = getSongsForPlaylist(currentPl);
    } else {
      activePlaylistId = null;
      activeQueue = [...allSongs];
    }
  }
}

async function fetchReleases() {
  const { data, error } = await supabaseClient
    .from("songs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    songListEl.innerHTML = `<p class="status-text">Lỗi tải nhạc: ${escapeHtml(error.message)}</p>`;
    return;
  }

  allSongs = data || [];
  syncActiveQueueWithData();

  if (currentSelectedSong) {
    currentSelectedSong = allSongs.find((s) => Number(s.id) === Number(currentSelectedSong.id)) || null;
  }

  renderReleases();
  renderArtistPage();
  renderManageList();
  renderPlaylistSongPicker(editingPlaylistId ? getEditingPlaylistSongIds() : []);
  renderCommentsForSelectedSong();
  renderAdminComments();
  updateLikedUI();
}

async function fetchPlaylists() {
  const { data, error } = await supabaseClient
    .from("playlists")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    playlistGridEl.innerHTML = `<p class="status-text">Lỗi tải danh sách: ${escapeHtml(error.message)}</p>`;
    return;
  }

  playlists = data || [];
  syncActiveQueueWithData();
  renderPlaylists();
  renderManagePlaylists();
  renderReleases();
}

async function fetchComments() {
  const { data, error } = await supabaseClient
    .from("comments")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    commentStatus.textContent = `Lỗi tải bình luận: ${error.message}`;
    return;
  }

  allComments = data || [];
  renderCommentsForSelectedSong();
  renderAdminComments();
  renderReleases();
  renderArtistPage();
}

// --- Hiển thị bài hát, nổi bật & danh sách phát ---
function getFilteredSongs() {
  const baseList = activePlaylistId !== null ? activeQueue : allSongs;
  const q = searchQuery.trim().toLowerCase();

  return baseList.filter((song) => {
    if (onlyLiked && !likedSongIds.has(Number(song.id))) {
      return false;
    }
    if (!q) return true;
    const title = (song.title || "").toLowerCase();
    const artist = (song.artist || "").toLowerCase();
    return title.includes(q) || artist.includes(q);
  });
}

function renderFeaturedRelease(listToShow) {
  featuredReleaseEl.innerHTML = "";
  const highlightSong = listToShow[0] || (!onlyLiked && !searchQuery.trim() && activePlaylistId === null ? allSongs[0] : null);
  if (!highlightSong) return;

  const isCurrent = currentSelectedSong && Number(currentSelectedSong.id) === Number(highlightSong.id) && audioPlayer.src;
  const isPlayingNow = isCurrent && !audioPlayer.paused;
  const coverImg = escapeHtml(highlightSong.cover_url || DEFAULT_COVER);

  const box = document.createElement("div");
  box.className = "featured-song";
  box.innerHTML = `
    <img src="${coverImg}" alt="${escapeHtml(highlightSong.title)}">
    <div class="featured-meta">
      <span class="featured-badge">Nổi bật</span>
      <div class="featured-title">${escapeHtml(highlightSong.title)}</div>
      <div class="featured-artist">${escapeHtml(highlightSong.artist)}</div>
      <button type="button" class="featured-play">${isPlayingNow ? "⏸ Đang phát" : "▶ Nghe ngay"}</button>
    </div>
  `;

  box.addEventListener("click", () => {
    const queueSource = listToShow.length > 0 ? listToShow : allSongs;
    activeQueue = [...queueSource];
    const idx = activeQueue.findIndex((s) => Number(s.id) === Number(highlightSong.id));
    if (isCurrent) {
      audioPlayer.paused ? playSong() : pauseSong();
    } else {
      loadSong(idx >= 0 ? idx : 0, true);
    }
  });

  featuredReleaseEl.appendChild(box);
}

function createSongRowElement(song, queueList) {
  const row = document.createElement("div");
  row.className = "song-row";
  row.setAttribute("role", "button");
  row.tabIndex = 0;

  const isCurrentSong = currentSelectedSong && Number(currentSelectedSong.id) === Number(song.id) && audioPlayer.src;
  if (isCurrentSong) {
    row.classList.add("active");
  }

  const coverImg = escapeHtml(song.cover_url || DEFAULT_COVER);
  const isPlayingNow = isCurrentSong && !audioPlayer.paused;
  const isLiked = likedSongIds.has(Number(song.id));
  const cmtCount = getSongCommentCount(song.id);
  const isMenuOpen = Number(openMenuSongId) === Number(song.id);

  row.innerHTML = `
    <img class="song-row-cover" src="${coverImg}" alt="${escapeHtml(song.title)}">
    <div class="song-row-meta">
      <div class="song-row-title">${escapeHtml(song.title)}</div>
      <div class="song-row-artist">
        <button type="button" class="song-row-artist-link">${escapeHtml(song.artist)}</button>
      </div>
      <div class="song-row-sub">${cmtCount} bình luận</div>
    </div>
    <div class="song-row-actions">
      <button type="button" class="row-like-btn ${isLiked ? "liked" : ""}" aria-label="Yêu thích ${escapeHtml(song.title)}">${isLiked ? "♥" : "♡"}</button>
      <button type="button" class="row-more-btn" aria-label="Tùy chọn bài hát ${escapeHtml(song.title)}" title="Tùy chọn">⋯</button>
      <span class="song-row-play" aria-hidden="true">${isPlayingNow ? "⏸" : "▶"}</span>
    </div>
    ${isMenuOpen ? `
      <div class="row-context-menu" role="menu">
        <button type="button" class="row-context-item go-artist-menu-btn" role="menuitem">
          <span>Đi tới trang của tác giả</span>
                  <button type="button" class="row-context-item share-song-menu-btn" role="menuitem">
          <span>Chia sẻ bài hát</span>
        </button>

        </button>
      </div>
    ` : ""}
  `;

  const artistLinkBtn = row.querySelector(".song-row-artist-link");
  artistLinkBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    navigateToArtistPage(true);
  });

  const likeBtn = row.querySelector(".row-like-btn");
  likeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleLikeSong(song.id);
  });

  const moreBtn = row.querySelector(".row-more-btn");
  moreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openMenuSongId = Number(openMenuSongId) === Number(song.id) ? null : song.id;
    renderReleases();
    if (isArtistRouteActive) {
      renderArtistPage();
    }
  });

  const goArtistBtn = row.querySelector(".go-artist-menu-btn");
  if (goArtistBtn) {
    goArtistBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      navigateToArtistPage(true);
    });
  }

    const shareMenuBtn = row.querySelector(".share-song-menu-btn");
  if (shareMenuBtn) {
    shareMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openMenuSongId = null;
      renderReleases();
      if (isArtistRouteActive) renderArtistPage();
      shareSong(song);
    });
  }


  const triggerRowPlay = () => {
    openMenuSongId = null;
    activeQueue = [...queueList];
    const indexInQueue = activeQueue.findIndex((item) => Number(item.id) === Number(song.id));
    if (isCurrentSong) {
      audioPlayer.paused ? playSong() : pauseSong();
    } else {
      loadSong(indexInQueue >= 0 ? indexInQueue : 0, true);
    }
  };

  row.addEventListener("click", triggerRowPlay);
  row.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerRowPlay();
    }
  });

  return row;
}

function renderReleases() {
  songListEl.innerHTML = "";
  const activePlaylist = activePlaylistId !== null
    ? playlists.find((p) => Number(p.id) === Number(activePlaylistId))
    : null;

  releasesHeadingEl.textContent = activePlaylist
    ? activePlaylist.name
    : onlyLiked
      ? "Bài hát đã thích"
      : "Bản phát hành mới nhất";

  const filterParts = [];
  if (activePlaylist) filterParts.push(`Danh sách: ${activePlaylist.name}`);
  if (onlyLiked) filterParts.push("Chỉ hiện bài đã thích");
  if (searchQuery.trim()) filterParts.push(`Từ khóa: "${searchQuery.trim()}"`);

  if (filterParts.length > 0) {
    activeFilterNoteEl.textContent = filterParts.join(" • ");
    activeFilterNoteEl.classList.remove("hidden");
  } else {
    activeFilterNoteEl.textContent = "";
    activeFilterNoteEl.classList.add("hidden");
  }

  const hasAnyFilter = activePlaylistId !== null || onlyLiked || Boolean(searchQuery.trim());
  showAllReleasesBtn.classList.toggle("hidden", !hasAnyFilter);

  const listToShow = getFilteredSongs();
  renderFeaturedRelease(listToShow);

  if (listToShow.length === 0) {
    if (searchQuery.trim()) {
      songListEl.innerHTML = `<p class="status-text">Không tìm thấy bài hát nào khớp với "${escapeHtml(searchQuery.trim())}".</p>`;
    } else if (onlyLiked) {
      songListEl.innerHTML = `<p class="status-text">Bạn chưa thả tim bài hát nào trong mục này.</p>`;
    } else if (activePlaylistId !== null) {
      songListEl.innerHTML = `<p class="status-text">Danh sách này chưa có bài hát nào.</p>`;
    } else {
      songListEl.innerHTML = `<p class="status-text">Chưa có bài hát nào. Bấm Ctrl + Shift + U để đăng bài đầu tiên.</p>`;
    }
    return;
  }

  listToShow.forEach((song) => {
    songListEl.appendChild(createSongRowElement(song, listToShow));
  });
}

if (songSearchInput) {
  songSearchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderReleases();
  });
}

function renderPlaylists() {
  playlistGridEl.innerHTML = "";

  if (playlists.length === 0) {
    playlistGridEl.innerHTML = `<p class="status-text">Chưa có danh sách nào.</p>`;
    return;
  }

  playlists.forEach((pl) => {
    const card = document.createElement("div");
    card.className = "playlist-card";
    if (Number(activePlaylistId) === Number(pl.id)) {
      card.classList.add("active");
    }

    const songsInPl = getSongsForPlaylist(pl);
    const coverImg = escapeHtml(pl.cover_url || DEFAULT_COVER);
    card.innerHTML = `
      <img src="${coverImg}" alt="${escapeHtml(pl.name)}">
      <div class="title">${escapeHtml(pl.name)}</div>
      <div class="artist">${songsInPl.length} bài hát</div>
    `;

    card.addEventListener("click", () => {
      activePlaylistId = pl.id;
      activeQueue = songsInPl;
      renderPlaylists();
      renderReleases();
      if (activeQueue.length > 0) {
        loadSong(0, true);
      }
      savePlayerState();
    });

    playlistGridEl.appendChild(card);
  });
}

showAllReleasesBtn.addEventListener("click", () => {
  activePlaylistId = null;
  onlyLiked = false;
  searchQuery = "";
  if (songSearchInput) songSearchInput.value = "";
  activeQueue = [...allSongs];
  updateLikedUI();
  renderPlaylists();
  renderReleases();
  savePlayerState();
});

// --- Bình luận ---
function renderCommentsForSelectedSong() {
  commentListEl.innerHTML = "";

  if (!currentSelectedSong) {
    commentHeadingEl.textContent = "Bình luận";
    commentFormBox.classList.add("hidden");
    commentStatus.textContent = "Chọn một bài hát để xem và gửi bình luận.";
    return;
  }

  commentHeadingEl.textContent = `Bình luận — ${currentSelectedSong.title}`;
  commentFormBox.classList.remove("hidden");

  const songComments = allComments.filter(
    (c) => Number(c.song_id) === Number(currentSelectedSong.id)
  );

  if (songComments.length === 0) {
    commentStatus.textContent = "Chưa có bình luận nào cho bài này. Hãy là người đầu tiên!";
    return;
  }

  commentStatus.textContent = `${songComments.length} bình luận`;

  songComments.forEach((cmt) => {
    const div = document.createElement("div");
    div.className = "comment-item";
    const verifiedBadgeHtml = isOfficialBanUsername(cmt.username)
      ? getTiltedWhiteCheckBadgeHtml()
      : "";

    div.innerHTML = `
      <div class="comment-top">
        <span class="comment-author-wrap">
          <span class="comment-author">${escapeHtml(cmt.username)}</span>
          ${verifiedBadgeHtml}
        </span>
        <span class="comment-time">${escapeHtml(formatCommentTime(cmt.created_at))}</span>
      </div>
      <div class="comment-body">${escapeHtml(cmt.content)}</div>
    `;
    commentListEl.appendChild(div);
  });
}

async function handleSendComment() {
  if (!currentSelectedSong) {
    commentStatus.textContent = "Chọn một bài hát trước đã nha.";
    return;
  }

  if (!currentUsername) {
    updateUsernameUI();
    return;
  }

  const content = commentInput.value.trim();
  if (!content) {
    commentStatus.textContent = "Nhập nội dung bình luận trước khi gửi.";
    return;
  }

  sendCommentBtn.disabled = true;
  commentStatus.textContent = "Đang gửi bình luận...";

  const { error } = await supabaseClient.from("comments").insert([
    {
      song_id: currentSelectedSong.id,
      username: currentUsername,
      content: content
    }
  ]);

  sendCommentBtn.disabled = false;

  if (error) {
    commentStatus.textContent = `Lỗi gửi bình luận: ${error.message}`;
    return;
  }

  commentInput.value = "";
  await fetchComments();
}

sendCommentBtn.addEventListener("click", handleSendComment);
commentInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    handleSendComment();
  }
});

// --- Quản trị Admin ---
function renderAdminComments() {
  adminCommentListEl.innerHTML = "";

  if (allComments.length === 0) {
    adminCommentListEl.innerHTML = `<p class="status-text">Chưa có bình luận nào.</p>`;
    return;
  }

  allComments.forEach((cmt) => {
    const song = allSongs.find((s) => Number(s.id) === Number(cmt.song_id));
    const songName = song ? `${song.title} - ${song.artist}` : `Bài #${cmt.song_id}`;

    const item = document.createElement("div");
    item.className = "manage-item";
    item.innerHTML = `
      <div class="manage-text">
        <div class="manage-title">${escapeHtml(cmt.username)} · <span class="manage-artist">${escapeHtml(songName)}</span></div>
        <div class="comment-body">${escapeHtml(cmt.content)}</div>
        <div class="comment-time">${escapeHtml(formatCommentTime(cmt.created_at))}</div>
      </div>
      <button type="button" class="btn-delete">Xóa</button>
    `;

    const delBtn = item.querySelector(".btn-delete");
    delBtn.addEventListener("click", async () => {
      delBtn.disabled = true;
      delBtn.textContent = "Đang xóa...";
      const { error } = await supabaseClient.from("comments").delete().eq("id", cmt.id);
      if (error) {
        delBtn.disabled = false;
        delBtn.textContent = "Xóa";
        return;
      }
      await fetchComments();
    });

    adminCommentListEl.appendChild(item);
  });
}

function getEditingPlaylistSongIds() {
  if (editingPlaylistId === null) return [];
  const pl = playlists.find((p) => Number(p.id) === Number(editingPlaylistId));
  return pl && Array.isArray(pl.song_ids) ? pl.song_ids : [];
}

function renderPlaylistSongPicker(selectedIds = []) {
  const selectedSet = new Set(selectedIds.map(Number));
  playlistSongPickerEl.innerHTML = "";

  if (allSongs.length === 0) {
    playlistSongPickerEl.innerHTML = `<p class="status-text">Chưa có bài hát nào để chọn.</p>`;
    return;
  }

  allSongs.forEach((song) => {
    const checkedAttr = selectedSet.has(Number(song.id)) ? "checked" : "";
    const label = document.createElement("label");
    label.className = "picker-item";
    label.innerHTML = `
      <input type="checkbox" value="${escapeHtml(song.id)}" ${checkedAttr}>
      <span>${escapeHtml(song.title)} - ${escapeHtml(song.artist)}</span>
    `;
    playlistSongPickerEl.appendChild(label);
  });
}

function resetPlaylistForm() {
  editingPlaylistId = null;
  playlistFormTitleEl.textContent = "Tạo danh sách mới";
  createPlaylistBtn.textContent = "Tạo danh sách";
  cancelEditPlaylistBtn.classList.add("hidden");
  playlistNameInput.value = "";
  playlistCoverFileInput.value = "";
  playlistSongPickerEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.checked = false;
  });
}

function startEditPlaylist(pl) {
  editingPlaylistId = pl.id;
  playlistFormTitleEl.textContent = `Sửa danh sách: ${pl.name}`;
  createPlaylistBtn.textContent = "Lưu thay đổi";
  cancelEditPlaylistBtn.classList.remove("hidden");
  playlistNameInput.value = pl.name || "";
  playlistCoverFileInput.value = "";
  renderPlaylistSongPicker(Array.isArray(pl.song_ids) ? pl.song_ids : []);
  playlistStatus.textContent = `Đang chỉnh sửa "${pl.name}".`;
  playlistNameInput.focus();
}

cancelEditPlaylistBtn.addEventListener("click", () => {
  resetPlaylistForm();
  playlistStatus.textContent = "";
});

function renderManageList() {
  manageSongListEl.innerHTML = "";

  if (allSongs.length === 0) {
    manageSongListEl.innerHTML = `<p class="status-text">Chưa có bài hát nào để quản lý.</p>`;
    return;
  }

  allSongs.forEach((song) => {
    const item = document.createElement("div");
    item.className = "manage-item";
    const coverImg = escapeHtml(song.cover_url || DEFAULT_COVER);

    item.innerHTML = `
      <div class="manage-meta">
        <img src="${coverImg}" alt="${escapeHtml(song.title)}">
        <div class="manage-text">
          <div class="manage-title">${escapeHtml(song.title)}</div>
          <div class="manage-artist">${escapeHtml(song.artist)}</div>
        </div>
      </div>
      <button type="button" class="btn-delete" data-id="${escapeHtml(song.id)}">Xóa</button>
    `;

    const delBtn = item.querySelector(".btn-delete");
    delBtn.addEventListener("click", () => deleteSong(song, delBtn));

    manageSongListEl.appendChild(item);
  });
}

function renderManagePlaylists() {
  managePlaylistListEl.innerHTML = "";

  if (playlists.length === 0) {
    managePlaylistListEl.innerHTML = `<p class="status-text">Chưa có danh sách nào.</p>`;
    return;
  }

  playlists.forEach((pl) => {
    const item = document.createElement("div");
    item.className = "manage-item";
    const coverImg = escapeHtml(pl.cover_url || DEFAULT_COVER);
    const count = getSongsForPlaylist(pl).length;

    item.innerHTML = `
      <div class="manage-meta">
        <img src="${coverImg}" alt="${escapeHtml(pl.name)}">
        <div class="manage-text">
          <div class="manage-title">${escapeHtml(pl.name)}</div>
          <div class="manage-artist">${count} bài hát</div>
        </div>
      </div>
      <div class="manage-actions">
        <button type="button" class="btn-outline edit-pl-btn">Sửa</button>
        <button type="button" class="btn-delete del-pl-btn">Xóa</button>
      </div>
    `;

    item.querySelector(".edit-pl-btn").addEventListener("click", () => startEditPlaylist(pl));
    const delBtn = item.querySelector(".del-pl-btn");
    delBtn.addEventListener("click", () => deletePlaylist(pl, delBtn));

    managePlaylistListEl.appendChild(item);
  });
}

async function deleteSong(song, btnEl) {
  const ok = confirm(`Xóa bài "${song.title}" - ${song.artist} không bro?`);
  if (!ok) return;

  btnEl.disabled = true;
  btnEl.textContent = "Đang xóa...";

  const filesToRemove = [];
  const audioPath = extractStoragePath(song.audio_url);
  const coverPath = extractStoragePath(song.cover_url);
  if (audioPath) filesToRemove.push(audioPath);
  if (coverPath) filesToRemove.push(coverPath);

  if (filesToRemove.length > 0) {
    await supabaseClient.storage.from("music").remove(filesToRemove);
  }

  const { error } = await supabaseClient
    .from("songs")
    .delete()
    .eq("id", song.id);

  if (error) {
    uploadStatus.textContent = `Lỗi xóa bài: ${error.message}`;
    btnEl.disabled = false;
    btnEl.textContent = "Xóa";
    return;
  }

  if (currentSelectedSong && Number(currentSelectedSong.id) === Number(song.id)) {
    currentSelectedSong = null;
  }

  if (audioPlayer.src === song.audio_url) {
    pauseSong();
    audioPlayer.src = "";
    currentTitleEl.textContent = "Chưa chọn bài nào";
    currentArtistEl.textContent = "---";
    currentCoverEl.src = DEFAULT_COVER;
  }

  uploadStatus.textContent = `Đã xóa "${song.title}".`;
  await fetchReleases();
  await fetchComments();
  renderPlaylists();
  renderManagePlaylists();
}

async function deletePlaylist(pl, btnEl) {
  const ok = confirm(`Xóa danh sách "${pl.name}" không bro?`);
  if (!ok) return;

  btnEl.disabled = true;
  btnEl.textContent = "Đang xóa...";

  const coverPath = extractStoragePath(pl.cover_url);
  if (coverPath) {
    await supabaseClient.storage.from("music").remove([coverPath]);
  }

  const { error } = await supabaseClient
    .from("playlists")
    .delete()
    .eq("id", pl.id);

  if (error) {
    playlistStatus.textContent = `Lỗi xóa danh sách: ${error.message}`;
    btnEl.disabled = false;
    btnEl.textContent = "Xóa";
    return;
  }

  if (Number(editingPlaylistId) === Number(pl.id)) {
    resetPlaylistForm();
  }

  if (Number(activePlaylistId) === Number(pl.id)) {
    activePlaylistId = null;
    activeQueue = [...allSongs];
    renderReleases();
  }

  playlistStatus.textContent = `Đã xóa danh sách "${pl.name}".`;
  fetchPlaylists();
}

// --- Trình phát nhạc ---
function loadSong(index, autoPlay = false) {
  if (!activeQueue[index]) return;
  currentSongIndex = index;
  const song = activeQueue[index];
  currentSelectedSong = song;
  audioPlayer.src = song.audio_url;
  currentCoverEl.src = song.cover_url || DEFAULT_COVER;
  currentTitleEl.textContent = song.title;
  currentArtistEl.textContent = song.artist;
  updateLikedUI();
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
  renderCommentsForSelectedSong();
  savePlayerState();
  if (autoPlay) {
    playSong();
  }
}

function playSong() {
  if (!audioPlayer.src) return;
  audioPlayer.play().catch(() => {});
  playPauseBtn.textContent = "⏸";
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
}

function pauseSong() {
  audioPlayer.pause();
  playPauseBtn.textContent = "▶";
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
}

function getNextIndex() {
  if (activeQueue.length === 0) return 0;
  if (isShuffle && activeQueue.length > 1) {
    let rand = Math.floor(Math.random() * activeQueue.length);
    if (rand === currentSongIndex) {
      rand = (currentSongIndex + 1) % activeQueue.length;
    }
    return rand;
  }
  return (currentSongIndex + 1) % activeQueue.length;
}

function getPrevIndex() {
  if (activeQueue.length === 0) return 0;
  if (isShuffle && activeQueue.length > 1) {
    let rand = Math.floor(Math.random() * activeQueue.length);
    if (rand === currentSongIndex) {
      rand = (currentSongIndex - 1 + activeQueue.length) % activeQueue.length;
    }
    return rand;
  }
  return (currentSongIndex - 1 + activeQueue.length) % activeQueue.length;
}

playPauseBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  if (!audioPlayer.src) {
    loadSong(0, true);
    return;
  }
  audioPlayer.paused ? playSong() : pauseSong();
});

prevBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  if (audioPlayer.currentTime > 3) {
    audioPlayer.currentTime = 0;
    return;
  }
  loadSong(getPrevIndex(), true);
});

nextBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  loadSong(getNextIndex(), true);
});

audioPlayer.addEventListener("ended", () => {
  if (activeQueue.length === 0) return;
  if (repeatMode === REPEAT_ONE) {
    audioPlayer.currentTime = 0;
    playSong();
    return;
  }
  const isLastSong = currentSongIndex >= activeQueue.length - 1;
  if (repeatMode === REPEAT_OFF && !isShuffle && isLastSong) {
    pauseSong();
    return;
  }
  loadSong(getNextIndex(), true);
});

audioPlayer.addEventListener("play", () => {
  playPauseBtn.textContent = "⏸";
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
});

audioPlayer.addEventListener("pause", () => {
  playPauseBtn.textContent = "▶";
  renderReleases();
  if (isArtistRouteActive) {
    renderArtistPage();
  }
});

audioPlayer.addEventListener("timeupdate", () => {
  const { currentTime, duration } = audioPlayer;
  progressBar.value = (currentTime / duration) * 100 || 0;
  currentTimeEl.textContent = formatTime(currentTime);
  durationEl.textContent = formatTime(duration);

  const sec = Math.floor(currentTime);
  if (sec !== lastSavedSecond && sec % 5 === 0) {
    lastSavedSecond = sec;
    savePlayerState();
  }
});

progressBar.addEventListener("input", () => {
  if (!audioPlayer.duration) return;
  audioPlayer.currentTime = (progressBar.value / 100) * audioPlayer.duration;
  savePlayerState();
});

volumeBar.addEventListener("input", () => {
  audioPlayer.volume = volumeBar.value;
  savePlayerState();
});

// --- Đăng bài & tạo/sửa danh sách ---
uploadBtn.addEventListener("click", async () => {
  const title = songTitleInput.value.trim();
  const artist = songArtistInput.value.trim();
  const audioFile = audioFileInput.files[0];
  const coverFile = coverFileInput.files[0];

  if (!title || !artist || !audioFile) {
    uploadStatus.textContent = "Nhập đủ tên bài hát, nghệ sĩ và chọn file nhạc đã bro.";
    return;
  }

  uploadBtn.disabled = true;
  uploadStatus.textContent = "Đang tải file nhạc lên...";

  const timestamp = Date.now();
  const audioPath = `audio/${timestamp}-${sanitizeFileName(audioFile.name)}`;

  const { error: audioErr } = await supabaseClient.storage
    .from("music")
    .upload(audioPath, audioFile);

  if (audioErr) {
    uploadStatus.textContent = `Lỗi tải nhạc: ${audioErr.message}`;
    uploadBtn.disabled = false;
    return;
  }

  const { data: audioUrlData } = supabaseClient.storage
    .from("music")
    .getPublicUrl(audioPath);

  let coverUrl = null;
  if (coverFile) {
    uploadStatus.textContent = "Đang tải ảnh bìa...";
    const coverPath = `covers/${timestamp}-${sanitizeFileName(coverFile.name)}`;
    const { error: coverErr } = await supabaseClient.storage
      .from("music")
      .upload(coverPath, coverFile);

    if (!coverErr) {
      const { data: coverUrlData } = supabaseClient.storage
        .from("music")
        .getPublicUrl(coverPath);
      coverUrl = coverUrlData.publicUrl;
    }
  }

  uploadStatus.textContent = "Đang lưu vào bản phát hành mới nhất...";
  const { error: dbErr } = await supabaseClient.from("songs").insert([
    {
      title: title,
      artist: artist,
      audio_url: audioUrlData.publicUrl,
      cover_url: coverUrl
    }
  ]);

  uploadBtn.disabled = false;

  if (dbErr) {
    uploadStatus.textContent = `Lỗi lưu bài: ${dbErr.message}`;
    return;
  }

  songTitleInput.value = "";
  songArtistInput.value = "";
  audioFileInput.value = "";
  coverFileInput.value = "";
  uploadStatus.textContent = "Đã đăng nhạc thành công!";
  await fetchReleases();
  renderPlaylists();
  renderManagePlaylists();
});

createPlaylistBtn.addEventListener("click", async () => {
  const name = playlistNameInput.value.trim();
  const coverFile = playlistCoverFileInput.files[0];
  const checkedBoxes = Array.from(
    playlistSongPickerEl.querySelectorAll('input[type="checkbox"]:checked')
  );
  const selectedSongIds = checkedBoxes.map((cb) => Number(cb.value));

  if (!name) {
    playlistStatus.textContent = "Nhập tên danh sách đã bro.";
    return;
  }

  if (selectedSongIds.length === 0) {
    playlistStatus.textContent = "Chọn ít nhất 1 bài hát đã phát hành cho vào danh sách.";
    return;
  }

  createPlaylistBtn.disabled = true;
  playlistStatus.textContent = editingPlaylistId ? "Đang cập nhật danh sách..." : "Đang tạo danh sách...";

  let coverUrl = null;
  if (coverFile) {
    const coverPath = `playlists/${Date.now()}-${sanitizeFileName(coverFile.name)}`;
    const { error: coverErr } = await supabaseClient.storage
      .from("music")
      .upload(coverPath, coverFile);

    if (!coverErr) {
      const { data: coverUrlData } = supabaseClient.storage
        .from("music")
        .getPublicUrl(coverPath);
      coverUrl = coverUrlData.publicUrl;
    }
  }

  if (editingPlaylistId !== null) {
    const existingPl = playlists.find((p) => Number(p.id) === Number(editingPlaylistId));
    const updatePayload = {
      name: name,
      song_ids: selectedSongIds,
      cover_url: coverUrl || (existingPl ? existingPl.cover_url : null)
    };

    const { error } = await supabaseClient
      .from("playlists")
      .update(updatePayload)
      .eq("id", editingPlaylistId);

    createPlaylistBtn.disabled = false;

    if (error) {
      playlistStatus.textContent = `Lỗi cập nhật danh sách: ${error.message}`;
      return;
    }

    const updatedName = name;
    resetPlaylistForm();
    playlistStatus.textContent = `Đã cập nhật danh sách "${updatedName}"!`;
    await fetchPlaylists();
    return;
  }

  const { error } = await supabaseClient.from("playlists").insert([
    {
      name: name,
      cover_url: coverUrl,
      song_ids: selectedSongIds
    }
  ]);

  createPlaylistBtn.disabled = false;

  if (error) {
    playlistStatus.textContent = `Lỗi tạo danh sách: ${error.message}`;
    return;
  }

  resetPlaylistForm();
  playlistStatus.textContent = `Đã tạo danh sách "${name}"!`;
  await fetchPlaylists();
});

// --- Khởi chạy ---
async function initApp() {
  audioPlayer.volume = Number(volumeBar.value) || 0.8;
  const savedState = restorePlayerPreferences();
  isArtistRouteActive = resolveRouteFromLocation();
  loadArtistProfile();
  syncViewVisibility();
  updateUsernameUI();

  await fetchReleases();
  await fetchPlaylists();
  await fetchComments();

    const params = new URLSearchParams(window.location.search);
  const sharedSongId = params.get("song");

  if (sharedSongId) {
    const sharedIdx = allSongs.findIndex((s) => Number(s.id) === Number(sharedSongId));
    if (sharedIdx >= 0) {
      activePlaylistId = null;
      activeQueue = [...allSongs];
      loadSong(sharedIdx, false);
      showToast(`Đang mở: ${allSongs[sharedIdx].title}`);
      return;
    }
  }


  if (savedState && savedState.songId) {
    if (savedState.playlistId) {
      const matchedPl = playlists.find((p) => Number(p.id) === Number(savedState.playlistId));
      if (matchedPl) {
        activePlaylistId = matchedPl.id;
        activeQueue = getSongsForPlaylist(matchedPl);
        renderPlaylists();
      }
    }
    const idx = activeQueue.findIndex((s) => Number(s.id) === Number(savedState.songId));
    if (idx >= 0) {
      loadSong(idx, false);
      if (typeof savedState.currentTime === "number" && savedState.currentTime > 0) {
        audioPlayer.addEventListener(
          "loadedmetadata",
          () => {
            if (savedState.currentTime < audioPlayer.duration) {
              audioPlayer.currentTime = savedState.currentTime;
            }
          },
          { once: true }
        );
      }
    }
  }
}

initApp();
