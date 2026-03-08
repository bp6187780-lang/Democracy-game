/**
 * Players Module - Manages player state, positions, scores
 */
const Players = (() => {
    const COLORS = ['#00f0ff', '#ff006e', '#ffbe0b', '#8338ec'];
    const COLOR_NAMES = ['Cyan', 'Pink', 'Gold', 'Purple'];
    
    let players = [];
    let currentTurnIndex = 0;

    function init(playerNames) {
        players = playerNames.map((name, i) => ({
            id: i,
            name: name,
            color: COLORS[i],
            colorName: COLOR_NAMES[i],
            pathIndex: 0,           // Position on the path
            hexId: -1,              // Current hex ID
            score: 0,
            isOnSafeZone: false,
            isWinner: false
        }));
        currentTurnIndex = 0;
    }

    function getPlayers() { return players; }
    function getPlayer(index) { return players[index]; }
    function getCurrentPlayer() { return players[currentTurnIndex]; }
    function getCurrentTurnIndex() { return currentTurnIndex; }
    function getPlayerCount() { return players.length; }

    /**
     * Place all players at start position
     */
    function placeAllAtStart() {
        const startHexId = Board.getPath()[0];
        players.forEach(p => {
            p.pathIndex = 0;
            p.hexId = startHexId;
        });
        updateTokenPositions();
    }

    /**
     * Calculate offset for multiple players on same hex
     */
    function getPlayerOffsets(hexId) {
        const onHex = players.filter(p => p.hexId === hexId);
        if (onHex.length <= 1) {
            return onHex.map(() => ({ x: 0, z: 0 }));
        }
        
        const offsets = [];
        const spacing = 0.25;
        const angleStep = (Math.PI * 2) / onHex.length;
        
        for (let i = 0; i < onHex.length; i++) {
            offsets.push({
                x: Math.cos(angleStep * i) * spacing,
                z: Math.sin(angleStep * i) * spacing
            });
        }
        return offsets;
    }

    /**
     * Update all player token positions in 3D
     */
    function updateTokenPositions() {
        // Group players by hex
        const hexGroups = {};
        players.forEach(p => {
            if (!hexGroups[p.hexId]) hexGroups[p.hexId] = [];
            hexGroups[p.hexId].push(p);
        });

        // Set positions with offsets
        Object.entries(hexGroups).forEach(([hexId, group]) => {
            const offsets = getPlayerOffsets(parseInt(hexId));
            group.forEach((p, i) => {
                Renderer.setPlayerPosition(p.id, parseInt(hexId), offsets[i]);
            });
        });
    }

    /**
     * Move player forward by steps
     * @returns {Object} Movement result
     */
    function movePlayer(playerIndex, steps) {
        const player = players[playerIndex];
        const maxPath = Board.getPathLength() - 1;
        const fromPathIdx = player.pathIndex;
        let toPathIdx = fromPathIdx + steps;
        
        // Cap at max (core)
        if (toPathIdx > maxPath) {
            toPathIdx = maxPath;
        }
        
        player.pathIndex = toPathIdx;
        player.hexId = Board.getPath()[toPathIdx];
        
        const landedHex = Board.getHexById(player.hexId);
        
        // Check hex type
        let result = {
            fromPathIdx,
            toPathIdx,
            hexType: landedHex.type,
            safeZone: landedHex.safeZone,
            isCore: landedHex.type === Board.HEX_TYPES.CORE,
            eliminated: null,
            pointsGained: 0
        };

        // Check safe zone
        player.isOnSafeZone = landedHex.type === Board.HEX_TYPES.SAFE;
        
        // Points
        if (landedHex.type === Board.HEX_TYPES.NORMAL || landedHex.type === Board.HEX_TYPES.START) {
            result.pointsGained = 1;
            player.score += 1;
        } else if (landedHex.type === Board.HEX_TYPES.SAFE) {
            result.pointsGained = 1;
            player.score += 1;
        } else if (landedHex.type === Board.HEX_TYPES.CORE) {
            result.pointsGained = 5;
            player.score += 5;
            player.isWinner = true;
        }

        // Check for elimination (player already on this normal hex)
        if (landedHex.type === Board.HEX_TYPES.NORMAL || landedHex.type === Board.HEX_TYPES.START) {
            const othersOnHex = players.filter(p => 
                p.id !== player.id && 
                p.hexId === player.hexId &&
                !p.isOnSafeZone
            );
            
            if (othersOnHex.length > 0) {
                // The player who was there first gets sent back
                othersOnHex.forEach(other => {
                    result.eliminated = other;
                    sendToStart(other.id);
                });
            }
        }

        return result;
    }

    /**
     * Send a player back to start
     */
    function sendToStart(playerIndex) {
        const player = players[playerIndex];
        const startHexId = Board.getPath()[0];
        player.pathIndex = 0;
        player.hexId = startHexId;
        player.isOnSafeZone = false;
    }

    /**
     * Advance to next player's turn
     */
    function nextTurn() {
        currentTurnIndex = (currentTurnIndex + 1) % players.length;
    }

    function getWinner() {
        return players.find(p => p.isWinner) || null;
    }

    return {
        init,
        getPlayers,
        getPlayer,
        getCurrentPlayer,
        getCurrentTurnIndex,
        getPlayerCount,
        placeAllAtStart,
        updateTokenPositions,
        movePlayer,
        sendToStart,
        nextTurn,
        getWinner,
        COLORS,
        COLOR_NAMES
    };
})();
