import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GameOverUI } from '../src/ui/GameOverUI.js';

function getAllJsFiles(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let files = [];
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files = files.concat(getAllJsFiles(fullPath));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            files.push(fullPath);
        }
    }
    return files;
}

test('Contract 1: Catalog Import Integrity across src files', () => {
    const srcDir = path.resolve('src');
    const jsFiles = getAllJsFiles(srcDir);
    const catalogs = [
        'ItemCatalog',
        'RecipeCatalog',
        'TierCatalog',
        'AnimalCatalog',
        'WorldCatalog'
    ];

    const violations = [];

    for (const file of jsFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        const filename = path.basename(file, '.js');

        for (const catalog of catalogs) {
            if (filename === catalog) continue;

            const usageRegex = new RegExp(`\\b${catalog}\\.`, 'g');
            if (usageRegex.test(content)) {
                const importRegex = new RegExp(`import\\s+[^;]*\\b${catalog}\\b[^;]*from\\s+['"][^'"]+['"]`);
                if (!importRegex.test(content)) {
                    violations.push(`${file} uses ${catalog} but lacks an import statement`);
                }
            }
        }
    }

    assert.deepEqual(violations, [], `Catalog import integrity violations:\n${violations.join('\n')}`);
});

test('Contract 2: GameOverUI.destroy contract', () => {
    assert.equal(typeof GameOverUI.prototype.destroy, 'function', 'GameOverUI must implement destroy()');
    
    // Validate that calling destroy invokes hide
    let destroyed = false;
    const dummyScene = { scale: { width: 800, height: 600 } };
    const ui = new GameOverUI(dummyScene);
    ui.hide = () => { destroyed = true; };
    ui.destroy();
    assert.equal(destroyed, true, 'GameOverUI.destroy() should invoke hide()');
});

test('Contract 3: No unguarded game.events.off in WorldScene.js', () => {
    const worldScenePath = path.resolve('src/scenes/WorldScene.js');
    const content = fs.readFileSync(worldScenePath, 'utf-8');
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('this.game.events.off(')) {
            const hasGuard = line.includes('if (') || (i > 0 && lines[i - 1].includes('if ('));
            assert.ok(
                hasGuard,
                `Unguarded this.game.events.off call at WorldScene.js:${i + 1}: ${line.trim()}`
            );
        }
    }
});

test('Contract 4: showFloatingText Signature across src files', () => {
    const srcDir = path.resolve('src');
    const jsFiles = getAllJsFiles(srcDir);
    const violations = [];

    for (const file of jsFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        const regex = /showFloatingText\s*\(\s*([^,\n\)]+)/g;
        let match;
        while ((match = regex.exec(content)) !== null) {
            const firstArg = match[1].trim();
            if (
                firstArg.startsWith("'") ||
                firstArg.startsWith('"') ||
                firstArg.startsWith('`') ||
                firstArg === 'msg'
            ) {
                violations.push(`${file}: invalid first arg to showFloatingText (${firstArg})`);
            }
        }
    }

    assert.deepEqual(violations, [], `showFloatingText signature violations:\n${violations.join('\n')}`);
});

test('Contract 5: HUD Button Accessor Integrity in src/ui', () => {
    const uiDir = path.resolve('src/ui');
    const jsFiles = getAllJsFiles(uiDir);
    const violations = [];
    const forbidden = [
        'this.scene.bagButton',
        'this.scene.bagButtonText',
        'this.scene.toggleButton',
        'this.scene.toggleButtonText'
    ];

    for (const file of jsFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        for (const prop of forbidden) {
            if (content.includes(prop)) {
                violations.push(`${file} directly accesses ${prop}`);
            }
        }
    }

    assert.deepEqual(violations, [], `HUD button accessor violations:\n${violations.join('\n')}`);
});

test('Contract 6: removeItem Boolean Misuse across src files', () => {
    const srcDir = path.resolve('src');
    const jsFiles = getAllJsFiles(srcDir);
    const violations = [];
    const regex = /\.removeItem\([^)]*\)\s*>\s*0/;

    for (const file of jsFiles) {
        const content = fs.readFileSync(file, 'utf-8');
        if (regex.test(content)) {
            violations.push(`${file} compares removeItem(...) > 0`);
        }
    }

    assert.deepEqual(violations, [], `removeItem boolean misuse violations:\n${violations.join('\n')}`);
});

test('Contract 7: WorldScene.shutdown() Cleanup completeness', () => {
    const worldScenePath = path.resolve('src/scenes/WorldScene.js');
    const content = fs.readFileSync(worldScenePath, 'utf-8');
    const match = content.match(/shutdown\s*\(\s*\)\s*\{([\s\S]*?)\n\s*destroy\s*\(\s*\)\s*\{/);

    assert.ok(match, 'WorldScene.js must have shutdown() method followed by destroy()');
    const shutdownBody = match[1];

    const requiredProperties = [
        'hud',
        'healthBar',
        'bossBar',
        'craftingUI',
        'inventoryModal',
        'stashModal',
        'constructionModal',
        'islandTravelUI',
        'joystick',
        'timeCycle'
    ];

    const missing = [];
    for (const prop of requiredProperties) {
        const regex = new RegExp(`['"]${prop}['"]|\\b${prop}\\b`);
        if (!regex.test(shutdownBody)) {
            missing.push(prop);
        }
    }

    assert.deepEqual(missing, [], `WorldScene.shutdown() missing cleanup for: ${missing.join(', ')}`);
});
