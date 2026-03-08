/**
 * UI Module - Handles all DOM interactions, registration, HUD, notifications
 */
const UI = (() => {
    let playerCount = 3;
    let notifTimeout = null;

    function init() {
        setupRegistration();
        setupGameUI();
    }

    function setupRegistration() {
        // Player count buttons
        const countBtns = document.querySelectorAll('.count-btn');
        countBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                AudioManager.click();
                countBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                playerCount = parseInt(btn.dataset.count);
                updatePlayerInputs();
            });
        });

        // Start button
        document.getElementById('start-btn').addEventListener('click', () => {
            AudioManager.click();
            startGame();
        });

        // Generate registration particles
        generateRegParticles();
        
        // Initialize player input visibility
        updatePlayerInputs();
    }

    function updatePlayerInputs() {
        const rows = document.querySelectorAll('.player-input-row');
        rows.forEach((row, i) => {
            if (i < playerCount) {
                row.classList.remove('hidden');
            } else {
                row.classList.add('hidden');
            }
        });
    }

    function generateRegParticles() {
        const container = document.getElementById('reg-particles');
        for (let i = 0; i < 30; i++) {
            const p = document.createElement('div');
            p.className = 'reg-particle';
            p.style.left = Math.random() * 100 + '%';
            p.style.animationDelay = Math.random() * 6 + 's';
            p.style.animationDuration = (4 + Math.random() * 4) + 's';
            container.appendChild(p);
        }
    }

    function startGame() {
        // Get player names
        const inputs = document.querySelectorAll('.player-name-input');
        const names = [];
        for (let i = 0; i < playerCount; i++) {
            const name = inputs[i].value.trim() || `Player ${i + 1}`;
            names.push(name);
        }

        // Transition to game screen
        const regScreen = document.getElementById('registration-screen');
        const gameScreen = document.getElementById('game-screen');
        
        regScreen.style.opacity = '1';
        regScreen.style.transition = 'opacity 0.5s ease';
        regScreen.style.opacity = '0';
        
        setTimeout(() => {
            regScreen.classList.remove('active');
            gameScreen.classList.add('active');
            gameScreen.style.opacity = '0';
            gameScreen.style.transition = 'opacity 0.5s ease';
            
            requestAnimationFrame(() => {
                gameScreen.style.opacity = '1';
                
                // Initialize game after screen is visible
                setTimeout(() => {
                    Renderer.init();
                    Dice.init();
                    Game.setup(names);
                }, 100);
            });
        }, 500);
    }

    function setupGameUI() {
        // Roll button
        document.getElementById('roll-btn').addEventListener('click', () => {
            Game.rollDice();
        });

        // Keyboard shortcut - Space or Enter to roll
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                if (Game.isGameStarted() && Game.getState() === 'idle') {
                    Game.rollDice();
                }
            }
        });

        // Restart button
        document.getElementById('restart-btn').addEventListener('click', () => {
            Game.restart();
        });
    }

    /**
     * Build player cards in HUD
     */
    function updatePlayerCards() {
        const container = document.getElementById('hud-players');
        const players = Players.getPlayers();
        const currentIdx = Players.getCurrentTurnIndex();
        
        container.innerHTML = '';
        
        players.forEach((p, i) => {
            const card = document.createElement('div');
            card.className = 'player-card' + (i === currentIdx ? ' active-turn' : '');
            
            const hex = Board.getHexById(p.hexId);
            let badge = '';
            if (hex && hex.type === Board.HEX_TYPES.SAFE) {
                badge = `<span class="player-card-badge">🛡️ SAFE</span>`;
            }
            
            card.innerHTML = `
                <div class="player-card-dot" style="background:${p.color}; box-shadow: 0 0 8px ${p.color}"></div>
                <div class="player-card-info">
                    <div class="player-card-name">${p.name}</div>
                    <div class="player-card-score">Score: ${p.score} | Pos: ${p.pathIndex}/${Board.getPathLength() - 1}</div>
                </div>
                ${badge}
            `;
            
            container.appendChild(card);
        });
    }

    /**
     * Update turn indicator
     */
    function updateTurnIndicator() {
        const player = Players.getCurrentPlayer();
        const turnName = document.getElementById('turn-name');
        turnName.textContent = player.name;
        turnName.style.color = player.color;
    }

    /**
     * Show notification
     */
    function showNotification(text, type = 'info', duration = 2000) {
        const notif = document.getElementById('notification');
        const notifText = document.getElementById('notif-text');
        
        // Clear previous
        if (notifTimeout) clearTimeout(notifTimeout);
        notif.classList.remove('show', 'danger', 'success', 'warning');
        
        // Set content
        notifText.textContent = text;
        if (type !== 'info') notif.classList.add(type);
        
        // Show
        requestAnimationFrame(() => {
            notif.classList.add('show');
        });
        
        // Auto hide
        notifTimeout = setTimeout(() => {
            notif.classList.remove('show');
        }, duration);
    }

    /**
     * Enable/disable roll button
     */
    function setRollButtonEnabled(enabled) {
        const btn = document.getElementById('roll-btn');
        btn.disabled = !enabled;
    }

    /**
     * Show win screen
     */
    function showWinScreen(winner) {
        const overlay = document.getElementById('win-overlay');
        const nameEl = document.getElementById('win-player-name');
        const scoresEl = document.getElementById('win-scores');
        
        nameEl.textContent = winner.name;
        nameEl.style.color = winner.color;
        
        // Build scores
        const players = Players.getPlayers();
        scoresEl.innerHTML = '';
        
        // Sort by score descending
        const sorted = [...players].sort((a, b) => b.score - a.score);
        sorted.forEach(p => {
            const item = document.createElement('div');
            item.className = 'win-score-item';
            item.innerHTML = `
                <div class="win-score-dot" style="background:${p.color}"></div>
                <span>${p.name}: ${p.score} pts</span>
            `;
            scoresEl.appendChild(item);
        });
        
        overlay.classList.add('show');
    }

    return {
        init,
        updatePlayerCards,
        updateTurnIndicator,
        showNotification,
        setRollButtonEnabled,
        showWinScreen
    };
})();
