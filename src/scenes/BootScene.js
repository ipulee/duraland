export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    create() {
        // Tampilkan teks loading sederhana
        const { width, height } = this.scale;
        this.add.text(width / 2, height / 2, 'MEMUAT DUNIA PURBA...', {
            fontSize: '16px',
            fontStyle: 'bold',
            fill: '#f1c40f'
        }).setOrigin(0.5);

        // Pre-bake seluruh tekstur secara terpusat
        this.bakeAllTextures();

        // Langsung pindah ke WorldScene setelah selesai
        this.time.delayedCall(50, () => {
            this.scene.start('WorldScene');
        });
    }

    bakeAllTextures() {
        const createTex = (key, w, h, drawFn) => {
            if (this.textures.exists(key)) return;
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            drawFn(g);
            g.generateTexture(key, w, h);
            g.destroy();
        };

        // 1a. Lantai Isometrik - Tropical (Hijau Hutan Lebat)
        createTex('ground_tropical', 160, 80, (g) => {
            g.fillStyle(0x2a4d2e, 1);
            g.fillRect(0, 0, 160, 80);
            g.lineStyle(1, 0x3b6b41, 0.45);
            g.beginPath();
            g.moveTo(80, 0); g.lineTo(160, 40); g.lineTo(80, 80); g.lineTo(0, 40);
            g.closePath(); g.strokePath();
            // Detail alami: rumput segar & bunga semanggi
            g.fillStyle(0x4ade80, 0.7);
            for (let i = 0; i < 18; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillCircle(rx, ry, Phaser.Math.Between(1, 2));
            }
            g.fillStyle(0xfef08a, 0.8);
            for (let i = 0; i < 6; i++) {
                const rx = Phaser.Math.Between(8, 152);
                const ry = Phaser.Math.Between(8, 72);
                g.fillCircle(rx, ry, 1);
            }
        });
        // 1a‑compat. Ground ISO fallback (identik dengan ground_tropical)
        createTex('ground_iso', 160, 80, (g) => {
            g.fillStyle(0x2a4d2e, 1);
            g.fillRect(0, 0, 160, 80);
            g.lineStyle(1, 0x3b6b41, 0.45);
            g.beginPath();
            g.moveTo(80, 0); g.lineTo(160, 40); g.lineTo(80, 80); g.lineTo(0, 40);
            g.closePath(); g.strokePath();
            // Detail alami: rumput segar & bunga semanggi
            g.fillStyle(0x4ade80, 0.7);
            for (let i = 0; i < 18; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillCircle(rx, ry, Phaser.Math.Between(1, 2));
            }
            g.fillStyle(0xfef08a, 0.8);
            for (let i = 0; i < 6; i++) {
                const rx = Phaser.Math.Between(8, 152);
                const ry = Phaser.Math.Between(8, 72);
                g.fillCircle(rx, ry, 1);
            }
        });

        // 1b. Lantai Isometrik - Arid (Tanah Liat Sabana)
        createTex('ground_arid', 160, 80, (g) => {
            g.fillStyle(0x78562d, 1);
            g.fillRect(0, 0, 160, 80);
            g.lineStyle(1, 0x8c6738, 0.45);
            g.beginPath();
            g.moveTo(80, 0); g.lineTo(160, 40); g.lineTo(80, 80); g.lineTo(0, 40);
            g.closePath(); g.strokePath();
            // Detail alami: jerami kering, kerikil, retakan
            g.fillStyle(0xd97706, 0.6);
            for (let i = 0; i < 14; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillRect(rx, ry, Phaser.Math.Between(2, 4), 1);
            }
            g.fillStyle(0xb45309, 0.7);
            for (let i = 0; i < 10; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillCircle(rx, ry, 1);
            }
            g.lineStyle(0.5, 0x5c3a1a, 0.5);
            for (let i = 0; i < 5; i++) {
                const rx = Phaser.Math.Between(10, 150);
                const ry = Phaser.Math.Between(10, 70);
                g.beginPath();
                g.moveTo(rx, ry);
                g.lineTo(rx + Phaser.Math.Between(-8, 8), ry + Phaser.Math.Between(-4, 4));
                g.strokePath();
            }
        });

        // 1c. Lantai Isometrik - Volcanic (Batu Basal / Abu Hitam)
        createTex('ground_volcanic', 160, 80, (g) => {
            g.fillStyle(0x1e1e24, 1);
            g.fillRect(0, 0, 160, 80);
            g.lineStyle(1, 0x352a42, 0.5);
            g.beginPath();
            g.moveTo(80, 0); g.lineTo(160, 40); g.lineTo(80, 80); g.lineTo(0, 40);
            g.closePath(); g.strokePath();
            // Detail alami: bara api, abu kristal, retakan magma
            g.fillStyle(0xf97316, 0.5);
            for (let i = 0; i < 12; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillCircle(rx, ry, Phaser.Math.Between(1, 2));
            }
            g.fillStyle(0xc084fc, 0.4);
            for (let i = 0; i < 8; i++) {
                const rx = Phaser.Math.Between(4, 156);
                const ry = Phaser.Math.Between(4, 76);
                g.fillCircle(rx, ry, 1);
            }
            g.lineStyle(0.8, 0x7c2d12, 0.6);
            for (let i = 0; i < 6; i++) {
                const rx = Phaser.Math.Between(10, 150);
                const ry = Phaser.Math.Between(10, 70);
                g.beginPath();
                g.moveTo(rx, ry);
                g.lineTo(rx + Phaser.Math.Between(-12, 12), ry + Phaser.Math.Between(-6, 6));
                g.strokePath();
            }
        });

        // 2. Player Survivor 2.5D
        createTex('player_25d', 40, 56, (g) => {
            g.fillStyle(0x000000, 0.35); g.fillEllipse(20, 50, 26, 10); // shadow
            g.fillStyle(0x1a252f, 1); g.fillRect(14, 38, 5, 12); g.fillRect(21, 38, 5, 12); // kaki
            g.fillStyle(0x2980b9, 1); g.fillRoundedRect(10, 18, 20, 22, 3); // badan
            g.fillStyle(0x563820, 1); g.fillRect(8, 20, 4, 14); // ransel
            g.fillStyle(0xf5cba7, 1); g.fillCircle(20, 12, 7); // kepala
            g.fillStyle(0x2c3e50, 1); g.fillCircle(20, 9, 6.5); // topi/rambut
        });

        // 3. Pohon 2.5D (Diperindah)
        createTex('tree_25d', 64, 88, (g) => {
            // Bayangan tanah lembut
            g.fillStyle(0x000000, 0.3); g.fillEllipse(32, 82, 36, 12);
            // Batang kayu bertekstur vertikal
            g.fillStyle(0x563820, 1); g.fillRect(26, 44, 12, 38);
            g.fillStyle(0x6e4726, 1);
            for (let i = 0; i < 3; i++) {
                g.fillRect(27 + i * 4, 44, 2, 38);
            }
            // Kanopi 3 lapis dengan pencahayaan 2.5D
            g.fillStyle(0x195f32, 1); g.fillCircle(32, 42, 26); // Lapis bayangan bawah
            g.fillStyle(0x229954, 1); g.fillCircle(32, 34, 22); // Lapis tengah
            g.fillStyle(0x38d976, 1); g.fillCircle(30, 26, 16); // Highlight cahaya atas
        });

        // 4. Batu 2.5D (Diperindah - Faset Geometris)
        createTex('rock_25d', 52, 44, (g) => {
            // Bayangan tanah bulat
            g.fillStyle(0x000000, 0.3); g.fillEllipse(26, 40, 38, 12);
            // Badan batu 3 bidang faset
            g.fillStyle(0x52606d, 1); // Faset bayangan (kiri-bawah)
            g.fillTriangle(14, 34, 26, 18, 38, 34);
            g.fillStyle(0x7f8c8d, 1); // Badan tengah
            g.fillTriangle(18, 34, 26, 14, 34, 34);
            g.fillStyle(0xa6b1b9, 1); // Sisi atas terang (highlight)
            g.fillTriangle(20, 30, 26, 16, 32, 30);
        });

        // 5. Dinosaur Raptor 2.5D
        createTex('dino_25d', 56, 44, (g) => {
            g.fillStyle(0x000000, 0.35); g.fillEllipse(28, 38, 36, 12);
            g.fillStyle(0xd35400, 1); g.fillRoundedRect(16, 14, 24, 16, 4);
            g.fillTriangle(16, 22, 4, 18, 16, 16); // ekor
            g.fillCircle(38, 12, 8); // kepala
            g.fillStyle(0xf1c40f, 1); g.fillCircle(40, 11, 2); // mata
            g.fillStyle(0xba4a00, 1); g.fillRect(20, 28, 5, 10); g.fillRect(30, 28, 5, 10); // kaki
        });

        // 6. Triceratops 2.5D
        createTex('trike_25d', 68, 52, (g) => {
            g.fillStyle(0x000000, 0.35); g.fillEllipse(34, 46, 48, 14);
            g.fillStyle(0x4a6b53, 1); g.fillRoundedRect(16, 18, 34, 22, 5);
            g.fillStyle(0x385240, 1); g.fillCircle(48, 22, 14); // frill
            g.fillStyle(0xffffff, 1); g.fillRect(54, 17, 8, 3); g.fillRect(52, 23, 7, 3); // tanduk
            g.fillStyle(0x2d4233, 1); g.fillRect(20, 36, 7, 12); g.fillRect(38, 36, 7, 12); // kaki
        });

        // 7. Campfire 2.5D & Glow
        createTex('campfire_25d', 44, 44, (g) => {
            g.fillStyle(0x000000, 0.35); g.fillEllipse(22, 38, 32, 10);
            g.fillStyle(0x7f8c8d, 1); g.fillCircle(14, 34, 5); g.fillCircle(30, 34, 5); g.fillCircle(22, 36, 5);
            g.lineStyle(3, 0x563820, 1);
            g.beginPath(); g.moveTo(12, 32); g.lineTo(32, 24); g.moveTo(32, 32); g.lineTo(12, 24); g.strokePath();
            g.fillStyle(0xe67e22, 1); g.fillTriangle(22, 8, 14, 28, 30, 28);
            g.fillStyle(0xf1c40f, 1); g.fillTriangle(22, 14, 17, 28, 27, 28);
        });

        createTex('campfire_glow', 170, 170, (g) => {
            g.fillStyle(0xe67e22, 0.09); g.fillCircle(85, 85, 85);
            g.fillStyle(0xf1c40f, 0.13); g.fillCircle(85, 85, 42);
        });

        // 8. AoE Attack Indicators
        createTex('aoe_bg', 114, 114, (g) => {
            g.fillStyle(0xe74c3c, 0.15); g.fillCircle(57, 57, 56);
            g.lineStyle(2, 0xe74c3c, 0.85); g.strokeCircle(57, 57, 56);
        });
        createTex('aoe_fill', 114, 114, (g) => {
            g.fillStyle(0xe74c3c, 0.4); g.fillCircle(57, 57, 56);
        });
        createTex('aoe_rect_bg', 160, 44, (g) => {
            g.fillStyle(0xe74c3c, 0.15); g.fillRect(0, 0, 160, 44);
            g.lineStyle(2, 0xe74c3c, 0.85); g.strokeRect(0, 0, 160, 44);
        });
        createTex('aoe_rect_fill', 160, 44, (g) => {
            g.fillStyle(0xe74c3c, 0.4); g.fillRect(0, 0, 160, 44);
        });

        // 9. Gear Weapons di tangan player
        createTex('gear_axe', 20, 20, (g) => {
            g.lineStyle(2.5, 0x8e5831, 1);
            g.beginPath(); g.moveTo(4, 16); g.lineTo(15, 5); g.strokePath();
            g.fillStyle(0x95a5a6, 1);
            g.fillTriangle(14, 3, 19, 8, 12, 10);
        });
        createTex('gear_spear', 32, 10, (g) => {
            g.lineStyle(2, 0x8e5831, 1);
            g.beginPath(); g.moveTo(2, 5); g.lineTo(24, 5); g.strokePath();
            g.fillStyle(0xbdc3c7, 1);
            g.fillTriangle(24, 1, 31, 5, 24, 9);
        });

        // 10. Item Icons (24x24) untuk UI Inventory
        createTex('icon_branch', 24, 24, (g) => {
            g.lineStyle(3, 0x8b5a2b, 1);
            g.beginPath(); g.moveTo(4, 20); g.lineTo(20, 4); g.moveTo(12, 12); g.lineTo(18, 16); g.strokePath();
        });
        createTex('icon_log', 24, 24, (g) => {
            g.fillStyle(0x6e4726, 1); g.fillRoundedRect(3, 7, 18, 10, 3);
            g.fillStyle(0xcda472, 1); g.fillCircle(19, 12, 4);
        });
        createTex('icon_leaf', 24, 24, (g) => {
            g.fillStyle(0x2ecc71, 1); g.fillEllipse(12, 12, 16, 10);
            g.lineStyle(1.5, 0x1e8449, 1); g.beginPath(); g.moveTo(4, 12); g.lineTo(20, 12); g.strokePath();
        });
        createTex('icon_stone', 24, 24, (g) => {
            g.fillStyle(0x95a5a6, 1); g.fillCircle(12, 13, 8);
            g.fillStyle(0xbdc3c7, 1); g.fillCircle(10, 10, 4);
        });
        createTex('icon_flint', 24, 24, (g) => {
            g.fillStyle(0x34495e, 1); g.fillTriangle(12, 3, 4, 20, 20, 18);
            g.fillStyle(0x5d6d7e, 1); g.fillTriangle(12, 3, 12, 19, 20, 18);
        });
        createTex('icon_meat', 24, 24, (g) => {
            g.fillStyle(0xc0392b, 1); g.fillEllipse(13, 12, 16, 11);
            g.fillStyle(0xecf0f1, 1); g.fillCircle(6, 12, 3);
        });
        createTex('icon_cooked_meat', 24, 24, (g) => {
            g.fillStyle(0xd35400, 1); g.fillEllipse(13, 12, 16, 11);
            g.fillStyle(0xf1c40f, 1); g.fillCircle(6, 12, 3);
        });
        createTex('icon_bandage', 24, 24, (g) => {
            g.fillStyle(0xecf0f1, 1); g.fillRoundedRect(4, 7, 16, 10, 2);
            g.fillStyle(0xe74c3c, 1); g.fillRect(10, 8, 4, 8); g.fillRect(8, 10, 8, 4);
        });
        createTex('leather_armor', 24, 24, (g) => {
            g.fillStyle(0xd35400, 1); g.fillRoundedRect(2, 2, 20, 20, 4);
            g.fillStyle(0xba4a00, 1); g.fillRect(6, 6, 12, 4);
        });

        createTex('workbench_25d', 48, 44, (g) => {
            g.fillStyle(0x0a0a0a, 0.4);
            g.fillEllipse(24, 38, 40, 8);

            g.fillStyle(0x5d3a1a, 1);
            g.fillRect(10, 18, 4, 16);
            g.fillRect(34, 18, 4, 16);
            g.fillRect(6, 20, 5, 17);
            g.fillRect(37, 20, 5, 17);

            g.fillStyle(0x8d5524, 1);
            g.fillRect(3, 10, 42, 12);
            g.fillStyle(0xa67c52, 1);
            g.fillRect(3, 10, 42, 3);
            g.fillRect(7, 15, 34, 2);

            g.fillStyle(0x7f8c8d, 1);
            g.fillRect(9, 5, 14, 2);
            g.fillRect(19, 3, 3, 7);
            g.fillStyle(0x38bdf8, 1);
            g.fillRect(28, 4, 12, 7);
        });

        createTex('chest_25d', 44, 40, (g) => {
            g.fillStyle(0x0a0a0a, 0.4);
            g.fillEllipse(22, 36, 32, 8);
            g.fillStyle(0x8e44ad, 1);
            g.fillRoundedRect(4, 10, 36, 22, 4);
            g.fillStyle(0xd4ac0d, 1);
            g.fillRect(18, 20, 8, 6);
        });

        // Frost Vignette (efek es di tepian layar, 960x540)
        createTex('frost_vignette', 960, 540, (g) => {
            const W = 960, H = 540;
            // Gradasi es transparan ke tengah (band tepi, alpha menurun ke dalam)
            const bands = [
                { t: 26, c: 0x38bdf8, a: 0.55 },
                { t: 62, c: 0x38bdf8, a: 0.38 },
                { t: 108, c: 0x38bdf8, a: 0.22 },
                { t: 164, c: 0xa5f3fc, a: 0.12 },
                { t: 228, c: 0xa5f3fc, a: 0.05 }
            ];
            for (const b of bands) {
                g.fillStyle(b.c, b.a);
                g.fillRect(0, 0, W, b.t);
                g.fillRect(0, H - b.t, W, b.t);
                g.fillRect(0, 0, b.t, H);
                g.fillRect(W - b.t, 0, b.t, H);
            }
            // Bercak embun bebas lembut di sepanjang tepian
            g.fillStyle(0xa5f3fc, 0.10);
            for (let i = 0; i < 26; i++) {
                const edge = Phaser.Math.Between(0, 3);
                let cx, cy;
                if (edge === 0) { cx = Phaser.Math.Between(0, W); cy = Phaser.Math.Between(0, 60); }
                else if (edge === 1) { cx = Phaser.Math.Between(0, W); cy = Phaser.Math.Between(H - 60, H); }
                else if (edge === 2) { cx = Phaser.Math.Between(0, 60); cy = Phaser.Math.Between(0, H); }
                else { cx = Phaser.Math.Between(W - 60, W); cy = Phaser.Math.Between(0, H); }
                g.fillCircle(cx, cy, Phaser.Math.Between(18, 46));
            }
            // Kristal es tipis bercabang di keempat sudut
            const drawCornerFrost = (sx, sy) => {
                const ox = sx === 1 ? 0 : W;
                const oy = sy === 1 ? 0 : H;
                // Garis kristal utama (putih)
                g.lineStyle(3, 0xffffff, 0.85);
                g.beginPath();
                g.moveTo(ox, oy);
                g.lineTo(ox + sx * 120, oy + sy * 90);
                g.strokePath();
                // Cabang sekunder (biru muda)
                g.lineStyle(1.5, 0xbae6fd, 0.8);
                const branches = [
                    [30, 10, 95, 40], [55, 5, 120, 55], [80, 30, 150, 70],
                    [40, 45, 100, 95], [95, 60, 160, 100]
                ];
                for (const [x1, y1, x2, y2] of branches) {
                    g.beginPath();
                    g.moveTo(ox + sx * x1, oy + sy * y1);
                    g.lineTo(ox + sx * x2, oy + sy * y2);
                    g.strokePath();
                }
                // Cabang halus tambahan (putih tipis)
                g.lineStyle(1, 0xffffff, 0.6);
                const twigs = [
                    [20, 25, 70, 20], [60, 70, 110, 60], [100, 40, 140, 55]
                ];
                for (const [x1, y1, x2, y2] of twigs) {
                    g.beginPath();
                    g.moveTo(ox + sx * x1, oy + sy * y1);
                    g.lineTo(ox + sx * x2, oy + sy * y2);
                    g.strokePath();
                }
            };
            drawCornerFrost(1, 1);
            drawCornerFrost(-1, 1);
            drawCornerFrost(1, -1);
            drawCornerFrost(-1, -1);
        });
    }
}
export default BootScene;
