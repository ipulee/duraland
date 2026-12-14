export class RadialMenu {
    constructor(scene) {
        this.scene = scene;
        this.elements = [];
        this.targetNode = null;
        this.player = null;
        this.refreshTimer = null;
    }
    
    show(node, player, onSelectCallback) {
        this.hide();
        
        this.targetNode = node;
        this.player = player;
        const total = node.resources.length;
        
        if (total === 0) return;
        
        // Position radial center higher for tall nodes (trees) so menu sits at visual center
        // Campfire uses same center as rocks
        const centerY = node.type === 'tree' ? node.y - 34 : node.y - 16;
        
        for (let i = 0; i < total; i++) {
            const item = node.resources[i];
            this.renderItemButton(node, item, i, total, onSelectCallback, centerY);
        }
        
        // Start refresh timer for live cooldown/queue updates
        this.refreshTimer = this.scene.time.addEvent({
            delay: 500,
            loop: true,
            callback: () => this.refreshUI(onSelectCallback)
        });
    }
    
    renderItemButton(node, item, index, total, onSelectCallback, centerY) {
        // Calculate circular position around adjusted center
        const angle = -Math.PI / 2 + (index * (Math.PI * 2) / total);
        const radius = 58;
        const bx = node.x + Math.cos(angle) * radius;
        const by = centerY + Math.sin(angle) * radius;
        
        // Calculate queued count
        const queued = this.player ? this.player.getQueuedCount(node, item.id) : 0;
        const available = item.qty - queued;
        
        let fillColor, fillAlpha, strokeColor, labelText, isInteractive;
        
        if (item.qty === 0) {
            // Depleted - show cooldown
            fillColor = 0x444444;
            fillAlpha = 0.75;
            strokeColor = 0x7f8c8d;
            const remSec = item.nextRegenTime > 0 
                ? Math.max(1, Math.ceil((item.nextRegenTime - this.scene.time.now) / 1000))
                : 'Habis';
            labelText = `${item.name}\n(${remSec}s)`;
            isInteractive = false;
        } else {
            // Has stock
            fillColor = item.color;
            strokeColor = item.isRoot ? 0xe74c3c : 0xffffff;
            
            // Support hideQty flag (for campfire)
            if (item.hideQty) {
                labelText = `${item.name}${queued > 0 ? `\n[+${queued}]` : ''}`;
            } else {
                labelText = `${item.name}\n(${available})${queued > 0 ? `\n[+${queued}]` : ''}`;
            }
            isInteractive = true;
            
            // Dim if all stock is queued
            if (available <= 0) {
                fillAlpha = 0.5;
            } else {
                fillAlpha = 0.95;
            }
        }
        
        // Create circular button - depth 500/501: above all trees (max ~210), below HUD (1000+)
        const button = this.scene.add.circle(bx, by, 24, fillColor, fillAlpha)
            .setStrokeStyle(2, strokeColor)
            .setDepth(500)
            .setInteractive({ useHandCursor: isInteractive });
        
        // Create text label with name and quantity
        const text = this.scene.add.text(bx, by, labelText, {
            fontSize: '9px',
            fontStyle: 'bold',
            align: 'center',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(501);
        
        // Handle selection - only if interactive
        if (isInteractive) {
            button.on('pointerdown', (pointer, localX, localY, event) => {
                if (event) event.stopPropagation();
                if (!node || !node.active || node.isDepleted) { this.hide(); return; }
                onSelectCallback(node, item);
                // DON'T hide - refresh labels to show updated queue count
                this.refreshUI(onSelectCallback);
            });
        }
        
        // Store elements for cleanup
        this.elements.push(button, text);
    }
    
    refreshUI(onSelectCallback) {
        if (!this.targetNode || !this.targetNode.active || this.targetNode.isDepleted || !this.player || this.player.isDead) { this.hide(); return; }
        
        // Destroy old elements
        for (const element of this.elements) {
            if (element && element.destroy) {
                element.destroy();
            }
        }
        this.elements = [];
        
        // Recalculate centerY for current node type
        const centerY = this.targetNode.type === 'tree' ? this.targetNode.y - 34 : this.targetNode.y - 16;
        
        // Re-render all items
        const total = this.targetNode.resources.length;
        for (let i = 0; i < total; i++) {
            const item = this.targetNode.resources[i];
            this.renderItemButton(this.targetNode, item, i, total, onSelectCallback, centerY);
        }
    }
    
    hide() {
        // Clear refresh timer
        if (this.refreshTimer) {
            this.refreshTimer.remove();
            this.refreshTimer = null;
        }
        
        for (const element of this.elements) {
            if (element && element.destroy) {
                element.destroy();
            }
        }
        this.elements = [];
        this.targetNode = null;
        this.player = null;
    }

    destroy() {
        this.hide();
    }
}

export default RadialMenu;
