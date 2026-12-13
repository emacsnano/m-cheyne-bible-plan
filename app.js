(() => {
  const STORAGE_KEY = 'mcheyne_progress_v1';
  const THEME_KEY = 'mcheyne_theme';
  const plan = window.MCHEYNE_PLAN || [];

  // Elements
  const dayBadgeEl = document.getElementById('dayBadge');
  const dayLabelEl = document.getElementById('dayLabel');
  const familyEl = document.getElementById('familyReadings');
  const secretEl = document.getElementById('secretReadings');
  const markAllBtn = document.getElementById('markAllBtn');
  const prevDayBtn = document.getElementById('prevDayBtn');
  const nextDayBtn = document.getElementById('nextDayBtn');
  const todayBtn = document.getElementById('todayBtn');
  const downloadPdfBtn = document.getElementById('downloadPdfBtn');
  const printCalendarEl = document.getElementById('printCalendar');
  const themeToggle = document.getElementById('themeToggle');
  const monthSelect = document.getElementById('monthSelect');
  const heatmapGrid = document.getElementById('heatmapGrid');

  const currentStreakEl = document.getElementById('currentStreak');
  const longestStreakEl = document.getElementById('longestStreak');
  const daysCompletedEl = document.getElementById('daysCompleted');
  const yearProgressEl = document.getElementById('yearProgress');
  const yearProgressBarEl = document.getElementById('yearProgressBar');

  const exportBtn = document.getElementById('exportBtn');
  const importInput = document.getElementById('importInput');
  const resetBtn = document.getElementById('resetBtn');

  let progress = loadProgress();
  let currentDay = getTodayDayNumber();

  function getTodayDayNumber() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const date = now.getDate();
    const match = plan.find((d) => d.month === month && d.date === date);
    if (match) return match.day;
    // Feb 29 fallback
    return 59;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  function getDayCompletedIds(dayNum) {
    return Array.isArray(progress[dayNum]) ? progress[dayNum] : [];
  }

  function isDayComplete(dayNum) {
    return getDayCompletedIds(dayNum).length === 4;
  }

  function toggleReading(dayNum, readingId) {
    const current = new Set(getDayCompletedIds(dayNum));
    if (current.has(readingId)) {
      current.delete(readingId);
    } else {
      current.add(readingId);
    }
    if (current.size === 0) {
      delete progress[dayNum];
    } else {
      progress[dayNum] = Array.from(current);
    }
    saveProgress();
    render();
  }

  function toggleMarkAll(dayNum) {
    if (isDayComplete(dayNum)) {
      delete progress[dayNum];
    } else {
      progress[dayNum] = ['f1', 'f2', 's1', 's2'];
    }
    saveProgress();
    render();
  }

  function calculateStats() {
    let completedDays = 0;
    let longest = 0;
    let running = 0;

    for (let d = 1; d <= 365; d++) {
      if (isDayComplete(d)) {
        completedDays++;
        running++;
        if (running > longest) longest = running;
      } else {
        running = 0;
      }
    }

    // Current streak: count backwards from today (or yesterday if today isn't complete yet)
    const today = getTodayDayNumber();
    let current = 0;
    let cursor = isDayComplete(today) ? today : today - 1;
    while (cursor >= 1 && isDayComplete(cursor)) {
      current++;
      cursor--;
    }

    const pct = Math.round((completedDays / 365) * 100);
    return { completedDays, longest, current, pct };
  }

  function renderReadings(dayObj) {
    const doneSet = new Set(getDayCompletedIds(dayObj.day));
    familyEl.innerHTML = '';
    secretEl.innerHTML = '';

    dayObj.readings.forEach((r) => {
      const isDone = doneSet.has(r.id);
      const label = document.createElement('label');
      label.className = `reading-item${isDone ? ' done' : ''}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isDone;
      checkbox.addEventListener('change', () => toggleReading(dayObj.day, r.id));

      const span = document.createElement('span');
      span.className = 'reading-text';
      span.textContent = r.label;

      label.appendChild(checkbox);
      label.appendChild(span);

      if (r.group === 'Family') {
        familyEl.appendChild(label);
      } else {
        secretEl.appendChild(label);
      }
    });

    const allDone = doneSet.size === 4;
    markAllBtn.textContent = allDone ? 'Completed ✓' : 'Mark All Complete';
    markAllBtn.classList.toggle('completed', allDone);
  }

  function renderHeatmap() {
    heatmapGrid.innerHTML = '';
    const fragment = document.createDocumentFragment();

    plan.forEach((d) => {
      const count = getDayCompletedIds(d.day).length;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `heat-cell level-${count}${d.day === currentDay ? ' selected' : ''}`;
      cell.title = `${d.label} (Day ${d.day}): ${count}/4 readings`;
      cell.setAttribute('aria-label', cell.title);
      cell.addEventListener('click', () => {
        currentDay = d.day;
        render();
      });
      fragment.appendChild(cell);
    });

    heatmapGrid.appendChild(fragment);
  }

  function renderStats() {
    const { completedDays, longest, current, pct } = calculateStats();
    currentStreakEl.textContent = `${current} ${current === 1 ? 'day' : 'days'}`;
    longestStreakEl.textContent = `${longest} ${longest === 1 ? 'day' : 'days'}`;
    daysCompletedEl.textContent = `${completedDays} / 365`;
    yearProgressEl.textContent = `${pct}%`;
    yearProgressBarEl.style.width = `${pct}%`;
  }

  function render() {
    const dayObj = plan[currentDay - 1];
    if (!dayObj) return;

    dayBadgeEl.textContent = `Day ${dayObj.day} of 365`;
    dayLabelEl.textContent = dayObj.label;
    monthSelect.value = String(dayObj.month);

    renderReadings(dayObj);
    renderStats();
    renderHeatmap();
  }

  // Navigation & Controls
  prevDayBtn.addEventListener('click', () => {
    currentDay = currentDay > 1 ? currentDay - 1 : 365;
    render();
  });

  nextDayBtn.addEventListener('click', () => {
    currentDay = currentDay < 365 ? currentDay + 1 : 1;
    render();
  });

  todayBtn.addEventListener('click', () => {
    currentDay = getTodayDayNumber();
    render();
  });

  function buildPrintCalendar() {
    if (!printCalendarEl || printCalendarEl.childElementCount > 0) return;
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const frag = document.createDocumentFragment();
    monthNames.forEach((name, idx) => {
      const mNum = idx + 1;
      const days = plan.filter((d) => d.month === mNum);
      const section = document.createElement('div');
      section.className = 'print-month';
      section.innerHTML = `
        <h2>Robert Murray M'Cheyne's ${name} Calendar</h2>
        <table class="print-table">
          <thead>
            <tr>
              <th colspan="2">Family</th>
              <th>Date</th>
              <th colspan="2">Secret</th>
            </tr>
          </thead>
          <tbody>
            ${days.map((d) => `
              <tr>
                <td>${d.readings[0].label}</td>
                <td>${d.readings[1].label}</td>
                <td><strong>${d.date}</strong></td>
                <td>${d.readings[2].label}</td>
                <td>${d.readings[3].label}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
      frag.appendChild(section);
    });
    printCalendarEl.appendChild(frag);
  }

  downloadPdfBtn.addEventListener('click', () => {
    buildPrintCalendar();
    window.print();
  });

  markAllBtn.addEventListener('click', () => toggleMarkAll(currentDay));

  monthSelect.addEventListener('change', (e) => {
    const m = Number(e.target.value);
    const firstOfMonth = plan.find((d) => d.month === m);
    if (firstOfMonth) {
      currentDay = firstOfMonth.day;
      render();
    }
  });

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  });

  // Export / Import / Reset
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mcheyne-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  importInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object') {
          progress = parsed;
          saveProgress();
          render();
        }
      } catch {
        alert('Invalid progress JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  resetBtn.addEventListener('click', () => {
    if (confirm('Reset all reading progress? This cannot be undone.')) {
      progress = {};
      saveProgress();
      render();
    }
  });

  initTheme();
  render();
})();
