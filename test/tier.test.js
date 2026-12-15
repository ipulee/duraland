import test from 'node:test';
import assert from 'node:assert/strict';
import { TierCatalog, TIERS } from '../src/data/TierCatalog.js';

test('TierCatalog.getTier returns correct data for tiers 1‑5', t => {
    for (let i = 1; i <= 5; i++) {
        const tier = TierCatalog.getTier(i);
        const expected = TIERS[i];
        assert.strictEqual(tier.tier, expected.tier, `tier number ${i}`);
        assert.strictEqual(tier.badge, expected.badge, `badge ${i}`);
        assert.strictEqual(tier.color, expected.color, `color ${i}`);
        assert.strictEqual(tier.hex, expected.hex, `hex ${i}`);
    }
});

test('rollHarvestTier without jackpot', t => {
    const result = TierCatalog.rollHarvestTier(1, 0.5);
    assert.strictEqual(result.tier, 1);
    assert.strictEqual(result.isJackpot, false);
    assert.deepStrictEqual(result.tierData, TierCatalog.getTier(1));
});

test('rollHarvestTier with jackpot on tier 1', t => {
    const result = TierCatalog.rollHarvestTier(1, 0.005);
    assert.strictEqual(result.tier, 2);
    assert.strictEqual(result.isJackpot, true);
    assert.deepStrictEqual(result.tierData, TierCatalog.getTier(2));
});

test('rollHarvestTier with jackpot on tier 3 (should become tier 4)', t => {
    const result = TierCatalog.rollHarvestTier(3, 0.005);
    assert.strictEqual(result.tier, 4);
    assert.strictEqual(result.isJackpot, true);
    assert.deepStrictEqual(result.tierData, TierCatalog.getTier(4));
});

test('calculateCraftedTier averages correctly', t => {
    const tier = TierCatalog.calculateCraftedTier([1, 2, 2]);
    assert.strictEqual(tier, 2);
});
