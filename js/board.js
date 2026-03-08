/**
 * Board Module - Generates hexagonal honeycomb triangle grid
 * Creates board data structure with hex positions, types, and paths
 */
const Board = (() => {
    // Safe zone definitions
    const SAFE_ZONES = [
        { name: 'Liberty',   icon: '🗽', color: '#00f0ff' },
        { name: 'Election',  icon: '🗳️', color: '#4cc9f0' },
        { name: 'Media',     icon: '📡', color: '#7209b7' },
        { name: 'Policy',    icon: '📜', color: '#3a86ff' },
        { name: 'Scandal',   icon: '⚡', color: '#ff006e' },
        { name: 'Court',     icon: '⚖️', color: '#fb5607' },
        { name: 'Protest',   icon: '✊', color: '#ffbe0b' },
        { name: 'Equality',  icon: '🤝', color: '#8338ec' },
        { name: 'Justice',   icon: '🏛️', color: '#10b981' }
    ];

    const HEX_TYPES = {
        NORMAL: 'normal',
        SAFE: 'safe',
        START: 'start',
        CORE: 'core'
    };

    // Hexagon size
    const HEX_SIZE = 1.0;
    const HEX_HEIGHT = HEX_SIZE * Math.sqrt(3);
    const HEX_WIDTH = HEX_SIZE * 2;

    let hexagons = [];       // All hex data
    let pathHexagons = [];   // Ordered path for movement
    let startHexIndex = -1;
    let coreHexIndex = -1;

    /**
     * Generate triangular honeycomb grid
     * Creates a triangle pointing upward with rows of hexagons
     */
    function generate() {
        hexagons = [];
        
        // We'll build a triangular grid with 7 rows
        // Row 0 (top): 1 hex (the CORE)
        // Row 1: 2 hexes
        // ...
        // Row 6: 7 hexes
        const ROWS = 7;
        
        // Flat-top hex layout
        // For flat-top hexagons in a triangular arrangement:
        // horizontal spacing = HEX_WIDTH * 0.75
        // vertical spacing = HEX_HEIGHT
        // Odd columns offset by HEX_HEIGHT/2
        
        // We'll use offset coordinates for a triangular shape
        // The triangle points up, so row 0 has 1 hex, row 6 has 7 hexes
        
        let id = 0;
        
        for (let row = 0; row < ROWS; row++) {
            const hexCount = row + 1;
            for (let col = 0; col < hexCount; col++) {
                // Calculate position - pointy-top hexes for honeycomb look
                // Pointy-top: 
                //   x = size * sqrt(3) * (col + 0.5 * (row & 1))
                //   y = size * 3/2 * row
                
                // For triangle: center each row
                const offsetX = -(hexCount - 1) * HEX_HEIGHT * 0.5;
                const x = offsetX + col * HEX_HEIGHT;
                const z = row * HEX_SIZE * 1.55;
                
                // Flip so core is at top (center)
                const finalX = x;
                const finalZ = -z + (ROWS - 1) * HEX_SIZE * 1.55 * 0.5;
                
                let type = HEX_TYPES.NORMAL;
                let safeZoneData = null;
                
                // Core hex is at row 0 (top point of triangle)
                if (row === 0 && col === 0) {
                    type = HEX_TYPES.CORE;
                }
                
                hexagons.push({
                    id: id++,
                    row, col,
                    x: finalX,
                    z: finalZ,
                    type,
                    safeZone: safeZoneData,
                    players: []
                });
            }
        }
        
        // Now create the spiral/snake path from bottom edge to center
        buildPath();
        
        // Assign safe zones along the path
        assignSafeZones();
        
        // Mark start hex
        hexagons[pathHexagons[0]].type = HEX_TYPES.START;
        startHexIndex = pathHexagons[0];
        
        return hexagons;
    }

    /**
     * Build a snake path from bottom-left through all hexes to the core
     */
    function buildPath() {
        pathHexagons = [];
        const ROWS = 7;
        
        // Snake path: go left-to-right on even rows (from bottom), right-to-left on odd rows
        // Bottom row is row 6, top row is row 0
        for (let r = ROWS - 1; r >= 0; r--) {
            const rowHexes = hexagons.filter(h => h.row === r).sort((a, b) => a.col - b.col);
            
            // Alternate direction for snake pattern
            const fromBottom = ROWS - 1 - r;
            if (fromBottom % 2 === 0) {
                // Left to right
                rowHexes.forEach(h => pathHexagons.push(h.id));
            } else {
                // Right to left
                rowHexes.reverse().forEach(h => pathHexagons.push(h.id));
            }
        }
        
        // Set path indices
        pathHexagons.forEach((hexId, idx) => {
            hexagons[hexId].pathIndex = idx;
        });
        
        // Core is the last hex in path
        coreHexIndex = pathHexagons[pathHexagons.length - 1];
    }

    /**
     * Distribute safe zones evenly along the path
     */
    function assignSafeZones() {
        const pathLength = pathHexagons.length;
        const safeCount = SAFE_ZONES.length; // 9 safe zones
        
        // Place safe zones at evenly spaced intervals along the path
        // Skip position 0 (start) and last (core)
        // With 28 hexes and 9 safe zones, place at positions: 3,6,9,12,14,17,19,22,25
        const safePositions = [];
        const usable = pathLength - 2; // 26 usable positions (1-26)
        const step = usable / (safeCount + 1);
        
        for (let i = 1; i <= safeCount; i++) {
            const pos = Math.round(step * i);
            safePositions.push(pos);
        }
        
        safePositions.forEach((pathPos, idx) => {
            if (pathPos > 0 && pathPos < pathLength - 1 && idx < safeCount) {
                const hexId = pathHexagons[pathPos];
                hexagons[hexId].type = HEX_TYPES.SAFE;
                hexagons[hexId].safeZone = SAFE_ZONES[idx];
            }
        });
    }

    function getHexagons() { return hexagons; }
    function getPath() { return pathHexagons; }
    function getStartIndex() { return startHexIndex; }
    function getCoreIndex() { return coreHexIndex; }
    function getHexByPathIndex(pi) { return hexagons[pathHexagons[pi]] || null; }
    function getPathLength() { return pathHexagons.length; }
    
    function getHexById(id) { return hexagons[id] || null; }
    
    function getHexWorldPos(hexId) {
        const h = hexagons[hexId];
        return h ? { x: h.x, y: 0, z: h.z } : { x: 0, y: 0, z: 0 };
    }

    return {
        generate,
        getHexagons,
        getPath,
        getStartIndex,
        getCoreIndex,
        getHexByPathIndex,
        getPathLength,
        getHexById,
        getHexWorldPos,
        HEX_TYPES,
        HEX_SIZE,
        SAFE_ZONES
    };
})();
