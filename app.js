class ReflexGame {
    constructor() {
        this.gameState = 'waiting'; // waiting, playing, completed
        this.settings = {
            numberCount: 10,
            randomFontSize: true // デフォルトでフォントサイズランダムを有効
        };
        this.gameData = {
            numbers: [],
            currentNumber: 1,
            startTime: null,
            endTime: null,
            completedNumbers: 0,
            clickedNumbers: new Set() // Track which numbers have been clicked
        };
        
        this.initializeElements();
        this.bindEvents();
        this.updateDisplay();
    }

    initializeElements() {
        // Main elements
        this.startBtn = document.getElementById('startBtn'); // 下部のスタートボタン
        this.startBtnCenter = document.getElementById('startBtnCenter'); // 旧: 中央のスタートボタン（残っていれば）
        // 新モードボタン
        this.startEasyBtn = document.getElementById('startEasyBtn');
        this.startMediumBtn = document.getElementById('startMediumBtn');
        this.startHardBtn = document.getElementById('startHardBtn');
        this.gameArea = document.getElementById('gameArea');
        this.welcomeScreen = document.getElementById('welcomeScreen');
        this.gameCompleted = document.getElementById('gameCompleted');
        this.timerEl = document.getElementById('timer');
        this.progressFillEl = document.getElementById('progressFill');
        this.progressTextEl = document.getElementById('progressText');
        this.finalTimeEl = document.getElementById('finalTime');
        this.evaluationTextEl = document.getElementById('evaluationText');
        this.playAgainBtn = document.getElementById('playAgainBtn');

        // Settings elements (削除済みだが互換のためnullに)
        this.settingsBtn = null;
        this.modalBackdrop = null;
        this.closeSettings = null;
        this.saveSettings = null;
        this.numberCountInput = null;
        this.numberCountValue = null;
        this.randomFontSizeInput = { checked: this.settings.randomFontSize };

        // Initialize settings display
        // 設定UI撤去に伴いスキップ

        // Ensure proper initial state
        if (this.modalBackdrop) this.modalBackdrop.classList.add('hidden');
        if (this.gameCompleted) this.gameCompleted.classList.add('hidden');
        if (this.startBtn) this.startBtn.classList.add('hidden');
        if (this.welcomeScreen) this.welcomeScreen.classList.remove('hidden');
    }

    bindEvents() {
        // Game events - 両方のスタートボタンに対応
        if (this.startBtn) {
            this.startBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.startGame();
            });
        }

        // 新モードボタン: 初級/中級/上級
        if (this.startEasyBtn) {
            this.startEasyBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.settings.numberCount = 5;
                this.startGame();
            });
        }
        if (this.startMediumBtn) {
            this.startMediumBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.settings.numberCount = 10;
                this.startGame();
            });
        }
        if (this.startHardBtn) {
            this.startHardBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.settings.numberCount = 20;
                this.startGame();
            });
        }

        if (this.playAgainBtn) {
            this.playAgainBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.resetGame();
            });
        }

        // 設定関連は削除済み

        // ESC key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.modalBackdrop && !this.modalBackdrop.classList.contains('hidden')) {
                    this.closeSettingsModal();
                }
            }
        });

        // Timer update
        this.timerInterval = null;

        // Responsive: re-generate layout on resize/orientation change (debounced)
        this.resizeTimeout = null;
        window.addEventListener('resize', () => this.handleResize());
        window.addEventListener('orientationchange', () => this.handleResize());
    }

    handleResize() {
        if (this.resizeTimeout) clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
            // 完了画面以外ではレイアウトを再計算
            if (this.gameState !== 'completed') {
                this.generateNumbers();
                this.updateDisplay();
            }
        }, 150);
    }

    // 設定UI削除に伴い関連メソッドは空実装
    openSettings() {}
    closeSettingsModal() {}
    saveGameSettings() {}

    startGame() {
        if (this.gameState !== 'waiting') return;
        
        console.log('Starting game...'); // Debug log
        
        this.gameState = 'playing';
        this.gameData.currentNumber = 1;
        this.gameData.completedNumbers = 0;
        this.gameData.startTime = Date.now();
        this.gameData.clickedNumbers.clear();
        
        // Hide welcome screen and completion screen
        if (this.welcomeScreen) this.welcomeScreen.classList.add('hidden');
        if (this.gameCompleted) this.gameCompleted.classList.add('hidden');
        if (this.startBtn) this.startBtn.classList.add('hidden');
        
        this.generateNumbers();
        this.startTimer();
        this.updateDisplay();
    }

    generateNumbers() {
        console.log('Generating numbers...'); // Debug log
        
        // Clear existing numbers
        const existingNumbers = this.gameArea.querySelectorAll('.number-button');
        existingNumbers.forEach(btn => btn.remove());
        
        this.gameData.numbers = [];
 
        // Responsive sizing based on game area
        const gameAreaRect = this.gameArea.getBoundingClientRect();
        const areaWidth = gameAreaRect.width;
        const areaHeight = gameAreaRect.height;
 
        // 動的ボタンサイズとマージン
        // ボタンは短辺基準で分割。過度に小さく/大きくならないようclamp
        const shortestSide = Math.min(areaWidth, areaHeight);
        let buttonSize = Math.floor(shortestSide / Math.max(6, Math.ceil(Math.sqrt(this.settings.numberCount))));
        buttonSize = Math.max(40, Math.min(80, buttonSize));
        const margin = Math.max(10, Math.floor(buttonSize * 0.25));
        const maxAttempts = 100;

        // フォントサイズ用サイズティア（5段階）をバランスよく分配してシャッフル
        const tierCount = 5;
        const basePerTier = Math.floor(this.settings.numberCount / tierCount);
        const remainder = this.settings.numberCount % tierCount;
        const sizeTierList = [];
        for (let t = 0; t < tierCount; t++) {
            const quota = basePerTier + (t < remainder ? 1 : 0);
            for (let k = 0; k < quota; k++) sizeTierList.push(t);
        }
        // Fisher-Yates shuffle
        for (let i = sizeTierList.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [sizeTierList[i], sizeTierList[j]] = [sizeTierList[j], sizeTierList[i]];
        }
 
        for (let i = 1; i <= this.settings.numberCount; i++) {
            let position = null;
            let attempts = 0;
 
            // Find a position that doesn't overlap with existing buttons
            while (!position && attempts < maxAttempts) {
                const maxX = areaWidth - buttonSize - margin;
                const maxY = areaHeight - buttonSize - margin;
                
                const x = margin + Math.random() * (maxX - margin);
                const y = margin + Math.random() * (maxY - margin);
                
                const newPos = { x, y };
                let overlaps = false;
 
                // Check for overlaps with existing numbers
                for (const existingNumber of this.gameData.numbers) {
                    const dx = newPos.x - existingNumber.x;
                    const dy = newPos.y - existingNumber.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < buttonSize + margin) {
                        overlaps = true;
                        break;
                    }
                }
 
                if (!overlaps) {
                    position = newPos;
                }
                attempts++;
            }
 
            // Fallback position if no good position found
            if (!position) {
                const cols = Math.max(1, Math.floor(areaWidth / (buttonSize + margin)));
                const row = Math.floor((i - 1) / cols);
                const col = (i - 1) % cols;
                
                position = {
                    x: col * (buttonSize + margin) + margin,
                    y: row * (buttonSize + margin) + margin
                };
            }
 
            const numberData = {
                number: i,
                x: position.x,
                y: position.y,
                size: buttonSize,
                sizeTier: sizeTierList[i - 1]
            };
 
            this.gameData.numbers.push(numberData);
            this.createNumberButton(numberData);
        }
         
        console.log(`Generated ${this.settings.numberCount} numbers`); // Debug log
    }

    createNumberButton(numberData) {
        const button = document.createElement('button');
        button.className = 'number-button bounce-in';
        button.setAttribute('data-number', numberData.number);
        button.style.position = 'absolute';
        button.style.left = `${numberData.x}px`;
        button.style.top = `${numberData.y}px`;
 
        // サイズをレスポンシブに適用
        if (numberData.size) {
            button.style.width = `${numberData.size}px`;
            button.style.height = `${numberData.size}px`;
        }
        
        // Set the number text directly
        button.textContent = numberData.number;
        
        // フォントサイズは5段階のティアでバランス良く分配（2桁はやや抑制）
        if (this.settings.randomFontSize) {
            const baseSize = numberData.size || 60;
            const isTwoDigits = numberData.number >= 10;
            const tiers = 5;
            const minScale = 0.18;
            const maxScale = isTwoDigits ? 0.72 : 0.95;
            const step = (maxScale - minScale) / (tiers - 1);
            const tierIndex = Math.max(0, Math.min(tiers - 1, numberData.sizeTier ?? Math.floor(Math.random() * tiers)));
            const scale = minScale + step * tierIndex;
            const fontSize = Math.floor(baseSize * scale);
            button.style.fontSize = `${fontSize}px`;
        } else {
            // Default font size for mobile/desktop
            button.style.fontSize = window.innerWidth <= 768 ? '16px' : '18px';
        }
 
        // 太字フォントを適用
        button.style.fontWeight = 'bold';
        button.style.fontFamily = 'sans-serif';
 
        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleNumberClick(numberData.number, button);
        });
        
        this.gameArea.appendChild(button);
        
        console.log(`Created button for number ${numberData.number}`); // Debug log
    }

    handleNumberClick(clickedNumber, buttonElement) {
        if (this.gameState !== 'playing') return;

        console.log(`Clicked number: ${clickedNumber}, expected: ${this.gameData.currentNumber}`); // Debug log

        // Check if this number was already clicked
        if (this.gameData.clickedNumbers.has(clickedNumber)) {
            this.showErrorFeedback(buttonElement);
            return;
        }

        if (clickedNumber === this.gameData.currentNumber) {
            // Correct number clicked
            // 脳トレモードのため、視覚的な変化は一切加えない
            this.gameData.clickedNumbers.add(clickedNumber);
            this.gameData.currentNumber++;
            this.gameData.completedNumbers++;
            
            // Subtle feedback without changing appearance
            buttonElement.style.transform = 'scale(0.95)';
            setTimeout(() => {
                if (buttonElement.parentNode) {
                    buttonElement.style.transform = '';
                }
            }, 100);
            
            this.updateDisplay();
            
            // Check if game is completed
            if (this.gameData.currentNumber > this.settings.numberCount) {
                this.completeGame();
            }
        } else {
            // Wrong number clicked
            this.showErrorFeedback(buttonElement);
        }
    }

    showErrorFeedback(buttonElement) {
        buttonElement.classList.add('error');
        
        // Flash the game area background briefly
        this.gameArea.style.backgroundColor = 'rgba(255, 84, 89, 0.1)';
        
        setTimeout(() => {
            if (buttonElement.parentNode) {
                buttonElement.classList.remove('error');
            }
            this.gameArea.style.backgroundColor = '';
        }, 500);
    }

    completeGame() {
        console.log('Game completed!'); // Debug log
        
        this.gameState = 'completed';
        this.gameData.endTime = Date.now();
        const totalTime = (this.gameData.endTime - this.gameData.startTime) / 1000;
        const avgPerNumber = this.settings.numberCount > 0 ? totalTime / this.settings.numberCount : totalTime;
        const { rank, message } = this.evaluatePerformance(avgPerNumber);
        
        this.stopTimer();
        
        // Hide all number buttons with animation
        const numberButtons = this.gameArea.querySelectorAll('.number-button');
        numberButtons.forEach((btn, index) => {
            setTimeout(() => {
                btn.style.opacity = '0';
                btn.style.transform = 'scale(0.5)';
                btn.style.pointerEvents = 'none';
            }, index * 50);
        });
        
        // Show completion screen after animation
        setTimeout(() => {
            this.gameCompleted.classList.remove('hidden');
            this.finalTimeEl.textContent = totalTime.toFixed(2);
            if (this.evaluationTextEl) {
                this.evaluationTextEl.textContent = `${rank} - ${message}`;
            }
        }, 500);
    }

    resetGame() {
        console.log('Resetting game...'); // Debug log
        
        this.gameState = 'waiting';
        this.gameData = {
            numbers: [],
            currentNumber: 1,
            startTime: null,
            endTime: null,
            completedNumbers: 0,
            clickedNumbers: new Set()
        };
        
        // Clear game area
        const numberButtons = this.gameArea.querySelectorAll('.number-button');
        numberButtons.forEach(btn => btn.remove());
        
        // Reset game area background
        this.gameArea.style.backgroundColor = '';
        
        // Show welcome screen, hide completion screen
        if (this.welcomeScreen) this.welcomeScreen.classList.remove('hidden');
        if (this.gameCompleted) this.gameCompleted.classList.add('hidden');
        if (this.startBtn) this.startBtn.classList.add('hidden');
        
        this.stopTimer();
        this.updateDisplay();
    }

    startTimer() {
        this.stopTimer(); // Clear any existing timer
        this.timerInterval = setInterval(() => {
            if (this.gameState === 'playing' && this.gameData.startTime) {
                const elapsed = (Date.now() - this.gameData.startTime) / 1000;
                this.timerEl.textContent = elapsed.toFixed(2);
            }
        }, 10);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateDisplay() {
        // Update progress
        this.updateProgressDisplay();
        
        // Update timer if not playing
        if (this.gameState === 'waiting') {
            this.timerEl.textContent = '0.00';
        }
    }

    updateProgressDisplay() {
        const progress = this.settings.numberCount > 0 ? 
            (this.gameData.completedNumbers / this.settings.numberCount) * 100 : 0;
        this.progressFillEl.style.width = `${progress}%`;
        this.progressTextEl.textContent = `${this.gameData.completedNumbers}/${this.settings.numberCount}`;
    }

    evaluatePerformance(avgSecPerNumber) {
        // 平均クリック秒数でランク判定（小さいほど高評価）
        // 閾値: 神<=0.25, ジェダイ<=0.35, ニンジャ<=0.5, ギリ健常者<=0.8, 健常者予備軍>0.8
        let rank = '健常者予備軍';
        let message = '頑張りましょう';
        if (avgSecPerNumber <= 0.25) {
            rank = '神';
            message = '人間ではない！';
        } else if (avgSecPerNumber <= 0.35) {
            rank = 'ジェダイ';
            message = '素晴らしい！とても速い！';
        } else if (avgSecPerNumber <= 0.5) {
            rank = 'ニンジャ';
            message = 'いい感じ！さらに伸ばせる！';
        } else if (avgSecPerNumber <= 0.8) {
            rank = 'ギリ健常者';
            message = '安定している。次はミスを減らそう！';
        }
        return { rank, message };
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing game...'); // Debug log
    new ReflexGame();
});