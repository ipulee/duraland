export class VirtualJoystick {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.x = options.x || 100;
        this.y = options.y || scene.scale.height - 100;
        this.baseRadius = options.baseRadius || 60;
        this.knobRadius = options.knobRadius || 30;
        
        this.vector = { x: 0, y: 0 };
        this.isActive = false;
        this.pointerId = null;
        
        this.createGraphics();
        this.setupInput();
    }
    
    createGraphics() {
        // Base ring - create ONCE as a sprite for zero allocation
        this.base = this.scene.add.circle(this.x, this.y, this.baseRadius, 0xffffff, 0.3);
        this.base.setStrokeStyle(2, 0xffffff, 0.5);
        this.base.setScrollFactor(0);
        this.base.setDepth(3000);
        
        // Knob - create ONCE as a sprite
        this.knob = this.scene.add.circle(this.x, this.y, this.knobRadius, 0xffffff, 0.8);
        this.knob.setScrollFactor(0);
        this.knob.setDepth(3001);
    }
    
    setupInput() {
        this.scene.input.on('pointerdown', this.onPointerDown, this);
        this.scene.input.on('pointermove', this.onPointerMove, this);
        this.scene.input.on('pointerup', this.onPointerUp, this);
        this.scene.input.on('pointerupoutside', this.onPointerUp, this);
    }
    
    onPointerDown(pointer) {
        if (this.enabled === false) return;
        
        // Check if pointer is within base radius
        const dx = pointer.x - this.x;
        const dy = pointer.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= this.baseRadius && !this.isActive) {
            this.isActive = true;
            this.pointerId = pointer.id;
            this.updateKnob(pointer);
        }
    }
    
    onPointerMove(pointer) {
        if (this.isActive && pointer.id === this.pointerId) {
            this.updateKnob(pointer);
        }
    }
    
    onPointerUp(pointer) {
        if (this.isActive && pointer.id === this.pointerId) {
            this.reset();
        }
    }
    
    updateKnob(pointer) {
        let dx = pointer.x - this.x;
        let dy = pointer.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Clamp to base radius
        if (distance > this.baseRadius) {
            const ratio = this.baseRadius / distance;
            dx *= ratio;
            dy *= ratio;
        }
        
        // Update knob position - ONLY move existing object, NO redraw
        this.knob.setPosition(this.x + dx, this.y + dy);
        
        // Calculate normalized vector
        this.vector.x = dx / this.baseRadius;
        this.vector.y = dy / this.baseRadius;
    }
    
    reset() {
        this.isActive = false;
        this.pointerId = null;
        this.vector.x = 0;
        this.vector.y = 0;
        
        // Reset knob to center - ONLY move existing object
        this.knob.setPosition(this.x, this.y);
    }
    
    setEnabled(enabled) {
        this.enabled = enabled;
        if (this.base) this.base.setVisible(enabled);
        if (this.knob) this.knob.setVisible(enabled);
        if (!enabled) this.reset();
    }

    getVector() {
        return this.vector;
    }
    
    destroy() {
        this.scene.input.off('pointerdown', this.onPointerDown, this);
        this.scene.input.off('pointermove', this.onPointerMove, this);
        this.scene.input.off('pointerup', this.onPointerUp, this);
        this.scene.input.off('pointerupoutside', this.onPointerUp, this);
        
        this.base.destroy();
        this.knob.destroy();
    }
}
