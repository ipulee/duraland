import BootScene from './scenes/BootScene.js';
import { WorldScene } from './scenes/WorldScene.js';

// Utility functions for fullscreen and orientation handling
async function enterLandscapeFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch (err) {
    console.warn('Orientation lock error:', err);
  }
}

async function exitFullscreenMode() {
  try {
    if (screen.orientation && screen.orientation.unlock) {
      screen.orientation.unlock();
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }
  } catch (err) {
    console.warn('Exit fullscreen error:', err);
  }
}

const config = {
    type: Phaser.CANVAS,
    banner: false,
    resolution: 1,
    render: {
      antialias: false
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 960,
        height: 540,
    },
    input: {
        activePointers: 3
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
            debug: false
        }
    },
    disableContextMenu: true,
    scene: [BootScene, WorldScene]
};

const game = new Phaser.Game(config);

// Fullscreen button handler
const fsBtn = document.getElementById('fullscreen-btn');
if (fsBtn) {
  fsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      enterLandscapeFullscreen();
    } else {
      exitFullscreenMode();
    }
  });
}

// Force landscape button handler (in rotate warning)
const forceLandscapeBtn = document.getElementById('force-landscape-btn');
if (forceLandscapeBtn) {
  forceLandscapeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    enterLandscapeFullscreen();
  });
}

// Update fullscreen button icon on fullscreen change
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    // Exited fullscreen - unlock orientation
    if (screen.orientation && screen.orientation.unlock) {
      screen.orientation.unlock();
    }
    fsBtn.textContent = '⛶';
  } else {
    // Entered fullscreen
    fsBtn.textContent = '⤢';
  }
});

// Request fullscreen and lock orientation on first user interaction (canvas click)
window.addEventListener('click', () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        enterLandscapeFullscreen();
    }
}, { once: true });
