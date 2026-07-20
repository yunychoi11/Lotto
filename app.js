/**
 * Neon Lotto Simulator - Application Logic & Interactive controller
 */

// 1. Application State
const state = {
  balance: 10000,
  selectedNumbers: new Set(),
  manualSelections: new Set(), // Track which numbers were manually clicked by user
  slots: [],
  isDrawing: false,
  nextSlotId: 1,
  
  // Statistics
  stats: {
    totalSpent: 0,
    totalWon: 0,
    ranks: {
      1: 0, // 1등
      2: 0, // 2등
      3: 0, // 3등
      4: 0, // 4등
      5: 0, // 5등
      fail: 0 // 낙첨
    }
  }
};

// Prize Constants
const PRIZES = {
  1: 2000000000, // 20억
  2: 60000000,   // 6천만
  3: 1500000,    // 150만
  4: 50000,      // 5만
  5: 5000,       // 5천
  fail: 0
};

// 2. DOM Elements
const elements = {
  balanceDisplay: document.getElementById('balance-display'),
  btnCharge: document.getElementById('btn-charge'),
  selectedCountDisplay: document.getElementById('selected-count-display'),
  btnAutoSelect: document.getElementById('btn-auto-select'),
  btnClearSelection: document.getElementById('btn-clear-selection'),
  numberGridBoard: document.getElementById('number-grid-board'),
  btnAddSlot: document.getElementById('btn-add-slot'),
  slotCountDisplay: document.getElementById('slot-count-display'),
  btnClearSlots: document.getElementById('btn-clear-slots'),
  slotsListWrapper: document.getElementById('slots-list-wrapper'),
  emptySlotsMessage: document.getElementById('empty-slots-message'),
  btnQuickAuto5: document.getElementById('btn-quick-auto-5'),
  btnPlayDraw: document.getElementById('btn-play-draw'),
  
  // Machine
  machineBallsContainer: document.getElementById('machine-balls-container'),
  machineStatusLabel: document.getElementById('machine-status-label'),
  ballSlots: [
    document.getElementById('slot-0'),
    document.getElementById('slot-1'),
    document.getElementById('slot-2'),
    document.getElementById('slot-3'),
    document.getElementById('slot-4'),
    document.getElementById('slot-5')
  ],
  bonusSlot: document.getElementById('slot-bonus'),
  
  // Stats
  statTotalSpent: document.getElementById('stat-total-spent'),
  statTotalWon: document.getElementById('stat-total-won'),
  statRoi: document.getElementById('stat-roi'),
  countRanks: {
    1: document.getElementById('count-rank-1'),
    2: document.getElementById('count-rank-2'),
    3: document.getElementById('count-rank-3'),
    4: document.getElementById('count-rank-4'),
    5: document.getElementById('count-rank-5'),
    fail: document.getElementById('count-rank-fail')
  },
  btnResetStats: document.getElementById('btn-reset-stats'),
  
  // Modal
  winModal: document.getElementById('win-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalDesc: document.getElementById('modal-desc'),
  modalPrize: document.getElementById('modal-prize'),
  btnModalClose: document.getElementById('btn-modal-close')
};

// 3. Initialize App
document.addEventListener('DOMContentLoaded', () => {
  renderNumberBoard();
  updateUI();
  setupEventListeners();
});

// 4. Render 1-45 Number Board
function renderNumberBoard() {
  elements.numberGridBoard.innerHTML = '';
  for (let i = 1; i <= 45; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'num-btn';
    btn.textContent = i;
    btn.dataset.num = i;
    
    btn.addEventListener('click', () => handleNumberClick(i));
    elements.numberGridBoard.appendChild(btn);
  }
}

// 5. Handle Number Clicks (Board Selection)
function handleNumberClick(num) {
  if (state.isDrawing) return;

  const btn = elements.numberGridBoard.querySelector(`[data-num="${num}"]`);
  
  if (state.selectedNumbers.has(num)) {
    // Deselect
    state.selectedNumbers.delete(num);
    state.manualSelections.delete(num);
    btn.classList.remove('selected');
  } else {
    // Select
    if (state.selectedNumbers.size >= 6) {
      // Alert or micro-shake feedback could be added here
      return;
    }
    state.selectedNumbers.add(num);
    state.manualSelections.add(num);
    btn.classList.add('selected');
  }
  
  updateSelectionState();
}

// 6. Update Selection State & Buttons
function updateSelectionState() {
  elements.selectedCountDisplay.textContent = state.selectedNumbers.size;
  
  // Enable slot addition only when 6 numbers are selected
  if (state.selectedNumbers.size === 6) {
    elements.btnAddSlot.disabled = false;
  } else {
    elements.btnAddSlot.disabled = true;
  }
}

// 7. Auto/Semi-Auto Selection Logic
function autoSelectNumbers() {
  if (state.isDrawing) return;

  const currentSize = state.selectedNumbers.size;
  if (currentSize === 6) {
    // If already 6, clear and generate fully automatic
    state.selectedNumbers.clear();
    state.manualSelections.clear();
    elements.numberGridBoard.querySelectorAll('.num-btn').forEach(btn => btn.classList.remove('selected'));
  }

  // Generate unique random numbers until we have 6
  while (state.selectedNumbers.size < 6) {
    const randomNum = Math.floor(Math.random() * 45) + 1;
    state.selectedNumbers.add(randomNum);
  }

  // Visual feedback: select on board
  elements.numberGridBoard.querySelectorAll('.num-btn').forEach(btn => {
    const num = parseInt(btn.dataset.num);
    if (state.selectedNumbers.has(num)) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });

  updateSelectionState();
}

// Clear currently selected numbers on the board
function clearBoardSelection() {
  if (state.isDrawing) return;
  state.selectedNumbers.clear();
  state.manualSelections.clear();
  elements.numberGridBoard.querySelectorAll('.num-btn').forEach(btn => {
    btn.classList.remove('selected');
  });
  updateSelectionState();
}

// Get ball color class based on ball number range
function getBallColorClass(num) {
  if (num >= 1 && num <= 10) return 'ball-color-yellow';
  if (num >= 11 && num <= 20) return 'ball-color-blue';
  if (num >= 21 && num <= 30) return 'ball-color-red';
  if (num >= 31 && num <= 40) return 'ball-color-grey';
  return 'ball-color-green';
}

// 8. Slot Management
function addCurrentGameToSlot() {
  if (state.selectedNumbers.size !== 6 || state.slots.length >= 5) return;

  const sortedNumbers = Array.from(state.selectedNumbers).sort((a, b) => a - b);
  
  // Determine game type: Manual vs Auto vs Semi-Auto
  let type = 'manual';
  const manualCount = state.manualSelections.size;
  if (manualCount === 0) {
    type = 'auto';
  } else if (manualCount < 6) {
    type = 'semi-auto';
  }

  state.slots.push({
    id: state.nextSlotId++,
    numbers: sortedNumbers,
    type: type
  });

  // Reset Board Selection
  clearBoardSelection();
  renderSlots();
  updateUI();
}

// Quick 5 Automatic Games Generation
function addQuickAuto5() {
  if (state.isDrawing) return;

  const remainingSlots = 5 - state.slots.length;
  if (remainingSlots <= 0) return;

  for (let i = 0; i < remainingSlots; i++) {
    const numbers = new Set();
    while (numbers.size < 6) {
      numbers.add(Math.floor(Math.random() * 45) + 1);
    }
    const sortedNumbers = Array.from(numbers).sort((a, b) => a - b);
    
    state.slots.push({
      id: state.nextSlotId++,
      numbers: sortedNumbers,
      type: 'auto'
    });
  }

  renderSlots();
  updateUI();
}

// Render dynamic slots lists
function renderSlots() {
  // Clear list except the empty message
  const slotItems = elements.slotsListWrapper.querySelectorAll('.slot-item');
  slotItems.forEach(item => item.remove());

  if (state.slots.length === 0) {
    elements.emptySlotsMessage.style.display = 'flex';
    return;
  }

  elements.emptySlotsMessage.style.display = 'none';

  state.slots.forEach((slot, idx) => {
    const slotEl = document.createElement('div');
    slotEl.className = 'slot-item';
    
    // Index indicator
    const idxEl = document.createElement('span');
    idxEl.className = 'slot-index';
    idxEl.textContent = String.fromCharCode(65 + idx); // A, B, C, D, E

    // Balls list
    const ballsContainer = document.createElement('div');
    ballsContainer.className = 'slot-balls';
    
    slot.numbers.forEach(num => {
      const ball = document.createElement('div');
      ball.className = `slot-ball ${getBallColorClass(num)}`;
      ball.textContent = num;
      ballsContainer.appendChild(ball);
    });

    // Badge
    const badge = document.createElement('span');
    let typeText = '수동';
    if (slot.type === 'auto') typeText = '자동';
    if (slot.type === 'semi-auto') typeText = '반자동';
    badge.className = `slot-type-badge ${slot.type}`;
    badge.textContent = typeText;

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-remove-slot';
    deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
    deleteBtn.ariaLabel = `${String.fromCharCode(65 + idx)} 게임 삭제`;
    
    if (state.isDrawing) deleteBtn.disabled = true;
    
    deleteBtn.addEventListener('click', () => removeSlot(slot.id));

    // Append to wrapper
    slotEl.appendChild(idxEl);
    slotEl.appendChild(ballsContainer);
    slotEl.appendChild(badge);
    slotEl.appendChild(deleteBtn);

    elements.slotsListWrapper.appendChild(slotEl);
  });
}

function removeSlot(id) {
  if (state.isDrawing) return;
  state.slots = state.slots.filter(slot => slot.id !== id);
  renderSlots();
  updateUI();
}

function clearAllSlots() {
  if (state.isDrawing) return;
  state.slots = [];
  renderSlots();
  updateUI();
}

// 9. Update Global UI State
function updateUI() {
  // Balance Display formatted as Currency
  elements.balanceDisplay.textContent = `₩ ${state.balance.toLocaleString()}`;
  elements.slotCountDisplay.textContent = state.slots.length;
  
  // Play draw activation
  if (state.slots.length > 0 && !state.isDrawing) {
    elements.btnPlayDraw.disabled = false;
  } else {
    elements.btnPlayDraw.disabled = true;
  }

  // Clear Slots activation
  if (state.slots.length > 0 && !state.isDrawing) {
    elements.btnClearSlots.disabled = false;
  } else {
    elements.btnClearSlots.disabled = true;
  }

  // Quick 5 auto purchase button activation
  if (state.slots.length < 5 && !state.isDrawing) {
    elements.btnQuickAuto5.disabled = false;
  } else {
    elements.btnQuickAuto5.disabled = true;
  }

  // Stat displays
  elements.statTotalSpent.textContent = `₩ ${state.stats.totalSpent.toLocaleString()}`;
  elements.statTotalWon.textContent = `₩ ${state.stats.totalWon.toLocaleString()}`;
  
  // Calculate ROI
  let roi = 0;
  if (state.stats.totalSpent > 0) {
    roi = Math.round((state.stats.totalWon / state.stats.totalSpent) * 100);
  }
  elements.statRoi.textContent = `${roi}%`;
  
  // Add styling to ROI depending on loss/gain
  elements.statRoi.className = 'stat-val';
  if (roi > 100) {
    elements.statRoi.classList.add('positive');
  } else if (roi > 0 && roi < 100) {
    elements.statRoi.classList.add('negative');
  }

  // Rank statistics counts
  for (let rank in state.stats.ranks) {
    elements.countRanks[rank].textContent = `${state.stats.ranks[rank]}회`;
  }
}

// 10. Lotto Drawing Simulator (Core Animation & Verification)
async function startDrawing() {
  if (state.isDrawing || state.slots.length === 0) return;

  const cost = state.slots.length * 1000;
  if (state.balance < cost) {
    alert('가상 머니가 부족합니다. 우측 상단의 충전 버튼을 통해 충전 후 이용해 주세요.');
    return;
  }

  // Deduct Balance
  state.isDrawing = true;
  state.balance -= cost;
  state.stats.totalSpent += cost;
  updateUI();
  disableAllUIControls(true);

  // Clear previous draw slots visual states
  clearDrawSlotsVisual();

  // Create bouncing background spheres in lottery machine
  startMachineMixingEffect(true);
  elements.machineStatusLabel.textContent = '당첨 공 추첨 중...';

  // Generate Winning Numbers (6 + 1 bonus)
  const winningSet = new Set();
  while (winningSet.size < 7) {
    winningSet.add(Math.floor(Math.random() * 45) + 1);
  }
  
  const winningNumbersArray = Array.from(winningSet);
  const mainNumbers = winningNumbersArray.slice(0, 6).sort((a, b) => a - b);
  const bonusNumber = winningNumbersArray[6];

  // Draw Sequence (1.2s intervals for dramatic suspense)
  for (let i = 0; i < 6; i++) {
    await delay(1200);
    renderDrawnBall(elements.ballSlots[i], mainNumbers[i]);
  }

  // Bonus draw suspense
  await delay(1500);
  elements.machineStatusLabel.textContent = '보너스 번호 추첨 중!';
  await delay(1000);
  renderDrawnBall(elements.bonusSlot, bonusNumber);

  // End animation
  await delay(800);
  startMachineMixingEffect(false);
  elements.machineStatusLabel.textContent = '추첨 완료';

  // Match and calculate prizes
  const drawResults = matchLottoTickets(mainNumbers, bonusNumber);
  
  // Distribute rewards and record stats
  processDrawResults(drawResults);

  // Re-enable controls
  state.isDrawing = false;
  
  // Automatically clear slots for next run, but update UI first
  state.slots = [];
  renderSlots();
  updateUI();
  disableAllUIControls(false);
}

// Create animated spheres dynamically inside machine glass
function startMachineMixingEffect(isActive) {
  elements.machineBallsContainer.innerHTML = '';
  if (!isActive) return;

  // Add 15 colorful animated balls that bounce around
  for (let i = 0; i < 15; i++) {
    const ball = document.createElement('div');
    const randomNum = Math.floor(Math.random() * 45) + 1;
    ball.className = `bouncing-ball ${getBallColorClass(randomNum)}`;
    // Assign random initial position
    ball.style.left = `${Math.random() * 80 + 5}%`;
    ball.style.top = `${Math.random() * 60 + 10}%`;
    // Fast animation offset
    ball.style.animationDelay = `${Math.random() * -2}s`;
    elements.machineBallsContainer.appendChild(ball);
  }
}

// Draw a ball in the result board slot
function renderDrawnBall(slotElement, number) {
  slotElement.textContent = number;
  slotElement.className = `ball-slot filled ${getBallColorClass(number)}`;
}

// Clear draw result board
function clearDrawSlotsVisual() {
  elements.ballSlots.forEach(slot => {
    slot.textContent = '';
    slot.className = 'ball-slot';
  });
  elements.bonusSlot.textContent = '';
  elements.bonusSlot.className = 'ball-slot bonus';
}

// Disable/enable controls during drawing
function disableAllUIControls(disable) {
  elements.btnCharge.disabled = disable;
  elements.btnAutoSelect.disabled = disable;
  elements.btnClearSelection.disabled = disable;
  elements.btnAddSlot.disabled = disable;
  elements.btnClearSlots.disabled = disable;
  elements.btnQuickAuto5.disabled = disable;
  elements.btnPlayDraw.disabled = disable;
  elements.btnResetStats.disabled = disable;

  elements.numberGridBoard.querySelectorAll('.num-btn').forEach(btn => {
    btn.disabled = disable;
  });
}

// Matching engine
function matchLottoTickets(winNumbers, winBonus) {
  const winSet = new Set(winNumbers);
  const results = [];

  state.slots.forEach(slot => {
    let matchCount = 0;
    slot.numbers.forEach(num => {
      if (winSet.has(num)) {
        matchCount++;
      }
    });

    const isBonusMatched = slot.numbers.includes(winBonus);
    
    // Grade matching
    let rank = 'fail';
    if (matchCount === 6) rank = 1;
    else if (matchCount === 5 && isBonusMatched) rank = 2;
    else if (matchCount === 5) rank = 3;
    else if (matchCount === 4) rank = 4;
    else if (matchCount === 3) rank = 5;

    results.push({
      slotId: slot.id,
      numbers: slot.numbers,
      matchCount: matchCount,
      bonusMatched: isBonusMatched,
      rank: rank,
      prize: PRIZES[rank]
    });
  });

  return results;
}

// Distribute payouts, increase rank counters, alert big wins
function processDrawResults(results) {
  let batchPrize = 0;
  let topRankAchieved = 'fail';

  results.forEach(res => {
    state.stats.ranks[res.rank]++;
    batchPrize += res.prize;

    // Track best rank in this batch for the overlay modal
    if (res.rank !== 'fail') {
      if (topRankAchieved === 'fail' || Number(res.rank) < Number(topRankAchieved)) {
        topRankAchieved = res.rank;
      }
    }
  });

  state.balance += batchPrize;
  state.stats.totalWon += batchPrize;

  // If a major prize (1등, 2등) is won, show special alert overlay
  if (topRankAchieved === 1 || topRankAchieved === 2) {
    showWinModal(topRankAchieved);
  }
}

// Show Big Win Alert Modal
function showWinModal(rank) {
  elements.modalTitle.textContent = '🎉 초대박 당첨! 🎉';
  elements.modalDesc.textContent = `축하합니다! 시뮬레이션 중 ${rank}등에 당첨되는 기적이 일어났습니다!`;
  elements.modalPrize.textContent = `₩ ${PRIZES[rank].toLocaleString()}`;
  elements.winModal.classList.add('open');
}

// 11. Event Setup
function setupEventListeners() {
  // Charge Balance
  elements.btnCharge.addEventListener('click', () => {
    if (state.isDrawing) return;
    state.balance += 10000;
    updateUI();
  });

  // Clear selections
  elements.btnClearSelection.addEventListener('click', clearBoardSelection);

  // Auto Selection
  elements.btnAutoSelect.addEventListener('click', autoSelectNumbers);

  // Add selected board numbers to slots
  elements.btnAddSlot.addEventListener('click', addCurrentGameToSlot);

  // Clear all slots
  elements.btnClearSlots.addEventListener('click', clearAllSlots);

  // Quick 5 Auto
  elements.btnQuickAuto5.addEventListener('click', addQuickAuto5);

  // Launch Lotto Draw simulation
  elements.btnPlayDraw.addEventListener('click', startDrawing);

  // Reset Stats
  elements.btnResetStats.addEventListener('click', () => {
    if (state.isDrawing) return;
    
    if (confirm('모든 투자 금액 및 당첨 통계 기록을 초기화하시겠습니까? (보유 금액은 초기화되지 않습니다)')) {
      state.stats.totalSpent = 0;
      state.stats.totalWon = 0;
      for (let rank in state.stats.ranks) {
        state.stats.ranks[rank] = 0;
      }
      updateUI();
    }
  });

  // Modal Close
  elements.btnModalClose.addEventListener('click', () => {
    elements.winModal.classList.remove('open');
  });
}

// Helpers
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
