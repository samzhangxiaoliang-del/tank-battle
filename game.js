const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 26;
const COLS = 30;
const ROWS = 24;
const CANVAS_WIDTH = COLS * TILE_SIZE;
const CANVAS_HEIGHT = ROWS * TILE_SIZE;

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

let gameRunning = false;
let gamePaused = false;
let score = 0;
let lives = 3;
let level = 1;
let enemyCount = 0;
let maxEnemies = 4;
let enemiesKilled = 0;
let enemiesToKill = 20;

const DIR_UP = 0;
const DIR_RIGHT = 1;
const DIR_DOWN = 2;
const DIR_LEFT = 3;

const TILE_EMPTY = 0;
const TILE_BRICK = 1;
const TILE_STEEL = 2;
const TILE_WATER = 3;
const TILE_GRASS = 4;
const TILE_BASE = 5;

let map = [];
let bullets = [];
let particles = [];
let player = null;
let enemies = [];
let spawnTimer = 0;
let spawnInterval = 120;
let enemySpawned = 0;

const keys = {};

class Tank {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = TILE_SIZE;
        this.height = TILE_SIZE;
        this.type = type; // 'player' or 'enemy'
        this.direction = DIR_UP;
        this.speed = type === 'player' ? 2 : 1;
        this.bulletSpeed = type === 'player' ? 5 : 3;
        this.color = type === 'player' ? '#4ecdc4' : '#ff6b6b';
        this.shootCooldown = 0;
        this.maxCooldown = type === 'player' ? 15 : 60;
        this.moving = false;
        this.alive = true;
    }

    move() {
        if (!this.alive) return;

        let dx = 0, dy = 0;
        switch (this.direction) {
            case DIR_UP: dy = -this.speed; break;
            case DIR_DOWN: dy = this.speed; break;
            case DIR_LEFT: dx = -this.speed; break;
            case DIR_RIGHT: dx = this.speed; break;
        }

        const newX = this.x + dx;
        const newY = this.y + dy;

        if (!this.checkCollision(newX, newY)) {
            this.x = newX;
            this.y = newY;
        }

        this.x = Math.max(0, Math.min(CANVAS_WIDTH - this.width, this.x));
        this.y = Math.max(0, Math.min(CANVAS_HEIGHT - this.height, this.y));
    }

    checkCollision(x, y) {
        const points = [
            {x: x, y: y},
            {x: x + this.width - 1, y: y},
            {x: x, y: y + this.height - 1},
            {x: x + this.width - 1, y: y + this.height - 1}
        ];

        for (let p of points) {
            const col = Math.floor(p.x / TILE_SIZE);
            const row = Math.floor(p.y / TILE_SIZE);
            if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return true;
            const tile = map[row][col];
            if (tile === TILE_BRICK || tile === TILE_STEEL || tile === TILE_WATER) return true;
        }

        if (this.type === 'player') {
            for (let enemy of enemies) {
                if (enemy.alive && this.intersects(x, y, enemy)) return true;
            }
        } else {
            if (player && player.alive && this.intersects(x, y, player)) return true;
            for (let other of enemies) {
                if (other !== this && other.alive && this.intersects(x, y, other)) return true;
            }
        }

        return false;
    }

    intersects(x, y, other) {
        return x < other.x + other.width && x + this.width > other.x &&
               y < other.y + other.height && y + this.height > other.y;
    }

    shoot() {
        if (this.shootCooldown > 0 || !this.alive) return;
        this.shootCooldown = this.maxCooldown;

        let bx = this.x + this.width / 2;
        let by = this.y + this.height / 2;
        bullets.push(new Bullet(bx, by, this.direction, this.type, this.bulletSpeed));
    }

    update() {
        if (this.shootCooldown > 0) this.shootCooldown--;
    }

    draw() {
        if (!this.alive) return;

        ctx.save();

        // 坦克主体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 2, this.y + 2, this.width - 4, this.height - 4);

        // 坦克边框
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x + 2, this.y + 2, this.width - 4, this.height - 4);

        // 炮塔
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        ctx.fillStyle = this.type === 'player' ? '#2d8b84' : '#cc5555';
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();

        // 炮管
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        switch (this.direction) {
            case DIR_UP: ctx.lineTo(cx, cy - 12); break;
            case DIR_DOWN: ctx.lineTo(cx, cy + 12); break;
            case DIR_LEFT: ctx.lineTo(cx - 12, cy); break;
            case DIR_RIGHT: ctx.lineTo(cx + 12, cy); break;
        }
        ctx.stroke();

        // 履带
        ctx.fillStyle = '#333';
        if (this.direction === DIR_UP || this.direction === DIR_DOWN) {
            ctx.fillRect(this.x, this.y + 2, 4, this.height - 4);
            ctx.fillRect(this.x + this.width - 4, this.y + 2, 4, this.height - 4);
        } else {
            ctx.fillRect(this.x + 2, this.y, this.width - 4, 4);
            ctx.fillRect(this.x + 2, this.y + this.height - 4, this.width - 4, 4);
        }

        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, direction, owner, speed) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.owner = owner;
        this.speed = speed;
        this.width = 4;
        this.height = 4;
        this.alive = true;
    }

    update() {
        switch (this.direction) {
            case DIR_UP: this.y -= this.speed; break;
            case DIR_DOWN: this.y += this.speed; break;
            case DIR_LEFT: this.x -= this.speed; break;
            case DIR_RIGHT: this.x += this.speed; break;
        }

        if (this.x < 0 || this.x > CANVAS_WIDTH || this.y < 0 || this.y > CANVAS_HEIGHT) {
            this.alive = false;
            return;
        }

        this.checkMapCollision();
        this.checkTankCollision();
    }

    checkMapCollision() {
        const points = [
            {x: this.x, y: this.y},
            {x: this.x + this.width, y: this.y},
            {x: this.x, y: this.y + this.height},
            {x: this.x + this.width, y: this.y + this.height}
        ];

        for (let p of points) {
            const col = Math.floor(p.x / TILE_SIZE);
            const row = Math.floor(p.y / TILE_SIZE);
            if (col < 0 || col >= COLS || row < 0 || row >= ROWS) continue;

            const tile = map[row][col];
            if (tile === TILE_BRICK) {
                map[row][col] = TILE_EMPTY;
                createExplosion(col * TILE_SIZE + TILE_SIZE/2, row * TILE_SIZE + TILE_SIZE/2, '#d4a574');
                this.alive = false;
                return;
            } else if (tile === TILE_STEEL) {
                if (this.owner === 'player') {
                    createExplosion(this.x, this.y, '#888');
                }
                this.alive = false;
                return;
            } else if (tile === TILE_BASE) {
                map[row][col] = TILE_EMPTY;
                createExplosion(col * TILE_SIZE + TILE_SIZE/2, row * TILE_SIZE + TILE_SIZE/2, '#ff4444');
                this.alive = false;
                gameOver();
                return;
            }
        }
    }

    checkTankCollision() {
        if (this.owner === 'player') {
            for (let enemy of enemies) {
                if (enemy.alive && this.intersects(enemy)) {
                    enemy.alive = false;
                    this.alive = false;
                    createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, '#ff6b6b');
                    score += 100;
                    enemiesKilled++;
                    updateUI();
                    return;
                }
            }
        } else {
            if (player && player.alive && this.intersects(player)) {
                this.alive = false;
                createExplosion(player.x + player.width/2, player.y + player.height/2, '#4ecdc4');
                player.alive = false;
                lives--;
                updateUI();
                if (lives > 0) {
                    setTimeout(() => respawnPlayer(), 1000);
                } else {
                    gameOver();
                }
                return;
            }
        }
    }

    intersects(tank) {
        return this.x < tank.x + tank.width && this.x + this.width > tank.x &&
               this.y < tank.y + tank.height && this.y + this.height > tank.y;
    }

    draw() {
        ctx.fillStyle = this.owner === 'player' ? '#ffff00' : '#ff8800';
        ctx.fillRect(this.x - 2, this.y - 2, this.width, this.height);
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.life = 20;
        this.maxLife = 20;
        this.color = color;
        this.size = Math.random() * 4 + 2;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.size *= 0.95;
    }

    draw() {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function generateMap() {
    map = [];
    for (let row = 0; row < ROWS; row++) {
        map[row] = [];
        for (let col = 0; col < COLS; col++) {
            if (row === 0 || row === ROWS - 1 || col === 0 || col === COLS - 1) {
                map[row][col] = TILE_STEEL;
            } else {
                map[row][col] = TILE_EMPTY;
            }
        }
    }

    // 基地
    const baseCol = Math.floor(COLS / 2);
    const baseRow = ROWS - 3;
    for (let r = baseRow; r < baseRow + 2; r++) {
        for (let c = baseCol - 1; c <= baseCol + 1; c++) {
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                map[r][c] = TILE_BASE;
            }
        }
    }

    // 随机生成砖墙和钢墙
    const wallCount = 80 + level * 10;
    for (let i = 0; i < wallCount; i++) {
        const col = Math.floor(Math.random() * (COLS - 4)) + 2;
        const row = Math.floor(Math.random() * (ROWS - 6)) + 2;
        if (map[row][col] === TILE_EMPTY) {
            const isSteel = Math.random() < 0.2;
            map[row][col] = isSteel ? TILE_STEEL : TILE_BRICK;
        }
    }

    // 确保玩家出生区域畅通
    for (let r = ROWS - 5; r < ROWS - 1; r++) {
        for (let c = Math.floor(COLS/2) - 3; c <= Math.floor(COLS/2) + 3; c++) {
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                if (map[r][c] !== TILE_BASE) {
                    map[r][c] = TILE_EMPTY;
                }
            }
        }
    }

    // 确保敌人出生区域畅通
    for (let r = 1; r < 5; r++) {
        for (let c = 1; c < COLS - 1; c++) {
            if (map[r][c] !== TILE_STEEL) {
                map[r][c] = TILE_EMPTY;
            }
        }
    }
}

function drawMap() {
    if (!map || map.length === 0) return;
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const x = col * TILE_SIZE;
            const y = row * TILE_SIZE;

            switch (map[row][col]) {
                case TILE_BRICK:
                    ctx.fillStyle = '#c4916c';
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                    ctx.strokeStyle = '#8b6f47';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
                    ctx.beginPath();
                    ctx.moveTo(x + TILE_SIZE/2, y);
                    ctx.lineTo(x + TILE_SIZE/2, y + TILE_SIZE);
                    ctx.moveTo(x, y + TILE_SIZE/2);
                    ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE/2);
                    ctx.stroke();
                    break;
                case TILE_STEEL:
                    ctx.fillStyle = '#7a7a8a';
                    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                    ctx.strokeStyle = '#aaa';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                    break;
                case TILE_BASE:
                    ctx.fillStyle = '#ff4444';
                    ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                    ctx.fillStyle = '#fff';
                    ctx.font = '10px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('基', x + TILE_SIZE/2, y + TILE_SIZE/2 + 4);
                    break;
            }
        }
    }
}

function spawnEnemy() {
    if (enemies.length >= maxEnemies) return;
    if (enemySpawned >= enemiesToKill) return;

    const spawnPoints = [
        {x: TILE_SIZE * 2, y: TILE_SIZE * 2},
        {x: TILE_SIZE * (COLS - 3), y: TILE_SIZE * 2},
        {x: TILE_SIZE * Math.floor(COLS / 2), y: TILE_SIZE * 2}
    ];

    const spawn = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];

    // 检查出生点是否被占用
    let occupied = false;
    for (let enemy of enemies) {
        if (enemy.alive && Math.abs(enemy.x - spawn.x) < TILE_SIZE * 2 && Math.abs(enemy.y - spawn.y) < TILE_SIZE * 2) {
            occupied = true;
            break;
        }
    }

    if (!occupied) {
        const enemy = new Tank(spawn.x, spawn.y, 'enemy');
        enemy.speed = 0.8 + level * 0.15;
        enemy.bulletSpeed = 2 + level * 0.3;
        enemy.maxCooldown = Math.max(30, 60 - level * 5);
        enemies.push(enemy);
        enemySpawned++;
    }
}

function respawnPlayer() {
    player = new Tank(CANVAS_WIDTH / 2 - TILE_SIZE / 2, CANVAS_HEIGHT - TILE_SIZE * 3, 'player');
}

function updateEnemies() {
    for (let enemy of enemies) {
        if (!enemy.alive) continue;

        // AI: 随机移动
        if (Math.random() < 0.03) {
            enemy.direction = Math.floor(Math.random() * 4);
        }

        // AI: 偶尔向玩家方向移动
        if (player && player.alive && Math.random() < 0.1) {
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            if (Math.abs(dx) > Math.abs(dy)) {
                enemy.direction = dx > 0 ? DIR_RIGHT : DIR_LEFT;
            } else {
                enemy.direction = dy > 0 ? DIR_DOWN : DIR_UP;
            }
        }

        enemy.move();
        enemy.update();

        // AI: 随机射击
        if (Math.random() < 0.02) {
            enemy.shoot();
        }

        // AI: 朝玩家方向射击
        if (player && player.alive && Math.random() < 0.05) {
            const dx = Math.abs(player.x - enemy.x);
            const dy = Math.abs(player.y - enemy.y);
            if ((dx < TILE_SIZE && dy < CANVAS_HEIGHT) || (dy < TILE_SIZE && dx < CANVAS_WIDTH)) {
                enemy.shoot();
            }
        }
    }

    enemies = enemies.filter(e => e.alive);
}

function updateBullets() {
    for (let bullet of bullets) {
        bullet.update();
    }
    bullets = bullets.filter(b => b.alive);
}

function updateParticles() {
    for (let p of particles) {
        p.update();
    }
    particles = particles.filter(p => p.life > 0);
}

function updateUI() {
    document.getElementById('score').textContent = `得分: ${score}`;
    document.getElementById('lives').textContent = `生命: ${lives}`;
    document.getElementById('level').textContent = `关卡: ${level}`;
    document.getElementById('enemies').textContent = `剩余敌人: ${enemiesToKill - enemiesKilled}`;
}

function nextLevel() {
    level++;
    enemiesKilled = 0;
    enemySpawned = 0;
    enemiesToKill = 15 + level * 5;
    maxEnemies = Math.min(8, 4 + Math.floor(level / 2));
    spawnInterval = Math.max(60, 120 - level * 10);
    bullets = [];
    particles = [];
    enemies = [];
    generateMap();
    respawnPlayer();
    updateUI();
}

function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = `最终得分: ${score}`;
    document.getElementById('finalLevel').textContent = `到达关卡: ${level}`;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

function startGame() {
    score = 0;
    lives = 3;
    level = 1;
    enemiesKilled = 0;
    enemySpawned = 0;
    enemiesToKill = 15;
    maxEnemies = 4;
    spawnInterval = 120;
    bullets = [];
    particles = [];
    enemies = [];

    generateMap();
    respawnPlayer();
    updateUI();

    gameRunning = true;
    gamePaused = false;
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
}

function gameLoop() {
    if (gameRunning && !gamePaused) {
        // 玩家输入
        if (player && player.alive) {
            if (keys['KeyW'] || keys['ArrowUp']) {
                player.direction = DIR_UP;
                player.move();
            } else if (keys['KeyS'] || keys['ArrowDown']) {
                player.direction = DIR_DOWN;
                player.move();
            } else if (keys['KeyA'] || keys['ArrowLeft']) {
                player.direction = DIR_LEFT;
                player.move();
            } else if (keys['KeyD'] || keys['ArrowRight']) {
                player.direction = DIR_RIGHT;
                player.move();
            }
            if (keys['Space']) {
                player.shoot();
            }
            player.update();
        }

        // 生成敌人
        spawnTimer++;
        if (spawnTimer >= spawnInterval) {
            spawnTimer = 0;
            spawnEnemy();
        }

        updateEnemies();
        updateBullets();
        updateParticles();

        // 检查是否过关
        if (enemiesKilled >= enemiesToKill && enemies.length === 0) {
            nextLevel();
        }
    }

    // 绘制
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawMap();

    for (let bullet of bullets) {
        bullet.draw();
    }

    for (let enemy of enemies) {
        enemy.draw();
    }

    if (player) {
        player.draw();
    }

    for (let p of particles) {
        p.draw();
    }

    // 暂停提示
    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 36px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.fillText('游戏暂停', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }

    requestAnimationFrame(gameLoop);
}

// 事件监听
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;

    if (e.code === 'KeyP') {
        gamePaused = !gamePaused;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// 启动游戏循环
requestAnimationFrame(gameLoop);
