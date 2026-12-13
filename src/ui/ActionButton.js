export class ActionButton {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.x = options.x || scene.scale.width - 80;
        this.y = options.y || scene.scale.height - 80;
        this.radius = options.radius || 35;
        this.onPress = options.onPress || (() => {});
        
        this.createButton();
        this.setActiveState(false);
    }
    
    createButton() {
        // Create graphics for the button
        this.graphics = this.scene.add.graphics();
        
        // Draw base circle (semi-transparent)
        this.graphics.fillStyle(0xffffff, 0.4);
        this.graphics.fillCircle(0, 0, this.radius);
        
        // Draw icon (axe/pickaxe symbol)
        this.graphics.lineStyle(3, 0xffffff, 0.8);
        // Simple axe icon
        this.graphics.beginPath();
        this.graphics.moveTo(-8, 8);
        this.graphics.lineTo(8, -8);
        this.graphics.moveTo(8, -8);
        this.graphics.lineTo(12, -12);
        this.graphics.moveTo(8, -8);
        this.graphics.lineTo(4, -12);
        this.graphics.strokePath();
        
        // Generate texture from graphics
        const textureKey = 'action_button_texture';
        if (!this.scene.textures.exists(textureKey)) {
            this.graphics.generateTexture(textureKey, this.radius * 2, this.radius * 2);
        }
        this.graphics.destroy();
        
        // Create interactive sprite
        this.button = this.scene.add.sprite(this.x, this.y, textureKey);
        this.button.setScrollFactor(0);
        this.button.setDepth(1000); // Same depth as VirtualJoystick
        this.button.setInteractive({ useHandCursor: true });
        this.button.setAlpha(0.4);
        
        // Handle pointer events
        this.button.on('pointerdown', () => {
            this.onPress();
            // Visual feedback
            this.scene.tweens.add({
                targets: this.button,
                scaleX: 0.9,
                scaleY: 0.9,
                duration: 50,
                yoyo: true,
                ease: 'Power2'
            });
        });
        
        // Handle resize
        this.handleResize = (gameSize) => {
            this.x = gameSize.width - 80;
            this.y = gameSize.height - 80;
            this.button.setPosition(this.x, this.y);
        };
        this.scene.scale.on('resize', this.handleResize);
    }
    
    setActiveState(active) {
        this.isActive = active;
        this.button.setAlpha(active ? 1.0 : 0.4);
        
        // Optional: change color when active
        if (active) {
            this.button.setTint(0x88ff88);
        } else {
            this.button.clearTint();
        }
    }
    
    destroy() {
        this.scene.scale.off('resize', this.handleResize);
        if (this.button) this.button.destroy();
    }
}
