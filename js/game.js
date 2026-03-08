/**
 * Game Module - Main game logic controller
 * Manages game flow, turn sequence, win conditions
 */
const Game = (() => {
    let state = 'idle'; // idle, rolling, moving, animating, won
    let playerCount = 3;
    let playerNames = [];
    let isStarted = false;

    function setup(names) {
        playerNames = names;
        playerCount = names.length;
        
        // Generate board
        Board.generate();
        
        // Init players
        Players.init(playerNames);
        
        // Build 3D board
        Renderer.buildBoard(Board.getHexagons());
        
        // Create player tokens
        Renderer.createPlayerTokens(playerCount);
        
        // Place players at start
        Players.placeAllAtStart();
        Players.updateTokenPositions();
        
        // Center camera
        Renderer.centerCameraOnBoard();
        
        // Highlight first player
        Renderer.highlightPlayer(0);
        
        state = 'idle';
        isStarted = true;
        
        // Update UI
        UI.updatePlayerCards();
        UI.updateTurnIndicator();
    }

    async function rollDice() {
        if (state !== 'idle' || !isStarted) return;
        
        state = 'rolling';
        UI.setRollButtonEnabled(false);
        
        const result = await Dice.roll();
        
        state = 'moving';
        
        const currentPlayer = Players.getCurrentPlayer();
        const moveResult = Players.movePlayer(currentPlayer.id, result);
        
        // Animate movement
        await new Promise(resolve => {
            Renderer.animatePlayerMove(
                currentPlayer.id,
                moveResult.fromPathIdx,
                moveResult.toPathIdx,
                resolve
            );
        });
        
        // Process landing
        await processLanding(currentPlayer, moveResult);
        
        // Check win
        if (moveResult.isCore) {
            state = 'won';
            AudioManager.victory();
            UI.showWinScreen(currentPlayer);
            return;
        }
        
        // Handle elimination repositioning
        if (moveResult.eliminated) {
            const elimPlayer = moveResult.eliminated;
            AudioManager.eliminate();
            
            UI.showNotification(
                `💥 ${elimPlayer.name} was sent back to START by ${currentPlayer.name}!`,
                'danger',
                3000
            );
            
            // Brief delay then update positions
            await wait(500);
            Players.updateTokenPositions();
            Renderer.requestRender();
        }
        
        // Advance turn
        Players.nextTurn();
        
        // Update UI
        UI.updatePlayerCards();
        UI.updateTurnIndicator();
        Renderer.highlightPlayer(Players.getCurrentTurnIndex());
        
        state = 'idle';
        UI.setRollButtonEnabled(true);
    }

    async function processLanding(player, result) {
        if (result.hexType === Board.HEX_TYPES.SAFE && result.safeZone) {
            AudioManager.safeZone();
            UI.showNotification(
                `🛡️ ${player.name} reached Safe Zone: ${result.safeZone.icon} ${result.safeZone.name}! Protected from elimination. +${result.pointsGained} point`,
                'success',
                3000
            );
        } else if (result.isCore) {
            UI.showNotification(
                `⭐ ${player.name} reached the DEMOCRACY CORE!`,
                'warning',
                5000
            );
        } else if (result.pointsGained > 0 && !result.eliminated) {
            AudioManager.land();
            UI.showNotification(
                `${player.name} moved forward. +${result.pointsGained} point`,
                'info',
                1500
            );
        }
        
        await wait(300);
        Players.updateTokenPositions();
    }

    function restart() {
        // Reset state
        isStarted = false;
        state = 'idle';
        
        // Clean up Three.js scene - reload page for clean state
        location.reload();
    }

    function getState() { return state; }
    function isGameStarted() { return isStarted; }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    return {
        setup,
        rollDice,
        restart,
        getState,
        isGameStarted
    };
})();
