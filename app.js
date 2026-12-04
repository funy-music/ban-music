// DÁN ANON PUBLIC KEY TỪ SUPABASE VÀO DÒNG DƯỚI
const SUPABASE_URL = "https://stxexofvniiefcrxdwua.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_iYkFqIKK0Stdk7XMwUoFOA_b0V2TCSJ";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const DEFAULT_COVER = "B.jpg";
const USERNAME_STORAGE_KEY = "ban_music_username";

let allSongs = [];
let activeQueue = [];
let activePlaylistId = null;
let currentSongIndex = 0;
let currentSelectedSong = null;
let playlists = [];
let allComments = [];
let searchQuery = "";
let currentUsername = localStorage.getItem(USERNAME_STORAGE_KEY) || "";

// Phần tử username & lời chào
const usernameModal = document.getElementById("usernameModal");
const usernameInput = document.getElementById("usernameInput");
const usernameOkBtn = document.getElementById("usernameOkBtn");
const usernameError = document.getElementById("usernameError");
const welcomeBanner = document.getElementById("welcomeBanner");
const changeUsernameBtn = document.getElementById("changeUsernameBtn");

// Phần tử giao diện trình phát & mục hiển thị
const songSearchInput = document.getElementById("songSearchInput");
const songListEl = document.getElementById("songList");
const showAllReleasesBtn = document.getElementById("showAllReleasesBtn");
const playlistGridEl = document.getElementById("playlistGrid");
const audioPlayer = document.getElementById("audioPlayer");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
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

// Phần tử Admin: đăng nhạc, quản lý bài, tạo & quản lý danh sách, quản lý bình luận
const adminPanel = document.getElementById("adminPanel");
const closeAdminBtn = document.getElementById("closeAdminBtn");
const songTitleInput = document.getElementById("songTitle");
const songArtistInput = document.getElementById("songArtist");
const audioFileInput = document.getElementById("audioFile");
const coverFileInput = document.getElementById("coverFile");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const manageSongListEl = document.getElementById("manageSongList");

const playlistNameInput = document.getElementById("playlistName");
const playlistCoverFileInput = document.getElementById("playlistCoverFile");
const playlistSongPickerEl = document.getElementById("playlistSongPicker");
const createPlaylistBtn = document.getElementById("createPlaylistBtn");
const playlistStatus = document.getElementById("playlistStatus");
const managePlaylistListEl = document.getElementById("managePlaylistList");
const adminCommentListEl = document.getElementById("adminCommentList");

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Xử lý username lần đầu vào trang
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

// Hotkey bí mật: Ctrl + Shift + U để mở/đóng Admin Panel
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "u") {
    e.preventDefault();
    adminPanel.classList.toggle("hidden");
  }
});

closeAdminBtn.addEventListener("click", () => {
  adminPanel.classList.add("hidden");
});

// Làm sạch tên file để tránh lỗi tiếng Việt có dấu / ký tự đặc biệt trên Supabase Storage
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

// 1. Tải danh sách bài hát, danh sách phát & bình luận từ Supabase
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
  if (activePlaylistId === null) {
    activeQueue = [...allSongs];
  } else {
    const currentPl = playlists.find((p) => p.id === activePlaylistId);
    if (currentPl) {
      activeQueue = getSongsForPlaylist(currentPl);
    } else {
      activePlaylistId = null;
      activeQueue = [...allSongs];
    }
  }

  if (currentSelectedSong) {
    currentSelectedSong = allSongs.find((s) => s.id === currentSelectedSong.id) || null;
  }

  renderReleases();
  renderManageList();
  renderPlaylistSongPicker();
  renderCommentsForSelectedSong();
  renderAdminComments();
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
  renderPlaylists();
  renderManagePlaylists();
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
}

function getSongsForPlaylist(playlist) {
  const ids = Array.isArray(playlist.song_ids) ? playlist.song_ids : [];
  return ids
    .map((id) => allSongs.find((s) => Number(s.id) === Number(id)))
    .filter(Boolean);
}

function getFilteredSongs() {
  const baseList = activePlaylistId !== null ? activeQueue : allSongs;
  const q = searchQuery.trim().toLowerCase();
  if (!q) return baseList;

  return baseList.filter((song) => {
    const title = (song.title || "").toLowerCase();
    const artist = (song.artist || "").toLowerCase();
    return title.includes(q) || artist.includes(q);
  });
}

// 2. Hiển thị danh sách bài hát dạng hàng ngang với ảnh bìa nhỏ
function renderReleases() {
  songListEl.innerHTML = "";
  const listToShow = getFilteredSongs();
  showAllReleasesBtn.classList.toggle("hidden", activePlaylistId === null && !searchQuery.trim());

  if (listToShow.length === 0) {
    if (searchQuery.trim()) {
      songListEl.innerHTML = `<p class="status-text">Không tìm thấy bài hát nào khớp với "${escapeHtml(searchQuery.trim())}".</p>`;
    } else if (activePlaylistId !== null) {
      songListEl.innerHTML = `<p class="status-text">Danh sách này chưa có bài hát nào.</p>`;
    } else {
      songListEl.innerHTML = `<p class="status-text">Chưa có bài hát nào. Bấm Ctrl + Shift + U để đăng bài đầu tiên.</p>`;
    }
    return;
  }

  listToShow.forEach((song) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "song-row";

    const isCurrentSong = currentSelectedSong && currentSelectedSong.id === song.id && audioPlayer.src;
    if (isCurrentSong) {
      row.classList.add("active");
    }

    const coverImg = escapeHtml(song.cover_url || DEFAULT_COVER);
    const isPlayingNow = isCurrentSong && !audioPlayer.paused;

    row.innerHTML = `
      <img class="song-row-cover" src="${coverImg}" alt="${escapeHtml(song.title)}">
      <div class="song-row-meta">
        <div class="song-row-title">${escapeHtml(song.title)}</div>
        <div class="song-row-artist">${escapeHtml(song.artist)}</div>
      </div>
      <span class="song-row-play" aria-hidden="true">${isPlayingNow ? "⏸" : "▶"}</span>
    `;

    row.addEventListener("click", () => {
      activeQueue = [...listToShow];
      const indexInQueue = activeQueue.findIndex((item) => item.id === song.id);
      loadSong(indexInQueue >= 0 ? indexInQueue : 0);
      playSong();
    });

    songListEl.appendChild(row);
  });
}

if (songSearchInput) {
  songSearchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderReleases();
  });
}

// Hiển thị mục Danh sách nằm dưới Bản phát hành mới nhất
function renderPlaylists() {
  playlistGridEl.innerHTML = "";

  if (playlists.length === 0) {
    playlistGridEl.innerHTML = `<p class="status-text">Chưa có danh sách nào.</p>`;
    return;
  }

  playlists.forEach((pl) => {
    const card = document.createElement("div");
    card.className = "song-card";
    if (activePlaylistId === pl.id) {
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
        loadSong(0);
        playSong();
      }
    });

    playlistGridEl.appendChild(card);
  });
}

showAllReleasesBtn.addEventListener("click", () => {
  activePlaylistId = null;
  searchQuery = "";
  if (songSearchInput) songSearchInput.value = "";
  activeQueue = [...allSongs];
  renderPlaylists();
  renderReleases();
});

// 3. Bình luận trong bài hát đang chọn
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
    div.innerHTML = `
      <div class="comment-top">
        <span class="comment-author">${escapeHtml(cmt.username)}</span>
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

// Hiển thị toàn bộ bình luận cho bro trong Admin Panel để xem & xóa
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
      <button class="btn-delete">Xóa</button>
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

// 4. Hiển thị danh sách chọn bài khi tạo danh sách mới trong Admin
function renderPlaylistSongPicker() {
  playlistSongPickerEl.innerHTML = "";

  if (allSongs.length === 0) {
    playlistSongPickerEl.innerHTML = `<p class="status-text">Chưa có bài hát nào để chọn.</p>`;
    return;
  }

  allSongs.forEach((song) => {
    const label = document.createElement("label");
    label.className = "picker-item";
    label.innerHTML = `
      <input type="checkbox" value="${escapeHtml(song.id)}">
      <span>${escapeHtml(song.title)} - ${escapeHtml(song.artist)}</span>
    `;
    playlistSongPickerEl.appendChild(label);
  });
}

// 5. Hiển thị danh sách bài đã đăng trong Admin Panel để xóa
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
      <button class="btn-delete" data-id="${escapeHtml(song.id)}">Xóa</button>
    `;

    const delBtn = item.querySelector(".btn-delete");
    delBtn.addEventListener("click", () => deleteSong(song, delBtn));

    manageSongListEl.appendChild(item);
  });
}

// Hiển thị các danh sách đã tạo trong Admin Panel để xóa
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
      <button class="btn-delete">Xóa</button>
    `;

    const delBtn = item.querySelector(".btn-delete");
    delBtn.addEventListener("click", () => deletePlaylist(pl, delBtn));

    managePlaylistListEl.appendChild(item);
  });
}

// Tách đường dẫn file trong bucket 'music' từ public URL
function extractStoragePath(publicUrl) {
  if (!publicUrl) return null;
  const marker = "/object/public/music/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split("?")[0]);
}

// Xóa bài hát khỏi database và dọn file trên bucket 'music'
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

  if (currentSelectedSong && currentSelectedSong.id === song.id) {
    currentSelectedSong = null;
  }

  if (audioPlayer.src === song.audio_url) {
    pauseSong();
    audioPlayer.src = "";
    currentTitleEl.textContent = "Chưa chọn bài nào";
    currentArtistEl.textContent = "---";
    currentCoverEl.src = "B.jpg";
  }

  uploadStatus.textContent = `Đã xóa "${song.title}".`;
  await fetchReleases();
  await fetchComments();
  renderPlaylists();
  renderManagePlaylists();
}

// Xóa danh sách phát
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

  if (activePlaylistId === pl.id) {
    activePlaylistId = null;
    activeQueue = [...allSongs];
    renderReleases();
  }

  playlistStatus.textContent = `Đã xóa danh sách "${pl.name}".`;
  fetchPlaylists();
}

// 6. Nạp và phát nhạc
function loadSong(index) {
  if (!activeQueue[index]) return;
  currentSongIndex = index;
  const song = activeQueue[index];
  currentSelectedSong = song;
  audioPlayer.src = song.audio_url;
  currentCoverEl.src = song.cover_url || DEFAULT_COVER;
  currentTitleEl.textContent = song.title;
  currentArtistEl.textContent = song.artist;
  renderReleases();
  renderCommentsForSelectedSong();
}

function playSong() {
  audioPlayer.play();
  playPauseBtn.textContent = "⏸";
  renderReleases();
}

function pauseSong() {
  audioPlayer.pause();
  playPauseBtn.textContent = "▶";
  renderReleases();
}

playPauseBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  if (!audioPlayer.src) {
    loadSong(0);
    playSong();
    return;
  }
  audioPlayer.paused ? playSong() : pauseSong();
});

prevBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  currentSongIndex = (currentSongIndex - 1 + activeQueue.length) % activeQueue.length;
  loadSong(currentSongIndex);
  playSong();
});

nextBtn.addEventListener("click", () => {
  if (activeQueue.length === 0) return;
  currentSongIndex = (currentSongIndex + 1) % activeQueue.length;
  loadSong(currentSongIndex);
  playSong();
});

audioPlayer.addEventListener("ended", () => {
  nextBtn.click();
});

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

audioPlayer.addEventListener("timeupdate", () => {
  const { currentTime, duration } = audioPlayer;
  progressBar.value = (currentTime / duration) * 100 || 0;
  currentTimeEl.textContent = formatTime(currentTime);
  durationEl.textContent = formatTime(duration);
});

progressBar.addEventListener("input", () => {
  audioPlayer.currentTime = (progressBar.value / 100) * audioPlayer.duration;
});

volumeBar.addEventListener("input", () => {
  audioPlayer.volume = volumeBar.value;
});

// 7. Tải file nhạc + ảnh bìa lên bucket 'music' và lưu vào bảng 'songs'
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

// 8. Tạo danh sách phát mới (tên + ảnh + bài hát đã phát hành)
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
  playlistStatus.textContent = "Đang tạo danh sách...";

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

  playlistNameInput.value = "";
  playlistCoverFileInput.value = "";
  checkedBoxes.forEach((cb) => {
    cb.checked = false;
  });
  playlistStatus.textContent = `Đã tạo danh sách "${name}"!`;
  fetchPlaylists();
});

// Khởi chạy
async function initApp() {
  updateUsernameUI();
  await fetchReleases();
  await fetchPlaylists();
  await fetchComments();
}

initApp();
