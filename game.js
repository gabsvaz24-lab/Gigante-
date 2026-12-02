'use strict';

/* ==============================================================================
   FPS V0.1 — protótipo 3D (Three.js r128)
   ============================================================================== */

// Utilitários Globais
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Gerador pseudoaleatório (para seedar o mundo)
function mulberry32(a) {
    return () => {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

// Configuração Central de Balanceamento
const CFG = {
    player: { r: 0.4, eye: 1.65, walk: 4.2, run: 7, hp: 100, sens: 0.0042, bound: 58.5 },
    weapon: { mag: 12, reserve: 48, delay: 0.16, reload: 1.4, range: 90, body: 25, head: 50, recoil: 0.012 },
    target: { hp: 100, respawn: 4, speed: 2.2, range: 28, delay: 2.2, dmg: 8, hit: 0.4, killAmmo: 6, killHp: 10 },
};

// ==============================================================================
// Módulo de Entrada (Toque + Teclado)
// ==============================================================================
class Input {
    constructor(game) {
        this.game = game;
        this.move = { x: 0, y: 0 };
        this.lookDX = 0; this.lookDY = 0;
        this.firing = false; this.sprint = false; this.reloadReq = false;
        this.keys = {};
        this.isMobile = false;

        // Detectar se é toque inicial
        window.addEventListener('touchstart', () => {
            this.isMobile = true;
            document.body.classList.add('mobile');
        }, { once: true });

        // Inicializar controles
        this.initJoystick();
        this.initLook();
        this.initButtons();
        this.initKeyboard();
        this.preventDefaults();
    }

    preventDefaults() {
        document.addEventListener('contextmenu', e => e.preventDefault());
        // Prevenir zoom/scroll com toque duplo
        document.addEventListener('touchend', (e) => {
            const now = new Date().getTime();
            if (now - this.lastTouchEnd <= 300) {
                e.preventDefault();
            }
            this.lastTouchEnd = now;
        }, false);
        this.lastTouchEnd = 0;
    }

    initJoystick() {
        const zone = $('joyZone');
        const base = $('joyBase');
        const knob = $('joyKnob');
        if (!zone) return;

        const R = 55; // Raio máximo do joystick
        let id = null, ox = 0, oy = 0;

        const moveStart = (e) => {
            if (id !== null) return;
            id = e.pointerId;
            zone.setPointerCapture(id);
            ox = e.clientX; oy = e.clientY;
            base.style.left = ox + 'px';
            base.style.top = oy + 'px';
            base.style.display = 'block';
            knob.style.transform = 'translate(-50%,-50%)';
        };

        const moveMove = (e) => {
            if (e.pointerId !== id) return;
            let dx = e.clientX - ox, dy = e.clientY - oy;
            const d = Math.hypot(dx, dy);
            let nx = dx, ny = dy;
            if (d > R) { nx = dx * R / d; ny = dy * R / d; }
            
            this.move.x = nx / R;
            this.move.y = -ny / R; // Inverter Y para cima = positivo
            knob.style.transform = `translate(calc(-50% + ${nx}px),calc(-50% + ${ny}px))`;
        };

        const moveEnd = (e) => {
            if (e.pointerId !== id) return;
            id = null;
            this.move.x = this.move.y = 0;
            base.style.display = 'none';
            knob.style.transform = 'translate(-50%,-50%)';
        };

        zone.addEventListener('pointerdown', moveStart);
        zone.addEventListener('pointermove', moveMove);
        zone.addEventListener('pointerup', moveEnd);
        zone.addEventListener('pointercancel', moveEnd);
    }

    initLook() {
        const el = $('lookZone');
        if (!el) return;
        let id = null, lx = 0, ly = 0;

        const lookStart = (e) => {
            if (id !== null) return;
            if (e.target.id === 'btnFire' || e.target.id === 'btnReload' || e.target.id === 'btnSprint') return; // Não olhar se clicar nos botões
            id = e.pointerId;
            el.setPointerCapture(id);
            lx = e.clientX; ly = e.clientY;
        };

        const lookMove = (e) => {
            if (e.pointerId !== id) return;
            this.lookDX += e.clientX - lx;
            this.lookDY += e.clientY - ly;
            lx = e.clientX; ly = e.clientY;
        };

        const lookEnd = (e) => {
            if (e.pointerId !== id) return;
            id = null;
        };

        el.addEventListener('pointerdown', lookStart);
        el.addEventListener('pointermove', lookMove);
        el.addEventListener('pointerup', lookEnd);
        el.addEventListener('pointercancel', lookEnd);
    }

    initButtons() {
        const fire = $('btnFire');
        const sprint = $('btnSprint');
        const reload = $('btnReload');
        const pause = $('btnPause');

        // Função auxiliar para botões de ação (precisa de captura de ponteiro para não soltar se o dedo deslizar)
        const setupButton = (el, callbackDown, callbackUp) => {
            if(!el) return;
            el.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                el.setPointerCapture(e.pointerId);
                callbackDown && callbackDown();
                el.classList.add('on');
            });
            el.addEventListener('pointerup', (e) => {
                e.preventDefault();
                callbackUp && callbackUp();
                el.classList.remove('on');
            });
            el.addEventListener('pointercancel', (e) => {
                callbackUp && callbackUp();
                el.classList.remove('on');
            });
        };

        setupButton(fire, () => this.firing = true, () => this.firing = false);
        
        setupButton(sprint, () => this.sprint = true, () => this.sprint = false);
        
        if (reload) {
            reload.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                this.reloadReq = true;
                reload.classList.add('on');
                setTimeout(() => reload.classList.remove('on'), 150);
            });
        }

        if (pause) {
            pause.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                this.game.pause();
            });
        }
    }

    initKeyboard() {
        addEventListener('keydown', e => {
            this.keys[e.code] = true;
            if (e.code === 'KeyR') this.reloadReq = true;
            if (e.code === 'Space') this.firing = true;
            if (e.code === 'Escape') this.game.togglePause();
            if (e.code === 'KeyP') this.game.togglePause();
        });
        addEventListener('keyup', e => {
            this.keys[e.code] = false;
            if (e.code === 'Space') this.firing = false;
        });
    }

    getMove() {
        const k = this.keys;
        let x = this.move.x, y = this.move.y;
        // Teclado soma com joystick virtual
        if (k.KeyW || k.ArrowUp) y += 1;
        if (k.KeyS || k.ArrowDown) y -= 1;
        if (k.KeyD || k.ArrowRight) x += 1;
        if (k.KeyA || k.ArrowLeft) x -= 1;
        return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
    }

    isSprint() {
        return this.sprint || this.keys.ShiftLeft || Math.hypot(this.move.x, this.move.y) > 0.95;
    }

    reset() {
        this.move.x = this.move.y = 0;
        this.lookDX = this.lookDY = 0;
        this.firing = this.sprint = this.reloadReq = false;
        const bs = $('btnSprint'); if (bs) bs.classList.remove('on');
        const jb = $('joyBase'); if (jb) jb.style.display = 'none';
    }
}

// ==============================================================================
// Módulo Principal do Jogo
// ==============================================================================
class Game {
    constructor() {
        this.state = 'menu'; // menu, playing, paused, dead
        this.canvas = $('view');
        this.ui = new UI();
        this.input = new Input(this);
        this.ac = null; // AudioContext
        this.clock = null;
        this.renderer = null;
        this.scene = null;
        this.camera = null;
        
        if (typeof THREE === 'undefined') {
            this.showFatalError('Three.js não carregou.');
            return;
        }

        this.initThree();
        this.initEntities();
        this.initMenuListeners();
        this.resize = this.resize.bind(this);
        this.tick = this.tick.bind(this);
        
        window.addEventListener('resize', this.resize);
        this.resize();
        requestAnimationFrame(this.tick); // Começar loop de menu
    }

    initThree() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: false,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 170);
        this.camera.rotation.order = 'YXZ';
        this.scene.add(this.camera);
        this.ray = new THREE.Raycaster();
    }

    initEntities() {
        this.world = new World(this.scene);
        this.player = new Player();
        this.weapon = new Weapon();
        
        // Arma na câmera
        this.gun = new THREE.Mesh(this.world.geo, new THREE.MeshLambertMaterial({ color: 0x222222 }));
        this.gun.scale.set(0.07, 0.1, 0.4);
        this.gun.position.set(0.22, -0.2, -0.45);
        this.camera.add(this.gun);
        
        this.flashM = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffdd66 }));
        this.flashM.position.set(0.22, -0.18, -0.7);
        this.flashM.visible = false;
        this.camera.add(this.flashM);
        this.flashT = 0;
        this.kick = 0;

        // Rastros de tiro
        this.trs = []; this.ti = 0;
        for (let i = 0; i < 6; i++) {
            const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffe9a0 }));
            l.visible = false; l.frustumCulled = false;
            this.scene.add(l);
            this.trs.push({ l, t: 0 });
        }

        // Alvos
        this.targets = [[0, -18, 'static'], [-18, -36, 'static'], [36, -18, 'static'], [-36, 18, 'static'], [-54, -18, 'patrol'], [54, 18, 'patrol'], [18, -54, 'shooter'], [-18, 54, 'shooter']]
            .map(([x, z, type]) => new Target(this.scene, this.world, { x, z, type }));
    }

    initMenuListeners() {
        // Função segura de iniciar (som + tela cheia + jogo)
        const tryStart = async () => {
            // 1. Ativar Áudio (Contexto deve ser iniciado dentro de um evento de usuário)
            try {
                if (!this.ac) {
                    this.ac = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (this.ac.state === 'suspended') {
                    await this.ac.resume();
                }
            } catch (e) { console.warn("Web Audio API não suportada ou bloqueada", e); }

            // 2. Tentar Tela Cheia (Não obrigatório, não deve travar se falhar)
            try {
                const el = document.documentElement;
                const fs = el.requestFullscreen || el.webkitRequestFullscreen;
                if (fs) {
                    await fs.call(el).catch(err => console.warn("Tela cheia bloqueada pelo navegador", err));
                }
            } catch (e) {}

            // 3. Iniciar Lógica do Jogo
            this.startGameLoop();
        };

        const startBtns = ['btnStart', 'btnAgain', 'btnRestart'];
        startBtns.forEach(id => {
            const btn = $(id);
            if(btn) btn.addEventListener('pointerdown', tryStart);
        });

        const btnResume = $('btnResume');
        if(btnResume) btnResume.addEventListener('pointerdown', () => this.resume());
        
        const btnMenu = $('btnMenu');
        if(btnMenu) btnMenu.addEventListener('pointerdown', () => this.menu());
    }

    showFatalError(msg) {
        $('globalErrorMsg').textContent = msg;
        $('globalError').style.display = 'block';
        $('menu').style.display = 'none';
    }

    resize() {
        if(!this.renderer) return;
        const w = innerWidth, h = innerHeight;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    // ==========================================================================
    // Estados do Jogo
    // ==========================================================================
    
    startGameLoop() {
        // Resetar tudo
        this.player.reset();
        this.weapon.reset();
        this.score = 0;
        this.input.reset();
        this.targets.forEach(t => t.reset());
        
        // Mudar estado e UI
        this.state = 'playing';
        document.body.classList.add('playing');
        this.ui.show(null);
        this.gun.visible = true;
        
        if (!this.clock) this.clock = new THREE.Clock();
    }

    pause() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this.input.reset();
        this.ui.show('pause');
    }
    
    resume() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this.ui.show(null);
        // Reiniciar clock para evitar deltaTime gigante após pausa
        if (this.clock) this.clock.getDelta(); 
    }
    
    togglePause() {
        if(this.state === 'playing') this.pause();
        else if(this.state === 'paused') this.resume();
    }

    menu() {
        this.state = 'menu';
        document.body.classList.remove('playing');
        this.gun.visible = false;
        this.ui.show('menu');
        this.input.reset();
    }
    
    gameOver() {
        this.state = 'dead';
        this.input.reset();
        $('finalScore').textContent = this.score;
        this.ui.show('over');
    }

    // ==========================================================================
    // Utilitários de Jogo
    // ==========================================================================
    
    beep(f, d) {
        const c = this.ac;
        if (!c) return;
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
        o.type = 'square';
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f / 3, t + d);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + d);
    }

    tracer(a, b, c) {
        const o = this.trs[this.ti = (this.ti + 1) % this.trs.length], p = o.l.geometry.attributes.position;
        p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z);
        p.needsUpdate = true;
        o.l.material.color.setHex(c);
        o.l.visible = true;
        o.t = 0.08;
    }

    los(x0, z0, x1, z1) { // linha de visão (sem prédio no caminho)
        const a = new THREE.Vector3(x0, 1.5, z0), b = new THREE.Vector3(x1, 1.5, z1), d = b.clone().sub(a), len = d.length();
        this.ray.set(a, d.normalize());
        this.ray.far = len;
        return this.ray.intersectObjects(this.world.solids, false).length === 0;
    }

    // ==========================================================================
    // Ação de Disparo
    // ==========================================================================
    fire() {
        const w = this.weapon;
        if (w.mag <= 0) {
            w.cd = 0.25;
            if (w.startReload()) { this.ui.toast('Recarregando…'); this.beep(300, 0.1); }
            else { this.ui.toast('Sem munição!'); this.beep(900, 0.04); }
            return;
        }
        w.mag--;
        w.cd = CFG.weapon.delay;
        this.player.recoil += CFG.weapon.recoil;
        this.kick = 1;
        this.flashT = 0.04;
        this.beep(220, 0.1);
        this.camera.updateMatrixWorld(true);
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const objs = this.world.solids.slice();
        this.targets.forEach(t => { if (!t.dead) objs.push(...t.hit); });
        this.ray.set(this.camera.position, dir);
        this.ray.far = CFG.weapon.range;
        const h = this.ray.intersectObjects(objs, false)[0], muzzle = new THREE.Vector3();
        this.flashM.getWorldPosition(muzzle);
        const end = h ? h.point : this.camera.position.clone().addScaledVector(dir, 60);
        this.tracer(muzzle, end, 0xffe9a0);
        if (h && h.object.userData.t) {
            const t = h.object.userData.t, head = h.object.userData.p === 'head', killed = t.damage(head ? CFG.weapon.head : CFG.weapon.body);
            this.ui.flash('hitmark', killed); this.beep(700, 0.05);
            if (killed) {
                this.score += head ? 150 : 100;
                w.reserve += CFG.target.killAmmo;
                this.player.hp = Math.min(CFG.player.hp, this.player.hp + CFG.target.killHp);
            }
        }
        if (w.mag === 0 && w.startReload()) this.ui.toast('Recarregando…');
    }

    enemyShoot(p) {
        const pl = this.player.pos, from = new THREE.Vector3(p.x, 1.5, p.z), to = new THREE.Vector3(pl.x, 1.4, pl.z);
        const hit = Math.random() < CFG.target.hit;
        if (!hit) to.add(new THREE.Vector3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3));
        this.tracer(from, to, 0xff5544); this.beep(160, 0.12);
        if (hit) {
            this.player.hp = Math.max(0, this.player.hp - CFG.target.dmg); this.ui.flash('dmg');
            if (this.player.hp <= 0) { this.player.alive = false; this.gameOver(); }
        }
    }

    // ==========================================================================
    // Loop Principal
    // ==========================================================================
    update(dt) {
        const inp = this.input, w = this.weapon;
        this.player.update(dt, inp, this.world);
        if (inp.reloadReq) {
            inp.reloadReq = false;
            if (w.startReload()) { this.ui.toast('Recarregando…'); this.beep(300, 0.1); }
        }
        w.update(dt);
        if (inp.firing && w.canFire()) this.fire();
        this.targets.forEach(t => t.update(dt, this));
        for (const o of this.trs) if (o.l.visible && (o.t -= dt) <= 0) o.l.visible = false;
        this.flashT -= dt; this.flashM.visible = this.flashT > 0;
        this.kick = Math.max(0, this.kick - dt * 8);
        this.gun.position.z = -0.45 + this.kick * 0.06;
        this.gun.rotation.x += ((w.reloading ? -0.7 : 0) - this.gun.rotation.x) * Math.min(1, dt * 10);
        this.ui.hud(this.player, w, this.score);
    }
    
    tick() {
        requestAnimationFrame(this.tick);
        const dt = this.clock ? Math.min(this.clock.getDelta(), 0.05) : 0.016;
        const c = this.camera, p = this.player;

        if (this.state === 'playing') {
            this.update(dt);
            c.position.set(p.pos.x, CFG.player.eye + Math.sin(p.bob) * 0.04, p.pos.z);
            c.rotation.set(p.pitch + p.recoil, p.yaw, 0);
        } else if (this.state === 'menu' || this.state === 'dead') { // câmera orbita a cidade
            this.orbit += dt * 0.12;
            c.position.set(Math.cos(this.orbit) * 75, 24, Math.sin(this.orbit) * 75);
            c.lookAt(0, 4, 0);
            this.gun.visible = false;
        }
        if(this.renderer && this.scene && c) {
            this.renderer.render(this.scene, c);
        }
    }
}

// =========================================
