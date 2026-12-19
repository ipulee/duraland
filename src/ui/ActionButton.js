export class ActionButton {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.offsetX = options.offsetX !== undefined ? options.offsetX : 80;
        this.offsetY = options.offsetY !== undefined ? options.offsetY : 80;
        this.x = options.x || (scene.scale.width - this.offsetX);
        this.y = options.y || (scene.scale.height - this.offsetY);
        this.radius = options.radius || 35;
        this.onPress = options.onPress || (() => {});
        this.emoji = options.emoji || null;
        this.textureKey = options.textureKey || `action_btn_${this.radius}_${this.emoji ? 'circle' : 'axe'}`;
        
        this.createButton();
        this.setActiveState(false);
    }
    
    createButton() {
        if (!this.scene.textures.exists(this.textureKey)) {
            this.graphics = this.scene.add.graphics();
            this.graphics.fillStyle(0xffffff, 0.4);
            this.graphics.fillCircle(this.radius, this.radius, this.radius);
            
            if (!this.emoji) {
                this.graphics.lineStyle(3, 0xffffff, 0.8);
                this.graphics.beginPath();
                this.graphics.moveTo(this.radius - 8, this.radius + 8);
                this.graphics.lineTo(this.radius + 8, this.radius - 8);
                this.graphics.moveTo(this.radius + 8, this.radius - 8);
                this.graphics.lineTo(this.radius + 12, this.radius - 12);
                this.graphics.moveTo(this.radius + 8, this.radius - 8);
                this.graphics.lineTo(this.radius + 4, this.radius - 12);
                this.graphics.strokePath();
            }
            this.graphics.generateTexture(this.textureKey, this.radius * 2, this.radius * 2);
            this.graphics.destroy();
        }
        
        this.button = this.scene.add.sprite(this.x, this.y, this.textureKey);
        this.button.setScrollFactor(0);
        this.button.setDepth(1000);
        this.button.setInteractive({ useHandCursor: true });
        this.button.setAlpha(0.4);

        if (this.emoji) {
            this.iconText = this.scene.add.text(this.x, this.y, this.emoji, {
                fontSize: `${Math.round(this.radius * 0.9)}px`
            }).setOrigin(0.5).setScrollFactor(0).setDepth(1001).setAlpha(0.4);
        }

        this.contextLabel = this.scene.add.text(this.x, this.y - this.radius - 8, '', {
            fontSize: '10px',
            fontStyle: 'bold',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setScrollFactor(0).setDepth(1002).setVisible(false);
        
        this.button.on('pointerdown', (pointer, localX, localY, e) => {
            if (e) e.stopPropagation();
            this.onPress();
            const targets = [this.button];
            if (this.iconText) targets.push(this.iconText);
            this.scene.tweens.add({
                targets,
                scaleX: 0.9,
                scaleY: 0.9,
                duration: 50,
                yoyo: true,
                ease: 'Power2'
            });
        });
        
        this.handleResize = (gameSize) => {
            this.x = gameSize.width - this.offsetX;
            this.y = gameSize.height - this.offsetY;
            if (this.button) this.button.setPosition(this.x, this.y);
            if (this.iconText) this.iconText.setPosition(this.x, this.y);
            if (this.contextLabel) this.contextLabel.setPosition(this.x, this.y - this.radius - 8);
        };
        this.scene.scale.on('resize', this.handleResize);
    }
    
    setActiveState(active, tintColor = 0x88ff88) {
        this.isActive = active;
        if (this.button) {
            this.button.setAlpha(active ? 1.0 : 0.4);
            if (active) {
                this.button.setTint(tintColor);
            } else {
                this.button.clearTint();
            }
        }
        if (this.iconText) {
            this.iconText.setAlpha(active ? 1.0 : 0.4);
        }
    }

    setContext(active, label = '', tintColor = 0x88ff88) {
        this.setActiveState(active, tintColor);
        if (this.contextLabel) {
            if (active && label) {
                this.contextLabel.setText(label);
                this.contextLabel.setVisible(this.button ? this.button.visible : true);
            } else {
                this.contextLabel.setText('');
                this.contextLabel.setVisible(false);
            }
        }
    }

    setVisible(visible) {
        if (this.button) this.button.setVisible(visible);
        if (this.iconText) this.iconText.setVisible(visible);
        if (this.contextLabel) {
            this.contextLabel.setVisible(visible && Boolean(this.contextLabel.text));
        }
    }
    
    destroy() {
        this.scene.scale.off('resize', this.handleResize);
        if (this.button) this.button.destroy();
        if (this.iconText) this.iconText.destroy();
        if (this.contextLabel) this.contextLabel.destroy();
        this.button = null;
        this.iconText = null;
        this.contextLabel = null;
    }
}
