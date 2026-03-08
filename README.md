# 🏛️ Democracy Survival Arena

A modern, high-quality web application board game with a futuristic design and smooth 60 FPS performance, built with Three.js/WebGL.

## 🎮 Game Overview

**Democracy Survival Arena** is a multiplayer (2-4 players) board game set on a triangular honeycomb hexagon grid. Players race from the Start hex to the **Democracy Core** at the apex of the triangle, navigating through normal hexagons and strategically positioned Safe Zones.

## ✅ Completed Features

### Core Gameplay
- **2-4 Player Support** with customizable names
- **28-hex triangular honeycomb board** with snake path
- **Dice roll system** with animated UI
- **Turn-based gameplay** with automatic turn advancement
- **Player movement animation** with hop effects along the path
- **Elimination mechanic** — landing on an occupied normal hex sends the occupant back to Start
- **Safe Zone protection** — players on Safe Zones cannot be eliminated
- **Win condition** — first player to reach the Democracy Core wins

### Visual Design
- **3D hexagonal board** rendered with Three.js/WebGL
- **Instanced mesh rendering** for optimal performance
- **Futuristic UI** with Orbitron font, glow effects, and dark theme
- **Animated player tokens** (cylinder + sphere, color-coded)
- **Gold glowing Democracy Core** with rotating ring
- **Path number labels** on each hex for easy navigation
- **Safe Zone labels** with unique icons and colors
- **Scanline overlay** for futuristic atmosphere
- **Particle effects** on registration screen

### 9 Safe Zones
| Zone | Icon | Color | Benefit |
|------|------|-------|---------|
| Liberty | 🗽 | Cyan | +1 pt, Protection |
| Election | 🗳️ | Light Blue | +1 pt, Protection |
| Media | 📡 | Purple | +1 pt, Protection |
| Policy | 📜 | Blue | +1 pt, Protection |
| Scandal | ⚡ | Pink | +1 pt, Protection |
| Court | ⚖️ | Orange | +1 pt, Protection |
| Protest | ✊ | Yellow | +1 pt, Protection |
| Equality | 🤝 | Violet | +1 pt, Protection |
| Justice | 🏛️ | Green | +1 pt, Protection |

### Performance Optimizations
- **Instanced meshes** for normal hexagons (single draw call)
- **On-demand rendering** — only renders when state changes
- **Minimal lighting** — 1 ambient + 1 directional light
- **No shadows** for maximum performance
- **Lightweight geometry** with minimal bevel
- **Efficient animation loop** using requestAnimationFrame
- **Procedural audio** (Web Audio API) — no external sound files
- **ACES Filmic tone mapping** for rich visual quality without heavy shaders

### UI Features
- **Registration screen** with animated title and player selection
- **Player cards** showing name, score, position, and safe zone status
- **Turn indicator** with color-coded current player
- **Animated dice display** with rolling animation
- **Notification system** (info/success/danger/warning)
- **Win overlay** with player scores and crown animation
- **Keyboard shortcuts** (Space/Enter to roll dice)
- **Camera pan** (drag) and **zoom** (scroll wheel)
- **Responsive design** for desktop and mobile

## 📁 File Structure

```
index.html              Main HTML entry point
css/
  └── style.css         All styles (futuristic UI, responsive)
js/
  ├── main.js           Entry point, module initialization
  ├── audio.js          Web Audio API procedural sound effects
  ├── board.js          Hexagonal grid generation, path building
  ├── renderer.js       Three.js 3D scene, camera, hexagons, tokens
  ├── dice.js           Dice roll animation system
  ├── players.js        Player state, movement, scoring, elimination
  ├── game.js           Game flow controller, turn sequence
  └── ui.js             DOM interactions, registration, HUD, notifications
```

## 🚀 Entry URI

- **Main Application**: `index.html`

## 🎯 Game Rules

1. Players start at the **START** hex (bottom-left of the triangle)
2. Roll the dice (1-6) and move forward along the numbered path
3. **+1 point** for landing on any hex (Normal or Safe Zone)
4. **+5 points** for reaching the Democracy Core
5. **Elimination**: If you land on a Normal hex occupied by another player, the occupant is sent back to START
6. **Safe Zone Rule**: Players on Safe Zone hexes CANNOT be eliminated
7. **Winner**: First player to reach hex #27 (Democracy Core) wins!

## 🛠️ Technology Stack

- **Three.js r160** (via CDN) — 3D rendering
- **Web Audio API** — Procedural sound effects
- **Google Fonts** — Orbitron, Rajdhani, Share Tech Mono
- **Font Awesome 6** — UI icons
- **Pure JavaScript** — No build tools or frameworks needed

## 📱 Browser Support

- Chrome 80+ (Desktop & Mobile)
- Firefox 80+ (Desktop & Mobile)
- Safari 14+ (Desktop & Mobile)
- Edge 80+

## 🔮 Recommended Next Steps

1. **AI opponents** — Add computer-controlled players
2. **Special event cards** — Random events when landing on certain hexes
3. **Board size selection** — Small/Medium/Large board options
4. **Online multiplayer** — WebSocket-based multiplayer support
5. **Power-ups** — Collectible items that affect gameplay
6. **Leaderboard** — Persistent high score tracking
7. **Enhanced 3D models** — GLTF/GLB token models
8. **Audio toggle** — Mute/unmute button in game UI
9. **Save/Load game** — LocalStorage game state persistence
10. **Accessibility** — Screen reader support and high-contrast mode
