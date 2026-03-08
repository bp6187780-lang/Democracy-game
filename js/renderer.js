/**
 * Renderer Module - Three.js scene with optimized instanced hexagons
 * Performance-first: instanced meshes, minimal lights, on-demand rendering
 */
const Renderer = (() => {
    let scene, camera, renderer;
    let needsRender = true;
    let animating = false;
    let animationCallbacks = [];
    let container;
    
    // Hex mesh tracking
    let hexMeshMap = {};
    
    // Player tokens
    let playerMeshes = [];
    
    // Glow ring for core
    let coreGlowRing = null;
    
    // Reusable objects
    const _dummy = new THREE.Object3D();

    // Player colors
    const PLAYER_COLORS = [0x00f0ff, 0xff006e, 0xffbe0b, 0x8338ec];
    
    // Camera drag
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let cameraTarget = { x: 0, z: 0 };
    let cameraAngle = 0;

    function init() {
        container = document.getElementById('game-canvas-container');
        
        // Scene
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x080c14);
        scene.fog = new THREE.FogExp2(0x080c14, 0.025);
        
        // Camera - angled top-down
        const aspect = container.clientWidth / container.clientHeight;
        camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 100);
        camera.position.set(0, 16, 10);
        camera.lookAt(0, 0, 0);
        
        // Renderer
        renderer = new THREE.WebGLRenderer({
            antialias: window.devicePixelRatio < 2,
            powerPreference: 'high-performance',
            alpha: false
        });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = false;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;
        container.appendChild(renderer.domElement);
        
        // Lights - minimal (1 ambient + 1 directional)
        const ambientLight = new THREE.AmbientLight(0x445577, 1.0);
        scene.add(ambientLight);
        
        const dirLight = new THREE.DirectionalLight(0xeeeeff, 1.2);
        dirLight.position.set(4, 15, 8);
        scene.add(dirLight);
        
        // Ground plane
        const groundGeo = new THREE.PlaneGeometry(60, 60);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x060a12,
            roughness: 0.95,
            metalness: 0.05
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.2;
        scene.add(ground);
        
        // Subtle grid
        const gridHelper = new THREE.GridHelper(40, 40, 0x0f1a28, 0x0a1420);
        gridHelper.position.y = -0.19;
        scene.add(gridHelper);
        
        // Event handlers
        window.addEventListener('resize', onResize);
        setupCameraControls();
        
        // Start render loop
        animate();
    }

    function setupCameraControls() {
        // Simple pan on drag for mobile + desktop
        const canvas = renderer.domElement;
        
        canvas.addEventListener('pointerdown', (e) => {
            isDragging = true;
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;
        });
        
        canvas.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = (e.clientX - dragStart.x) * 0.005;
            const dy = (e.clientY - dragStart.y) * 0.005;
            
            camera.position.x -= dx;
            camera.position.z -= dy;
            
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;
            requestRender();
        });
        
        canvas.addEventListener('pointerup', () => { isDragging = false; });
        canvas.addEventListener('pointerleave', () => { isDragging = false; });
        
        // Zoom with wheel
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomSpeed = 0.003;
            camera.position.y = Math.max(6, Math.min(25, camera.position.y + e.deltaY * zoomSpeed * camera.position.y));
            requestRender();
        }, { passive: false });
    }

    function onResize() {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
    }

    function requestRender() { needsRender = true; }
    function startAnimating() { animating = true; }
    function stopAnimating() { animating = false; requestRender(); }

    function addAnimationCallback(cb) { animationCallbacks.push(cb); }
    function removeAnimationCallback(cb) {
        animationCallbacks = animationCallbacks.filter(c => c !== cb);
    }

    function animate() {
        requestAnimationFrame(animate);
        
        let hasActive = false;
        for (let i = animationCallbacks.length - 1; i >= 0; i--) {
            const result = animationCallbacks[i]();
            if (result !== false) hasActive = true;
        }
        
        if (animating || hasActive) needsRender = true;
        
        // Core glow rotation (super lightweight)
        if (coreGlowRing) {
            coreGlowRing.rotation.y += 0.008;
            needsRender = true;
        }
        
        if (needsRender) {
            renderer.render(scene, camera);
            needsRender = false;
        }
    }

    /**
     * Create hexagonal prism geometry (pointy-top for honeycomb)
     */
    function createHexGeometry(radius, height) {
        const shape = new THREE.Shape();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const x = radius * Math.cos(angle);
            const y = radius * Math.sin(angle);
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();
        
        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: height,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 1
        });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, height / 2, 0);
        return geo;
    }

    /**
     * Create edge ring geometry for hex glow outlines
     */
    function createHexRingGeometry(innerRadius, outerRadius) {
        const shape = new THREE.Shape();
        const hole = new THREE.Path();
        
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const x = outerRadius * Math.cos(angle);
            const y = outerRadius * Math.sin(angle);
            if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
        }
        shape.closePath();
        
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const x = innerRadius * Math.cos(angle);
            const y = innerRadius * Math.sin(angle);
            if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y);
        }
        hole.closePath();
        shape.holes.push(hole);
        
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        return geo;
    }

    /**
     * Build hexagon board
     */
    function buildBoard(hexagons) {
        const hexSize = Board.HEX_SIZE * 0.88;
        const hexGeo = createHexGeometry(hexSize, 0.18);
        const ringGeo = createHexRingGeometry(hexSize * 0.92, hexSize * 1.0);
        
        // Categorize hexagons
        const normals = hexagons.filter(h => h.type === Board.HEX_TYPES.NORMAL);
        const safes = hexagons.filter(h => h.type === Board.HEX_TYPES.SAFE);
        const cores = hexagons.filter(h => h.type === Board.HEX_TYPES.CORE);
        const starts = hexagons.filter(h => h.type === Board.HEX_TYPES.START);

        // === NORMAL HEXAGONS (instanced) ===
        if (normals.length > 0) {
            const mat = new THREE.MeshStandardMaterial({
                color: 0x162030,
                roughness: 0.65,
                metalness: 0.25,
                emissive: 0x0a1828,
                emissiveIntensity: 0.4
            });
            const mesh = new THREE.InstancedMesh(hexGeo, mat, normals.length);
            normals.forEach((h, i) => {
                _dummy.position.set(h.x, 0, h.z);
                _dummy.updateMatrix();
                mesh.setMatrixAt(i, _dummy.matrix);
                hexMeshMap[h.id] = { mesh, instanceId: i };
            });
            mesh.instanceMatrix.needsUpdate = true;
            scene.add(mesh);
            
            // Edge glow for normals (instanced)
            const ringMat = new THREE.MeshBasicMaterial({
                color: 0x1a3050,
                transparent: true,
                opacity: 0.3,
                side: THREE.DoubleSide
            });
            const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, normals.length);
            normals.forEach((h, i) => {
                _dummy.position.set(h.x, 0.19, h.z);
                _dummy.updateMatrix();
                ringMesh.setMatrixAt(i, _dummy.matrix);
            });
            ringMesh.instanceMatrix.needsUpdate = true;
            scene.add(ringMesh);
        }

        // === START HEXAGON ===
        starts.forEach(h => {
            const mat = new THREE.MeshStandardMaterial({
                color: 0x0a3020,
                roughness: 0.5,
                metalness: 0.3,
                emissive: 0x00ff88,
                emissiveIntensity: 0.35
            });
            const mesh = new THREE.Mesh(hexGeo, mat);
            mesh.position.set(h.x, 0, h.z);
            scene.add(mesh);
            hexMeshMap[h.id] = { mesh, isSingle: true };
            
            // Glow ring
            const rMat = new THREE.MeshBasicMaterial({
                color: 0x10b981, transparent: true, opacity: 0.5, side: THREE.DoubleSide
            });
            const ring = new THREE.Mesh(ringGeo, rMat);
            ring.position.set(h.x, 0.2, h.z);
            scene.add(ring);
            
            addHexLabel(h, '▶ START', '#10b981', 0.7);
        });

        // === SAFE ZONE HEXAGONS ===
        safes.forEach(h => {
            const sz = h.safeZone;
            const col = new THREE.Color(sz.color);
            
            const mat = new THREE.MeshStandardMaterial({
                color: col.clone().multiplyScalar(0.3),
                roughness: 0.4,
                metalness: 0.4,
                emissive: col,
                emissiveIntensity: 0.3
            });
            const mesh = new THREE.Mesh(hexGeo, mat);
            mesh.position.set(h.x, 0, h.z);
            scene.add(mesh);
            hexMeshMap[h.id] = { mesh, isSingle: true };
            
            // Glow ring
            const rMat = new THREE.MeshBasicMaterial({
                color: sz.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide
            });
            const ring = new THREE.Mesh(ringGeo, rMat);
            ring.position.set(h.x, 0.2, h.z);
            scene.add(ring);
            
            // Label
            addHexLabel(h, sz.icon + ' ' + sz.name, sz.color, 0.65);
        });

        // === CORE HEXAGON (Democracy Core) ===
        cores.forEach(h => {
            const mat = new THREE.MeshStandardMaterial({
                color: 0x9B7E2E,
                roughness: 0.15,
                metalness: 0.85,
                emissive: 0xffd700,
                emissiveIntensity: 0.6
            });
            const mesh = new THREE.Mesh(hexGeo, mat);
            mesh.position.set(h.x, 0, h.z);
            mesh.scale.set(1.08, 1.5, 1.08);
            scene.add(mesh);
            hexMeshMap[h.id] = { mesh, isSingle: true };
            
            // Animated glow ring
            const glowGeo = createHexRingGeometry(hexSize * 0.5, hexSize * 1.15);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0xffd700, transparent: true, opacity: 0.2, side: THREE.DoubleSide
            });
            coreGlowRing = new THREE.Mesh(glowGeo, glowMat);
            coreGlowRing.position.set(h.x, 0.35, h.z);
            scene.add(coreGlowRing);
            
            // Outer ring
            const outerGeo = createHexRingGeometry(hexSize * 1.05, hexSize * 1.2);
            const outerMat = new THREE.MeshBasicMaterial({
                color: 0xffaa00, transparent: true, opacity: 0.3, side: THREE.DoubleSide
            });
            const outerRing = new THREE.Mesh(outerGeo, outerMat);
            outerRing.position.set(h.x, 0.25, h.z);
            scene.add(outerRing);
            
            addHexLabel(h, '⭐ DEMOCRACY CORE', '#ffd700', 0.85);
        });

        // === PATH LINES ===
        drawPathLines(hexagons);
        
        // === PATH NUMBER LABELS ===
        addPathNumbers(hexagons);
        
        requestRender();
    }

    /**
     * Add floating text label above hex using canvas sprite
     */
    function addHexLabel(hex, text, color, yOffset = 0.6) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 512;
        canvas.height = 64;
        
        ctx.clearRect(0, 0, 512, 64);
        ctx.fillStyle = color;
        ctx.font = 'bold 28px Orbitron, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Shadow for readability
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
        
        ctx.fillText(text, 256, 32);
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        
        const spriteMat = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            sizeAttenuation: true
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(hex.x, yOffset, hex.z);
        sprite.scale.set(2.8, 0.35, 1);
        scene.add(sprite);
    }

    /**
     * Add small path index numbers on each hex
     */
    function addPathNumbers(hexagons) {
        const path = Board.getPath();
        
        path.forEach((hexId, idx) => {
            const h = hexagons[hexId];
            if (h.type === Board.HEX_TYPES.CORE) return; // Skip core label
            
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 64;
            canvas.height = 64;
            
            ctx.clearRect(0, 0, 64, 64);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.font = 'bold 32px Share Tech Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(idx), 32, 32);
            
            const texture = new THREE.CanvasTexture(canvas);
            texture.minFilter = THREE.LinearFilter;
            
            const spriteMat = new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                depthWrite: false,
                sizeAttenuation: true
            });
            const sprite = new THREE.Sprite(spriteMat);
            sprite.position.set(h.x, 0.35, h.z);
            sprite.scale.set(0.5, 0.5, 1);
            scene.add(sprite);
        });
    }

    /**
     * Draw subtle lines connecting path hexagons
     */
    function drawPathLines(hexagons) {
        const path = Board.getPath();
        
        for (let i = 0; i < path.length - 1; i++) {
            const h1 = hexagons[path[i]];
            const h2 = hexagons[path[i + 1]];
            
            const points = [
                new THREE.Vector3(h1.x, 0.13, h1.z),
                new THREE.Vector3(h2.x, 0.13, h2.z)
            ];
            
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({
                color: 0x00f0ff,
                transparent: true,
                opacity: 0.18
            });
            const line = new THREE.Line(geometry, material);
            scene.add(line);
        }
    }

    /**
     * Create player token meshes
     */
    function createPlayerTokens(playerCount) {
        playerMeshes = [];
        
        const tokenGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.32, 12);
        // Add a small sphere on top
        const sphereGeo = new THREE.SphereGeometry(0.15, 10, 8);
        
        for (let i = 0; i < playerCount; i++) {
            const color = PLAYER_COLORS[i];
            
            // Token body
            const mat = new THREE.MeshStandardMaterial({
                color: color,
                roughness: 0.25,
                metalness: 0.6,
                emissive: color,
                emissiveIntensity: 0.35
            });
            
            const group = new THREE.Group();
            
            const body = new THREE.Mesh(tokenGeo, mat);
            body.position.y = 0;
            group.add(body);
            
            // Top sphere
            const sphere = new THREE.Mesh(sphereGeo, mat);
            sphere.position.y = 0.22;
            group.add(sphere);
            
            group.position.y = 0.35;
            scene.add(group);
            playerMeshes.push(group);
        }
        
        requestRender();
        return playerMeshes;
    }

    /**
     * Set player token position instantly
     */
    function setPlayerPosition(playerIndex, hexId, offset) {
        if (!playerMeshes[playerIndex]) return;
        const h = Board.getHexById(hexId);
        if (!h) return;
        
        const ox = offset ? offset.x : 0;
        const oz = offset ? offset.z : 0;
        
        playerMeshes[playerIndex].position.set(h.x + ox, 0.35, h.z + oz);
        requestRender();
    }

    /**
     * Animate player token moving along path
     */
    function animatePlayerMove(playerIndex, fromPathIdx, toPathIdx, callback) {
        const mesh = playerMeshes[playerIndex];
        if (!mesh) { callback(); return; }
        
        const path = Board.getPath();
        const hexagons = Board.getHexagons();
        const steps = [];
        
        const direction = toPathIdx > fromPathIdx ? 1 : -1;
        for (let i = fromPathIdx + direction; direction > 0 ? i <= toPathIdx : i >= toPathIdx; i += direction) {
            const h = hexagons[path[i]];
            steps.push({ x: h.x, z: h.z });
        }
        
        if (steps.length === 0) { callback(); return; }
        
        let stepIdx = 0;
        let progress = 0;
        const stepDuration = 220;
        let lastTime = performance.now();
        
        startAnimating();
        
        const startPos = { x: mesh.position.x, z: mesh.position.z };
        
        function moveStep() {
            const now = performance.now();
            const delta = now - lastTime;
            lastTime = now;
            
            progress += delta / stepDuration;
            
            if (progress >= 1) {
                mesh.position.x = steps[stepIdx].x;
                mesh.position.z = steps[stepIdx].z;
                
                AudioManager.move();
                
                stepIdx++;
                progress = 0;
                
                if (stepIdx >= steps.length) {
                    stopAnimating();
                    removeAnimationCallback(moveStep);
                    bounceToken(playerIndex, callback);
                    return;
                }
            } else {
                const prev = stepIdx === 0 ? startPos : steps[stepIdx - 1];
                const next = steps[stepIdx];
                const t = easeInOutCubic(progress);
                mesh.position.x = prev.x + (next.x - prev.x) * t;
                mesh.position.z = prev.z + (next.z - prev.z) * t;
                // Hop effect
                mesh.position.y = 0.35 + Math.sin(progress * Math.PI) * 0.35;
            }
            
            return true;
        }
        
        addAnimationCallback(moveStep);
    }

    function bounceToken(playerIndex, callback) {
        const mesh = playerMeshes[playerIndex];
        let progress = 0;
        const duration = 350;
        let lastTime = performance.now();
        
        startAnimating();
        
        function bounce() {
            const now = performance.now();
            progress += (now - lastTime) / duration;
            lastTime = now;
            
            if (progress >= 1) {
                mesh.position.y = 0.35;
                stopAnimating();
                removeAnimationCallback(bounce);
                if (callback) callback();
                return false;
            }
            
            mesh.position.y = 0.35 + Math.sin(progress * Math.PI) * 0.25 * (1 - progress);
            return true;
        }
        
        addAnimationCallback(bounce);
    }

    /**
     * Highlight the active player's token
     */
    function highlightPlayer(playerIndex) {
        playerMeshes.forEach((group, i) => {
            const body = group.children[0];
            const sphere = group.children[1];
            if (i === playerIndex) {
                body.material.emissiveIntensity = 0.7;
                sphere.material.emissiveIntensity = 0.7;
                group.scale.set(1.2, 1.2, 1.2);
            } else {
                body.material.emissiveIntensity = 0.25;
                sphere.material.emissiveIntensity = 0.25;
                group.scale.set(1, 1, 1);
            }
        });
        requestRender();
    }

    function flashHex(hexId, color, duration = 500) {
        requestRender();
    }

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function centerCameraOnBoard() {
        const hexagons = Board.getHexagons();
        if (hexagons.length === 0) return;
        
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        hexagons.forEach(h => {
            if (h.x < minX) minX = h.x;
            if (h.x > maxX) maxX = h.x;
            if (h.z < minZ) minZ = h.z;
            if (h.z > maxZ) maxZ = h.z;
        });
        
        const cx = (minX + maxX) / 2;
        const cz = (minZ + maxZ) / 2;
        const spanX = maxX - minX;
        const spanZ = maxZ - minZ;
        const maxSpan = Math.max(spanX, spanZ);
        
        const dist = maxSpan * 0.95 + 6;
        camera.position.set(cx, dist * 0.8, cz + dist * 0.55);
        camera.lookAt(cx, 0, cz);
        
        requestRender();
    }

    function getCamera() { return camera; }
    function getScene() { return scene; }

    function dispose() {
        if (renderer) {
            renderer.dispose();
            container.removeChild(renderer.domElement);
        }
        window.removeEventListener('resize', onResize);
    }

    return {
        init,
        buildBoard,
        createPlayerTokens,
        setPlayerPosition,
        animatePlayerMove,
        flashHex,
        highlightPlayer,
        centerCameraOnBoard,
        requestRender,
        getCamera,
        getScene,
        dispose,
        PLAYER_COLORS
    };
})();
