// === 1. DAFTARKAN SERVICE WORKER (PWA OFFLINE) ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.log('SW gagal didaftarkan:', err);
    });
  });
}

// === 2. STATE APLIKASI ===
const STORAGE_KEY = 'juz30_mastered_ids';
const THEME_KEY = 'juz30_theme';
const SORT_KEY = 'juz30_sort_order';

let state = {
  surahList: window.JUZ30_DATA || [],
  currentSurah: null,
  hideMeanings: false,
  arabicSize: 28, // px
  sortOrder: localStorage.getItem(SORT_KEY) || 'desc', // 'desc' = An-Nas dulu, 'asc' = surah atas dulu
  masteredIds: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'),
  quiz: {
    questions: [],
    index: 0,
    score: 0,
    answered: false
  }
};

// === 3. ELEMEN DOM ===
const el = {
  viewHome: document.getElementById('view-home'),
  viewDetail: document.getElementById('view-detail'),
  viewQuiz: document.getElementById('view-quiz'),
  headerTitle: document.getElementById('header-title'),
  headerSubtitle: document.getElementById('header-subtitle'),
  btnBack: document.getElementById('btn-back'),
  btnTheme: document.getElementById('btn-theme'),
  themeIcon: document.getElementById('theme-icon'),
  btnFontUp: document.getElementById('btn-font-up'),
  btnFontDown: document.getElementById('btn-font-down'),
  progressText: document.getElementById('progress-text'),
  progressBar: document.getElementById('progress-bar'),
  surahList: document.getElementById('surah-list'),
  btnSortSurah: document.getElementById('btn-sort-surah'),
  surahTema: document.getElementById('surah-tema'),
  ayatList: document.getElementById('ayat-list'),
  btnToggleArti: document.getElementById('btn-toggle-arti'),
  btnStartQuiz: document.getElementById('btn-start-quiz'),
  btnToggleMastered: document.getElementById('btn-toggle-mastered'),
  wordModal: document.getElementById('word-modal'),
  modalArab: document.getElementById('modal-arab'),
  modalId: document.getElementById('modal-id'),
  modalJenis: document.getElementById('modal-jenis'),
  modalAkar: document.getElementById('modal-akar'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  quizCounter: document.getElementById('quiz-counter'),
  quizScore: document.getElementById('quiz-score'),
  quizWord: document.getElementById('quiz-word'),
  quizOptions: document.getElementById('quiz-options'),
  quizFeedback: document.getElementById('quiz-feedback'),
  btnQuizNext: document.getElementById('btn-quiz-next')
};

// === 4. TEMA (DARK / LIGHT MODE) ===
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.classList.toggle('dark', saved === 'dark');
  el.themeIcon.textContent = saved === 'dark' ? '☀️' : '🌙';
}

el.btnTheme.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  el.themeIcon.textContent = isDark ? '☀️' : '🌙';
});

// === 5. NAVIGASI LAYAR ===
function showView(viewName) {
  el.viewHome.classList.toggle('hidden', viewName !== 'home');
  el.viewDetail.classList.toggle('hidden', viewName !== 'detail');
  el.viewQuiz.classList.toggle('hidden', viewName !== 'quiz');

  el.btnBack.classList.toggle('hidden', viewName === 'home');
  el.btnFontUp.classList.toggle('hidden', viewName !== 'detail');
  el.btnFontDown.classList.toggle('hidden', viewName !== 'detail');

  window.scrollTo({ top: 0, behavior: 'instant' });
}

el.btnBack.addEventListener('click', () => {
  if (!el.viewQuiz.classList.contains('hidden')) {
    openSurah(state.currentSurah.id);
  } else {
    renderHome();
  }
});

// === 6. RENDER HALAMAN UTAMA ===
el.btnSortSurah.addEventListener('click', () => {
  state.sortOrder = state.sortOrder === 'desc' ? 'asc' : 'desc';
  localStorage.setItem(SORT_KEY, state.sortOrder);
  renderHome();
});

function renderHome() {
  showView('home');
  el.headerTitle.textContent = 'Arti Juz 30';
  el.headerSubtitle.textContent = "Belajar Per Kata & Muroja'ah";

  const total = state.surahList.length;
  const done = state.surahList.filter((s) => state.masteredIds.includes(s.id)).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  el.progressText.textContent = `${done} / ${total} Surah (${pct}%)`;
  el.progressBar.style.width = `${pct}%`;

  // Update label tombol urutan
  el.btnSortSurah.textContent =
    state.sortOrder === 'desc' ? '⇅ An-Nas → Atas' : '⇅ Atas → An-Nas';

  // Urutkan salinan array berdasarkan ID surah (114 -> 78 atau 78 -> 114)
  const sortedList = [...state.surahList].sort((a, b) =>
    state.sortOrder === 'desc' ? b.id - a.id : a.id - b.id
  );

  el.surahList.innerHTML = sortedList.map((s) => {
    const isDone = state.masteredIds.includes(s.id);
    return `
      <button onclick="openSurah(${s.id})" class="w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between
        ${isDone
          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-400'}">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm
            ${isDone ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}">
            ${isDone ? '✓' : s.id}
          </div>
          <div>
            <h2 class="font-bold text-slate-800 dark:text-white">${s.nama}</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">${s.artiNama} • ${s.ayat.length} Ayat</p>
          </div>
        </div>
        <span class="arab-text text-2xl font-bold text-emerald-700 dark:text-emerald-400" dir="rtl">${s.arab}</span>
      </button>
    `;
  }).join('');
}

// === 7. RENDER DETAIL SURAH ===
window.openSurah = function (surahId) {
  const surah = state.surahList.find((s) => s.id === surahId);
  if (!surah) return;

  state.currentSurah = surah;
  showView('detail');

  el.headerTitle.textContent = `QS. ${surah.nama}`;
  el.headerSubtitle.textContent = `${surah.artiNama} • ${surah.golongan}`;
  el.surahTema.textContent = surah.tema;

  renderAyatList();
  updateMasteredButton();
};

function renderAyatList() {
  const surah = state.currentSurah;
  el.ayatList.innerHTML = surah.ayat.map((ayat, ayatIdx) => {
    const wordsHtml = ayat.kata.map((k, wordIdx) => `
      <button onclick="openWordModal(${ayatIdx}, ${wordIdx})"
        class="inline-flex flex-col items-center px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-emerald-500 active:scale-95 transition">
        <span class="arab-text font-bold text-slate-900 dark:text-white" style="font-size: ${state.arabicSize}px" dir="rtl">${k.ar}</span>
        <span class="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 ${state.hideMeanings ? 'invisible' : ''}">${k.id}</span>
      </button>
    `).join('');

    return `
      <div class="bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
            Ayat ${ayat.nomor}
          </span>
          <span class="text-[11px] text-slate-400">Tap kata untuk detail</span>
        </div>

        <div class="flex flex-wrap gap-2 justify-start" dir="rtl">
          ${wordsHtml}
        </div>

        <p class="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-700 leading-relaxed ${state.hideMeanings ? 'hidden' : ''}">
          ${ayat.terjemah}
        </p>
      </div>
    `;
  }).join('');
}

// Toggle Sembunyikan Arti (Mode Muroja'ah)
el.btnToggleArti.addEventListener('click', () => {
  state.hideMeanings = !state.hideMeanings;
  el.btnToggleArti.textContent = state.hideMeanings
    ? '👁️ Tampilkan Arti Kata'
    : '👁️ Sembunyikan Arti Kata';
  renderAyatList();
});

// Pengatur Ukuran Huruf Arab
el.btnFontUp.addEventListener('click', () => {
  if (state.arabicSize < 42) {
    state.arabicSize += 3;
    renderAyatList();
  }
});
el.btnFontDown.addEventListener('click', () => {
  if (state.arabicSize > 20) {
    state.arabicSize -= 3;
    renderAyatList();
  }
});

// Tandai Surah Paham
function updateMasteredButton() {
  const isDone = state.masteredIds.includes(state.currentSurah.id);
  el.btnToggleMastered.textContent = isDone
    ? '✓ Sudah Paham (Tap untuk Batalkan)'
    : 'Tandai Surah Ini Sudah Paham';
  el.btnToggleMastered.className = isDone
    ? 'w-full py-3 rounded-xl font-bold text-sm bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-400'
    : 'w-full py-3 rounded-xl font-bold text-sm bg-slate-800 dark:bg-emerald-600 text-white hover:opacity-90';
}

el.btnToggleMastered.addEventListener('click', () => {
  const id = state.currentSurah.id;
  if (state.masteredIds.includes(id)) {
    state.masteredIds = state.masteredIds.filter((x) => x !== id);
  } else {
    state.masteredIds.push(id);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.masteredIds));
  updateMasteredButton();
});

// === 8. MODAL DETAIL KATA ===
window.openWordModal = function (ayatIdx, wordIdx) {
  const kata = state.currentSurah.ayat[ayatIdx].kata[wordIdx];
  el.modalArab.textContent = kata.ar;
  el.modalId.textContent = kata.id;
  el.modalJenis.textContent = kata.jenis || '-';
  el.modalAkar.textContent = kata.akar || '-';
  el.wordModal.classList.remove('hidden');
};

el.btnCloseModal.addEventListener('click', () => el.wordModal.classList.add('hidden'));
el.wordModal.addEventListener('click', (e) => {
  if (e.target === el.wordModal) el.wordModal.classList.add('hidden');
});

// === 9. KUIS TEBAK KATA ===
el.btnStartQuiz.addEventListener('click', () => {
  const allWords = state.currentSurah.ayat.flatMap((a) => a.kata);
  const uniqueMap = new Map();
  allWords.forEach((w) => {
    if (!uniqueMap.has(w.ar)) uniqueMap.set(w.ar, w);
  });
  const pool = Array.from(uniqueMap.values());
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(5, pool.length));

  state.quiz = {
    questions: shuffled,
    pool: pool,
    index: 0,
    score: 0,
    answered: false
  };

  showView('quiz');
  el.headerTitle.textContent = `Kuis ${state.currentSurah.nama}`;
  el.headerSubtitle.textContent = 'Tebak Arti Per Kata';
  renderQuizQuestion();
});

function renderQuizQuestion() {
  const q = state.quiz;
  const current = q.questions[q.index];
  q.answered = false;

  el.quizCounter.textContent = `Soal ${q.index + 1} / ${q.questions.length}`;
  el.quizScore.textContent = `Skor: ${q.score}`;
  el.quizWord.textContent = current.ar;
  el.quizFeedback.textContent = '';
  el.btnQuizNext.classList.add('hidden');

  const distractors = q.pool
    .filter((w) => w.id !== current.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((w) => w.id);

  const options = [...new Set([current.id, ...distractors])].sort(() => Math.random() - 0.5);

  el.quizOptions.innerHTML = options.map((opt) => `
    <button onclick="checkAnswer(this, '${opt.replace(/'/g, "\\'")}')"
      class="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-left font-medium text-sm hover:border-emerald-500 transition">
      ${opt}
    </button>
  `).join('');
}

window.checkAnswer = function (btn, selected) {
  if (state.quiz.answered) return;
  state.quiz.answered = true;

  const correct = state.quiz.questions[state.quiz.index].id;
  const isRight = selected === correct;

  if (isRight) {
    state.quiz.score++;
    btn.classList.add('bg-emerald-100', 'dark:bg-emerald-900/60', 'border-emerald-500', 'text-emerald-800', 'dark:text-emerald-200');
    el.quizFeedback.textContent = '✅ Benar! Barakallahu fiik.';
    el.quizFeedback.className = 'text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400';
  } else {
    btn.classList.add('bg-rose-100', 'dark:bg-rose-900/60', 'border-rose-500', 'text-rose-800', 'dark:text-rose-200');
    el.quizFeedback.textContent = `❌ Kurang tepat. Jawabannya: "${correct}"`;
    el.quizFeedback.className = 'text-center text-sm font-semibold text-rose-600 dark:text-rose-400';
  }

  el.quizScore.textContent = `Skor: ${state.quiz.score}`;
  el.btnQuizNext.textContent =
    state.quiz.index + 1 < state.quiz.questions.length
      ? 'Lanjut Soal Berikutnya →'
      : 'Selesai & Kembali ke Surah';
  el.btnQuizNext.classList.remove('hidden');
};

el.btnQuizNext.addEventListener('click', () => {
  if (state.quiz.index + 1 < state.quiz.questions.length) {
    state.quiz.index++;
    renderQuizQuestion();
  } else {
    openSurah(state.currentSurah.id);
  }
});

// === 10. MULAI APLIKASI ===
initTheme();
renderHome();