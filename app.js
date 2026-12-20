(() => {
  const NICKNAMES = [
    'Mr. D',
    'Dave',
    'Dad',
    'The Dulfer Door Master'
  ];

  // All 25 poses cropped from the 5x5 celebration grid
  const POSE_COUNT = 25;
  const POSE_ANIMATIONS = [
    'pose-bounce',
    'pose-tada',
    'pose-pop-spin',
    'pose-float-wave',
    'pose-pulse-glow'
  ];

  // Short, punchy positive reinforcement messages
  const SHORT_HEADLINES = [
    (name) => `You did it, ${name}!`,
    (name) => `Great job, ${name}!`,
    () => `You're a puzzle master!`,
    (name) => `Nailed it, ${name}!`,
    (name) => `Way to go, ${name}!`,
    () => `Boom! Solved!`,
    (name) => `Unstoppable, ${name}!`,
    () => `Pure brilliance!`,
    (name) => `Hats off to ${name}!`,
    () => `Clean sweep!`
  ];

  const SUBTEXT_MESSAGES = [
    'Every single square locked in to perfection!',
    'Sharp as a tack—every row, column, and box nailed!',
    'That puzzle never stood a chance!',
    'Masterclass in logic. Want to go for another?',
    'Another win in the books!'
  ];

  const LEVEL_CLUES = {
    easy: 38,
    medium: 31,
    hard: 26
  };

  let currentLevel = 'easy';
  let solution = [];
  let puzzle = [];
  let board = [];
  let notes = [];
  let history = [];
  let selectedCell = { r: 4, c: 4 };
  let notesMode = false;
  let timerSeconds = 0;
  let timerInterval = null;
  let showTimer = true;
  let isSolved = false;
  let lastPoseNumber = -1;
  let lastNicknameIndex = -1;
  let lastAnimIndex = -1;

  const gridEl = document.getElementById('sudoku-grid');
  const greetingEl = document.getElementById('greeting-banner');
  const statusEl = document.getElementById('status-message');
  const timerDisplayEl = document.getElementById('timer-display');
  const toggleTimerBtn = document.getElementById('toggle-timer-btn');
  const notesBtn = document.getElementById('notes-btn');
  const winModal = document.getElementById('win-modal');
  const caricatureFrame = document.querySelector('.caricature-frame');
  const caricatureImg = document.getElementById('caricature-img');
  const winHeadlineEl = document.getElementById('win-headline');
  const winSubtextEl = document.getElementById('win-subtext');
  const winStatsEl = document.getElementById('win-stats');
  const confettiContainer = document.getElementById('confetti-container');

  function syncViewportUnit() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--vh', `${h * 0.01}px`);
  }

  function pickDifferentIndex(length, lastIdx) {
    if (length <= 1) return 0;
    let idx;
    do {
      idx = Math.floor(Math.random() * length);
    } while (idx === lastIdx);
    return idx;
  }

  function getRandomNickname() {
    lastNicknameIndex = pickDifferentIndex(NICKNAMES.length, lastNicknameIndex);
    return NICKNAMES[lastNicknameIndex];
  }

  function createEmptyGrid(fillValue = 0) {
    return Array.from({ length: 9 }, () => Array(9).fill(fillValue));
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function isValidPlacement(grid, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (grid[row][i] === num) return false;
      if (grid[i][col] === num) return false;
    }
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (grid[boxRow + r][boxCol + c] === num) return false;
      }
    }
    return true;
  }

  function fillCompleteBoard(grid) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
          for (const num of nums) {
            if (isValidPlacement(grid, r, c, num)) {
              grid[r][c] = num;
              if (fillCompleteBoard(grid)) return true;
              grid[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function countSolutions(grid, limit = 2) {
    let minOptions = 10;
    let bestCell = null;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          let options = 0;
          for (let n = 1; n <= 9; n++) {
            if (isValidPlacement(grid, r, c, n)) options++;
          }
          if (options === 0) return 0;
          if (options < minOptions) {
            minOptions = options;
            bestCell = { r, c };
          }
        }
      }
    }

    if (!bestCell) return 1;

    let count = 0;
    const { r, c } = bestCell;
    for (let n = 1; n <= 9; n++) {
      if (isValidPlacement(grid, r, c, n)) {
        grid[r][c] = n;
        count += countSolutions(grid, limit - count);
        grid[r][c] = 0;
        if (count >= limit) return count;
      }
    }
    return count;
  }

  function generateValidatedPuzzle(level) {
    const solved = createEmptyGrid(0);
    fillCompleteBoard(solved);

    const working = solved.map((row) => row.slice());
    const targetClues = LEVEL_CLUES[level] || 38;
    let cluesRemaining = 81;

    const coords = shuffle(
      Array.from({ length: 81 }, (_, i) => ({ r: Math.floor(i / 9), c: i % 9 }))
    );

    for (const { r, c } of coords) {
      if (cluesRemaining <= targetClues) break;
      const backup = working[r][c];
      working[r][c] = 0;

      const copyForCheck = working.map((row) => row.slice());
      if (countSolutions(copyForCheck, 2) !== 1) {
        working[r][c] = backup;
      } else {
        cluesRemaining--;
      }
    }

    return { solution: solved, puzzle: working };
  }

  function startNewGame(level = currentLevel) {
    currentLevel = level;
    isSolved = false;
    history = [];
    selectedCell = { r: 4, c: 4 };

    const generated = generateValidatedPuzzle(level);
    solution = generated.solution;
    puzzle = generated.puzzle;
    board = puzzle.map((row) => row.slice());
    notes = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => new Set())
    );

    greetingEl.textContent = `Good luck, ${getRandomNickname()}!`;
    statusEl.textContent = 'Tap any square, then choose a number below.';
    winModal.classList.add('hidden');

    resetTimer();
    updateLevelButtons();
    renderBoard();
    updateNumpadCounts();
    saveProgress();
  }

  function saveProgress() {
    try {
      const state = {
        currentLevel,
        solution,
        puzzle,
        board,
        notes: notes.map((row) => row.map((set) => Array.from(set))),
        timerSeconds
      };
      localStorage.setItem('sudoku-dad-save', JSON.stringify(state));
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem('sudoku-dad-save');
      if (!raw) return false;
      const state = JSON.parse(raw);
      if (!state || !state.puzzle || !state.solution || !state.board) return false;

      currentLevel = state.currentLevel || 'easy';
      solution = state.solution;
      puzzle = state.puzzle;
      board = state.board;
      notes = state.notes.map((row) => row.map((arr) => new Set(arr)));
      timerSeconds = state.timerSeconds || 0;
      isSolved = false;
      selectedCell = { r: 4, c: 4 };

      greetingEl.textContent = `Welcome back, ${getRandomNickname()}!`;
      statusEl.textContent = 'Picked up right where you left off.';
      updateLevelButtons();
      renderBoard();
      updateNumpadCounts();
      startTimerInterval();
      return true;
    } catch (_) {
      return false;
    }
  }

  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerSeconds = 0;
    updateTimerUI();
    startTimerInterval();
  }

  function startTimerInterval() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (!isSolved) {
        timerSeconds++;
        updateTimerUI();
        if (timerSeconds % 10 === 0) saveProgress();
      }
    }, 1000);
  }

  function updateTimerUI() {
    timerDisplayEl.textContent = showTimer ? formatTime(timerSeconds) : 'Relaxed';
  }

  toggleTimerBtn.addEventListener('click', () => {
    showTimer = !showTimer;
    updateTimerUI();
  });

  function buildGridDOM() {
    gridEl.innerHTML = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.setAttribute('role', 'gridcell');
        cell.addEventListener('click', () => selectCell(r, c));
        gridEl.appendChild(cell);
      }
    }
  }

  function hasConflict(r, c, val) {
    if (val === 0) return false;
    for (let i = 0; i < 9; i++) {
      if (i !== c && board[r][i] === val) return true;
      if (i !== r && board[i][c] === val) return true;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = br; rr < br + 3; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        if ((rr !== r || cc !== c) && board[rr][cc] === val) return true;
      }
    }
    return false;
  }

  function renderBoard() {
    const cells = gridEl.children;
    const selVal =
      selectedCell && board[selectedCell.r][selectedCell.c] !== 0
        ? board[selectedCell.r][selectedCell.c]
        : null;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const idx = r * 9 + c;
        const cellEl = cells[idx];
        const val = board[r][c];
        const isGiven = puzzle[r][c] !== 0;

        cellEl.classList.remove('given', 'user-val', 'related', 'same-num', 'selected', 'conflict');
        if (isGiven) cellEl.classList.add('given');
        else if (val !== 0) cellEl.classList.add('user-val');

        if (selectedCell) {
          const isSelected = selectedCell.r === r && selectedCell.c === c;
          const sameRow = selectedCell.r === r;
          const sameCol = selectedCell.c === c;
          const sameBox =
            Math.floor(selectedCell.r / 3) === Math.floor(r / 3) &&
            Math.floor(selectedCell.c / 3) === Math.floor(c / 3);

          if (isSelected) {
            cellEl.classList.add('selected');
          } else if (sameRow || sameCol || sameBox) {
            cellEl.classList.add('related');
          }

          if (selVal !== null && val === selVal) {
            cellEl.classList.add('same-num');
          }
        }

        if (val !== 0 && hasConflict(r, c, val)) {
          cellEl.classList.add('conflict');
        }

        if (val !== 0) {
          cellEl.textContent = val;
          cellEl.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1}, ${val}`);
        } else if (notes[r][c].size > 0) {
          cellEl.innerHTML = '';
          const notesWrap = document.createElement('div');
          notesWrap.className = 'notes-grid';
          for (let n = 1; n <= 9; n++) {
            const span = document.createElement('span');
            span.className = 'note-num';
            span.textContent = notes[r][c].has(n) ? n : '';
            notesWrap.appendChild(span);
          }
          cellEl.appendChild(notesWrap);
          cellEl.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1}, notes`);
        } else {
          cellEl.textContent = '';
          cellEl.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1}, empty`);
        }
      }
    }
  }

  function updateNumpadCounts() {
    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) counts[board[r][c]]++;
      }
    }
    document.querySelectorAll('.num-btn').forEach((btn) => {
      const n = Number(btn.dataset.num);
      btn.classList.toggle('completed', counts[n] >= 9);
    });
  }

  function updateLevelButtons() {
    document.querySelectorAll('.lvl-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === currentLevel);
    });
  }

  function isUnitComplete(cells) {
    const seen = new Set();
    for (const { r, c } of cells) {
      const val = board[r][c];
      if (!val || val < 1 || val > 9 || seen.has(val)) return false;
      if (hasConflict(r, c, val)) return false;
      seen.add(val);
    }
    return seen.size === 9;
  }

  function getRowCells(r) {
    return Array.from({ length: 9 }, (_, c) => ({ r, c }));
  }

  function getColCells(c) {
    return Array.from({ length: 9 }, (_, r) => ({ r, c }));
  }

  function getBoxCells(r, c) {
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    const list = [];
    for (let rr = br; rr < br + 3; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        list.push({ r: rr, c: cc });
      }
    }
    return list;
  }

  function isNumberCompletelyPlaced(num) {
    if (!num || num < 1 || num > 9) return false;
    let total = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === num) {
          if (hasConflict(r, c, num)) return false;
          total++;
        }
      }
    }
    return total === 9;
  }

  function triggerCellAnimation(r, c, className, delayMs = 0) {
    const cellEl = gridEl.children[r * 9 + c];
    if (!cellEl) return;
    setTimeout(() => {
      cellEl.classList.remove(className);
      void cellEl.offsetWidth;
      cellEl.classList.add(className);
      setTimeout(() => {
        cellEl.classList.remove(className);
      }, 760);
    }, delayMs);
  }

  function celebrateCompletions(r, c, num, prevSnapshot) {
    if (isSolved) return;
    const nick = getRandomNickname();
    const completedLabels = [];

    const wasRowDone = isUnitCompleteOnGrid(prevSnapshot, getRowCells(r));
    if (!wasRowDone && isUnitComplete(getRowCells(r))) {
      completedLabels.push(`Row ${r + 1}`);
      getRowCells(r).forEach((pos, idx) => {
        triggerCellAnimation(pos.r, pos.c, 'anim-unit', idx * 35);
      });
    }

    const wasColDone = isUnitCompleteOnGrid(prevSnapshot, getColCells(c));
    if (!wasColDone && isUnitComplete(getColCells(c))) {
      completedLabels.push(`Column ${c + 1}`);
      getColCells(c).forEach((pos, idx) => {
        triggerCellAnimation(pos.r, pos.c, 'anim-unit', idx * 35);
      });
    }

    const wasBoxDone = isUnitCompleteOnGrid(prevSnapshot, getBoxCells(r, c));
    if (!wasBoxDone && isUnitComplete(getBoxCells(r, c))) {
      completedLabels.push('3×3 Box');
      getBoxCells(r, c).forEach((pos, idx) => {
        triggerCellAnimation(pos.r, pos.c, 'anim-unit', idx * 30);
      });
    }

    if (num && !isNumberCompletelyPlacedOnGrid(prevSnapshot, num) && isNumberCompletelyPlaced(num)) {
      completedLabels.push(`all nine ${num}s`);
      let order = 0;
      for (let rr = 0; rr < 9; rr++) {
        for (let cc = 0; cc < 9; cc++) {
          if (board[rr][cc] === num) {
            triggerCellAnimation(rr, cc, 'anim-all-num', order * 35);
            order++;
          }
        }
      }
      const numBtn = document.querySelector(`.num-btn[data-num="${num}"]`);
      if (numBtn) {
        numBtn.classList.remove('anim-complete');
        void numBtn.offsetWidth;
        numBtn.classList.add('anim-complete');
        setTimeout(() => numBtn.classList.remove('anim-complete'), 800);
      }
    }

    if (completedLabels.length > 0) {
      statusEl.textContent = `Nice work, ${nick}! Completed ${completedLabels.join(' & ')}!`;
    }
  }

  function isUnitCompleteOnGrid(grid, cells) {
    const seen = new Set();
    for (const { r, c } of cells) {
      const val = grid[r][c];
      if (!val || val < 1 || val > 9 || seen.has(val)) return false;
      seen.add(val);
    }
    return seen.size === 9;
  }

  function isNumberCompletelyPlacedOnGrid(grid, num) {
    let count = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === num) count++;
      }
    }
    return count === 9;
  }

  function selectCell(r, c) {
    selectedCell = { r, c };
    renderBoard();
  }

  function pushHistory() {
    history.push({
      board: board.map((row) => row.slice()),
      notes: notes.map((row) => row.map((set) => new Set(set)))
    });
    if (history.length > 50) history.shift();
  }

  function clearPeerNotes(r, c, num) {
    for (let i = 0; i < 9; i++) {
      notes[r][i].delete(num);
      notes[i][c].delete(num);
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = br; rr < br + 3; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        notes[rr][cc].delete(num);
      }
    }
  }

  function enterNumber(num) {
    if (isSolved || !selectedCell) return;
    const { r, c } = selectedCell;
    if (puzzle[r][c] !== 0) {
      statusEl.textContent = 'That number is part of the starting puzzle.';
      return;
    }

    const prevBoard = board.map((row) => row.slice());
    pushHistory();

    let placedVal = 0;
    if (notesMode) {
      if (board[r][c] !== 0) board[r][c] = 0;
      if (notes[r][c].has(num)) {
        notes[r][c].delete(num);
      } else {
        notes[r][c].add(num);
      }
      statusEl.textContent = `Pencil note ${num} updated.`;
    } else {
      board[r][c] = board[r][c] === num ? 0 : num;
      placedVal = board[r][c];
      notes[r][c].clear();
      if (board[r][c] !== 0) {
        clearPeerNotes(r, c, num);
        if (hasConflict(r, c, num)) {
          statusEl.textContent = `Heads up—there is already a ${num} in that row, column, or box.`;
        } else {
          statusEl.textContent = '';
        }
      }
    }

    renderBoard();
    updateNumpadCounts();
    saveProgress();
    if (!notesMode && placedVal !== 0) {
      celebrateCompletions(r, c, placedVal, prevBoard);
    }
    checkWinCondition();
  }

  function eraseCell() {
    if (isSolved || !selectedCell) return;
    const { r, c } = selectedCell;
    if (puzzle[r][c] !== 0) {
      statusEl.textContent = 'Starting numbers cannot be erased.';
      return;
    }
    if (board[r][c] === 0 && notes[r][c].size === 0) return;

    pushHistory();
    board[r][c] = 0;
    notes[r][c].clear();
    statusEl.textContent = 'Square cleared.';
    renderBoard();
    updateNumpadCounts();
    saveProgress();
  }

  function undoMove() {
    if (isSolved || history.length === 0) {
      statusEl.textContent = 'Nothing to undo.';
      return;
    }
    const prev = history.pop();
    board = prev.board;
    notes = prev.notes;
    statusEl.textContent = 'Last move undone.';
    renderBoard();
    updateNumpadCounts();
    saveProgress();
  }

  function giveHint() {
    if (isSolved) return;

    let target = null;
    if (
      selectedCell &&
      board[selectedCell.r][selectedCell.c] !== solution[selectedCell.r][selectedCell.c]
    ) {
      target = selectedCell;
    } else {
      const candidates = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] !== solution[r][c]) {
            candidates.push({ r, c });
          }
        }
      }
      if (candidates.length > 0) {
        target = candidates[Math.floor(Math.random() * candidates.length)];
      }
    }

    if (!target) return;
    const prevBoard = board.map((row) => row.slice());
    pushHistory();
    const correctVal = solution[target.r][target.c];
    board[target.r][target.c] = correctVal;
    notes[target.r][target.c].clear();
    clearPeerNotes(target.r, target.c, correctVal);
    selectedCell = target;

    statusEl.textContent = `Placed ${correctVal} for you, ${getRandomNickname()}!`;
    renderBoard();
    updateNumpadCounts();
    saveProgress();
    celebrateCompletions(target.r, target.c, correctVal, prevBoard);
    checkWinCondition();
  }

  function checkMyWork() {
    if (isSolved) return;
    let mistakes = 0;
    let emptyCount = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          emptyCount++;
        } else if (board[r][c] !== solution[r][c]) {
          mistakes++;
        }
      }
    }

    if (mistakes === 0 && emptyCount > 0) {
      statusEl.textContent = `Looking great, ${getRandomNickname()}! Every number so far is 100% right.`;
    } else if (mistakes > 0) {
      statusEl.textContent = `You're close! ${mistakes} ${mistakes === 1 ? 'square needs' : 'squares need'} another look.`;
    }
  }

  function checkWinCondition() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== solution[r][c]) return;
      }
    }

    isSolved = true;
    clearInterval(timerInterval);
    localStorage.removeItem('sudoku-dad-save');
    setTimeout(() => triggerCelebration(), 450);
  }

  function triggerCelebration() {
    const nickname = getRandomNickname();

    // Pick a random pose (1..25) different from the previous celebration
    const poseIdx = pickDifferentIndex(POSE_COUNT, lastPoseNumber - 1) + 1;
    lastPoseNumber = poseIdx;
    const poseFile = `assets/pose-${String(poseIdx).padStart(2, '0')}.png`;

    // Pick a random celebratory animation style
    lastAnimIndex = pickDifferentIndex(POSE_ANIMATIONS.length, lastAnimIndex);
    const animClass = POSE_ANIMATIONS[lastAnimIndex];

    const headlineFn =
      SHORT_HEADLINES[Math.floor(Math.random() * SHORT_HEADLINES.length)];
    const subtext =
      SUBTEXT_MESSAGES[Math.floor(Math.random() * SUBTEXT_MESSAGES.length)];

    caricatureFrame.classList.remove(...POSE_ANIMATIONS);
    void caricatureFrame.offsetWidth;
    caricatureFrame.classList.add(animClass);

    caricatureImg.src = poseFile;
    caricatureImg.alt = `Dave celebrating puzzle victory (pose ${poseIdx})`;
    winHeadlineEl.textContent = headlineFn(nickname);
    winSubtextEl.textContent = subtext;
    winStatsEl.textContent = showTimer
      ? `Completed ${currentLevel.toUpperCase()} level in ${formatTime(timerSeconds)}`
      : `Completed ${currentLevel.toUpperCase()} level`;

    spawnConfetti();
    winModal.classList.remove('hidden');
  }

  function spawnConfetti() {
    confettiContainer.innerHTML = '';
    const colors = ['#1E40AF', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6'];
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      confettiContainer.appendChild(piece);
    }
  }

  document.querySelectorAll('.lvl-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      startNewGame(btn.dataset.level);
    });
  });

  document.querySelectorAll('.num-btn').forEach((btn) => {
    btn.addEventListener('click', () => enterNumber(Number(btn.dataset.num)));
  });

  document.getElementById('undo-btn').addEventListener('click', undoMove);
  document.getElementById('erase-btn').addEventListener('click', eraseCell);
  document.getElementById('hint-btn').addEventListener('click', giveHint);
  document.getElementById('check-btn').addEventListener('click', checkMyWork);
  document.getElementById('new-game-btn').addEventListener('click', () => startNewGame(currentLevel));
  document.getElementById('play-again-btn').addEventListener('click', () => startNewGame(currentLevel));

  notesBtn.addEventListener('click', () => {
    notesMode = !notesMode;
    notesBtn.classList.toggle('active-toggle', notesMode);
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    notesBtn.querySelector('span:last-child').textContent = notesMode ? 'Notes: ON' : 'Notes: OFF';
  });

  document.addEventListener('keydown', (e) => {
    if (!winModal.classList.contains('hidden')) return;
    if (e.key >= '1' && e.key <= '9') {
      enterNumber(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      eraseCell();
    } else if (e.key === 'n' || e.key === 'N') {
      notesBtn.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undoMove();
    } else if (selectedCell && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      let { r, c } = selectedCell;
      if (e.key === 'ArrowUp') r = (r + 8) % 9;
      if (e.key === 'ArrowDown') r = (r + 1) % 9;
      if (e.key === 'ArrowLeft') c = (c + 8) % 9;
      if (e.key === 'ArrowRight') c = (c + 1) % 9;
      selectCell(r, c);
    }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  function scheduleViewportSync() {
    syncViewportUnit();
    requestAnimationFrame(syncViewportUnit);
    setTimeout(syncViewportUnit, 120);
    setTimeout(syncViewportUnit, 350);
  }

  scheduleViewportSync();
  window.addEventListener('load', scheduleViewportSync);
  window.addEventListener('pageshow', scheduleViewportSync);
  window.addEventListener('resize', scheduleViewportSync);
  window.addEventListener('orientationchange', scheduleViewportSync);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) scheduleViewportSync();
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleViewportSync);
  }

  buildGridDOM();
  if (!loadProgress()) {
    startNewGame('easy');
  }
})();
