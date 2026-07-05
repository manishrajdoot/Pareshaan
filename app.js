/**
 * PARESHAAN - Main Application Script
 * Made by Manish Rajdoot
 * Version 3.0.0
 */

'use strict';

// =============================================
// APP STATE & STORAGE
// =============================================

const APP_KEY = 'pareshaan_data';
const APP_VERSION = '9.0.0';

const defaultState = {
  tasks: [],
  alarms: [],
  reminders: [],
  taskTemplates: [],
  notificationHistory: [],
  badges: [],
  notes: [],
  account: {
    registered: false,
    loggedIn: false,
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    mobile: '',
    dob: '',
    country: '',
    state: '',
    address: '',
    pinCodeAddr: '',
    passwordHash: '',
    securityQuestion: '',
    securityAnswerHash: ''
  },
  settings: {
    theme: 'dark',
    accentColor: 'purple',
    language: 'en',
    userName: '',
    setupComplete: false,
    soundEnabled: true,
    dailyReminder: false,
    dailyReminderTime: '08:00',
    notificationsEnabled: false,
    snoozeMinutes: 5,
    maxSnoozes: 3,
    dismissChallenge: 'none',
    volumeRamp: false,
    pinEnabled: false,
    pinCode: '',
    lastBackupPrompt: 0,
    fontSize: 'medium',
    highContrast: false,
    dailyGoal: 0,
    weeklyGoal: 0,
    onboardingSeen: false,
    pinSecurityOnboarded: false,
    dailyQuote: null
  }
};

let state = loadState();
let editingTaskId = null;
let editingAlarmId = null;
let editingReminderId = null;
let activeAlarmAudio = null;
let activeAlarmInterval = null;
let alarmCheckInterval = null;
let confirmCallback = null;
let deferredInstallPrompt = null;
let selectedDays = [];
let taskSearchQuery = '';
let taskSortMode = 'default';
let lastDeleted = null;
let undoTimeout = null;
let newServiceWorker = null;
let modalSubtasks = [];
let modalAttachments = [];
let pendingCustomSound = null;
let bulkMode = false;
let selectedTaskIds = new Set();
let calendarViewDate = new Date();
let calendarSelectedDate = null;
let calendarMode = 'month';
let locationWatchId = null;
let sessionUnlocked = false;
let draggedTaskId = null;
let swipeStartX = 0;
let swipeCurrentCard = null;
let pomodoroTimers = {}; // taskId -> { intervalId, startedAt, seconds }
let activeChallengeAnswer = null;
let alarmSnoozeCount = 0;
let currentAlarmVolumeInterval = null;
let mediaRecorderRef = null;
let speechRecognitionRef = null;

// =============================================
// TRANSLATIONS (EN / HI)
// =============================================

const TRANSLATIONS = {
  en: {
    tagline: 'Stay on track. Stay focused.',
    tab_tasks: 'Tasks', tab_alarms: 'Alarms', tab_reminders: 'Reminders',
    tab_calendar: 'Calendar', tab_insights: 'Insights', tab_settings: 'Settings', tab_about: 'About',
    my_tasks: '📋 My Tasks', add_task: '+ Add Task',
    my_alarms: '⏰ Alarms', add_alarm: '+ Add Alarm',
    daily_reminders: '🔔 Daily Reminders', add_reminder: '+ Add Reminder',
    calendar_title: '📅 Calendar', insights_title: '📊 Insights', settings_title: '⚙️ Settings',
    search_placeholder: 'Search tasks or tags...',
    select_btn: '☑ Select', cancel_btn: 'Cancel', done_btn: 'Done',
    complete_btn: '✅ Complete', delete_btn: '🗑️ Delete',
    empty_tasks_title: 'No tasks yet!', empty_tasks_desc: 'Add your first task and get started.',
    empty_search_title: 'No matching tasks!', empty_search_desc: 'Try a different search term.',
    empty_alarms_title: 'No alarms yet!', empty_alarms_desc: 'Set your first alarm.',
    empty_reminders_title: 'No reminders yet!', empty_reminders_desc: 'Add your first reminder.',
    daily_morning: 'Daily Morning Reminder', daily_morning_desc: 'Get reminded every morning',
    week_progress: 'Overall Progress'
  },
  hi: {
    tagline: 'काम पर ध्यान दो, फोकस में रहो।',
    tab_tasks: 'कार्य', tab_alarms: 'अलार्म', tab_reminders: 'रिमाइंडर',
    tab_calendar: 'कैलेंडर', tab_insights: 'जानकारी', tab_settings: 'सेटिंग्स', tab_about: 'ऐप के बारे में',
    my_tasks: '📋 मेरे कार्य', add_task: '+ कार्य जोड़ें',
    my_alarms: '⏰ अलार्म', add_alarm: '+ अलार्म जोड़ें',
    daily_reminders: '🔔 रोज़ के रिमाइंडर', add_reminder: '+ रिमाइंडर जोड़ें',
    calendar_title: '📅 कैलेंडर', insights_title: '📊 जानकारी', settings_title: '⚙️ सेटिंग्स',
    search_placeholder: 'कार्य या टैग खोजें...',
    select_btn: '☑ चुनें', cancel_btn: 'रद्द करें', done_btn: 'हो गया',
    complete_btn: '✅ पूरा करें', delete_btn: '🗑️ हटाएं',
    empty_tasks_title: 'अभी कोई कार्य नहीं!', empty_tasks_desc: 'अपना पहला कार्य जोड़ें और शुरू करें।',
    empty_search_title: 'कोई मेल खाता कार्य नहीं!', empty_search_desc: 'कोई और शब्द खोजें।',
    empty_alarms_title: 'अभी कोई अलार्म नहीं!', empty_alarms_desc: 'अपना पहला अलार्म सेट करें।',
    empty_reminders_title: 'अभी कोई रिमाइंडर नहीं!', empty_reminders_desc: 'अपना पहला रिमाइंडर जोड़ें।',
    daily_morning: 'सुबह का रिमाइंडर', daily_morning_desc: 'हर सुबह याद दिलाया जाएगा',
    week_progress: 'कुल प्रगति'
  }
};

function t(key) {
  const lang = state.settings.language || 'en';
  return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || TRANSLATIONS.en[key] || key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.documentElement.lang = state.settings.language === 'hi' ? 'hi' : 'en';
}

// =============================================
// UTILITY FUNCTIONS
// =============================================

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function loadState() {
  try {
    const saved = localStorage.getItem(APP_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const merged = { ...defaultState, ...parsed, settings: { ...defaultState.settings, ...parsed.settings } };
      merged.taskTemplates = merged.taskTemplates || [];
      merged.notificationHistory = merged.notificationHistory || [];
      merged.badges = merged.badges || [];
      merged.notes = merged.notes || [];
      merged.account = { ...defaultState.account, ...(parsed.account || {}) };
      merged.tasks = (merged.tasks || []).map((task, i) => ({
        subtasks: [], tags: [], link: '', recurrence: 'none', order: i,
        dependsOn: null, timeSpentSeconds: 0, attachments: [],
        recurrenceEndType: 'never', recurrenceEndDate: '', recurrenceEndCount: 0, occurrenceCount: 0,
        ...task
      }));
      merged.alarms = (merged.alarms || []).map(alarm => ({
        group: '', customSound: null, customSoundName: '',
        ...alarm
      }));
      merged.reminders = (merged.reminders || []).map(reminder => ({
        locationEnabled: false, locationLat: null, locationLng: null, locationRadius: 300, locationLabel: '',
        ...reminder
      }));
      return merged;
    }
  } catch (e) { console.warn('State load error:', e); }
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  try {
    localStorage.setItem(APP_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('State save error:', e);
    showToast('⚠️', 'Storage is full — try removing a custom alarm sound.');
  }
}

function formatTime12(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isOverdue(dateStr, timeStr) {
  if (!dateStr) return false;
  const now = new Date();
  const due = new Date(dateStr + (timeStr ? `T${timeStr}` : 'T23:59:59'));
  return due < now;
}

function getDayName(dayIndex) {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayIndex];
}

function getTodayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function dateStringFromDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function addDaysToDateString(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return dateStringFromDate(d);
}

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// =============================================
// QUICK NOTES (side notes, like a sticky-notes widget)
// =============================================

const NOTE_COLORS = ['yellow', 'pink', 'blue', 'green', 'purple'];

function renderNoteMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/```([\s\S]+?)```/g, '<pre>$1</pre>');
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/^&gt; (.+)$/gm, '<span class="note-quote">$1</span>');
  html = html.replace(/^# (.+)$/gm, '<strong class="note-heading">$1</strong>');
  html = html.replace(/^- \[ \] (.+)$/gm, '☐ $1');
  html = html.replace(/^- \[x\] (.+)$/gim, '☑ $1');
  html = html.replace(/^- (.+)$/gm, '• $1');
  html = html.replace(/^\d+\. (.+)$/gm, '‣ $1');
  html = html.replace(/\n/g, '<br>');
  return html;
}

let editingNoteId = null;
let noteSearchQuery = '';
let noteSortMode = 'newest';

function renderNotes() {
  const container = document.getElementById('notes-grid');
  const empty = document.getElementById('notes-empty');
  if (!container) return;
  let notes = [...(state.notes || [])];

  if (noteSearchQuery.trim()) {
    const q = noteSearchQuery.trim().toLowerCase();
    notes = notes.filter(n => n.text.toLowerCase().includes(q));
  }

  switch (noteSortMode) {
    case 'oldest': notes.sort((a, b) => a.createdAt - b.createdAt); break;
    case 'color': notes.sort((a, b) => a.color.localeCompare(b.color)); break;
    default: notes.sort((a, b) => b.createdAt - a.createdAt);
  }
  // Pinned notes always float to the top, regardless of sort mode
  notes.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (notes.length === 0) {
    if (empty) empty.style.display = 'block';
    container.innerHTML = '';
    return;
  }
  if (empty) empty.style.display = 'none';

  container.innerHTML = notes.map(note => `
    <div class="sticky-note note-${note.color} ${note.pinned ? 'pinned' : ''}" data-id="${note.id}">
      <div class="note-top-actions">
        <button class="note-pin ${note.pinned ? 'active' : ''}" data-id="${note.id}" title="${note.pinned ? 'Unpin' : 'Pin'}">📌</button>
        <button class="note-edit" data-id="${note.id}" title="Edit">✏️</button>
        <button class="note-delete" data-id="${note.id}" title="Delete">✕</button>
      </div>
      <p class="note-text">${renderNoteMarkdown(note.text)}</p>
      <span class="note-time">${new Date(note.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
    </div>
  `).join('');
}

function insertMarkdownToken(token, wrap) {
  const textarea = document.getElementById('new-note-input');
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.substring(start, end);
  const insertion = wrap ? `${token}${selected || 'text'}${token}` : `${token}${selected}`;
  textarea.value = textarea.value.substring(0, start) + insertion + textarea.value.substring(end);
  textarea.focus();
  const cursorPos = start + insertion.length;
  textarea.setSelectionRange(cursorPos, cursorPos);
  updateNoteWordCount();
}

function updateNoteWordCount() {
  const textarea = document.getElementById('new-note-input');
  const counter = document.getElementById('note-word-count');
  if (!textarea || !counter) return;
  const text = textarea.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  counter.textContent = `${words} word${words === 1 ? '' : 's'} · ${text.length}/500`;
}

function addQuickNote() {
  const input = document.getElementById('new-note-input');
  const text = input?.value.trim();
  if (!text) return;
  const activeColorBtn = document.querySelector('.note-color-btn.active');
  const color = activeColorBtn ? activeColorBtn.dataset.color : 'yellow';

  if (editingNoteId) {
    const note = state.notes.find(n => n.id === editingNoteId);
    if (note) { note.text = text; note.color = color; }
    editingNoteId = null;
    document.getElementById('add-note-btn').textContent = '+ Add';
    showToast('✅', 'Note updated!');
  } else {
    state.notes.unshift({ id: generateId(), text, color, pinned: false, createdAt: Date.now() });
    showToast('📝', 'Note added!');
  }

  saveState();
  if (input) input.value = '';
  updateNoteWordCount();
  renderNotes();
}

function startEditingNote(id) {
  const note = state.notes.find(n => n.id === id);
  if (!note) return;
  editingNoteId = id;
  const input = document.getElementById('new-note-input');
  if (input) { input.value = note.text; input.focus(); }
  document.querySelectorAll('.note-color-btn').forEach(b => b.classList.toggle('active', b.dataset.color === note.color));
  const addBtn = document.getElementById('add-note-btn');
  if (addBtn) addBtn.textContent = '💾 Update';
  updateNoteWordCount();
}

function toggleNotePin(id) {
  const note = state.notes.find(n => n.id === id);
  if (!note) return;
  note.pinned = !note.pinned;
  saveState();
  renderNotes();
}

function deleteQuickNote(id) {
  state.notes = state.notes.filter(n => n.id !== id);
  saveState();
  renderNotes();
}

// =============================================
// PRO BACKGROUND MUSIC PLAYER (YouTube, used from Notes)
// =============================================

let ytPlayer = null;
let ytApiReady = false;
let ytApiLoadFailed = false;
let musicQueue = []; // [{ id, title }]
let musicQueueIndex = -1;
let ytProgressInterval = null;
let ytIsSeeking = false;

window.onYouTubeIframeAPIReady = function () { ytApiReady = true; };
// If the API script can't load at all (blocked network, offline, file:// testing,
// an ad-blocker, etc.), fail gracefully instead of hanging forever.
setTimeout(() => { if (!ytApiReady) ytApiLoadFailed = true; }, 8000);

function extractYouTubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && id.length >= 10) return id.slice(0, 11);
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (u.pathname === '/watch' && u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11);
      const m = u.pathname.match(/\/(embed|shorts|live)\/([\w-]{11})/);
      if (m) return m[2];
    }
  } catch (e) { /* not a valid URL, fall through to regex below */ }

  const patterns = [/[?&]v=([\w-]{11})/, /youtu\.be\/([\w-]{11})/, /\/(?:embed|shorts|live)\/([\w-]{11})/];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function formatPlayerTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function addToMusicQueue() {
  const input = document.getElementById('youtube-url-input');
  const url = input?.value.trim();
  const id = extractYouTubeId(url);
  if (!id) { showToast('❌', "Couldn't read a video ID from that link — try copying it again"); return; }

  musicQueue.push({ id, title: 'Loading title...' });
  renderMusicQueue();
  if (input) input.value = '';

  if (musicQueueIndex === -1) {
    playQueueIndex(musicQueue.length - 1);
  } else {
    showToast('➕', 'Added to queue');
  }
}

function renderMusicQueue() {
  const list = document.getElementById('music-queue-list');
  if (!list) return;
  if (musicQueue.length === 0) { list.innerHTML = ''; return; }
  list.innerHTML = musicQueue.map((track, i) => `
    <div class="queue-item ${i === musicQueueIndex ? 'playing' : ''}" data-index="${i}">
      <img src="https://img.youtube.com/vi/${track.id}/default.jpg" alt="" class="queue-thumb" />
      <span class="queue-title">${escapeHtml(track.title || track.id)}</span>
      ${i === musicQueueIndex ? '<span class="queue-playing-icon">🎵</span>' : ''}
      <button class="queue-remove" data-index="${i}" title="Remove">✕</button>
    </div>
  `).join('');
}

function playQueueIndex(index) {
  if (index < 0 || index >= musicQueue.length) return;
  musicQueueIndex = index;
  const track = musicQueue[index];
  document.getElementById('youtube-player-bar')?.classList.remove('hidden');
  document.getElementById('youtube-player-bar')?.classList.add('loading');
  const label = document.getElementById('youtube-track-label');
  if (label) label.textContent = '🎵 Loading...';
  document.getElementById('youtube-thumb').src = `https://img.youtube.com/vi/${track.id}/default.jpg`;
  renderMusicQueue();

  const createOrLoad = () => {
    if (ytPlayer && ytPlayer.loadVideoById) {
      ytPlayer.loadVideoById(track.id);
    } else {
      ytPlayer = new YT.Player('youtube-iframe-container', {
        height: '1', width: '1',
        videoId: track.id,
        playerVars: { autoplay: 1 },
        events: {
          onReady: (e) => {
            e.target.playVideo();
            e.target.setVolume(parseInt(document.getElementById('youtube-volume')?.value || '70', 10));
            startProgressPolling();
          },
          onStateChange: handleYtStateChange,
          onError: handleYtError
        }
      });
    }
  };

  if (ytApiReady && window.YT && window.YT.Player) {
    createOrLoad();
  } else if (ytApiLoadFailed) {
    showToast('❌', 'Music player could not load (no internet, or this browser/site blocked YouTube). Try opening Pareshaan over https:// instead of a local file.');
    document.getElementById('youtube-player-bar')?.classList.add('hidden');
  } else {
    const check = setInterval(() => {
      if (window.YT && window.YT.Player) { clearInterval(check); createOrLoad(); }
      if (ytApiLoadFailed) {
        clearInterval(check);
        showToast('❌', 'Music player could not load — check your internet connection.');
        document.getElementById('youtube-player-bar')?.classList.add('hidden');
      }
    }, 300);
  }
}

function handleYtStateChange(e) {
  const bar = document.getElementById('youtube-player-bar');
  const label = document.getElementById('youtube-track-label');
  const btn = document.getElementById('youtube-playpause-btn');
  bar?.classList.remove('loading');

  if (e.data === YT.PlayerState.PLAYING) {
    if (btn) btn.textContent = '⏸️';
    const data = ytPlayer.getVideoData ? ytPlayer.getVideoData() : null;
    if (data && data.title && musicQueue[musicQueueIndex]) {
      musicQueue[musicQueueIndex].title = data.title;
      if (label) label.textContent = `🎵 ${data.title}`;
      renderMusicQueue();
    }
  } else if (e.data === YT.PlayerState.PAUSED) {
    if (btn) btn.textContent = '▶️';
  } else if (e.data === YT.PlayerState.ENDED) {
    playNextInQueue();
  }
}

function handleYtError() {
  showToast('❌', "This video can't be played (embedding may be disabled) — skipping to the next one");
  playNextInQueue();
}

function startProgressPolling() {
  if (ytProgressInterval) clearInterval(ytProgressInterval);
  ytProgressInterval = setInterval(() => {
    if (!ytPlayer || !ytPlayer.getCurrentTime || ytIsSeeking) return;
    const current = ytPlayer.getCurrentTime() || 0;
    const duration = ytPlayer.getDuration() || 0;
    const fill = document.getElementById('youtube-progress-fill');
    const seek = document.getElementById('youtube-seek');
    if (duration > 0) {
      const pct = (current / duration) * 100;
      if (fill) fill.style.width = `${pct}%`;
      if (seek) seek.value = pct;
    }
    const timeLabel = document.getElementById('youtube-time-label');
    if (timeLabel) timeLabel.textContent = `${formatPlayerTime(current)} / ${formatPlayerTime(duration)}`;
  }, 1000);
}

function seekMusicTo(percent) {
  if (!ytPlayer || !ytPlayer.getDuration) return;
  const duration = ytPlayer.getDuration() || 0;
  ytPlayer.seekTo((percent / 100) * duration, true);
}

function setMusicVolume(vol) {
  if (ytPlayer && ytPlayer.setVolume) ytPlayer.setVolume(vol);
  const icon = document.getElementById('youtube-volume-icon');
  if (icon) icon.textContent = vol == 0 ? '🔇' : vol < 50 ? '🔉' : '🔊';
}

function toggleYouTubePlayback() {
  if (!ytPlayer || !ytPlayer.getPlayerState) return;
  const playerState = ytPlayer.getPlayerState();
  if (playerState === YT.PlayerState.PLAYING) ytPlayer.pauseVideo();
  else ytPlayer.playVideo();
}

function playNextInQueue() {
  if (musicQueueIndex < musicQueue.length - 1) playQueueIndex(musicQueueIndex + 1);
  else stopYouTubeMusic();
}

function playPrevInQueue() {
  if (musicQueueIndex > 0) playQueueIndex(musicQueueIndex - 1);
}

function removeFromQueue(index) {
  musicQueue.splice(index, 1);
  if (index === musicQueueIndex) {
    stopYouTubeMusic();
  } else if (index < musicQueueIndex) {
    musicQueueIndex--;
  }
  renderMusicQueue();
}

function stopYouTubeMusic() {
  if (ytPlayer && ytPlayer.stopVideo) ytPlayer.stopVideo();
  if (ytProgressInterval) clearInterval(ytProgressInterval);
  musicQueueIndex = -1;
  document.getElementById('youtube-player-bar')?.classList.add('hidden');
  renderMusicQueue();
}

function toggleMusicPlayerExpanded() {
  document.getElementById('youtube-player-bar')?.classList.toggle('expanded');
}

function openNotesPanel() {
  editingNoteId = null;
  const addBtn = document.getElementById('add-note-btn');
  if (addBtn) addBtn.textContent = '+ Add';
  updateNoteWordCount();
  renderNotes();
  document.getElementById('notes-modal')?.classList.remove('hidden');
}

// =============================================
// DAILY MOTIVATIONAL QUOTES
// =============================================

const LOCAL_QUOTES = [
  { text: "Small steps every day lead to big changes.", author: "Unknown" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Progress, not perfection.", author: "Unknown" },
  { text: "Do something today that your future self will thank you for.", author: "Unknown" },
  { text: "A little progress each day adds up to big results.", author: "Unknown" },
  { text: "Your only limit is your mind.", author: "Unknown" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Well begun is half done.", author: "Aristotle" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "Success is the sum of small efforts repeated daily.", author: "Robert Collier" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
  { text: "Believe you can, and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Every accomplishment starts with the decision to try.", author: "Unknown" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
  { text: "Great things never come from comfort zones.", author: "Unknown" },
  { text: "Dream it. Wish it. Do it.", author: "Unknown" },
  { text: "Wake up with determination, go to bed with satisfaction.", author: "Unknown" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "Don't wait for opportunity. Create it.", author: "Unknown" },
  { text: "Little things make big days.", author: "Unknown" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "You are never too old to set a new goal.", author: "C.S. Lewis" },
  { text: "One day or day one. You decide.", author: "Unknown" },
  { text: "What you do today can improve all your tomorrows.", author: "Ralph Marston" },
  { text: "Consistency is what transforms average into excellence.", author: "Unknown" },
  { text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe" },
  { text: "Energy and persistence conquer all things.", author: "Benjamin Franklin" }
];

function getDayOfYear() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / (1000 * 60 * 60 * 24));
}

function getLocalDailyQuote() {
  const idx = getDayOfYear() % LOCAL_QUOTES.length;
  return LOCAL_QUOTES[idx];
}

async function loadDailyQuote() {
  const today = getTodayDateString();
  const cached = state.settings.dailyQuote;

  if (cached && cached.date === today) {
    renderQuoteCard(cached.text, cached.author);
    return;
  }

  // Show a local quote immediately so the card never looks empty, then
  // try to refresh with a fresh online quote for today.
  const fallback = getLocalDailyQuote();
  renderQuoteCard(fallback.text, fallback.author);

  try {
    const res = await fetch('https://api.quotable.io/random?tags=motivational|inspirational|success&maxLength=110');
    if (!res.ok) throw new Error('quote fetch failed');
    const data = await res.json();
    if (data && data.content) {
      state.settings.dailyQuote = { text: data.content, author: data.author || 'Unknown', date: today };
      saveState();
      renderQuoteCard(data.content, data.author || 'Unknown');
      return;
    }
    throw new Error('bad response');
  } catch (e) {
    // Offline or API unavailable — keep the local fallback quote for today
    state.settings.dailyQuote = { text: fallback.text, author: fallback.author, date: today };
    saveState();
  }
}

function renderQuoteCard(text, author) {
  const textEl = document.getElementById('quote-text');
  const authorEl = document.getElementById('quote-author');
  if (textEl) textEl.textContent = `"${text}"`;
  if (authorEl) authorEl.textContent = `— ${author}`;
}

// =============================================
// ATTACHMENT STORAGE (IndexedDB — for real files)
// =============================================

const AttachmentDB = {
  dbName: 'pareshaan_attachments',
  storeName: 'files',
  dbPromise: null,

  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB not supported')); return; }
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.dbPromise;
  },

  async save(id, name, type, blob) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).put({ id, name, type, blob, size: blob.size, createdAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async get(id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async delete(id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async openFile(id) {
    const record = await this.get(id);
    if (!record) { showToast('❌', 'Attachment not found'); return; }
    const url = URL.createObjectURL(record.blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
};

// =============================================
// AUDIO ENGINE
// =============================================

const AudioEngine = {
  ctx: null,
  customAudioEl: null,
  masterGain: null,
  volumeRampInterval: null,

  getCtx() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch(e) { return null; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  getMasterGain(ctx) {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  },

  startVolumeRamp(durationSeconds = 25) {
    this.resetVolumeRamp();
    const ctx = this.getCtx();
    if (ctx) {
      const master = this.getMasterGain(ctx);
      master.gain.setValueAtTime(0.15, ctx.currentTime);
      master.gain.linearRampToValueAtTime(1, ctx.currentTime + durationSeconds);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = 0.15;
      let step = 0;
      const totalSteps = 20;
      this.volumeRampInterval = setInterval(() => {
        step++;
        this.customAudioEl.volume = Math.min(1, 0.15 + (0.85 * step / totalSteps));
        if (step >= totalSteps) clearInterval(this.volumeRampInterval);
      }, (durationSeconds * 1000) / totalSteps);
    }
  },

  resetVolumeRamp() {
    if (this.volumeRampInterval) clearInterval(this.volumeRampInterval);
    if (this.masterGain) this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    if (this.masterGain) this.masterGain.gain.setValueAtTime(1, this.ctx ? this.ctx.currentTime : 0);
    if (this.customAudioEl) this.customAudioEl.volume = 1;
  },

  playBell(repeat = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const play = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.getMasterGain(ctx));
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    };
    play();
    if (repeat) return setInterval(play, 1200);
  },

  playBeep(repeat = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const play = () => {
      [0, 0.3, 0.6].forEach(offset => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(this.getMasterGain(ctx));
        osc.type = 'square';
        osc.frequency.setValueAtTime(1000, ctx.currentTime + offset);
        gain.gain.setValueAtTime(0.3, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.2);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.2);
      });
    };
    play();
    if (repeat) return setInterval(play, 1500);
  },

  playChime(repeat = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const notes = [523, 659, 784, 1047];
    const play = () => {
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(this.getMasterGain(ctx));
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
        gain.gain.setValueAtTime(0.4, ctx.currentTime + i * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.6);
        osc.start(ctx.currentTime + i * 0.15);
        osc.stop(ctx.currentTime + i * 0.15 + 0.6);
      });
    };
    play();
    if (repeat) return setInterval(play, 2000);
  },

  playDigital(repeat = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const play = () => {
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(this.getMasterGain(ctx));
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i % 2 === 0 ? 800 : 600, ctx.currentTime + i * 0.1);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.08);
        osc.start(ctx.currentTime + i * 0.1);
        osc.stop(ctx.currentTime + i * 0.1 + 0.08);
      }
    };
    play();
    if (repeat) return setInterval(play, 1800);
  },

  playCustom(dataUrl, repeat = false) {
    if (!this.customAudioEl) {
      this.customAudioEl = document.getElementById('custom-alarm-audio');
    }
    const el = this.customAudioEl;
    if (!el) return null;
    el.src = dataUrl;
    el.loop = !!repeat;
    el.currentTime = 0;
    el.volume = 1;
    el.play().catch(() => {});
    return 'custom';
  },

  stopCustom() {
    if (this.volumeRampInterval) clearInterval(this.volumeRampInterval);
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.currentTime = 0;
      this.customAudioEl.volume = 1;
    }
  },

  playSound(type, repeat = false, customDataUrl = null) {
    if (customDataUrl) return this.playCustom(customDataUrl, repeat);
    switch(type) {
      case 'bell': return this.playBell(repeat);
      case 'beep': return this.playBeep(repeat);
      case 'chime': return this.playChime(repeat);
      case 'digital': return this.playDigital(repeat);
      default: return this.playBell(repeat);
    }
  },

  playNotificationSound() {
    if (state.settings.soundEnabled === false) return;
    this.playChime(false);
  },

  playClick() {
    if (state.settings.soundEnabled === false) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getMasterGain(ctx));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(700, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
  },

  playToggle(isOn) {
    if (state.settings.soundEnabled === false) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getMasterGain(ctx));
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 500 : 380, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 780 : 260, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.14);
  },

  stopInterval(intervalId) {
    if (intervalId && intervalId !== 'custom') clearInterval(intervalId);
    if (intervalId === 'custom') this.stopCustom();
  }
};

// =============================================
// VIBRATION ENGINE
// =============================================

const VibrationEngine = {
  vibrate(pattern) {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  },
  alarmVibrate() {
    this.vibrate([500, 200, 500, 200, 500, 200, 1000]);
  },
  notificationVibrate() {
    this.vibrate([200, 100, 200]);
  },
  successVibrate() {
    this.vibrate([100, 50, 100]);
  },
  stopVibrate() {
    if ('vibrate' in navigator) navigator.vibrate(0);
  }
};

// =============================================
// NOTIFICATIONS
// =============================================

const NotificationManager = {
  async requestPermission() {
    if (!('Notification' in window)) {
      showToast('❌', 'Notifications are not supported in this browser');
      return false;
    }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') {
      showToast('❌', 'Notifications are blocked. Allow them in your browser settings.');
      return false;
    }
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      state.settings.notificationsEnabled = true;
      saveState();
      showToast('✅', 'Notifications enabled!');
      VibrationEngine.successVibrate();
      return true;
    }
    return false;
  },

  show(title, body, options = {}) {
    if (Notification.permission !== 'granted') return;
    const notif = new Notification(title, {
      body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-72.png',
      vibrate: [200, 100, 200],
      tag: options.tag || 'pareshaan',
      requireInteraction: options.requireInteraction || false,
      ...options
    });
    notif.onclick = () => { window.focus(); notif.close(); };
    return notif;
  },

  showViaServiceWorker(title, body, tag) {
    logNotificationHistory(title, body);
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SHOW_NOTIFICATION',
        title, body, tag
      });
    } else {
      this.show(title, body, { tag });
    }
  }
};

function logNotificationHistory(title, body) {
  state.notificationHistory = state.notificationHistory || [];
  state.notificationHistory.unshift({ title, body, timestamp: Date.now() });
  if (state.notificationHistory.length > 50) state.notificationHistory.length = 50;
  saveState();
}

// =============================================
// FIRST-TIME PIN SECURITY SETUP (captcha + guidelines)
// =============================================

let pinSetupStep = 'pin'; // 'captcha' | 'guidelines' | 'pin'
let pinCaptchaAnswer = null;

function beginPinSetupFlow() {
  if (state.settings.pinSecurityOnboarded) {
    pinSetupStep = 'pin';
  } else {
    pinSetupStep = 'captcha';
    generatePinCaptcha();
  }
  renderPinSetupStep();
}

function generatePinCaptcha() {
  const a = Math.floor(Math.random() * 40) + 5;
  const b = Math.floor(Math.random() * 30) + 3;
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let answer;
  if (op === '+') answer = a + b;
  else if (op === '-') answer = a - b;
  else answer = a * b;
  pinCaptchaAnswer = answer;
  const qEl = document.getElementById('pin-captcha-question');
  if (qEl) qEl.textContent = `${a} ${op} ${b} = ?`;
  const inputEl = document.getElementById('pin-captcha-input');
  if (inputEl) inputEl.value = '';
  document.getElementById('pin-captcha-error')?.classList.add('hidden');
}

function verifyPinCaptcha() {
  const input = document.getElementById('pin-captcha-input');
  if (parseInt(input?.value, 10) === pinCaptchaAnswer) {
    pinSetupStep = 'guidelines';
    renderPinSetupStep();
  } else {
    document.getElementById('pin-captcha-error')?.classList.remove('hidden');
    generatePinCaptcha();
    VibrationEngine.vibrate([100, 50, 100]);
  }
}

function checkGuidelinesComplete() {
  const boxes = document.querySelectorAll('.guideline-check');
  const allChecked = Array.from(boxes).every(b => b.checked);
  const btn = document.getElementById('guidelines-continue-btn');
  if (btn) btn.disabled = !allChecked;
}

function proceedFromGuidelines() {
  state.settings.pinSecurityOnboarded = true;
  saveState();
  pinSetupStep = 'pin';
  renderPinSetupStep();
}

function renderPinSetupStep() {
  document.getElementById('pin-captcha-step')?.classList.toggle('hidden', pinSetupStep !== 'captcha');
  document.getElementById('pin-guidelines-step')?.classList.toggle('hidden', pinSetupStep !== 'guidelines');
  document.getElementById('pin-entry-step')?.classList.toggle('hidden', pinSetupStep !== 'pin');
}

// =============================================
// PIN LOCK
// =============================================

const PinLock = {
  isLockedNow() {
    return state.settings.pinEnabled && !!state.settings.pinCode && !sessionUnlocked;
  },

  showLockScreen() {
    const overlay = document.getElementById('pin-lock-overlay');
    if (overlay) overlay.classList.remove('hidden');
    document.getElementById('app')?.classList.add('hidden');
    document.getElementById('splash-screen')?.classList.add('hidden');
    setTimeout(() => document.getElementById('pin-input')?.focus(), 200);
  },

  hideLockScreen() {
    document.getElementById('pin-lock-overlay')?.classList.add('hidden');
  },

  verify(code) {
    if (code === state.settings.pinCode) {
      sessionUnlocked = true;
      this.hideLockScreen();
      const errEl = document.getElementById('pin-error');
      if (errEl) errEl.classList.add('hidden');
      const input = document.getElementById('pin-input');
      if (input) input.value = '';
      proceedToApp();
      return true;
    }
    const errEl = document.getElementById('pin-error');
    if (errEl) errEl.classList.remove('hidden');
    VibrationEngine.vibrate([100, 50, 100, 50, 100]);
    const input = document.getElementById('pin-input');
    if (input) { input.value = ''; input.focus(); }
    return false;
  }
};

// =============================================
// AUTH SYSTEM (local-only signup / login / logout)
// =============================================

let signupStep = 1;
const SIGNUP_TOTAL_STEPS = 5;
let signupQuoteInterval = null;

async function hashText(text) {
  try {
    const enc = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    // Extremely old browsers without SubtleCrypto: fall back to a simple
    // (non-cryptographic) hash so the flow still works.
    let h = 0;
    for (let i = 0; i < text.length; i++) { h = ((h << 5) - h) + text.charCodeAt(i); h |= 0; }
    return 'fallback-' + h;
  }
}

function proceedToApp() {
  startAppAfterUnlock();
}

function startAuthFlow() {
  document.getElementById('splash-screen')?.classList.add('hidden');
  if (!state.account.registered) {
    showSignupPage();
  } else if (!state.account.loggedIn) {
    showLoginPage();
  } else if (PinLock.isLockedNow()) {
    PinLock.showLockScreen();
  } else {
    startAppAfterUnlock();
  }
}

// ---------- Signup ----------

function showSignupPage() {
  signupStep = 1;
  renderSignupStep();
  document.getElementById('signup-overlay')?.classList.remove('hidden');
  startSignupQuoteRotator();
}

function startSignupQuoteRotator() {
  const el = document.getElementById('signup-quote');
  if (!el) return;
  const setRandomQuote = () => {
    const q = LOCAL_QUOTES[Math.floor(Math.random() * LOCAL_QUOTES.length)];
    el.style.opacity = '0';
    setTimeout(() => {
      el.textContent = `"${q.text}"`;
      el.style.opacity = '1';
    }, 300);
  };
  setRandomQuote();
  if (signupQuoteInterval) clearInterval(signupQuoteInterval);
  signupQuoteInterval = setInterval(setRandomQuote, 3500);
}

function stopSignupQuoteRotator() {
  if (signupQuoteInterval) { clearInterval(signupQuoteInterval); signupQuoteInterval = null; }
}

function renderSignupStep() {
  for (let i = 1; i <= SIGNUP_TOTAL_STEPS; i++) {
    document.getElementById(`signup-step-${i}`)?.classList.toggle('hidden', i !== signupStep);
  }
  document.querySelectorAll('.signup-progress-dot').forEach((dot, i) => {
    dot.classList.toggle('active', i < signupStep);
  });
  if (signupStep === SIGNUP_TOTAL_STEPS) generateCaptcha('signup');
}

function validateSignupStep(step) {
  if (step === 1) {
    const first = document.getElementById('signup-firstname').value.trim();
    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const mobile = document.getElementById('signup-mobile').value.trim();
    if (!first) { showToast('⚠️', 'First name is required'); return false; }
    if (!username || username.length < 3) { showToast('⚠️', 'Username must be at least 3 characters'); return false; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { showToast('⚠️', 'Enter a valid email'); return false; }
    if (!/^\d{7,15}$/.test(mobile)) { showToast('⚠️', 'Enter a valid mobile number'); return false; }
    return true;
  }
  if (step === 2) {
    const dob = document.getElementById('signup-dob').value;
    const country = document.getElementById('signup-country').value.trim();
    if (!dob) { showToast('⚠️', 'Date of birth is required'); return false; }
    if (!country) { showToast('⚠️', 'Country is required'); return false; }
    return true;
  }
  if (step === 3) {
    const pass = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-password-confirm').value;
    const question = document.getElementById('signup-security-question').value;
    const answer = document.getElementById('signup-security-answer').value.trim();
    if (pass.length < 6) { showToast('⚠️', 'Password must be at least 6 characters'); return false; }
    if (pass !== confirm) { showToast('⚠️', 'Passwords do not match'); return false; }
    if (!question) { showToast('⚠️', 'Pick a security question'); return false; }
    if (!answer) { showToast('⚠️', 'Answer your security question'); return false; }
    return true;
  }
  if (step === 4) {
    const pin = document.getElementById('signup-pin').value;
    const confirm = document.getElementById('signup-pin-confirm').value;
    if (!/^\d{4}$/.test(pin)) { showToast('⚠️', 'App lock PIN must be exactly 4 digits'); return false; }
    if (pin !== confirm) { showToast('⚠️', "PINs don't match"); return false; }
    return true;
  }
  return true;
}

function signupNextStep() {
  if (!validateSignupStep(signupStep)) return;
  if (signupStep < SIGNUP_TOTAL_STEPS) {
    signupStep++;
    renderSignupStep();
  }
}

function signupPrevStep() {
  if (signupStep > 1) {
    signupStep--;
    renderSignupStep();
  }
}

async function finalizeSignup() {
  const input = document.getElementById('signup-captcha-input');
  if (!verifyCaptchaValue('signup', input?.value)) {
    document.getElementById('signup-captcha-error')?.classList.remove('hidden');
    generateCaptcha('signup');
    VibrationEngine.vibrate([100, 50, 100]);
    return;
  }

  const passwordHash = await hashText(document.getElementById('signup-password').value);
  const securityAnswerHash = await hashText(document.getElementById('signup-security-answer').value.trim().toLowerCase());
  const pin = document.getElementById('signup-pin').value;

  state.account = {
    registered: true,
    loggedIn: true,
    firstName: document.getElementById('signup-firstname').value.trim(),
    lastName: document.getElementById('signup-lastname').value.trim(),
    username: document.getElementById('signup-username').value.trim(),
    email: document.getElementById('signup-email').value.trim(),
    mobile: document.getElementById('signup-mobile').value.trim(),
    dob: document.getElementById('signup-dob').value,
    country: document.getElementById('signup-country').value.trim(),
    state: document.getElementById('signup-state').value.trim(),
    address: document.getElementById('signup-address').value.trim(),
    pinCodeAddr: document.getElementById('signup-pincode').value.trim(),
    passwordHash,
    securityQuestion: document.getElementById('signup-security-question').value,
    securityAnswerHash
  };
  state.settings.userName = state.account.firstName;
  state.settings.pinEnabled = true;
  state.settings.pinCode = pin;
  state.settings.pinSecurityOnboarded = true;
  sessionUnlocked = true;
  saveState();

  stopSignupQuoteRotator();
  document.getElementById('signup-overlay')?.classList.add('hidden');
  showToast('🎉', `Welcome to Pareshaan, ${state.account.firstName}!`);
  startAppAfterUnlock();
}

// ---------- Login ----------

function showLoginPage() {
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('login-error')?.classList.add('hidden');
  document.getElementById('login-forgot-panel')?.classList.add('hidden');
  document.getElementById('login-overlay')?.classList.remove('hidden');
}

async function attemptLogin() {
  const idValue = document.getElementById('login-username').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const validId = idValue === state.account.username.toLowerCase() || idValue === state.account.email.toLowerCase();
  const passHash = await hashText(password);

  if (validId && passHash === state.account.passwordHash) {
    state.account.loggedIn = true;
    sessionUnlocked = true;
    saveState();
    document.getElementById('login-overlay')?.classList.add('hidden');
    showToast('👋', `Welcome back, ${state.account.firstName}!`);
    startAppAfterUnlock();
  } else {
    document.getElementById('login-error')?.classList.remove('hidden');
    VibrationEngine.vibrate([100, 50, 100]);
  }
}

function showForgotPassword() {
  const panel = document.getElementById('login-forgot-panel');
  panel?.classList.remove('hidden');
  const qEl = document.getElementById('forgot-question-text');
  if (qEl) qEl.textContent = state.account.securityQuestion || 'No security question set.';
  document.getElementById('forgot-new-password-fields')?.classList.add('hidden');
}

async function verifySecurityAnswer() {
  const answer = document.getElementById('forgot-answer-input').value.trim().toLowerCase();
  const hash = await hashText(answer);
  if (hash === state.account.securityAnswerHash) {
    document.getElementById('forgot-new-password-fields')?.classList.remove('hidden');
    showToast('✅', 'Verified! Set a new password below.');
  } else {
    showToast('❌', 'That answer doesn\'t match our records');
  }
}

async function resetForgottenPassword() {
  const pass = document.getElementById('forgot-new-password').value;
  const confirm = document.getElementById('forgot-new-password-confirm').value;
  if (pass.length < 6) { showToast('⚠️', 'Password must be at least 6 characters'); return; }
  if (pass !== confirm) { showToast('⚠️', 'Passwords do not match'); return; }
  state.account.passwordHash = await hashText(pass);
  saveState();
  showToast('✅', 'Password updated — please log in.');
  document.getElementById('login-forgot-panel')?.classList.add('hidden');
}

function logoutAccount() {
  showConfirm('Log out of Pareshaan?', () => {
    state.account.loggedIn = false;
    sessionUnlocked = false;
    saveState();
    document.getElementById('app')?.classList.add('hidden');
    showLoginPage();
  });
}

// ---------- Generic math captcha (shared by signup & PIN flows) ----------

let captchaAnswers = {};

function generateCaptcha(prefix) {
  const a = Math.floor(Math.random() * 40) + 5;
  const b = Math.floor(Math.random() * 30) + 3;
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let answer;
  if (op === '+') answer = a + b;
  else if (op === '-') answer = a - b;
  else answer = a * b;
  captchaAnswers[prefix] = answer;
  const qEl = document.getElementById(`${prefix}-captcha-question`);
  if (qEl) qEl.textContent = `${a} ${op} ${b} = ?`;
  const inputEl = document.getElementById(`${prefix}-captcha-input`);
  if (inputEl) inputEl.value = '';
  document.getElementById(`${prefix}-captcha-error`)?.classList.add('hidden');
}

function verifyCaptchaValue(prefix, inputValue) {
  return parseInt(inputValue, 10) === captchaAnswers[prefix];
}

// =============================================
// ALARM SYSTEM
// =============================================

const AlarmSystem = {
  start() {
    if (alarmCheckInterval) clearInterval(alarmCheckInterval);
    alarmCheckInterval = setInterval(() => this.check(), 10000);
    this.check();
  },

  check() {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const currentDay = now.getDay();

    state.alarms.forEach(alarm => {
      if (!alarm.active) return;
      if (alarm.time !== currentTime) return;
      const lastFired = alarm.lastFired;
      const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      if (lastFired === todayKey) return;
      if (alarm.days.length > 0 && !alarm.days.includes(currentDay)) return;

      alarm.lastFired = todayKey;
      saveState();
      this.ring(alarm);
    });

    state.reminders.forEach(reminder => {
      if (!reminder.active) return;
      if (!reminder.time) return;
      if (reminder.time !== currentTime) return;

      const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      if (reminder.lastFired === todayKey) return;

      if (reminder.date && reminder.date !== getTodayDateString()) {
        if (reminder.repeat === 'once') return;
      }

      if (reminder.repeat === 'weekdays' && (currentDay === 0 || currentDay === 6)) return;
      if (reminder.repeat === 'weekly') {
        const reminderDay = reminder.date ? new Date(reminder.date + 'T00:00:00').getDay() : -1;
        if (reminderDay !== currentDay) return;
      }

      reminder.lastFired = todayKey;
      if (reminder.repeat === 'once') reminder.active = false;
      saveState();
      this.fireReminder(reminder);
    });

    state.tasks.forEach(task => {
      if (task.done || !task.reminder || !task.time || !task.date) return;
      if (task.date !== getTodayDateString()) return;
      if (task.time !== currentTime) return;
      const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      if (task.reminderFired === todayKey) return;

      task.reminderFired = todayKey;
      saveState();
      this.fireTaskReminder(task);
    });
  },

  ring(alarm) {
    currentRingingAlarm = alarm;
    alarmSnoozeCount = 0;
    const modal = document.getElementById('alarm-ring-modal');
    const labelEl = document.getElementById('ring-label');
    const timeEl = document.getElementById('ring-time');
    if (modal && labelEl && timeEl) {
      labelEl.textContent = alarm.label || '⏰ Alarm!';
      timeEl.textContent = formatTime12(alarm.time);
      modal.classList.remove('hidden');
    }
    hideDismissChallenge();
    updateSnoozeButtonState();

    if (activeAlarmInterval) AudioEngine.stopInterval(activeAlarmInterval);
    activeAlarmInterval = AudioEngine.playSound(alarm.sound || 'bell', true, alarm.customSound || null);

    if (state.settings.volumeRamp) AudioEngine.startVolumeRamp(25);

    if (alarm.vibrate !== false) {
      VibrationEngine.alarmVibrate();
      activeAlarmInterval && setTimeout(() => VibrationEngine.alarmVibrate(), 2000);
    }

    NotificationManager.showViaServiceWorker(
      `⏰ ${alarm.label || 'Alarm'}`,
      `Time: ${formatTime12(alarm.time)} — Wake up!`,
      'alarm-ring'
    );
  },

  fireReminder(reminder) {
    AudioEngine.playNotificationSound();
    VibrationEngine.notificationVibrate();
    NotificationManager.showViaServiceWorker(
      `🔔 ${reminder.title}`,
      reminder.message || 'It\'s time for your reminder!',
      'reminder-' + reminder.id
    );
    showToast('🔔', reminder.title);
  },

  fireTaskReminder(task) {
    AudioEngine.playNotificationSound();
    VibrationEngine.notificationVibrate();
    NotificationManager.showViaServiceWorker(
      `📋 Task Reminder: ${task.title}`,
      task.desc || 'This task is due now!',
      'task-' + task.id
    );
    showToast('📋', `Task: ${task.title}`);
  },

  stopRinging() {
    if (activeAlarmInterval) {
      AudioEngine.stopInterval(activeAlarmInterval);
      activeAlarmInterval = null;
    }
    AudioEngine.resetVolumeRamp();
    VibrationEngine.stopVibrate();
    document.getElementById('alarm-ring-modal')?.classList.add('hidden');
    hideDismissChallenge();
    currentRingingAlarm = null;
  },

  attemptStop() {
    const challenge = state.settings.dismissChallenge;
    if (challenge === 'math') {
      showMathChallenge();
      return;
    }
    if (challenge === 'shake') {
      showShakeChallenge();
      return;
    }
    this.stopRinging();
  },

  snooze() {
    const max = state.settings.maxSnoozes || 0;
    if (max > 0 && alarmSnoozeCount >= max) {
      showToast('⚠️', `Snooze limit reached (${max}) — solve the challenge to stop.`);
      this.attemptStop();
      return;
    }
    alarmSnoozeCount++;
    this.stopRinging();
    const mins = state.settings.snoozeMinutes || 5;
    const snoozeTime = new Date(Date.now() + mins * 60 * 1000);
    const h = String(snoozeTime.getHours()).padStart(2,'0');
    const m = String(snoozeTime.getMinutes()).padStart(2,'0');
    showToast('😴', `Snoozed! Will ring again at ${h}:${m}`);
  }
};

let currentRingingAlarm = null;

// =============================================
// ALARM DISMISS CHALLENGE
// =============================================

function updateSnoozeButtonState() {
  const btn = document.getElementById('snooze-btn');
  const max = state.settings.maxSnoozes || 0;
  if (btn) {
    btn.disabled = max > 0 && alarmSnoozeCount >= max;
    btn.textContent = max > 0 ? `😴 Snooze (${Math.max(0, max - alarmSnoozeCount)} left)` : '😴 Snooze';
  }
}

function showMathChallenge() {
  const a = Math.floor(Math.random() * 20) + 5;
  const b = Math.floor(Math.random() * 15) + 3;
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let answer;
  if (op === '+') answer = a + b;
  else if (op === '-') answer = a - b;
  else answer = a * b;
  activeChallengeAnswer = answer;

  const box = document.getElementById('dismiss-challenge-box');
  const question = document.getElementById('challenge-question');
  if (question) question.textContent = `${a} ${op} ${b} = ?`;
  const input = document.getElementById('challenge-answer-input');
  if (input) { input.value = ''; }
  box?.classList.remove('hidden');
  document.getElementById('shake-challenge-box')?.classList.add('hidden');
  setTimeout(() => input?.focus(), 200);
}

function checkMathChallengeAnswer() {
  const input = document.getElementById('challenge-answer-input');
  if (!input) return;
  if (parseInt(input.value, 10) === activeChallengeAnswer) {
    hideDismissChallenge();
    AlarmSystem.stopRinging();
  } else {
    showToast('❌', 'Wrong answer, try again!');
    VibrationEngine.vibrate([100, 50, 100]);
    input.value = '';
    input.focus();
  }
}

let shakeCount = 0;
let shakeHandlerRef = null;

function showShakeChallenge() {
  shakeCount = 0;
  document.getElementById('dismiss-challenge-box')?.classList.add('hidden');
  const box = document.getElementById('shake-challenge-box');
  box?.classList.remove('hidden');
  updateShakeProgress();

  const startListening = () => {
    if (shakeHandlerRef) window.removeEventListener('devicemotion', shakeHandlerRef);
    let lastShakeTime = 0;
    shakeHandlerRef = (e) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      const now = Date.now();
      if (magnitude > 28 && now - lastShakeTime > 400) {
        lastShakeTime = now;
        shakeCount++;
        updateShakeProgress();
        if (shakeCount >= 10) {
          window.removeEventListener('devicemotion', shakeHandlerRef);
          hideDismissChallenge();
          AlarmSystem.stopRinging();
        }
      }
    };
    window.addEventListener('devicemotion', shakeHandlerRef);
  };

  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    DeviceMotionEvent.requestPermission().then(result => {
      if (result === 'granted') startListening();
      else showToast('❌', 'Motion permission denied — use the tap button instead');
    }).catch(() => {});
  } else if ('DeviceMotionEvent' in window) {
    startListening();
  } else {
    document.getElementById('shake-fallback-note')?.classList.remove('hidden');
  }
}

function updateShakeProgress() {
  const label = document.getElementById('shake-progress-label');
  if (label) label.textContent = `${shakeCount} / 10 shakes`;
  const fill = document.getElementById('shake-progress-fill');
  if (fill) fill.style.width = `${Math.min(100, (shakeCount / 10) * 100)}%`;
}

function tapAsShake() {
  shakeCount++;
  updateShakeProgress();
  if (shakeCount >= 10) {
    hideDismissChallenge();
    AlarmSystem.stopRinging();
  }
}

function hideDismissChallenge() {
  document.getElementById('dismiss-challenge-box')?.classList.add('hidden');
  document.getElementById('shake-challenge-box')?.classList.add('hidden');
  document.getElementById('shake-fallback-note')?.classList.add('hidden');
  if (shakeHandlerRef) { window.removeEventListener('devicemotion', shakeHandlerRef); shakeHandlerRef = null; }
  shakeCount = 0;
  activeChallengeAnswer = null;
}

// =============================================
// LOCATION-BASED REMINDERS (foreground only)
// =============================================

const LocationReminders = {
  start() {
    if (!('geolocation' in navigator)) return;
    const hasLocationReminders = state.reminders.some(r => r.active && r.locationEnabled && r.locationLat != null);
    if (!hasLocationReminders) { this.stop(); return; }
    if (locationWatchId != null) return;

    locationWatchId = navigator.geolocation.watchPosition(
      (pos) => this.check(pos.coords.latitude, pos.coords.longitude),
      () => { /* permission denied or unavailable, silently ignore */ },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 }
    );
  },

  stop() {
    if (locationWatchId != null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(locationWatchId);
      locationWatchId = null;
    }
  },

  check(lat, lng) {
    const todayKey = getTodayDateString();
    state.reminders.forEach(reminder => {
      if (!reminder.active || !reminder.locationEnabled || reminder.locationLat == null) return;
      if (reminder.locationLastFired === todayKey) return;
      const dist = haversineDistance(lat, lng, reminder.locationLat, reminder.locationLng);
      if (dist <= (reminder.locationRadius || 300)) {
        reminder.locationLastFired = todayKey;
        saveState();
        AudioEngine.playNotificationSound();
        VibrationEngine.notificationVibrate();
        NotificationManager.showViaServiceWorker(
          `📍 ${reminder.title}`,
          reminder.message || `You're near ${reminder.locationLabel || 'your reminder location'}!`,
          'location-' + reminder.id
        );
        showToast('📍', reminder.title);
      }
    });
  }
};

// =============================================
// DAILY REMINDER SCHEDULER
// =============================================

function scheduleDailyReminder() {
  if (!state.settings.dailyReminder) return;
  const time = state.settings.dailyReminderTime || '08:00';
  const [h, m] = time.split(':').map(Number);
  const now = new Date();
  let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const delay = next - now;
  setTimeout(() => {
    AudioEngine.playNotificationSound();
    VibrationEngine.notificationVibrate();
    NotificationManager.showViaServiceWorker(
      '🌅 Pareshaan — Good Morning!',
      `You have ${state.tasks.filter(t => !t.done).length} tasks pending today. Let's get started!`,
      'daily-reminder'
    );
    showToast('🌅', 'Daily reminder fired!');
    scheduleDailyReminder();
  }, delay);
}

// =============================================
// TOAST NOTIFICATION
// =============================================

let toastTimeout = null;

function showToast(icon, msg, duration = 3000, showUndo = false) {
  const toast = document.getElementById('toast');
  const toastIcon = document.getElementById('toast-icon');
  const toastMsg = document.getElementById('toast-msg');
  const undoBtn = document.getElementById('toast-undo');
  if (!toast) return;
  toastIcon.textContent = icon;
  toastMsg.textContent = msg;
  toast.classList.remove('hidden');
  if (undoBtn) undoBtn.classList.toggle('hidden', !showUndo);
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
    if (showUndo) lastDeleted = null;
  }, duration);
}

function undoLastDelete() {
  if (!lastDeleted) return;
  const { type, item, index } = lastDeleted;
  const arr = state[type];
  const insertAt = Math.min(index, arr.length);
  arr.splice(insertAt, 0, item);
  saveState();
  lastDeleted = null;
  if (toastTimeout) clearTimeout(toastTimeout);
  document.getElementById('toast')?.classList.add('hidden');

  if (type === 'tasks') { renderTasks(getCurrentFilter()); updateStats(); }
  if (type === 'alarms') { renderAlarms(); updateStats(); }
  if (type === 'reminders') { renderReminders(); }
  showToast('↩️', 'Restored!');
}

// =============================================
// CONFIRM DIALOG
// =============================================

function showConfirm(msg, callback) {
  const modal = document.getElementById('confirm-modal');
  const msgEl = document.getElementById('confirm-msg');
  if (!modal || !msgEl) return;
  msgEl.textContent = msg;
  confirmCallback = callback;
  modal.classList.remove('hidden');
}

// =============================================
// THEME & ACCENT COLOR
// =============================================

const ACCENT_COLORS = {
  purple: { primary: '#7c3aed', light: '#9d5cf5', dark: '#5b21b6', accent: '#ec4899' },
  blue:   { primary: '#2563eb', light: '#60a5fa', dark: '#1e3a8a', accent: '#06b6d4' },
  green:  { primary: '#059669', light: '#34d399', dark: '#065f46', accent: '#84cc16' },
  pink:   { primary: '#db2777', light: '#f472b6', dark: '#9d174d', accent: '#f59e0b' },
  orange: { primary: '#ea580c', light: '#fb923c', dark: '#9a3412', accent: '#eab308' }
};

function applyAccentColor(name) {
  const colors = ACCENT_COLORS[name] || ACCENT_COLORS.purple;
  const root = document.documentElement.style;
  root.setProperty('--primary', colors.primary);
  root.setProperty('--primary-light', colors.light);
  root.setProperty('--primary-dark', colors.dark);
  root.setProperty('--accent', colors.accent);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = theme === 'dark' ? '#0f0f1a' : '#f0f4ff';
}

function toggleTheme() {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme(state.settings.theme);
  saveState();
  showToast(state.settings.theme === 'dark' ? '🌙' : '☀️', `${state.settings.theme === 'dark' ? 'Dark' : 'Light'} mode on!`);
}

// =============================================
// LIVE CLOCK
// =============================================

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = `${h}:${m}:${s}`;

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayEl = document.getElementById('live-day');
  if (dayEl) dayEl.textContent = days[now.getDay()];

  const dateEl = document.getElementById('current-date');
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  }
}

// =============================================
// STATS & STREAK
// =============================================

function updateStats() {
  const total = state.tasks.length;
  const done = state.tasks.filter(t => t.done).length;
  const pending = total - done;
  const alarms = state.alarms.filter(a => a.active).length;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-done').textContent = done;
  document.getElementById('stat-pending').textContent = pending;
  document.getElementById('stat-alarms').textContent = alarms;

  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const fill = document.getElementById('progress-fill');
  const percentLabel = document.getElementById('progress-percent');
  if (fill) fill.style.width = `${percent}%`;
  if (percentLabel) percentLabel.textContent = `${percent}%`;
}

function getCompletionDatesSet() {
  const set = new Set();
  state.tasks.forEach(t => {
    if (t.done && t.completedAt) {
      set.add(dateStringFromDate(new Date(t.completedAt)));
    }
  });
  return set;
}

function getCurrentStreak() {
  const dates = getCompletionDatesSet();
  let streak = 0;
  let cursor = new Date();
  // if nothing done today yet, streak can still count from yesterday backwards
  if (!dates.has(dateStringFromDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dates.has(dateStringFromDate(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getLast7DaysCompletionCounts() {
  const counts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateStringFromDate(d);
    const count = state.tasks.filter(t => t.done && t.completedAt && dateStringFromDate(new Date(t.completedAt)) === key).length;
    counts.push({ date: key, label: d.toLocaleDateString('en-IN', { weekday: 'short' }), count });
  }
  return counts;
}

function getCategoryBreakdown() {
  const catEmoji = { personal: '👤', work: '💼', health: '❤️', study: '📚', finance: '💰', other: '📌' };
  const counts = {};
  state.tasks.forEach(t => {
    const cat = t.category || 'other';
    counts[cat] = (counts[cat] || 0) + 1;
  });
  const total = state.tasks.length || 1;
  return Object.keys(counts).map(cat => ({
    cat, emoji: catEmoji[cat] || '📌', count: counts[cat],
    percent: Math.round((counts[cat] / total) * 100)
  })).sort((a, b) => b.count - a.count);
}

// =============================================
// TASKS
// =============================================

function renderTasks(filter = 'all') {
  const list = document.getElementById('task-list');
  const empty = document.getElementById('tasks-empty');
  if (!list) return;

  let tasks = [...state.tasks];
  const today = getTodayDateString();
  switch (filter) {
    case 'pending': tasks = tasks.filter(t => !t.done); break;
    case 'done': tasks = tasks.filter(t => t.done); break;
    case 'today': tasks = tasks.filter(t => t.date === today); break;
    case 'overdue': tasks = tasks.filter(t => !t.done && isOverdue(t.date, t.time)); break;
    case 'high': tasks = tasks.filter(t => t.priority === 'high'); break;
    case 'medium': tasks = tasks.filter(t => t.priority === 'medium'); break;
    case 'low': tasks = tasks.filter(t => t.priority === 'low'); break;
  }

  if (taskSearchQuery.trim()) {
    const q = taskSearchQuery.trim().toLowerCase();
    tasks = tasks.filter(t =>
      (t.title || '').toLowerCase().includes(q) ||
      (t.desc || '').toLowerCase().includes(q) ||
      (t.tags || []).some(tag => tag.toLowerCase().includes(q))
    );
  }

  const pOrder = { high: 0, medium: 1, low: 2 };
  switch (taskSortMode) {
    case 'newest':
      tasks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      break;
    case 'oldest':
      tasks.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      break;
    case 'priority':
      tasks.sort((a, b) => (pOrder[a.priority] ?? 1) - (pOrder[b.priority] ?? 1));
      break;
    case 'due':
      tasks.sort((a, b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return `${a.date}${a.time || ''}`.localeCompare(`${b.date}${b.time || ''}`);
      });
      break;
    case 'az':
      tasks.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      break;
    case 'manual':
      tasks.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      break;
    default:
      tasks.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (pOrder[a.priority] ?? 1) - (pOrder[b.priority] ?? 1);
      });
  }

  const cards = list.querySelectorAll('.task-card');
  cards.forEach(c => c.remove());

  if (tasks.length === 0) {
    empty.style.display = 'block';
    const emptyTitle = empty.querySelector('h3');
    const emptyDesc = empty.querySelector('p');
    if (taskSearchQuery.trim() && emptyTitle && emptyDesc) {
      emptyTitle.textContent = t('empty_search_title');
      emptyDesc.textContent = t('empty_search_desc');
    } else if (emptyTitle && emptyDesc) {
      emptyTitle.textContent = t('empty_tasks_title');
      emptyDesc.textContent = t('empty_tasks_desc');
    }
    return;
  }
  empty.style.display = 'none';

  const catEmoji = { personal: '👤', work: '💼', health: '❤️', study: '📚', finance: '💰', other: '📌' };
  const recurIcon = { none: '', daily: '🔁 Daily', weekly: '🔁 Weekly', weekdays: '🔁 Weekdays' };
  const dragEnabled = taskSortMode === 'manual' || (taskSortMode === 'default' && filter === 'all' && !taskSearchQuery.trim());

  tasks.forEach(task => {
    const card = document.createElement('div');
    const isSelected = selectedTaskIds.has(task.id);
    const depTask = task.dependsOn ? state.tasks.find(t => t.id === task.dependsOn) : null;
    const isBlocked = depTask && !depTask.done;
    card.className = `task-card priority-${task.priority} ${task.done ? 'completed' : ''} ${bulkMode ? 'bulk-mode' : ''} ${isSelected ? 'selected' : ''} ${isBlocked ? 'blocked' : ''}`;
    card.dataset.id = task.id;

    const overdue = !task.done && isOverdue(task.date, task.time);
    const subtasks = task.subtasks || [];
    const subDone = subtasks.filter(s => s.done).length;
    const tags = task.tags || [];
    const attachments = task.attachments || [];
    const timerRunning = !!pomodoroTimers[task.id];
    const timeSpent = task.timeSpentSeconds || 0;

    const subtasksHtml = subtasks.length > 0 ? `
      <div class="task-subtasks">
        <div class="subtask-progress-label">${subDone}/${subtasks.length} subtasks</div>
        <div class="subtask-mini-list">
          ${subtasks.map(s => `
            <div class="subtask-mini-item ${s.done ? 'done' : ''}" data-task-id="${task.id}" data-sub-id="${s.id}">
              <span class="subtask-mini-check">${s.done ? '☑' : '☐'}</span>
              <span class="subtask-mini-text">${escapeHtml(s.text)}</span>
            </div>
          `).join('')}
        </div>
      </div>` : '';

    const tagsHtml = tags.length > 0
      ? `<div class="task-tags">${tags.map(tag => `<span class="tag-chip">#${escapeHtml(tag)}</span>`).join('')}</div>`
      : '';

    const attachmentsHtml = attachments.length > 0 ? `
      <div class="task-attachments">
        ${attachments.map(a => `
          <button class="attachment-chip open-attachment" data-file-id="${a.id}" title="${escapeHtml(a.name)}">
            ${a.type.startsWith('image/') ? '🖼️' : '📎'} ${escapeHtml(a.name.length > 16 ? a.name.slice(0, 14) + '…' : a.name)}
          </button>
        `).join('')}
      </div>` : '';

    const pomodoroHtml = `
      <div class="task-pomodoro">
        <button class="pomodoro-btn ${timerRunning ? 'running' : ''}" data-id="${task.id}" title="${timerRunning ? 'Stop timer' : 'Start timer'}">
          ${timerRunning ? '⏸️' : '▶️'}
        </button>
        <span class="pomodoro-time" data-id="${task.id}">${formatDuration(timeSpent)}</span>
      </div>`;

    card.innerHTML = `
      <div class="swipe-bg swipe-bg-complete">✅ Complete</div>
      <div class="swipe-bg swipe-bg-delete">🗑️ Delete</div>
      <div class="task-card-inner">
        ${dragEnabled && !bulkMode ? '<span class="drag-handle" draggable="true" title="Drag to reorder">⠿</span>' : ''}
        <div class="task-checkbox ${task.done ? 'checked' : ''} ${isSelected ? 'is-selected' : ''}" data-id="${task.id}" role="button" aria-label="Toggle task"></div>
        <div class="task-body">
          <div class="task-title">${isBlocked ? '🔒 ' : ''}${escapeHtml(task.title)}</div>
          ${task.desc ? `<div class="task-desc">${escapeHtml(task.desc)}</div>` : ''}
          ${isBlocked ? `<div class="task-blocked-note">Waiting on: ${escapeHtml(depTask.title)}</div>` : ''}
          <div class="task-meta">
            <span class="task-badge badge-${task.priority}">${task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢'} ${capitalize(task.priority)}</span>
            ${task.category ? `<span class="task-badge badge-category">${catEmoji[task.category] || '📌'} ${capitalize(task.category)}</span>` : ''}
            ${task.date ? `<span class="task-badge ${overdue ? 'badge-overdue' : 'badge-date'}">${overdue ? '⚠️ Overdue' : '📅'} ${formatDate(task.date)}</span>` : ''}
            ${task.time ? `<span class="task-badge badge-date">⏰ ${formatTime12(task.time)}</span>` : ''}
            ${task.recurrence && task.recurrence !== 'none' ? `<span class="task-badge badge-category">${recurIcon[task.recurrence]}</span>` : ''}
            ${task.link ? `<a class="task-badge badge-link" href="${escapeHtml(task.link)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">🔗 Link</a>` : ''}
          </div>
          ${tagsHtml}
          ${attachmentsHtml}
          ${subtasksHtml}
          ${pomodoroHtml}
        </div>
        <div class="task-actions">
          <button class="task-action-btn edit-task" data-id="${task.id}" title="Edit">✏️</button>
          <button class="task-action-btn delete delete-task" data-id="${task.id}" title="Delete">🗑️</button>
        </div>
      </div>
    `;
    list.appendChild(card);
  });
}

function openTaskModal(taskId = null) {
  editingTaskId = taskId;
  const modal = document.getElementById('task-modal');
  const title = document.getElementById('task-modal-title');
  const today = getTodayDateString();

  populateDependencySelect(taskId);

  if (taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    title.textContent = '✏️ Edit Task';
    document.getElementById('task-title').value = task.title || '';
    document.getElementById('task-desc').value = task.desc || '';
    document.getElementById('task-priority').value = task.priority || 'medium';
    document.getElementById('task-category').value = task.category || 'personal';
    document.getElementById('task-date').value = task.date || '';
    document.getElementById('task-time').value = task.time || '';
    document.getElementById('task-reminder-check').checked = task.reminder || false;
    document.getElementById('task-tags').value = (task.tags || []).join(', ');
    document.getElementById('task-link').value = task.link || '';
    document.getElementById('task-recurrence').value = task.recurrence || 'none';
    document.getElementById('task-depends-on').value = task.dependsOn || '';
    document.getElementById('task-recur-end-type').value = task.recurrenceEndType || 'never';
    document.getElementById('task-recur-end-date').value = task.recurrenceEndDate || '';
    document.getElementById('task-recur-end-count').value = task.recurrenceEndCount || 5;
    modalSubtasks = (task.subtasks || []).map(s => ({ ...s }));
    modalAttachments = (task.attachments || []).map(a => ({ ...a }));
  } else {
    title.textContent = '📋 Add New Task';
    document.getElementById('task-title').value = '';
    document.getElementById('task-desc').value = '';
    document.getElementById('task-priority').value = 'medium';
    document.getElementById('task-category').value = 'personal';
    document.getElementById('task-date').value = today;
    document.getElementById('task-time').value = '';
    document.getElementById('task-reminder-check').checked = false;
    document.getElementById('task-tags').value = '';
    document.getElementById('task-link').value = '';
    document.getElementById('task-recurrence').value = 'none';
    document.getElementById('task-depends-on').value = '';
    document.getElementById('task-recur-end-type').value = 'never';
    document.getElementById('task-recur-end-date').value = '';
    document.getElementById('task-recur-end-count').value = 5;
    modalSubtasks = [];
    modalAttachments = [];
  }

  toggleRecurrenceEndVisibility();
  renderSubtaskEditor();
  renderAttachmentEditor();
  modal.classList.remove('hidden');
  setTimeout(() => document.getElementById('task-title').focus(), 300);
}

function populateDependencySelect(excludeId) {
  const select = document.getElementById('task-depends-on');
  if (!select) return;
  const options = state.tasks.filter(t => t.id !== excludeId && !t.done);
  select.innerHTML = '<option value="">None</option>' +
    options.map(t => `<option value="${t.id}">${escapeHtml(t.title)}</option>`).join('');
}

function toggleRecurrenceEndVisibility() {
  const recurrence = document.getElementById('task-recurrence').value;
  const endWrap = document.getElementById('recurrence-end-wrap');
  endWrap?.classList.toggle('hidden', recurrence === 'none');
  const endType = document.getElementById('task-recur-end-type').value;
  document.getElementById('recur-end-date-field')?.classList.toggle('hidden', endType !== 'date');
  document.getElementById('recur-end-count-field')?.classList.toggle('hidden', endType !== 'count');
}

function renderSubtaskEditor() {
  const container = document.getElementById('subtask-editor-list');
  if (!container) return;
  container.innerHTML = modalSubtasks.map(s => `
    <div class="subtask-edit-row" data-sub-id="${s.id}">
      <span class="subtask-edit-check ${s.done ? 'checked' : ''}" data-sub-id="${s.id}">${s.done ? '☑' : '☐'}</span>
      <input type="text" class="subtask-edit-input" data-sub-id="${s.id}" value="${escapeHtml(s.text)}" maxlength="80" />
      <button class="subtask-edit-remove" data-sub-id="${s.id}" title="Remove">✕</button>
    </div>
  `).join('');
}

function addSubtaskRow() {
  const input = document.getElementById('subtask-new-input');
  const text = input?.value.trim();
  if (!text) return;
  modalSubtasks.push({ id: generateId(), text, done: false });
  input.value = '';
  renderSubtaskEditor();
}

function renderAttachmentEditor() {
  const container = document.getElementById('attachment-editor-list');
  if (!container) return;
  if (modalAttachments.length === 0) {
    container.innerHTML = '<p class="field-hint">No files attached yet.</p>';
    return;
  }
  container.innerHTML = modalAttachments.map(a => `
    <div class="attachment-edit-row" data-file-id="${a.id}">
      <span>${a.type.startsWith('image/') ? '🖼️' : '📎'}</span>
      <span class="attachment-edit-name">${escapeHtml(a.name)}</span>
      <span class="attachment-edit-size">${formatFileSize(a.size)}</span>
      <button class="attachment-edit-remove" data-file-id="${a.id}" title="Remove">✕</button>
    </div>
  `).join('');
}

async function handleAttachmentUpload(files) {
  if (!files || files.length === 0) return;
  for (const file of Array.from(files)) {
    if (file.size > 8 * 1024 * 1024) {
      showToast('⚠️', `${file.name} is too large (max 8 MB)`);
      continue;
    }
    const id = generateId();
    try {
      await AttachmentDB.save(id, file.name, file.type, file);
      modalAttachments.push({ id, name: file.name, type: file.type, size: file.size });
    } catch (e) {
      console.warn('Attachment save error:', e);
      showToast('❌', 'Could not save attachment');
    }
  }
  renderAttachmentEditor();
}

function removeModalAttachment(id) {
  modalAttachments = modalAttachments.filter(a => a.id !== id);
  AttachmentDB.delete(id).catch(() => {});
  renderAttachmentEditor();
}

function saveTask() {
  const title = document.getElementById('task-title').value.trim();
  if (!title) { showToast('⚠️', 'Task title is required!'); return; }

  const tagsRaw = document.getElementById('task-tags').value.trim();
  const tags = tagsRaw ? tagsRaw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10) : [];

  const taskData = {
    title,
    desc: document.getElementById('task-desc').value.trim(),
    priority: document.getElementById('task-priority').value,
    category: document.getElementById('task-category').value,
    date: document.getElementById('task-date').value,
    time: document.getElementById('task-time').value,
    reminder: document.getElementById('task-reminder-check').checked,
    tags,
    link: document.getElementById('task-link').value.trim(),
    recurrence: document.getElementById('task-recurrence').value,
    recurrenceEndType: document.getElementById('task-recur-end-type').value,
    recurrenceEndDate: document.getElementById('task-recur-end-date').value,
    recurrenceEndCount: parseInt(document.getElementById('task-recur-end-count').value, 10) || 5,
    dependsOn: document.getElementById('task-depends-on').value || null,
    subtasks: modalSubtasks.map(s => ({ ...s })),
    attachments: modalAttachments.map(a => ({ ...a })),
    done: false,
    createdAt: Date.now()
  };

  if (editingTaskId) {
    const idx = state.tasks.findIndex(t => t.id === editingTaskId);
    if (idx !== -1) {
      taskData.done = state.tasks[idx].done;
      taskData.createdAt = state.tasks[idx].createdAt;
      taskData.order = state.tasks[idx].order;
      state.tasks[idx] = { ...state.tasks[idx], ...taskData };
    }
    showToast('✅', 'Task updated!');
  } else {
    taskData.id = generateId();
    taskData.order = state.tasks.length;
    state.tasks.unshift(taskData);
    showToast('✅', 'Task added!');
    AudioEngine.playNotificationSound();
    VibrationEngine.successVibrate();
  }

  saveState();
  closeModal('task-modal');
  renderTasks(getCurrentFilter());
  updateStats();
}

function toggleTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  if (!task.done && task.dependsOn) {
    const depTask = state.tasks.find(t => t.id === task.dependsOn);
    if (depTask && !depTask.done) {
      showToast('🔒', `Complete "${depTask.title}" first`);
      return;
    }
  }

  if (pomodoroTimers[id]) stopPomodoro(id);

  task.done = !task.done;
  task.completedAt = task.done ? Date.now() : null;

  if (task.done && task.recurrence && task.recurrence !== 'none' && task.date) {
    task.occurrenceCount = (task.occurrenceCount || 0) + 1;

    let createNext = true;
    if (task.recurrenceEndType === 'count' && task.occurrenceCount >= (task.recurrenceEndCount || 1)) {
      createNext = false;
    }
    if (task.recurrenceEndType === 'date' && task.recurrenceEndDate && task.date >= task.recurrenceEndDate) {
      createNext = false;
    }

    if (createNext) {
      let nextDate = task.date;
      if (task.recurrence === 'daily') nextDate = addDaysToDateString(task.date, 1);
      else if (task.recurrence === 'weekly') nextDate = addDaysToDateString(task.date, 7);
      else if (task.recurrence === 'weekdays') {
        nextDate = addDaysToDateString(task.date, 1);
        let dow = new Date(nextDate + 'T00:00:00').getDay();
        while (dow === 0 || dow === 6) {
          nextDate = addDaysToDateString(nextDate, 1);
          dow = new Date(nextDate + 'T00:00:00').getDay();
        }
      }

      if (task.recurrenceEndType === 'date' && task.recurrenceEndDate && nextDate > task.recurrenceEndDate) {
        createNext = false;
      }

      if (createNext) {
        const clone = {
          ...task,
          id: generateId(),
          date: nextDate,
          done: false,
          completedAt: null,
          reminderFired: null,
          createdAt: Date.now(),
          subtasks: (task.subtasks || []).map(s => ({ ...s, done: false })),
          attachments: [],
          timeSpentSeconds: 0,
          order: state.tasks.length
        };
        state.tasks.push(clone);
      }
    }
  }

  saveState();
  if (task.done) {
    if (state.settings.soundEnabled !== false) AudioEngine.playChime(false);
    VibrationEngine.successVibrate();
    showToast('🎉', 'Task complete! Well done!');
    checkAndAwardBadges();
  }
  renderTasks(getCurrentFilter());
  updateStats();
  renderInsights();
}

function toggleSubtaskDone(taskId, subId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  const sub = (task.subtasks || []).find(s => s.id === subId);
  if (!sub) return;
  sub.done = !sub.done;
  saveState();
  renderTasks(getCurrentFilter());
}

// =============================================
// POMODORO / TIME TRACKER
// =============================================

function togglePomodoro(id) {
  if (pomodoroTimers[id]) stopPomodoro(id);
  else startPomodoro(id);
}

function startPomodoro(id) {
  // Only one timer runs at a time to keep things simple and accurate
  Object.keys(pomodoroTimers).forEach(otherId => stopPomodoro(otherId));

  const startedAt = Date.now();
  const intervalId = setInterval(() => {
    const btn = document.querySelector(`.pomodoro-time[data-id="${id}"]`);
    const task = state.tasks.find(t => t.id === id);
    if (btn && task) {
      const liveSeconds = (task.timeSpentSeconds || 0) + Math.floor((Date.now() - startedAt) / 1000);
      btn.textContent = formatDuration(liveSeconds);
    }
  }, 1000);
  pomodoroTimers[id] = { intervalId, startedAt };
  renderTasks(getCurrentFilter());
}

function stopPomodoro(id) {
  const timer = pomodoroTimers[id];
  if (!timer) return;
  clearInterval(timer.intervalId);
  const elapsed = Math.floor((Date.now() - timer.startedAt) / 1000);
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.timeSpentSeconds = (task.timeSpentSeconds || 0) + elapsed;
    saveState();
  }
  delete pomodoroTimers[id];
  renderTasks(getCurrentFilter());
}

function deleteTask(id) {
  showConfirm('Delete this task?', () => {
    const idx = state.tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    const [removed] = state.tasks.splice(idx, 1);
    lastDeleted = { type: 'tasks', item: removed, index: idx };
    saveState();
    renderTasks(getCurrentFilter());
    updateStats();
    showToast('🗑️', 'Task deleted', 5000, true);
  });
}

function getCurrentFilter() {
  const activeChip = document.querySelector('.chip.active');
  return activeChip ? activeChip.dataset.filter : 'all';
}

// =============================================
// TASK TEMPLATES
// =============================================

function saveCurrentAsTemplate() {
  const titleInput = document.getElementById('task-title');
  const title = titleInput?.value.trim();
  if (!title) { showToast('⚠️', 'Add a title before saving as a template'); return; }

  const tagsRaw = document.getElementById('task-tags').value.trim();
  const tags = tagsRaw ? tagsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];

  const template = {
    id: generateId(),
    name: title,
    title,
    desc: document.getElementById('task-desc').value.trim(),
    priority: document.getElementById('task-priority').value,
    category: document.getElementById('task-category').value,
    tags,
    recurrence: document.getElementById('task-recurrence').value,
    subtasks: modalSubtasks.map(s => ({ ...s, done: false }))
  };
  state.taskTemplates.push(template);
  saveState();
  renderTemplateChips();
  showToast('📑', 'Saved as template!');
}

function renderTemplateChips() {
  const container = document.getElementById('template-chip-list');
  if (!container) return;
  if (state.taskTemplates.length === 0) {
    container.innerHTML = '<p class="field-hint">No templates yet — fill the form and tap "Save as Template".</p>';
    return;
  }
  container.innerHTML = state.taskTemplates.map(tpl => `
    <div class="template-chip">
      <button class="template-chip-apply" data-id="${tpl.id}">📑 ${escapeHtml(tpl.name)}</button>
      <button class="template-chip-remove" data-id="${tpl.id}" title="Delete template">✕</button>
    </div>
  `).join('');
}

function applyTemplate(id) {
  const tpl = state.taskTemplates.find(t => t.id === id);
  if (!tpl) return;
  document.getElementById('task-title').value = tpl.title || '';
  document.getElementById('task-desc').value = tpl.desc || '';
  document.getElementById('task-priority').value = tpl.priority || 'medium';
  document.getElementById('task-category').value = tpl.category || 'personal';
  document.getElementById('task-tags').value = (tpl.tags || []).join(', ');
  document.getElementById('task-recurrence').value = tpl.recurrence || 'none';
  modalSubtasks = (tpl.subtasks || []).map(s => ({ id: generateId(), text: s.text, done: false }));
  renderSubtaskEditor();
  toggleRecurrenceEndVisibility();
  showToast('📑', `Template "${tpl.name}" applied`);
}

function deleteTemplate(id) {
  state.taskTemplates = state.taskTemplates.filter(t => t.id !== id);
  saveState();
  renderTemplateChips();
}

// =============================================
// VOICE INPUT
// =============================================

const VoiceInput = {
  recognition: null,
  isSupported() {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  },
  start(targetInputId, onDone) {
    if (!this.isSupported()) {
      showToast('❌', 'Voice input is not supported in this browser');
      return;
    }
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognitionCtor();
    this.recognition.lang = state.settings.language === 'hi' ? 'hi-IN' : 'en-IN';
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;

    const btn = document.getElementById('voice-input-btn');
    btn?.classList.add('listening');
    showToast('🎙️', 'Listening...', 2000);

    this.recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      const input = document.getElementById(targetInputId);
      if (input) input.value = text;
      if (onDone) onDone(text);
    };
    this.recognition.onerror = () => {
      showToast('❌', 'Could not hear you — try again');
    };
    this.recognition.onend = () => {
      btn?.classList.remove('listening');
    };
    try { this.recognition.start(); } catch (e) { /* already started */ }
  }
};

// =============================================
// BADGES / ACHIEVEMENTS
// =============================================

const BADGE_DEFINITIONS = [
  { id: 'first_task', icon: '🌱', name: 'First Step', desc: 'Complete your first task', check: () => state.tasks.filter(t => t.done).length >= 1 },
  { id: 'ten_tasks', icon: '⭐', name: 'Getting Started', desc: 'Complete 10 tasks', check: () => state.tasks.filter(t => t.done).length >= 10 },
  { id: 'fifty_tasks', icon: '🏆', name: 'Task Master', desc: 'Complete 50 tasks', check: () => state.tasks.filter(t => t.done).length >= 50 },
  { id: 'hundred_tasks', icon: '👑', name: 'Centurion', desc: 'Complete 100 tasks', check: () => state.tasks.filter(t => t.done).length >= 100 },
  { id: 'streak_3', icon: '🔥', name: 'On a Roll', desc: '3-day streak', check: () => getCurrentStreak() >= 3 },
  { id: 'streak_7', icon: '🔥', name: 'Week Warrior', desc: '7-day streak', check: () => getCurrentStreak() >= 7 },
  { id: 'streak_30', icon: '💎', name: 'Unstoppable', desc: '30-day streak', check: () => getCurrentStreak() >= 30 },
  { id: 'organizer', icon: '🗂️', name: 'Organizer', desc: 'Use tags on 5 tasks', check: () => state.tasks.filter(t => (t.tags || []).length > 0).length >= 5 },
  { id: 'planner', icon: '📅', name: 'Planner', desc: 'Add 5 alarms', check: () => state.alarms.length >= 5 },
  { id: 'checklist_pro', icon: '☑️', name: 'Checklist Pro', desc: 'Complete a task with 5+ subtasks', check: () => state.tasks.some(t => t.done && (t.subtasks || []).length >= 5) }
];

function checkAndAwardBadges() {
  const earnedIds = new Set(state.badges.map(b => b.id));
  let newlyEarned = null;
  BADGE_DEFINITIONS.forEach(def => {
    if (!earnedIds.has(def.id) && def.check()) {
      state.badges.push({ id: def.id, earnedAt: Date.now() });
      newlyEarned = def;
    }
  });
  if (newlyEarned) {
    saveState();
    setTimeout(() => {
      showToast(newlyEarned.icon, `Achievement unlocked: ${newlyEarned.name}!`, 4500);
      VibrationEngine.successVibrate();
    }, 900);
  }
}

function renderBadges() {
  const container = document.getElementById('badges-grid');
  if (!container) return;
  const earnedIds = new Set(state.badges.map(b => b.id));
  container.innerHTML = BADGE_DEFINITIONS.map(def => `
    <div class="badge-card ${earnedIds.has(def.id) ? 'earned' : 'locked'}" title="${escapeHtml(def.desc)}">
      <span class="badge-icon">${earnedIds.has(def.id) ? def.icon : '🔒'}</span>
      <span class="badge-name">${escapeHtml(def.name)}</span>
    </div>
  `).join('');
}

// =============================================
// BULK ACTIONS
// =============================================

function toggleBulkMode() {
  bulkMode = !bulkMode;
  selectedTaskIds.clear();
  const btn = document.getElementById('bulk-select-btn');
  if (btn) btn.classList.toggle('active', bulkMode);
  document.getElementById('bulk-toolbar')?.classList.toggle('hidden', !bulkMode);
  renderTasks(getCurrentFilter());
  updateBulkToolbar();
}

function toggleTaskSelection(id) {
  if (selectedTaskIds.has(id)) selectedTaskIds.delete(id);
  else selectedTaskIds.add(id);
  renderTasks(getCurrentFilter());
  updateBulkToolbar();
}

function updateBulkToolbar() {
  const countEl = document.getElementById('bulk-count');
  if (countEl) countEl.textContent = `${selectedTaskIds.size} selected`;
}

function bulkCompleteSelected() {
  if (selectedTaskIds.size === 0) return;
  state.tasks.forEach(t => {
    if (selectedTaskIds.has(t.id) && !t.done) {
      t.done = true;
      t.completedAt = Date.now();
    }
  });
  saveState();
  showToast('✅', `${selectedTaskIds.size} task(s) completed!`);
  toggleBulkMode();
  updateStats();
}

function bulkDeleteSelected() {
  if (selectedTaskIds.size === 0) return;
  showConfirm(`Delete ${selectedTaskIds.size} selected task(s)?`, () => {
    state.tasks = state.tasks.filter(t => !selectedTaskIds.has(t.id));
    saveState();
    showToast('🗑️', 'Selected tasks deleted');
    toggleBulkMode();
    updateStats();
  });
}

// =============================================
// DRAG & DROP REORDER
// =============================================

function handleTaskDragStart(e, id) {
  draggedTaskId = id;
  e.dataTransfer.effectAllowed = 'move';
  e.target.closest('.task-card')?.classList.add('dragging');
}

function handleTaskDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  const card = e.target.closest('.task-card');
  if (card) card.classList.add('drag-over');
}

function handleTaskDragLeave(e) {
  const card = e.target.closest('.task-card');
  if (card) card.classList.remove('drag-over');
}

function handleTaskDrop(e, targetId) {
  e.preventDefault();
  document.querySelectorAll('.task-card').forEach(c => c.classList.remove('drag-over', 'dragging'));
  if (!draggedTaskId || draggedTaskId === targetId) return;

  const fromIdx = state.tasks.findIndex(t => t.id === draggedTaskId);
  const toIdx = state.tasks.findIndex(t => t.id === targetId);
  if (fromIdx === -1 || toIdx === -1) return;

  const [moved] = state.tasks.splice(fromIdx, 1);
  state.tasks.splice(toIdx, 0, moved);
  state.tasks.forEach((t, i) => { t.order = i; });

  taskSortMode = 'manual';
  const sortSelect = document.getElementById('task-sort');
  if (sortSelect) sortSelect.value = 'manual';

  saveState();
  renderTasks(getCurrentFilter());
  draggedTaskId = null;
}

function handleTaskDragEnd() {
  document.querySelectorAll('.task-card').forEach(c => c.classList.remove('drag-over', 'dragging'));
  draggedTaskId = null;
}

// =============================================
// SWIPE GESTURES (mobile: swipe-right = complete, swipe-left = delete)
// =============================================

const SWIPE_THRESHOLD = 90;

function handleSwipeStart(e, card) {
  if (bulkMode || card.classList.contains('blocked')) return;
  swipeStartX = e.touches[0].clientX;
  swipeCurrentCard = card;
  const inner = card.querySelector('.task-card-inner');
  if (inner) inner.style.transition = 'none';
}

function handleSwipeMove(e) {
  if (!swipeCurrentCard) return;
  const dx = e.touches[0].clientX - swipeStartX;
  const inner = swipeCurrentCard.querySelector('.task-card-inner');
  if (!inner) return;
  const clamped = Math.max(-140, Math.min(140, dx));
  inner.style.transform = `translateX(${clamped}px)`;
  swipeCurrentCard.classList.toggle('swiping-right', clamped > 20);
  swipeCurrentCard.classList.toggle('swiping-left', clamped < -20);
}

function handleSwipeEnd() {
  if (!swipeCurrentCard) return;
  const inner = swipeCurrentCard.querySelector('.task-card-inner');
  const card = swipeCurrentCard;
  const transform = inner ? inner.style.transform : '';
  const match = transform.match(/-?\d+(\.\d+)?/);
  const dx = match ? parseFloat(match[0]) : 0;

  if (inner) {
    inner.style.transition = 'transform 0.25s ease';
    inner.style.transform = 'translateX(0)';
  }
  card.classList.remove('swiping-right', 'swiping-left');

  if (dx > SWIPE_THRESHOLD) {
    toggleTask(card.dataset.id);
  } else if (dx < -SWIPE_THRESHOLD) {
    deleteTask(card.dataset.id);
  }

  swipeCurrentCard = null;
}

// =============================================
// ALARMS
// =============================================

function renderAlarms() {
  const list = document.getElementById('alarm-list');
  const empty = document.getElementById('alarms-empty');
  if (!list) return;

  const cards = list.querySelectorAll('.alarm-card');
  cards.forEach(c => c.remove());

  if (state.alarms.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  const sorted = [...state.alarms].sort((a, b) => a.time.localeCompare(b.time));
  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Group by alarm.group for section headers
  const groups = {};
  sorted.forEach(a => {
    const g = a.group || 'General';
    if (!groups[g]) groups[g] = [];
    groups[g].push(a);
  });

  Object.keys(groups).forEach(groupName => {
    const groupHeader = document.createElement('div');
    groupHeader.className = 'alarm-group-header';
    const groupAlarms = groups[groupName];
    const allActive = groupAlarms.every(a => a.active);
    groupHeader.innerHTML = `
      <span>${groupName === 'General' ? '⏰ General' : `🏷️ ${escapeHtml(groupName)}`}</span>
      <button class="group-toggle-btn" data-group="${escapeHtml(groupName)}" data-state="${allActive ? 'on' : 'off'}">
        ${allActive ? 'Turn all off' : 'Turn all on'}
      </button>
    `;
    list.appendChild(groupHeader);

    groupAlarms.forEach(alarm => {
      const card = document.createElement('div');
      card.className = `alarm-card ${!alarm.active ? 'inactive' : ''}`;
      card.dataset.id = alarm.id;

      const daysHtml = alarm.days.length === 0
        ? '<span class="alarm-days-label">One time</span>'
        : alarm.days.length === 7
          ? '<span class="alarm-days-label">Every day</span>'
          : `<span class="alarm-days-label">${alarm.days.map(d => dayLabels[d]).join(' ')}</span>`;

      card.innerHTML = `
        <div class="alarm-time-block">
          <div class="alarm-time">${formatTime12(alarm.time)}</div>
          <div class="alarm-label">${escapeHtml(alarm.label || 'Alarm')} ${alarm.customSound ? '🎵' : ''}</div>
          ${daysHtml}
        </div>
        <div class="alarm-controls">
          <label class="toggle-switch">
            <input type="checkbox" class="alarm-toggle" data-id="${alarm.id}" ${alarm.active ? 'checked' : ''}>
            <span class="toggle-slider"></span>
          </label>
          <button class="task-action-btn edit-alarm" data-id="${alarm.id}" title="Edit">✏️</button>
          <button class="task-action-btn delete delete-alarm" data-id="${alarm.id}" title="Delete">🗑️</button>
        </div>
      `;
      list.appendChild(card);
    });
  });
}

function openAlarmModal(alarmId = null) {
  editingAlarmId = alarmId;
  const modal = document.getElementById('alarm-modal');
  const title = document.getElementById('alarm-modal-title');
  selectedDays = [];
  pendingCustomSound = null;
  document.getElementById('custom-sound-name').textContent = 'No custom sound';
  document.getElementById('clear-custom-sound-btn')?.classList.add('hidden');

  if (alarmId) {
    const alarm = state.alarms.find(a => a.id === alarmId);
    if (!alarm) return;
    title.textContent = '✏️ Edit Alarm';
    document.getElementById('alarm-label').value = alarm.label || '';
    document.getElementById('alarm-time').value = alarm.time;
    document.getElementById('alarm-sound').value = alarm.sound || 'bell';
    document.getElementById('alarm-vibrate').checked = alarm.vibrate !== false;
    document.getElementById('alarm-group').value = alarm.group || '';
    selectedDays = [...alarm.days];
    if (alarm.customSound) {
      pendingCustomSound = { dataUrl: alarm.customSound, name: alarm.customSoundName || 'Custom sound' };
      document.getElementById('custom-sound-name').textContent = `🎵 ${alarm.customSoundName || 'Custom sound'}`;
      document.getElementById('clear-custom-sound-btn')?.classList.remove('hidden');
    }
  } else {
    title.textContent = '⏰ New Alarm';
    document.getElementById('alarm-label').value = '';
    document.getElementById('alarm-time').value = '';
    document.getElementById('alarm-sound').value = 'bell';
    document.getElementById('alarm-group').value = '';
    document.getElementById('alarm-vibrate').checked = true;
  }

  renderDayPicker();
  modal.classList.remove('hidden');
}

function renderDayPicker() {
  document.querySelectorAll('.day-btn').forEach(btn => {
    const day = parseInt(btn.dataset.day, 10);
    btn.classList.toggle('selected', selectedDays.includes(day));
  });
}

function toggleDaySelection(day) {
  const idx = selectedDays.indexOf(day);
  if (idx === -1) selectedDays.push(day);
  else selectedDays.splice(idx, 1);
  renderDayPicker();
}

function handleCustomSoundUpload(file) {
  if (!file) return;
  if (!file.type.startsWith('audio/')) {
    showToast('❌', 'Please choose an audio file');
    return;
  }
  if (file.size > 400 * 1024) {
    showToast('⚠️', 'Sound file too large — please pick one under 400 KB');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    pendingCustomSound = { dataUrl: reader.result, name: file.name };
    document.getElementById('custom-sound-name').textContent = `🎵 ${file.name}`;
    document.getElementById('clear-custom-sound-btn')?.classList.remove('hidden');
    showToast('✅', 'Custom sound ready!');
  };
  reader.readAsDataURL(file);
}

function clearCustomSound() {
  pendingCustomSound = null;
  document.getElementById('custom-sound-name').textContent = 'No custom sound';
  document.getElementById('clear-custom-sound-btn')?.classList.add('hidden');
  const fileInput = document.getElementById('alarm-sound-upload');
  if (fileInput) fileInput.value = '';
}

function saveAlarm() {
  const time = document.getElementById('alarm-time').value;
  if (!time) { showToast('⚠️', 'Alarm time is required!'); return; }

  const alarmData = {
    label: document.getElementById('alarm-label').value.trim() || 'Alarm',
    time,
    days: [...selectedDays],
    sound: document.getElementById('alarm-sound').value,
    vibrate: document.getElementById('alarm-vibrate').checked,
    group: document.getElementById('alarm-group').value.trim(),
    customSound: pendingCustomSound ? pendingCustomSound.dataUrl : null,
    customSoundName: pendingCustomSound ? pendingCustomSound.name : '',
    active: true
  };

  if (editingAlarmId) {
    const idx = state.alarms.findIndex(a => a.id === editingAlarmId);
    if (idx !== -1) {
      alarmData.active = state.alarms[idx].active;
      state.alarms[idx] = { ...state.alarms[idx], ...alarmData };
    }
    showToast('✅', 'Alarm updated!');
  } else {
    alarmData.id = generateId();
    state.alarms.push(alarmData);
    showToast('⏰', `Alarm set for ${formatTime12(time)}!`);
  }

  saveState();
  closeModal('alarm-modal');
  renderAlarms();
  updateStats();
}

function toggleAlarm(id, active) {
  const alarm = state.alarms.find(a => a.id === id);
  if (!alarm) return;
  alarm.active = active;
  saveState();
  updateStats();
  showToast(active ? '⏰' : '🔕', active ? `Alarm on: ${formatTime12(alarm.time)}` : 'Alarm off');
}

function toggleAlarmGroup(groupName, turnOn) {
  state.alarms.forEach(a => {
    if ((a.group || 'General') === groupName) a.active = turnOn;
  });
  saveState();
  renderAlarms();
  updateStats();
  showToast(turnOn ? '⏰' : '🔕', `${groupName}: all alarms ${turnOn ? 'on' : 'off'}`);
}

function deleteAlarm(id) {
  showConfirm('Delete this alarm?', () => {
    const idx = state.alarms.findIndex(a => a.id === id);
    if (idx === -1) return;
    const [removed] = state.alarms.splice(idx, 1);
    lastDeleted = { type: 'alarms', item: removed, index: idx };
    saveState();
    renderAlarms();
    updateStats();
    showToast('🗑️', 'Alarm deleted', 5000, true);
  });
}

// =============================================
// REMINDERS
// =============================================

function renderReminders() {
  const list = document.getElementById('reminder-list');
  const empty = document.getElementById('reminders-empty');
  if (!list) return;

  const cards = list.querySelectorAll('.reminder-card');
  cards.forEach(c => c.remove());

  if (state.reminders.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  const repeatLabels = { once: 'Once', daily: 'Daily', weekly: 'Weekly', weekdays: 'Weekdays' };

  state.reminders.forEach(reminder => {
    const card = document.createElement('div');
    card.className = `reminder-card ${!reminder.active ? 'inactive' : ''}`;
    card.dataset.id = reminder.id;

    card.innerHTML = `
      <div class="reminder-icon">🔔</div>
      <div class="reminder-body">
        <div class="reminder-title">${escapeHtml(reminder.title)}</div>
        ${reminder.message ? `<div class="reminder-msg">${escapeHtml(reminder.message)}</div>` : ''}
        <div class="reminder-meta">
          <span class="task-badge badge-date">⏰ ${formatTime12(reminder.time)}</span>
          <span class="task-badge badge-category">🔁 ${repeatLabels[reminder.repeat] || 'Once'}</span>
          ${reminder.locationEnabled ? `<span class="task-badge badge-category">📍 ${escapeHtml(reminder.locationLabel || 'Location')}</span>` : ''}
        </div>
      </div>
      <div class="reminder-controls">
        <label class="toggle-switch">
          <input type="checkbox" class="reminder-toggle" data-id="${reminder.id}" ${reminder.active ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
        <button class="task-action-btn edit-reminder" data-id="${reminder.id}" title="Edit">✏️</button>
        <button class="task-action-btn delete delete-reminder" data-id="${reminder.id}" title="Delete">🗑️</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function openReminderModal(reminderId = null) {
  editingReminderId = reminderId;
  const modal = document.getElementById('reminder-modal');
  const title = document.getElementById('reminder-modal-title');
  document.getElementById('reminder-location-fields')?.classList.add('hidden');

  if (reminderId) {
    const reminder = state.reminders.find(r => r.id === reminderId);
    if (!reminder) return;
    title.textContent = '✏️ Edit Reminder';
    document.getElementById('reminder-title').value = reminder.title || '';
    document.getElementById('reminder-msg').value = reminder.message || '';
    document.getElementById('reminder-time').value = reminder.time || '';
    document.getElementById('reminder-repeat').value = reminder.repeat || 'once';
    document.getElementById('reminder-date').value = reminder.date || '';
    document.getElementById('reminder-location-check').checked = reminder.locationEnabled || false;
    document.getElementById('reminder-location-label').value = reminder.locationLabel || '';
    document.getElementById('reminder-location-radius').value = reminder.locationRadius || 300;
    document.getElementById('reminder-location-fields')?.classList.toggle('hidden', !reminder.locationEnabled);
    modal.dataset.lat = reminder.locationLat != null ? reminder.locationLat : '';
    modal.dataset.lng = reminder.locationLng != null ? reminder.locationLng : '';
    updateLocationStatusLabel();
  } else {
    title.textContent = '🔔 New Reminder';
    document.getElementById('reminder-title').value = '';
    document.getElementById('reminder-msg').value = '';
    document.getElementById('reminder-time').value = '';
    document.getElementById('reminder-repeat').value = 'once';
    document.getElementById('reminder-date').value = getTodayDateString();
    document.getElementById('reminder-location-check').checked = false;
    document.getElementById('reminder-location-label').value = '';
    document.getElementById('reminder-location-radius').value = 300;
    modal.dataset.lat = '';
    modal.dataset.lng = '';
    updateLocationStatusLabel();
  }

  modal.classList.remove('hidden');
  const radiusInputEl = document.getElementById('reminder-location-radius');
  const radiusLabelEl = document.getElementById('radius-value');
  if (radiusInputEl && radiusLabelEl) radiusLabelEl.textContent = `${radiusInputEl.value} m`;
  setTimeout(() => document.getElementById('reminder-title').focus(), 300);
}

function updateLocationStatusLabel() {
  const modal = document.getElementById('reminder-modal');
  const statusEl = document.getElementById('location-status');
  if (!statusEl || !modal) return;
  const lat = modal.dataset.lat, lng = modal.dataset.lng;
  statusEl.textContent = (lat && lng) ? `📍 Location captured (${parseFloat(lat).toFixed(3)}, ${parseFloat(lng).toFixed(3)})` : 'No location set yet';
}

function captureCurrentLocation() {
  if (!('geolocation' in navigator)) {
    showToast('❌', 'Location is not supported on this device');
    return;
  }
  showToast('📍', 'Getting your location...');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const modal = document.getElementById('reminder-modal');
      modal.dataset.lat = pos.coords.latitude;
      modal.dataset.lng = pos.coords.longitude;
      updateLocationStatusLabel();
      showToast('✅', 'Location captured!');
    },
    () => showToast('❌', 'Could not get location — check permissions'),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function saveReminder() {
  const title = document.getElementById('reminder-title').value.trim();
  const time = document.getElementById('reminder-time').value;
  if (!title) { showToast('⚠️', 'Reminder title is required!'); return; }
  if (!time) { showToast('⚠️', 'Reminder time is required!'); return; }

  const modal = document.getElementById('reminder-modal');
  const locationEnabled = document.getElementById('reminder-location-check').checked;
  const lat = modal.dataset.lat ? parseFloat(modal.dataset.lat) : null;
  const lng = modal.dataset.lng ? parseFloat(modal.dataset.lng) : null;

  if (locationEnabled && (lat == null || lng == null)) {
    showToast('⚠️', 'Please capture a location first');
    return;
  }

  const reminderData = {
    title,
    message: document.getElementById('reminder-msg').value.trim(),
    time,
    repeat: document.getElementById('reminder-repeat').value,
    date: document.getElementById('reminder-date').value || getTodayDateString(),
    locationEnabled,
    locationLat: locationEnabled ? lat : null,
    locationLng: locationEnabled ? lng : null,
    locationRadius: parseInt(document.getElementById('reminder-location-radius').value, 10) || 300,
    locationLabel: document.getElementById('reminder-location-label').value.trim(),
    active: true
  };

  if (editingReminderId) {
    const idx = state.reminders.findIndex(r => r.id === editingReminderId);
    if (idx !== -1) {
      reminderData.active = state.reminders[idx].active;
      state.reminders[idx] = { ...state.reminders[idx], ...reminderData };
    }
    showToast('✅', 'Reminder updated!');
  } else {
    reminderData.id = generateId();
    state.reminders.push(reminderData);
    showToast('🔔', 'Reminder set!');
  }

  saveState();
  closeModal('reminder-modal');
  renderReminders();
  LocationReminders.start();
}

function toggleReminder(id, active) {
  const reminder = state.reminders.find(r => r.id === id);
  if (!reminder) return;
  reminder.active = active;
  saveState();
  renderReminders();
  LocationReminders.start();
}

function deleteReminder(id) {
  showConfirm('Delete this reminder?', () => {
    const idx = state.reminders.findIndex(r => r.id === id);
    if (idx === -1) return;
    const [removed] = state.reminders.splice(idx, 1);
    lastDeleted = { type: 'reminders', item: removed, index: idx };
    saveState();
    renderReminders();
    LocationReminders.start();
    showToast('🗑️', 'Reminder deleted', 5000, true);
  });
}

// =============================================
// CALENDAR
// =============================================

function getItemsForDate(dateStr) {
  const tasks = state.tasks.filter(t => t.date === dateStr);
  const alarms = state.alarms.filter(a => {
    if (!a.active) return false;
    if (a.days.length === 0) return false; // one-time alarms aren't date-bound
    const dow = new Date(dateStr + 'T00:00:00').getDay();
    return a.days.includes(dow);
  });
  const reminders = state.reminders.filter(r => r.active && (r.date === dateStr || r.repeat === 'daily' ||
    (r.repeat === 'weekdays' && ![0,6].includes(new Date(dateStr + 'T00:00:00').getDay()))));
  return { tasks, alarms, reminders };
}

function renderCalendar() {
  if (calendarMode === 'month') renderCalendarMonth();
  else renderCalendarWeek();
  renderAgendaForSelectedDate();
}

function renderCalendarMonth() {
  const grid = document.getElementById('calendar-grid');
  const label = document.getElementById('calendar-month-label');
  if (!grid || !label) return;

  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  label.textContent = calendarViewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = getTodayDateString();

  let html = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="cal-weekday">${d}</div>`).join('');

  for (let i = 0; i < startOffset; i++) html += `<div class="cal-day empty"></div>`;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const { tasks, alarms, reminders } = getItemsForDate(dateStr);
    const hasItems = tasks.length + alarms.length + reminders.length > 0;
    const isToday = dateStr === today;
    const isSelected = dateStr === calendarSelectedDate;

    html += `
      <div class="cal-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" data-date="${dateStr}">
        <span class="cal-day-num">${day}</span>
        ${hasItems ? `<div class="cal-dots">
          ${tasks.length ? '<span class="cal-dot dot-task"></span>' : ''}
          ${alarms.length ? '<span class="cal-dot dot-alarm"></span>' : ''}
          ${reminders.length ? '<span class="cal-dot dot-reminder"></span>' : ''}
        </div>` : ''}
      </div>
    `;
  }

  grid.innerHTML = html;
}

function renderCalendarWeek() {
  const grid = document.getElementById('calendar-grid');
  const label = document.getElementById('calendar-month-label');
  if (!grid || !label) return;

  const base = calendarSelectedDate ? new Date(calendarSelectedDate + 'T00:00:00') : new Date();
  const startOfWeek = new Date(base);
  startOfWeek.setDate(base.getDate() - base.getDay());

  const today = getTodayDateString();
  let html = '';
  const weekDates = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const dateStr = dateStringFromDate(d);
    weekDates.push(dateStr);
    const { tasks, alarms, reminders } = getItemsForDate(dateStr);
    const hasItems = tasks.length + alarms.length + reminders.length > 0;
    const isToday = dateStr === today;
    const isSelected = dateStr === calendarSelectedDate;

    html += `
      <div class="cal-weekday">${getDayName(d.getDay())}</div>
    `;
  }
  for (let i = 0; i < 7; i++) {
    const dateStr = weekDates[i];
    const { tasks, alarms, reminders } = getItemsForDate(dateStr);
    const hasItems = tasks.length + alarms.length + reminders.length > 0;
    const isToday = dateStr === today;
    const isSelected = dateStr === calendarSelectedDate;
    const d = new Date(dateStr + 'T00:00:00');
    html += `
      <div class="cal-day week-mode ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" data-date="${dateStr}">
        <span class="cal-day-num">${d.getDate()}</span>
        ${hasItems ? `<div class="cal-dots">
          ${tasks.length ? '<span class="cal-dot dot-task"></span>' : ''}
          ${alarms.length ? '<span class="cal-dot dot-alarm"></span>' : ''}
          ${reminders.length ? '<span class="cal-dot dot-reminder"></span>' : ''}
        </div>` : ''}
      </div>
    `;
  }

  label.textContent = `${formatDate(weekDates[0])} – ${formatDate(weekDates[6])}`;
  grid.innerHTML = html;
  grid.classList.toggle('week-grid', true);
}

function renderAgendaForSelectedDate() {
  const dateStr = calendarSelectedDate || getTodayDateString();
  const agendaTitle = document.getElementById('agenda-date-label');
  const agendaList = document.getElementById('agenda-list');
  if (!agendaList) return;

  const isToday = dateStr === getTodayDateString();
  if (agendaTitle) agendaTitle.textContent = isToday ? `Today · ${formatDate(dateStr)}` : formatDate(dateStr);

  const { tasks, alarms, reminders } = getItemsForDate(dateStr);

  const items = [
    ...alarms.map(a => ({ time: a.time, icon: '⏰', label: a.label || 'Alarm', type: 'alarm' })),
    ...reminders.map(r => ({ time: r.time, icon: '🔔', label: r.title, type: 'reminder' })),
    ...tasks.map(t => ({ time: t.time || '00:00', icon: t.done ? '✅' : '📋', label: t.title, type: 'task', done: t.done }))
  ].sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  if (items.length === 0) {
    agendaList.innerHTML = `<div class="agenda-empty">Nothing scheduled for this day. 🎉</div>`;
    return;
  }

  agendaList.innerHTML = items.map(item => `
    <div class="agenda-item ${item.done ? 'done' : ''}">
      <span class="agenda-time">${item.time && item.time !== '00:00' ? formatTime12(item.time) : 'All day'}</span>
      <span class="agenda-icon">${item.icon}</span>
      <span class="agenda-label">${escapeHtml(item.label)}</span>
    </div>
  `).join('');
}

function calendarNavigate(direction) {
  if (calendarMode === 'month') {
    calendarViewDate.setMonth(calendarViewDate.getMonth() + direction);
  } else {
    const base = calendarSelectedDate ? new Date(calendarSelectedDate + 'T00:00:00') : new Date();
    base.setDate(base.getDate() + direction * 7);
    calendarSelectedDate = dateStringFromDate(base);
  }
  renderCalendar();
}

function selectCalendarDate(dateStr) {
  calendarSelectedDate = dateStr;
  renderCalendar();
}

function setCalendarMode(mode) {
  calendarMode = mode;
  document.querySelectorAll('.cal-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  document.getElementById('calendar-grid')?.classList.toggle('week-grid', mode === 'week');
  renderCalendar();
}

// =============================================
// INSIGHTS
// =============================================

function renderInsights() {
  const streak = getCurrentStreak();
  const streakEl = document.getElementById('insight-streak');
  if (streakEl) streakEl.textContent = `${streak} day${streak === 1 ? '' : 's'}`;

  const totalDone = state.tasks.filter(t => t.done).length;
  const doneEl = document.getElementById('insight-total-done');
  if (doneEl) doneEl.textContent = totalDone;

  const weekData = getLast7DaysCompletionCounts();
  const maxCount = Math.max(1, ...weekData.map(d => d.count));
  const chart = document.getElementById('week-chart');
  if (chart) {
    chart.innerHTML = weekData.map(d => `
      <div class="week-bar-col">
        <div class="week-bar-track">
          <div class="week-bar-fill" style="height:${(d.count / maxCount) * 100}%" title="${d.count} completed"></div>
        </div>
        <span class="week-bar-label">${d.label}</span>
        <span class="week-bar-count">${d.count}</span>
      </div>
    `).join('');
  }

  renderWeekComparison();
  renderActivityHeatmap();

  const categories = getCategoryBreakdown();
  const catList = document.getElementById('category-breakdown');
  if (catList) {
    if (categories.length === 0) {
      catList.innerHTML = `<div class="agenda-empty">Add some tasks to see a breakdown.</div>`;
    } else {
      catList.innerHTML = categories.map(c => `
        <div class="category-row">
          <span class="category-label">${c.emoji} ${capitalize(c.cat)}</span>
          <div class="category-bar-track">
            <div class="category-bar-fill" style="width:${c.percent}%"></div>
          </div>
          <span class="category-percent">${c.percent}%</span>
        </div>
      `).join('');
    }
  }

  renderBadges();
}

function countCompletionsInRange(startDate, endDate) {
  return state.tasks.filter(t => {
    if (!t.done || !t.completedAt) return false;
    const d = dateStringFromDate(new Date(t.completedAt));
    return d >= startDate && d <= endDate;
  }).length;
}

function renderWeekComparison() {
  const el = document.getElementById('week-comparison');
  if (!el) return;
  const today = new Date();
  const thisWeekStart = new Date(today);
  thisWeekStart.setDate(today.getDate() - today.getDay());
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(thisWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekStart);
  lastWeekEnd.setDate(thisWeekStart.getDate() - 1);

  const thisWeekCount = countCompletionsInRange(dateStringFromDate(thisWeekStart), dateStringFromDate(today));
  const lastWeekCount = countCompletionsInRange(dateStringFromDate(lastWeekStart), dateStringFromDate(lastWeekEnd));
  const diff = thisWeekCount - lastWeekCount;
  const diffLabel = diff === 0 ? 'Same as last week' : diff > 0 ? `▲ ${diff} more than last week` : `▼ ${Math.abs(diff)} fewer than last week`;
  const diffClass = diff > 0 ? 'positive' : diff < 0 ? 'negative' : 'neutral';

  el.innerHTML = `
    <div class="week-compare-col"><span class="week-compare-num">${lastWeekCount}</span><span class="week-compare-label">Last Week</span></div>
    <div class="week-compare-arrow">→</div>
    <div class="week-compare-col"><span class="week-compare-num">${thisWeekCount}</span><span class="week-compare-label">This Week</span></div>
    <div class="week-compare-diff ${diffClass}">${diffLabel}</div>
  `;
}

function renderActivityHeatmap() {
  const container = document.getElementById('activity-heatmap');
  if (!container) return;

  const days = 182; // ~26 weeks, fits nicely on mobile
  const today = new Date();
  const counts = {};
  state.tasks.forEach(t => {
    if (t.done && t.completedAt) {
      const key = dateStringFromDate(new Date(t.completedAt));
      counts[key] = (counts[key] || 0) + 1;
    }
  });

  const cells = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateStringFromDate(d);
    const count = counts[key] || 0;
    let level = 0;
    if (count > 0) level = 1;
    if (count >= 3) level = 2;
    if (count >= 5) level = 3;
    if (count >= 8) level = 4;
    cells.push(`<div class="heatmap-cell level-${level}" title="${formatDate(key)}: ${count} completed"></div>`);
  }

  container.innerHTML = cells.join('');
}

// =============================================
// SETTINGS
// =============================================

function renderSettings() {
  const accountDisplay = document.getElementById('account-username-display');
  if (accountDisplay) accountDisplay.textContent = state.account.username ? `Logged in as @${state.account.username} (${state.account.email})` : '';
  document.getElementById('settings-name-input').value = state.settings.userName || '';
  document.getElementById('settings-sound-enabled').checked = state.settings.soundEnabled !== false;
  document.getElementById('settings-language').value = state.settings.language || 'en';
  document.getElementById('settings-accent').querySelectorAll('.accent-swatch').forEach(sw => {
    sw.classList.toggle('active', sw.dataset.color === (state.settings.accentColor || 'purple'));
  });
  document.getElementById('settings-snooze').value = state.settings.snoozeMinutes || 5;
  document.getElementById('settings-max-snoozes').value = state.settings.maxSnoozes ?? 3;
  document.getElementById('settings-dismiss-challenge').value = state.settings.dismissChallenge || 'none';
  document.getElementById('settings-volume-ramp').checked = state.settings.volumeRamp || false;
  document.getElementById('settings-pin-toggle').checked = state.settings.pinEnabled || false;
  document.getElementById('pin-setup-fields')?.classList.toggle('hidden', !state.settings.pinEnabled);
  document.getElementById('settings-font-size').value = state.settings.fontSize || 'medium';
  document.getElementById('settings-high-contrast').checked = state.settings.highContrast || false;
  document.getElementById('settings-daily-goal').value = state.settings.dailyGoal || 0;
  document.getElementById('settings-weekly-goal').value = state.settings.weeklyGoal || 0;
  renderTemplateChips();
  renderNotificationHistory();
  renderStorageInfo();
}

function setLanguage(lang) {
  state.settings.language = lang;
  saveState();
  applyTranslations();
  renderTasks(getCurrentFilter());
  renderAlarms();
  renderReminders();
}

function setAccentColor(color) {
  state.settings.accentColor = color;
  applyAccentColor(color);
  saveState();
  document.querySelectorAll('.accent-swatch').forEach(sw => {
    sw.classList.toggle('active', sw.dataset.color === color);
  });
  showToast('🎨', 'Theme color updated!');
}

function setSnoozeMinutes(mins) {
  state.settings.snoozeMinutes = parseInt(mins, 10) || 5;
  saveState();
}

function setMaxSnoozes(val) {
  state.settings.maxSnoozes = parseInt(val, 10) || 0;
  saveState();
}

function setDismissChallenge(val) {
  state.settings.dismissChallenge = val;
  saveState();
}

function setVolumeRamp(checked) {
  state.settings.volumeRamp = checked;
  saveState();
}

function enablePinLock(pin) {
  state.settings.pinEnabled = true;
  state.settings.pinCode = pin;
  sessionUnlocked = true;
  saveState();
  showToast('🔒', 'App lock enabled!');
}

function disablePinLock() {
  state.settings.pinEnabled = false;
  state.settings.pinCode = '';
  saveState();
  document.getElementById('settings-pin-toggle').checked = false;
  document.getElementById('pin-setup-fields')?.classList.add('hidden');
  showToast('🔓', 'App lock disabled');
}

// =============================================
// NAME, SOUND TOGGLE, TUTORIAL REPLAY, STORAGE INFO
// =============================================

function saveUserName() {
  const input = document.getElementById('settings-name-input');
  const name = (input?.value || '').trim().slice(0, 24);
  state.settings.userName = name;
  saveState();
  updateGreetingHeader();
  showToast('✅', 'Name updated!');
}

function setSoundEnabled(enabled) {
  state.settings.soundEnabled = enabled;
  saveState();
}

function replayOnboarding() {
  startOnboarding();
}

async function renderStorageInfo() {
  const el = document.getElementById('storage-info');
  if (!el) return;
  try {
    const raw = localStorage.getItem(APP_KEY) || '';
    const kb = (new Blob([raw]).size / 1024).toFixed(1);
    let attachmentCount = 0;
    state.tasks.forEach(t => { attachmentCount += (t.attachments || []).length; });
    let quota = '';
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est.usage != null && est.quota != null) {
        quota = ` · ${(est.usage / (1024*1024)).toFixed(1)} MB of ${(est.quota / (1024*1024)).toFixed(0)} MB used (all app data)`;
      }
    }
    el.textContent = `App data: ${kb} KB · ${attachmentCount} attachment(s)${quota}`;
  } catch (e) {
    el.textContent = 'Storage info unavailable';
  }
}

// =============================================
// FONT SIZE & HIGH CONTRAST
// =============================================

function applyFontSize(size) {
  document.documentElement.setAttribute('data-font-size', size);
}

function setFontSize(size) {
  state.settings.fontSize = size;
  applyFontSize(size);
  saveState();
}

function applyHighContrast(enabled) {
  document.documentElement.toggleAttribute('data-high-contrast', enabled);
}

function setHighContrast(enabled) {
  state.settings.highContrast = enabled;
  applyHighContrast(enabled);
  saveState();
}

// =============================================
// GOALS
// =============================================

function setDailyGoal(val) {
  state.settings.dailyGoal = parseInt(val, 10) || 0;
  saveState();
}

function setWeeklyGoal(val) {
  state.settings.weeklyGoal = parseInt(val, 10) || 0;
  saveState();
}

// =============================================
// NOTIFICATION HISTORY
// =============================================

function renderNotificationHistory() {
  const container = document.getElementById('notification-history-list');
  if (!container) return;
  const history = state.notificationHistory || [];
  if (history.length === 0) {
    container.innerHTML = '<p class="field-hint">No notifications yet.</p>';
    return;
  }
  container.innerHTML = history.slice(0, 20).map(n => `
    <div class="history-item">
      <div class="history-item-top">
        <strong>${escapeHtml(n.title)}</strong>
        <span class="history-time">${new Date(n.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p>${escapeHtml(n.body)}</p>
    </div>
  `).join('');
}

function clearNotificationHistory() {
  state.notificationHistory = [];
  saveState();
  renderNotificationHistory();
  showToast('🗑️', 'Notification history cleared');
}

// =============================================
// MODAL MANAGEMENT
// =============================================

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
}

// =============================================
// TABS
// =============================================

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });

  if (tabName === 'calendar') renderCalendar();
  if (tabName === 'insights') renderInsights();
  if (tabName === 'settings') renderSettings();
}

// =============================================
// FAB (FLOATING ACTION BUTTON)
// =============================================

function toggleFabMenu() {
  document.getElementById('fab-menu')?.classList.toggle('hidden');
  document.getElementById('fab-overlay')?.classList.toggle('hidden');
  document.getElementById('fab-btn')?.classList.toggle('active');
}

function closeFabMenu() {
  document.getElementById('fab-menu')?.classList.add('hidden');
  document.getElementById('fab-overlay')?.classList.add('hidden');
  document.getElementById('fab-btn')?.classList.remove('active');
}

// =============================================
// HELPER FUNCTIONS
// =============================================

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

// =============================================
// EXPORT / IMPORT (BACKUP & RESTORE)
// =============================================

function exportData() {
  try {
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = getTodayDateString();
    a.href = url;
    a.download = `pareshaan-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    state.settings.lastBackupPrompt = Date.now();
    saveState();
    showToast('📤', 'Backup exported!');
  } catch (e) {
    console.warn('Export error:', e);
    showToast('❌', 'Could not export backup');
  }
}

function importData(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid file');

      showConfirm('Importing will replace your current data. Continue?', () => {
        state = loadStateFromObject(parsed);
        saveState();
        applyTheme(state.settings.theme);
        applyAccentColor(state.settings.accentColor);
        applyTranslations();
        initDailyReminderUI();
        renderTasks();
        renderAlarms();
        renderReminders();
        updateStats();
        renderInsights();
        LocationReminders.start();
        showToast('📥', 'Backup imported!');
      });
    } catch (err) {
      console.warn('Import error:', err);
      showToast('❌', 'Invalid backup file');
    } finally {
      e.target.value = '';
    }
  };
  reader.readAsText(file);
}

function loadStateFromObject(parsed) {
  const merged = { ...defaultState, ...parsed, settings: { ...defaultState.settings, ...(parsed.settings || {}) } };
  merged.taskTemplates = merged.taskTemplates || [];
  merged.notificationHistory = merged.notificationHistory || [];
  merged.badges = merged.badges || [];
  merged.notes = merged.notes || [];
  merged.account = { ...defaultState.account, ...(parsed.account || {}) };
  merged.tasks = (merged.tasks || []).map((task, i) => ({
    subtasks: [], tags: [], link: '', recurrence: 'none', order: i,
    dependsOn: null, timeSpentSeconds: 0, attachments: [],
    recurrenceEndType: 'never', recurrenceEndDate: '', recurrenceEndCount: 0, occurrenceCount: 0,
    ...task
  }));
  merged.alarms = (merged.alarms || []).map(alarm => ({ group: '', customSound: null, customSoundName: '', ...alarm }));
  merged.reminders = (merged.reminders || []).map(reminder => ({ locationEnabled: false, locationLat: null, locationLng: null, locationRadius: 300, locationLabel: '', ...reminder }));
  return merged;
}

// =============================================
// GOOGLE CALENDAR (.ics) EXPORT / IMPORT
// =============================================

function pad2(n) { return String(n).padStart(2, '0'); }

function toIcsDateTime(dateStr, timeStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = (timeStr || '00:00').split(':').map(Number);
  return `${y}${pad2(mo)}${pad2(d)}T${pad2(h)}${pad2(mi)}00`;
}

function icsEscape(str) {
  return (str || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
}

function exportToIcs() {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pareshaan//EN', 'CALSCALE:GREGORIAN'];

  state.tasks.forEach(task => {
    if (!task.date) return;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:task-${task.id}@pareshaan`);
    lines.push(`DTSTAMP:${toIcsDateTime(getTodayDateString(), '00:00')}Z`);
    lines.push(`DTSTART:${toIcsDateTime(task.date, task.time || '09:00')}`);
    lines.push(`SUMMARY:${icsEscape(task.title)}`);
    if (task.desc) lines.push(`DESCRIPTION:${icsEscape(task.desc)}`);
    if (task.recurrence === 'daily') lines.push('RRULE:FREQ=DAILY');
    if (task.recurrence === 'weekly') lines.push('RRULE:FREQ=WEEKLY');
    if (task.recurrence === 'weekdays') lines.push('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    lines.push('END:VEVENT');
  });

  state.reminders.forEach(reminder => {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:reminder-${reminder.id}@pareshaan`);
    lines.push(`DTSTAMP:${toIcsDateTime(getTodayDateString(), '00:00')}Z`);
    lines.push(`DTSTART:${toIcsDateTime(reminder.date || getTodayDateString(), reminder.time)}`);
    lines.push(`SUMMARY:${icsEscape(reminder.title)}`);
    if (reminder.message) lines.push(`DESCRIPTION:${icsEscape(reminder.message)}`);
    if (reminder.repeat === 'daily') lines.push('RRULE:FREQ=DAILY');
    if (reminder.repeat === 'weekly') lines.push('RRULE:FREQ=WEEKLY');
    if (reminder.repeat === 'weekdays') lines.push('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pareshaan-calendar-${getTodayDateString()}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('📆', '.ics file exported! Import it into Google Calendar.');
}

function importIcsFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = reader.result;
      const events = text.split('BEGIN:VEVENT').slice(1);
      let imported = 0;

      events.forEach(block => {
        const summaryMatch = block.match(/SUMMARY:(.+)/);
        const dtStartMatch = block.match(/DTSTART[^:]*:(\d{8})T?(\d{6})?/);
        if (!summaryMatch || !dtStartMatch) return;

        const summary = summaryMatch[1].trim().replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/g, ' ');
        const raw = dtStartMatch[1];
        const date = `${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`;
        let time = '';
        if (dtStartMatch[2]) time = `${dtStartMatch[2].slice(0,2)}:${dtStartMatch[2].slice(2,4)}`;

        state.tasks.unshift({
          id: generateId(), title: summary, desc: '', priority: 'medium', category: 'other',
          date, time, reminder: false, tags: ['imported'], link: '', recurrence: 'none',
          recurrenceEndType: 'never', recurrenceEndDate: '', recurrenceEndCount: 0, occurrenceCount: 0,
          dependsOn: null, timeSpentSeconds: 0, attachments: [], subtasks: [],
          done: false, createdAt: Date.now(), order: state.tasks.length
        });
        imported++;
      });

      saveState();
      renderTasks(getCurrentFilter());
      updateStats();
      showToast('📆', `${imported} event(s) imported as tasks!`);
    } catch (err) {
      console.warn('ICS import error:', err);
      showToast('❌', 'Could not read that .ics file');
    } finally {
      e.target.value = '';
    }
  };
  reader.readAsText(file);
}

// =============================================
// INSIGHTS IMAGE EXPORT
// =============================================

async function exportInsightsAsImage() {
  if (typeof html2canvas === 'undefined') {
    showToast('❌', 'Image export library failed to load — check your connection');
    return;
  }
  const target = document.getElementById('tab-insights');
  if (!target) return;
  showToast('🖼️', 'Generating image...', 2000);
  try {
    const canvas = await html2canvas(target, {
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--bg') || '#0f0f1a',
      scale: 2
    });
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `pareshaan-insights-${getTodayDateString()}.png`;
    a.click();
    showToast('✅', 'Insights image saved!');
  } catch (e) {
    console.warn('Image export error:', e);
    showToast('❌', 'Could not generate image');
  }
}

// =============================================
// AUTO-BACKUP REMINDER
// =============================================

function checkBackupReminder() {
  const last = state.settings.lastBackupPrompt || 0;
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  if (Date.now() - last > weekMs && (state.tasks.length > 0 || state.alarms.length > 0)) {
    setTimeout(() => {
      showToast('💾', 'It\'s been a while — consider exporting a backup from Settings.', 6000);
      state.settings.lastBackupPrompt = Date.now();
      saveState();
    }, 4000);
  }
}

// =============================================
// SERVICE WORKER
// =============================================

async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      console.log('SW registered:', reg.scope);

      if (reg.waiting) {
        newServiceWorker = reg.waiting;
        showUpdateBanner();
      }

      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            newServiceWorker = installing;
            showUpdateBanner();
          }
        });
      });

      if ('periodicSync' in reg) {
        try {
          await reg.periodicSync.register('daily-reminder', { minInterval: 24 * 60 * 60 * 1000 });
        } catch(e) { /* not supported */ }
      }
    } catch (e) {
      console.warn('SW registration failed:', e);
    }

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
}

function showUpdateBanner() {
  const banner = document.getElementById('update-banner');
  if (banner) banner.classList.remove('hidden');
}

// =============================================
// DAILY REMINDER UI
// =============================================

function initDailyReminderUI() {
  const toggle = document.getElementById('daily-reminder-toggle');
  const timeInput = document.getElementById('daily-reminder-time');
  if (toggle) toggle.checked = state.settings.dailyReminder;
  if (timeInput) timeInput.value = state.settings.dailyReminderTime || '08:00';
  if (state.settings.dailyReminder) scheduleDailyReminder();
}

// =============================================
// PWA INSTALL
// =============================================

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('install-banner')?.classList.remove('hidden');
  document.getElementById('landing-manual-note')?.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  document.getElementById('install-banner')?.classList.add('hidden');
  showToast('🎉', 'Pareshaan installed!');
  const landingNote = document.getElementById('landing-manual-note');
  if (landingNote) {
    landingNote.classList.remove('hidden');
    landingNote.innerHTML = '✅ Installed! Open Pareshaan from your home screen or app list.';
  }
});

async function installApp() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById('install-banner')?.classList.add('hidden');
}

// =============================================
// EVENT LISTENERS
// =============================================

function setupEventListeners() {

  // Landing page (website view)
  document.getElementById('landing-install-btn')?.addEventListener('click', () => {
    if (deferredInstallPrompt) installApp();
    else document.getElementById('landing-manual-note')?.classList.remove('hidden');
  });
  document.getElementById('landing-continue-btn')?.addEventListener('click', hideLandingPageAndStartApp);

  // Signup flow
  document.querySelectorAll('.signup-next-btn').forEach(btn => btn.addEventListener('click', signupNextStep));
  document.querySelectorAll('.signup-prev-btn').forEach(btn => btn.addEventListener('click', signupPrevStep));
  document.getElementById('signup-finish-btn')?.addEventListener('click', finalizeSignup);
  document.getElementById('signup-captcha-refresh-btn')?.addEventListener('click', () => generateCaptcha('signup'));
  document.querySelectorAll('.toggle-password-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      target.type = target.type === 'password' ? 'text' : 'password';
      btn.textContent = target.type === 'password' ? '👁️' : '🙈';
    });
  });

  // Login flow
  document.getElementById('login-btn')?.addEventListener('click', attemptLogin);
  document.getElementById('login-password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') attemptLogin();
  });
  document.getElementById('forgot-password-link')?.addEventListener('click', showForgotPassword);
  document.getElementById('forgot-verify-btn')?.addEventListener('click', verifySecurityAnswer);
  document.getElementById('forgot-reset-btn')?.addEventListener('click', resetForgottenPassword);
  document.getElementById('logout-btn')?.addEventListener('click', logoutAccount);

  // Quick Notes
  document.getElementById('notes-btn')?.addEventListener('click', openNotesPanel);
  document.getElementById('add-note-btn')?.addEventListener('click', addQuickNote);
  document.getElementById('new-note-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addQuickNote(); }
  });
  document.getElementById('new-note-input')?.addEventListener('input', updateNoteWordCount);
  document.querySelectorAll('.note-color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.note-color-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
  document.getElementById('note-search-input')?.addEventListener('input', (e) => {
    noteSearchQuery = e.target.value;
    renderNotes();
  });
  document.getElementById('note-sort-select')?.addEventListener('change', (e) => {
    noteSortMode = e.target.value;
    renderNotes();
  });
  document.getElementById('notes-grid')?.addEventListener('click', (e) => {
    const del = e.target.closest('.note-delete');
    const pin = e.target.closest('.note-pin');
    const edit = e.target.closest('.note-edit');
    if (del) deleteQuickNote(del.dataset.id);
    if (pin) toggleNotePin(pin.dataset.id);
    if (edit) startEditingNote(edit.dataset.id);
  });

  // Note formatting toolbar
  document.querySelectorAll('.note-tool-btn[data-md]').forEach(btn => {
    btn.addEventListener('click', () => {
      insertMarkdownToken(btn.dataset.md, btn.dataset.wrap === 'true');
    });
  });
  document.getElementById('note-voice-btn')?.addEventListener('click', () => {
    VoiceInput.start('new-note-input');
  });

  // Pro background music player (YouTube link in Notes)
  document.getElementById('play-music-btn')?.addEventListener('click', addToMusicQueue);
  document.getElementById('youtube-url-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addToMusicQueue();
  });
  document.getElementById('youtube-playpause-btn')?.addEventListener('click', toggleYouTubePlayback);
  document.getElementById('youtube-stop-btn')?.addEventListener('click', stopYouTubeMusic);
  document.getElementById('youtube-prev-btn')?.addEventListener('click', playPrevInQueue);
  document.getElementById('youtube-next-btn')?.addEventListener('click', playNextInQueue);
  document.getElementById('youtube-expand-btn')?.addEventListener('click', toggleMusicPlayerExpanded);
  document.getElementById('youtube-track-label')?.addEventListener('click', toggleMusicPlayerExpanded);

  const seekEl = document.getElementById('youtube-seek');
  seekEl?.addEventListener('input', () => { ytIsSeeking = true; });
  seekEl?.addEventListener('change', (e) => { seekMusicTo(parseFloat(e.target.value)); ytIsSeeking = false; });

  document.getElementById('youtube-volume')?.addEventListener('input', (e) => setMusicVolume(parseInt(e.target.value, 10)));

  document.getElementById('music-queue-list')?.addEventListener('click', (e) => {
    const remove = e.target.closest('.queue-remove');
    const item = e.target.closest('.queue-item');
    if (remove) { removeFromQueue(parseInt(remove.dataset.index, 10)); return; }
    if (item) playQueueIndex(parseInt(item.dataset.index, 10));
  });

  // Theme toggle
  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);

  // Notification permission
  document.getElementById('notif-btn')?.addEventListener('click', () => NotificationManager.requestPermission());

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Add buttons
  document.getElementById('add-task-btn')?.addEventListener('click', () => openTaskModal());
  document.getElementById('add-alarm-btn')?.addEventListener('click', () => openAlarmModal());
  document.getElementById('add-reminder-btn')?.addEventListener('click', () => openReminderModal());

  // FAB
  document.getElementById('fab-btn')?.addEventListener('click', toggleFabMenu);
  document.getElementById('fab-overlay')?.addEventListener('click', closeFabMenu);
  document.getElementById('fab-task')?.addEventListener('click', () => { closeFabMenu(); openTaskModal(); });
  document.getElementById('fab-alarm')?.addEventListener('click', () => { closeFabMenu(); openAlarmModal(); });
  document.getElementById('fab-reminder')?.addEventListener('click', () => { closeFabMenu(); openReminderModal(); });

  // Modal close (generic)
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay && overlay.id !== 'alarm-ring-modal' && overlay.id !== 'pin-lock-overlay') {
        overlay.classList.add('hidden');
      }
    });
  });

  // Task modal save
  document.getElementById('save-task-btn')?.addEventListener('click', saveTask);
  document.getElementById('add-subtask-btn')?.addEventListener('click', addSubtaskRow);
  document.getElementById('subtask-new-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addSubtaskRow(); }
  });
  document.getElementById('subtask-editor-list')?.addEventListener('click', (e) => {
    const check = e.target.closest('.subtask-edit-check');
    const remove = e.target.closest('.subtask-edit-remove');
    if (check) {
      const sub = modalSubtasks.find(s => s.id === check.dataset.subId);
      if (sub) { sub.done = !sub.done; renderSubtaskEditor(); }
    }
    if (remove) {
      modalSubtasks = modalSubtasks.filter(s => s.id !== remove.dataset.subId);
      renderSubtaskEditor();
    }
  });
  document.getElementById('subtask-editor-list')?.addEventListener('input', (e) => {
    const input = e.target.closest('.subtask-edit-input');
    if (input) {
      const sub = modalSubtasks.find(s => s.id === input.dataset.subId);
      if (sub) sub.text = input.value;
    }
  });

  // Recurrence end fields
  document.getElementById('task-recurrence')?.addEventListener('change', toggleRecurrenceEndVisibility);
  document.getElementById('task-recur-end-type')?.addEventListener('change', toggleRecurrenceEndVisibility);

  // Attachments
  document.getElementById('task-attachment-upload')?.addEventListener('change', (e) => {
    handleAttachmentUpload(e.target.files);
    e.target.value = '';
  });
  document.getElementById('attachment-editor-list')?.addEventListener('click', (e) => {
    const remove = e.target.closest('.attachment-edit-remove');
    if (remove) removeModalAttachment(remove.dataset.fileId);
  });

  // Templates
  document.getElementById('save-as-template-btn')?.addEventListener('click', saveCurrentAsTemplate);
  document.getElementById('template-chip-list')?.addEventListener('click', (e) => {
    const apply = e.target.closest('.template-chip-apply');
    const remove = e.target.closest('.template-chip-remove');
    if (apply) applyTemplate(apply.dataset.id);
    if (remove) deleteTemplate(remove.dataset.id);
  });

  // Voice input
  document.getElementById('voice-input-btn')?.addEventListener('click', () => {
    VoiceInput.start('task-title');
  });

  // Filter chips
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      renderTasks(chip.dataset.filter);
    });
  });

  // Task search
  const searchInput = document.getElementById('task-search');
  const searchClear = document.getElementById('task-search-clear');
  searchInput?.addEventListener('input', (e) => {
    taskSearchQuery = e.target.value;
    searchClear?.classList.toggle('hidden', !taskSearchQuery);
    renderTasks(getCurrentFilter());
  });
  searchClear?.addEventListener('click', () => {
    taskSearchQuery = '';
    if (searchInput) searchInput.value = '';
    searchClear.classList.add('hidden');
    renderTasks(getCurrentFilter());
  });

  // Task sort
  document.getElementById('task-sort')?.addEventListener('change', (e) => {
    taskSortMode = e.target.value;
    renderTasks(getCurrentFilter());
  });

  // Bulk select
  document.getElementById('bulk-select-btn')?.addEventListener('click', toggleBulkMode);
  document.getElementById('bulk-cancel-btn')?.addEventListener('click', toggleBulkMode);
  document.getElementById('bulk-complete-btn')?.addEventListener('click', bulkCompleteSelected);
  document.getElementById('bulk-delete-btn')?.addEventListener('click', bulkDeleteSelected);

  // Toast undo
  document.getElementById('toast-undo')?.addEventListener('click', undoLastDelete);

  // Task list events (delegated)
  document.getElementById('task-list')?.addEventListener('click', (e) => {
    const checkbox = e.target.closest('.task-checkbox');
    const editBtn = e.target.closest('.edit-task');
    const deleteBtn = e.target.closest('.delete-task');
    const subMini = e.target.closest('.subtask-mini-item');
    const pomodoroBtn = e.target.closest('.pomodoro-btn');
    const attachmentChip = e.target.closest('.open-attachment');

    if (subMini) {
      toggleSubtaskDone(subMini.dataset.taskId, subMini.dataset.subId);
      return;
    }
    if (pomodoroBtn) {
      togglePomodoro(pomodoroBtn.dataset.id);
      return;
    }
    if (attachmentChip) {
      AttachmentDB.openFile(attachmentChip.dataset.fileId);
      return;
    }
    if (checkbox) {
      if (bulkMode) toggleTaskSelection(checkbox.dataset.id);
      else toggleTask(checkbox.dataset.id);
      return;
    }
    if (editBtn) openTaskModal(editBtn.dataset.id);
    if (deleteBtn) deleteTask(deleteBtn.dataset.id);
  });

  // Swipe gestures (touch)
  const taskListEl = document.getElementById('task-list');
  taskListEl?.addEventListener('touchstart', (e) => {
    const card = e.target.closest('.task-card');
    if (card) handleSwipeStart(e, card);
  }, { passive: true });
  taskListEl?.addEventListener('touchmove', handleSwipeMove, { passive: true });
  taskListEl?.addEventListener('touchend', handleSwipeEnd);

  // Drag & drop on task list
  const taskList = document.getElementById('task-list');
  taskList?.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.task-card');
    if (card) handleTaskDragStart(e, card.dataset.id);
  });
  taskList?.addEventListener('dragover', handleTaskDragOver);
  taskList?.addEventListener('dragleave', handleTaskDragLeave);
  taskList?.addEventListener('drop', (e) => {
    const card = e.target.closest('.task-card');
    if (card) handleTaskDrop(e, card.dataset.id);
  });
  taskList?.addEventListener('dragend', handleTaskDragEnd);

  // Alarm modal
  document.getElementById('save-alarm-btn')?.addEventListener('click', saveAlarm);
  document.querySelectorAll('.day-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleDaySelection(parseInt(btn.dataset.day, 10)));
  });
  document.getElementById('alarm-sound-upload')?.addEventListener('change', (e) => {
    handleCustomSoundUpload(e.target.files[0]);
  });
  document.getElementById('clear-custom-sound-btn')?.addEventListener('click', clearCustomSound);

  // Alarm list events (delegated)
  document.getElementById('alarm-list')?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-alarm');
    const deleteBtn = e.target.closest('.delete-alarm');
    const groupToggle = e.target.closest('.group-toggle-btn');
    if (editBtn) openAlarmModal(editBtn.dataset.id);
    if (deleteBtn) deleteAlarm(deleteBtn.dataset.id);
    if (groupToggle) toggleAlarmGroup(groupToggle.dataset.group, groupToggle.dataset.state === 'off');
  });
  document.getElementById('alarm-list')?.addEventListener('change', (e) => {
    const toggle = e.target.closest('.alarm-toggle');
    if (toggle) toggleAlarm(toggle.dataset.id, toggle.checked);
  });

  // Reminder modal
  document.getElementById('save-reminder-btn')?.addEventListener('click', saveReminder);
  document.getElementById('reminder-location-check')?.addEventListener('change', (e) => {
    document.getElementById('reminder-location-fields')?.classList.toggle('hidden', !e.target.checked);
  });
  document.getElementById('capture-location-btn')?.addEventListener('click', captureCurrentLocation);
  const radiusInput = document.getElementById('reminder-location-radius');
  const radiusLabel = document.getElementById('radius-value');
  const updateRadiusLabel = () => { if (radiusInput && radiusLabel) radiusLabel.textContent = `${radiusInput.value} m`; };
  radiusInput?.addEventListener('input', updateRadiusLabel);
  updateRadiusLabel();

  // Reminder list events (delegated)
  document.getElementById('reminder-list')?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-reminder');
    const deleteBtn = e.target.closest('.delete-reminder');
    if (editBtn) openReminderModal(editBtn.dataset.id);
    if (deleteBtn) deleteReminder(deleteBtn.dataset.id);
  });
  document.getElementById('reminder-list')?.addEventListener('change', (e) => {
    const toggle = e.target.closest('.reminder-toggle');
    if (toggle) toggleReminder(toggle.dataset.id, toggle.checked);
  });

  // Daily reminder toggle
  document.getElementById('daily-reminder-toggle')?.addEventListener('change', (e) => {
    state.settings.dailyReminder = e.target.checked;
    document.getElementById('daily-time-row').style.display = e.target.checked ? 'flex' : 'none';
    saveState();
    if (e.target.checked) {
      NotificationManager.requestPermission();
      scheduleDailyReminder();
      showToast('🌅', 'Daily reminder enabled!');
    } else {
      showToast('🔕', 'Daily reminder disabled');
    }
  });
  document.getElementById('save-daily-time')?.addEventListener('click', () => {
    state.settings.dailyReminderTime = document.getElementById('daily-reminder-time').value;
    saveState();
    scheduleDailyReminder();
    showToast('✅', 'Reminder time saved!');
  });

  // Calendar
  document.getElementById('cal-prev-btn')?.addEventListener('click', () => calendarNavigate(-1));
  document.getElementById('cal-next-btn')?.addEventListener('click', () => calendarNavigate(1));
  document.querySelectorAll('.cal-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setCalendarMode(btn.dataset.mode));
  });
  document.getElementById('calendar-grid')?.addEventListener('click', (e) => {
    const day = e.target.closest('.cal-day:not(.empty)');
    if (day) selectCalendarDate(day.dataset.date);
  });

  // Settings
  document.getElementById('save-name-btn')?.addEventListener('click', saveUserName);
  document.getElementById('settings-name-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveUserName();
  });
  document.getElementById('settings-sound-enabled')?.addEventListener('change', (e) => setSoundEnabled(e.target.checked));
  document.getElementById('replay-tutorial-btn')?.addEventListener('click', replayOnboarding);
  document.getElementById('settings-language')?.addEventListener('change', (e) => setLanguage(e.target.value));
  document.getElementById('settings-accent')?.addEventListener('click', (e) => {
    const swatch = e.target.closest('.accent-swatch');
    if (swatch) setAccentColor(swatch.dataset.color);
  });
  document.getElementById('settings-snooze')?.addEventListener('change', (e) => setSnoozeMinutes(e.target.value));
  document.getElementById('settings-max-snoozes')?.addEventListener('change', (e) => setMaxSnoozes(e.target.value));
  document.getElementById('settings-dismiss-challenge')?.addEventListener('change', (e) => setDismissChallenge(e.target.value));
  document.getElementById('settings-volume-ramp')?.addEventListener('change', (e) => setVolumeRamp(e.target.checked));
  document.getElementById('settings-font-size')?.addEventListener('change', (e) => setFontSize(e.target.value));
  document.getElementById('settings-high-contrast')?.addEventListener('change', (e) => setHighContrast(e.target.checked));
  document.getElementById('settings-daily-goal')?.addEventListener('change', (e) => setDailyGoal(e.target.value));
  document.getElementById('settings-weekly-goal')?.addEventListener('change', (e) => setWeeklyGoal(e.target.value));
  document.getElementById('clear-notification-history')?.addEventListener('click', clearNotificationHistory);
  document.getElementById('settings-pin-toggle')?.addEventListener('change', (e) => {
    if (e.target.checked) {
      document.getElementById('pin-setup-fields')?.classList.remove('hidden');
      beginPinSetupFlow();
    } else {
      disablePinLock();
    }
  });
  document.getElementById('pin-captcha-verify-btn')?.addEventListener('click', verifyPinCaptcha);
  document.getElementById('pin-captcha-refresh-btn')?.addEventListener('click', generatePinCaptcha);
  document.getElementById('pin-captcha-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') verifyPinCaptcha();
  });
  document.querySelectorAll('.guideline-check').forEach(box => {
    box.addEventListener('change', checkGuidelinesComplete);
  });
  document.getElementById('guidelines-continue-btn')?.addEventListener('click', proceedFromGuidelines);
  document.getElementById('pin-setup-confirm-btn')?.addEventListener('click', () => {
    const pin = document.getElementById('pin-setup-input').value.trim();
    const confirmField = document.getElementById('pin-setup-confirm-input');

    if (!/^\d{4}$/.test(pin)) {
      showToast('⚠️', 'PIN must be exactly 4 digits');
      return;
    }
    if (confirmField && confirmField.classList.contains('hidden')) {
      // Step 1: ask for confirmation
      confirmField.classList.remove('hidden');
      confirmField.value = '';
      confirmField.focus();
      document.getElementById('pin-setup-confirm-btn').textContent = 'Confirm PIN';
      return;
    }
    // Step 2: check confirmation matches
    if (confirmField && confirmField.value.trim() !== pin) {
      showToast('❌', "PINs don't match — try again");
      document.getElementById('pin-setup-input').value = '';
      confirmField.value = '';
      confirmField.classList.add('hidden');
      document.getElementById('pin-setup-confirm-btn').textContent = 'Set PIN';
      return;
    }
    enablePinLock(pin);
    document.getElementById('pin-setup-input').value = '';
    if (confirmField) { confirmField.value = ''; confirmField.classList.add('hidden'); }
    document.getElementById('pin-setup-confirm-btn').textContent = 'Set PIN';
  });

  // PIN lock screen
  document.getElementById('pin-unlock-btn')?.addEventListener('click', () => {
    const input = document.getElementById('pin-input');
    PinLock.verify(input.value.trim());
  });
  document.getElementById('pin-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') PinLock.verify(e.target.value.trim());
  });

  // Export / Import
  document.getElementById('export-data')?.addEventListener('click', exportData);
  document.getElementById('import-data')?.addEventListener('click', () => {
    document.getElementById('import-file-input')?.click();
  });
  document.getElementById('import-file-input')?.addEventListener('change', importData);

  // Google Calendar (.ics)
  document.getElementById('export-ics')?.addEventListener('click', exportToIcs);
  document.getElementById('import-ics')?.addEventListener('click', () => {
    document.getElementById('import-ics-input')?.click();
  });
  document.getElementById('import-ics-input')?.addEventListener('change', importIcsFile);

  // Insights image export
  document.getElementById('export-insights-image')?.addEventListener('click', exportInsightsAsImage);

  // Clear all data
  document.getElementById('clear-all-data')?.addEventListener('click', () => {
    showConfirm('All your data will be deleted! Are you sure?', () => {
      state = JSON.parse(JSON.stringify(defaultState));
      saveState();
      renderTasks();
      renderAlarms();
      renderReminders();
      updateStats();
      renderInsights();
      showToast('🗑️', 'All data cleared!');
    });
  });

  // Confirm modal
  document.getElementById('confirm-ok')?.addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
    closeModal('confirm-modal');
  });
  document.getElementById('confirm-cancel')?.addEventListener('click', () => {
    confirmCallback = null;
    closeModal('confirm-modal');
  });

  // Alarm ring modal
  document.getElementById('snooze-btn')?.addEventListener('click', () => AlarmSystem.snooze());
  document.getElementById('stop-alarm-btn')?.addEventListener('click', () => AlarmSystem.attemptStop());
  document.getElementById('challenge-submit-btn')?.addEventListener('click', checkMathChallengeAnswer);
  document.getElementById('challenge-answer-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkMathChallengeAnswer();
  });
  document.getElementById('shake-tap-btn')?.addEventListener('click', tapAsShake);

  // Onboarding
  document.getElementById('onboarding-next-btn')?.addEventListener('click', onboardingNext);
  document.getElementById('onboarding-skip-btn')?.addEventListener('click', finishOnboarding);

  // Install banner
  document.getElementById('install-btn')?.addEventListener('click', installApp);
  document.getElementById('install-close')?.addEventListener('click', () => {
    document.getElementById('install-banner')?.classList.add('hidden');
  });

  // Update banner
  document.getElementById('update-btn')?.addEventListener('click', () => {
    if (newServiceWorker) newServiceWorker.postMessage({ type: 'SKIP_WAITING' });
    else window.location.reload();
    document.getElementById('update-banner')?.classList.add('hidden');
  });
  document.getElementById('update-close')?.addEventListener('click', () => {
    document.getElementById('update-banner')?.classList.add('hidden');
  });

  // Global UI sounds (buttons, tabs, chips, toggles)
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, .tab-btn, .chip, .accent-swatch, .day-btn, .cal-mode-btn');
    if (el && !el.disabled) AudioEngine.playClick();
  }, true);
  document.addEventListener('change', (e) => {
    if (e.target.matches('.toggle-switch input[type="checkbox"]')) {
      AudioEngine.playToggle(e.target.checked);
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

    if (e.key === 'Escape') {
      closeAllModals();
      closeFabMenu();
      return;
    }
    if (typing) return;

    if (e.key === '/') { e.preventDefault(); document.getElementById('task-search')?.focus(); }
    if (e.key.toLowerCase() === 'n') openTaskModal();
    if (e.key.toLowerCase() === 'a') openAlarmModal();
    if (e.key.toLowerCase() === 'r') openReminderModal();
  });
}

// =============================================
// INIT
// =============================================

function startAppAfterUnlock() {
  applyTheme(state.settings.theme);
  applyAccentColor(state.settings.accentColor);
  applyFontSize(state.settings.fontSize);
  applyHighContrast(state.settings.highContrast);
  applyTranslations();
  initDailyReminderUI();
  renderTasks();
  renderAlarms();
  renderReminders();
  renderNotes();
  updateStats();
  updateClock();
  setInterval(updateClock, 1000);
  AlarmSystem.start();
  LocationReminders.start();
  checkBackupReminder();
  loadDailyQuote();
  updateGreetingHeader();

  document.getElementById('splash-screen')?.classList.add('hidden');
  document.getElementById('signup-overlay')?.classList.add('hidden');
  document.getElementById('login-overlay')?.classList.add('hidden');
  document.getElementById('app')?.classList.remove('hidden');

  showGreetingAnimation();

  if (!state.settings.onboardingSeen) {
    setTimeout(() => startOnboarding(), 2200);
  }
}

function getTimeOfDayGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function updateGreetingHeader() {
  const el = document.getElementById('header-greeting');
  if (!el) return;
  const name = state.settings.userName;
  el.textContent = name ? `${getTimeOfDayGreeting()}, ${name}` : getTimeOfDayGreeting();
}

function showGreetingAnimation() {
  const overlay = document.getElementById('greeting-overlay');
  if (!overlay) return;
  const name = state.settings.userName;
  const titleEl = document.getElementById('greeting-title');
  const subEl = document.getElementById('greeting-sub');
  if (titleEl) titleEl.textContent = name ? `Hello, ${name} 👋` : 'Hello! 👋';
  if (subEl) subEl.textContent = getTimeOfDayGreeting() + ' — ready to make today count?';

  overlay.classList.remove('hidden');
  overlay.classList.add('greeting-visible');
  setTimeout(() => {
    overlay.classList.add('greeting-fade-out');
    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('greeting-visible', 'greeting-fade-out');
    }, 500);
  }, 1600);
}

// =============================================
// ONBOARDING TUTORIAL
// =============================================

const ONBOARDING_STEPS = [
  { icon: '👋', title: 'Welcome to Pareshaan!', desc: 'Your all-in-one daily task manager, alarm clock, and reminder app. Let\'s take a 30-second tour.' },
  { icon: '📋', title: 'Tasks', desc: 'Add tasks with priorities, tags, subtasks, and due dates. Swipe right to complete, swipe left to delete.' },
  { icon: '⏰', title: 'Alarms & Reminders', desc: 'Set repeatable alarms with custom sounds, and reminders for one-off or recurring events.' },
  { icon: '📅', title: 'Calendar & Insights', desc: 'See everything on a calendar, and track your streaks and progress in Insights.' },
  { icon: '⚙️', title: 'Make it yours', desc: 'Change language, theme color, font size, and lock the app with a PIN — all in Settings.' }
];
let onboardingStep = 0;

function startOnboarding() {
  onboardingStep = 0;
  renderOnboardingStep();
  document.getElementById('onboarding-overlay')?.classList.remove('hidden');
}

function renderOnboardingStep() {
  const step = ONBOARDING_STEPS[onboardingStep];
  const iconEl = document.getElementById('onboarding-icon');
  const titleEl = document.getElementById('onboarding-title');
  const descEl = document.getElementById('onboarding-desc');
  const dotsEl = document.getElementById('onboarding-dots');
  const nextBtn = document.getElementById('onboarding-next-btn');
  if (iconEl) iconEl.textContent = step.icon;
  if (titleEl) titleEl.textContent = step.title;
  if (descEl) descEl.textContent = step.desc;
  if (dotsEl) {
    dotsEl.innerHTML = ONBOARDING_STEPS.map((_, i) =>
      `<span class="onboarding-dot ${i === onboardingStep ? 'active' : ''}"></span>`).join('');
  }
  if (nextBtn) nextBtn.textContent = onboardingStep === ONBOARDING_STEPS.length - 1 ? 'Get Started 🚀' : 'Next →';
}

function onboardingNext() {
  if (onboardingStep < ONBOARDING_STEPS.length - 1) {
    onboardingStep++;
    renderOnboardingStep();
  } else {
    finishOnboarding();
  }
}

function finishOnboarding() {
  state.settings.onboardingSeen = true;
  saveState();
  document.getElementById('onboarding-overlay')?.classList.add('hidden');
}

// =============================================
// STANDALONE (INSTALLED APP) DETECTION
// =============================================

function isStandaloneMode() {
  const displayModeStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true; // iOS Safari "Add to Home Screen"

  // Android/iOS in-app webviews (WhatsApp, Instagram, Android System WebView, etc.)
  // should always be treated as "browser" even if some display-mode media
  // feature happens to match, since the app isn't actually installed there.
  const ua = navigator.userAgent || '';
  const isKnownWebview = /; ?wv\)/i.test(ua) || /FBAN|FBAV|Instagram|Line\/|Twitter/i.test(ua);
  if (isKnownWebview) return false;

  return displayModeStandalone;
}

function showLandingPage() {
  document.getElementById('splash-screen')?.classList.add('hidden');
  document.getElementById('landing-page')?.classList.remove('hidden');
  const canPrompt = !!deferredInstallPrompt;
  document.getElementById('landing-manual-note')?.classList.toggle('hidden', canPrompt);
}

function hideLandingPageAndStartApp() {
  document.getElementById('landing-page')?.classList.add('hidden');
  startRealApp();
}

function init() {
  console.log('%c⏰ Pareshaan v9.0.0', 'color: #7c3aed; font-size: 18px; font-weight: bold;');

  setupEventListeners();
  registerServiceWorker();

  if (Notification && Notification.permission === 'granted') {
    state.settings.notificationsEnabled = true;
  }

  if (!isStandaloneMode()) {
    // Viewed as a plain website tab — show the landing page instead of the app.
    // Installing (or choosing "Continue in browser") reveals the real app.
    showLandingPage();
    return;
  }

  startRealApp();
}

function startRealApp() {
  setTimeout(() => {
    startAuthFlow();
    if (state.account.registered && state.account.loggedIn && !PinLock.isLockedNow()) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'add-task') setTimeout(() => openTaskModal(), 500);
      if (params.get('action') === 'add-alarm') setTimeout(() => { switchTab('alarms'); openAlarmModal(); }, 500);
    }
  }, 1200);
}

document.addEventListener('DOMContentLoaded', init);
