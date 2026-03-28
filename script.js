/**
 * Zen Snake - Core Game Logic
 * A minimalist and modern implementation of the classic Snake game.
 */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const startBtn = document.getElementById('start-btn');

// Game constants
const GRID_SIZE = 20;
const TILE_COUNT = 20;
const CANVAS_SIZE = GRID_SIZE * TILE_COUNT;
const INITIAL_SPEED = 120; // ms
const SPEED_INCREMENT = 1.5;

// Audio System (Web Audio API)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, type, duration, volume = 0.1) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sounds = {
    eat: () => playSound(600, 'sine', 0.1),
    gameOver: () => {
        playSound(300, 'sawtooth', 0.5, 0.05);
        setTimeout(() => playSound(150, 'sawtooth', 0.3, 0.05), 100);
    },
    start: () => {
        playSound(400, 'sine', 0.1);
        setTimeout(() => playSound(600, 'sine', 0.1), 50);
        setTimeout(() => playSound(800, 'sine', 0.2), 100);
    }
};

// Game state
let snake = [];
let food = { x: 0, y: 0 };
let dx = 0;
let dy = 0;
let nextDx = 0;
let nextDy = 0;
let score = 0;
let highScore = localStorage.getItem('zen-snake-high-score') || 0;
let gameRunning = false;
let gameSpeed = INITIAL_SPEED;
let lastRenderTime = 0;

// Initialize canvas
canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;
highScoreElement.textContent = highScore;

/**
 * Start a new game
 */
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 10, y: 11 },
        { x: 10, y: 12 }
    ];
    dx = 0;
    dy = -1;
    nextDx = 0;
    nextDy = -1;
    score = 0;
    gameSpeed = INITIAL_SPEED;
    scoreElement.textContent = score;
    spawnFood();
    overlay.classList.add('hidden');
    gameRunning = true;
    sounds.start();
    requestAnimationFrame(gameLoop);
}

/**
 * Handle game over
 */
function gameOver() {
    gameRunning = false;
    sounds.gameOver();
    overlay.classList.remove('hidden');
    overlayTitle.textContent = 'GAME OVER';
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('zen-snake-high-score', highScore);
        highScoreElement.textContent = highScore;
        overlayTitle.textContent = 'NEW BEST!';
    }
}

/**
 * Spawn food at random location
 */
function spawnFood() {
    food = {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT)
    };
    // Check if food spawned on snake
    if (snake.some(segment => segment.x === food.x && segment.y === food.y)) {
        spawnFood();
    }
}

/**
 * Main game loop
 */
function gameLoop(currentTime) {
    if (!gameRunning) return;

    requestAnimationFrame(gameLoop);

    const secondsSinceLastRender = currentTime - lastRenderTime;
    if (secondsSinceLastRender < gameSpeed) return;

    lastRenderTime = currentTime;
    update();
    draw();
}

/**
 * Update game state
 */
function update() {
    // Update direction based on last input
    dx = nextDx;
    dy = nextDy;

    // Movement logic
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
        return;
    }

    // Self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    // Food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.textContent = score;
        gameSpeed = Math.max(60, gameSpeed - SPEED_INCREMENT);
        spawnFood();
        sounds.eat();
    } else {
        snake.pop();
    }
}

/**
 * Draw game state
 */
function draw() {
    // Clear canvas
    ctx.fillStyle = '#141624'; // Matches --surface-color
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines (subtle)
    ctx.strokeStyle = '#1e2133';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
    }

    // Draw snake
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        ctx.fillStyle = isHead ? '#2ecc71' : '#27ae60';
        
        // Add rounded corners and glow effect
        const radius = isHead ? 6 : 4;
        const x = segment.x * GRID_SIZE + 2;
        const y = segment.y * GRID_SIZE + 2;
        const size = GRID_SIZE - 4;

        if (isHead) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#2ecc71';
        } else {
            ctx.shadowBlur = 0;
        }

        drawRoundedRect(ctx, x, y, size, size, radius);
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    // Draw food
    ctx.fillStyle = '#f39c12';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#f39c12';
    const foodX = food.x * GRID_SIZE + GRID_SIZE / 2;
    const foodY = food.y * GRID_SIZE + GRID_SIZE / 2;
    ctx.beginPath();
    ctx.arc(foodX, foodY, GRID_SIZE / 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
}

/**
 * Utility for rounded rectangles
 */
function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

/**
 * Input handling
 */
window.addEventListener('keydown', e => {
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (dy !== 1) { nextDx = 0; nextDy = -1; }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (dy !== -1) { nextDx = 0; nextDy = 1; }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (dx !== 1) { nextDx = -1; nextDy = 0; }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (dx !== -1) { nextDx = 1; nextDy = 0; }
            break;
        case ' ':
            if (!gameRunning) initGame();
            break;
    }
});

startBtn.addEventListener('click', initGame);

// Show initial overlay
overlayTitle.textContent = 'ZEN SNAKE';
overlayTitle.style.background = 'linear-gradient(to right, #2ecc71, #27ae60)';
overlayTitle.style.webkitBackgroundClip = 'text';
overlayTitle.style.webkitTextFillColor = 'transparent';
overlay.classList.remove('hidden');
