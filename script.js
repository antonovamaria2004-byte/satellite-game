(function () {
    'use strict';

    // ============================================================
    // КАМПАНИЯ
    // ============================================================
    const CAMPAIGN = [
        {
            type: 'launch',
            count: 2, interval: 5, altitude: 300,
            title: 'Запустить 2 спутника'
        },
        {
            type: 'survive',
            count: 2, interval: 4, altitude: 400,
            duration: 20,
            title: 'Продержаться 20 секунд без потерь'
        },
        {
            type: 'hold',
            count: 2, interval: 4, altitude: 450,
            duration: 10, holdMin: 400, holdMax: 500,
            title: 'Держать спутник на 400–500 км 10 с'
        },
        {
            type: 'evade',
            count: 3, interval: 3, altitude: 450,
            evadeGoal: 3,
            title: 'Сделать 3 уклонения'
        },
        {
            type: 'clean',
            count: 5, interval: 2, altitude: 500,
            title: 'Запустить 5 спутников без столкновений'
        }
    ];

    const ACHIEVEMENTS = [
        { id: 'first_launch', name: 'Первый запуск', desc: 'Запустить первую миссию' },
        { id: 'no_collisions', name: 'Чистое небо', desc: 'Пройти миссию без столкновений' },
        { id: 'no_corrections', name: 'Экономист', desc: 'Пройти миссию без коррекций' },
        { id: 'many_satellites', name: 'Плотная группировка', desc: 'Запустить 5+ спутников' },
        { id: 'campaign_done', name: 'Покоритель орбит', desc: 'Пройти всю кампанию' },
        { id: 'dodger', name: 'Уклонист', desc: 'Пережить космический мусор' },
        { id: 'survivor', name: 'Живучий', desc: 'Пережить столкновение спутников' },
        { id: 'debris_hunter', name: 'Охотник за мусором', desc: 'Пережить осколочное облако' },
        { id: 'evade_ace', name: 'Ас-уклонист', desc: 'Сделать 5 уклонений за миссию' },
        { id: 'edge_of_space', name: 'На грани космоса', desc: 'Поднять спутник выше 700 км и вернуть' },
        { id: 'holder', name: 'Держу высоту', desc: 'Продержать спутник в диапазоне 10 секунд' }
    ];

    const SAT_TYPES = {
        standard: { name: 'Стандарт', fuel: 100, speed: 1.0 },
        fast:     { name: 'Быстрый',  fuel: 40,  speed: 1.4 },
        heavy:    { name: 'Тяжёлый',  fuel: 180, speed: 0.7 }
    };

    const DEBRIS_TYPES = {
        small: {
            name: 'Мелкий мусор',
            radiusMin: 160, radiusMax: 260,
            speedMin: 0.7, speedMax: 1.3,
            hitRadius: 8,
            color: '#ff6666',
            glow: '#ff0000',
            shape: 'diamond',
            weight: 0.5,
            fragments: 0
        },
        large: {
            name: 'Крупный мусор',
            radiusMin: 140, radiusMax: 220,
            speedMin: 0.3, speedMax: 0.6,
            hitRadius: 18,
            color: '#ffaa00',
            glow: '#ff8800',
            shape: 'square',
            weight: 0.3,
            fragments: 0
        },
        cluster: {
            name: 'Осколочное облако',
            radiusMin: 170, radiusMax: 250,
            speedMin: 0.4, speedMax: 0.7,
            hitRadius: 14,
            color: '#ff44ff',
            glow: '#ff00ff',
            shape: 'hex',
            weight: 0.2,
            fragments: 3
        }
    };

    const PERSPECTIVE_TILT = 0.45;
    const DV_PER_CORRECTION = 10;
    const DEBRIS_SPAWN_CHANCE = 0.006;
    const SAT_COLLISION_FUEL_LOSS = 20;
    const SAT_COLLISION_SPEED_LOSS = 0.25;

    const EVADE_FUEL_COST = 15;
    const EVADE_ANGLE_SHIFT = 0.35;
    const EVADE_COOLDOWN = 2.5;

    const MIN_ALTITUDE_KM = 200;
    const MAX_ALTITUDE_KM = 800;
    const ALTITUDE_WARNING_MARGIN = 30;
    const RADIATION_FUEL_DRAIN = 5;

    const PARTICLE_COLORS = ['#ffaa00', '#ff6600', '#ffcc00', '#ff3300', '#ff8800'];
    const PARTICLE_MIN_SPEED = 40;
    const PARTICLE_MAX_SPEED = 120;
    const PARTICLE_LIFE_MIN = 0.5;
    const PARTICLE_LIFE_MAX = 1.1;
    const PARTICLE_FRICTION = 0.94;

    // --- DOM ---
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const altitudeSlider = document.getElementById('altitude');
    const altitudeValue = document.getElementById('altitude-value');
    const impulseSlider = document.getElementById('impulse');
    const impulseValue = document.getElementById('impulse-value');
    const countSlider = document.getElementById('count');
    const countValue = document.getElementById('count-value');
    const intervalSlider = document.getElementById('interval');
    const intervalValue = document.getElementById('interval-value');

    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const resetBtn = document.getElementById('reset-btn');
    const menuBtn = document.getElementById('menu-btn');
    const sideMenu = document.getElementById('side-menu');
    const closeMenuBtn = document.getElementById('close-menu-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const achievementsBtn = document.getElementById('achievements-btn');
    const closeAchievementsBtn = document.getElementById('close-achievements-btn');
    const resetCampaignBtn = document.getElementById('reset-campaign-btn');
    const resetAllBtn = document.getElementById('reset-all-btn');

    const sandboxBtn = document.getElementById('sandbox-btn');
    const campaignBtn = document.getElementById('campaign-btn');
    const sandboxIndicator = document.getElementById('sandbox-indicator');
    const sandboxControls = document.getElementById('sandbox-controls');
    const addSatBtn = document.getElementById('add-sat-btn');
    const addDebrisBtn = document.getElementById('add-debris-btn');
    const clearDebrisBtn = document.getElementById('clear-debris-btn');

    const achievementsScreen = document.getElementById('achievements-screen');
    const achievementsList = document.getElementById('achievements-list');
    const eventBanner = document.getElementById('event-banner');
    const eventText = document.getElementById('event-text');
    const hintBar = document.getElementById('hint-bar');
    const missionInfo = document.getElementById('mission-info');
    const timeValue = document.getElementById('time-value');
    const launchedValue = document.getElementById('launched-value');
    const collisionValue = document.getElementById('collision-value');
    const dvValue = document.getElementById('dv-value');
    const selectedInfo = document.getElementById('selected-info');
    const selectedValue = document.getElementById('selected-value');
    const correctBtn = document.getElementById('correct-btn');
    const evadeBtn = document.getElementById('evade-btn');
    const resultScreen = document.getElementById('result-screen');
    const resultTitle = document.getElementById('result-title');
    const resultText = document.getElementById('result-text');
    const resultNextBtn = document.getElementById('result-next-btn');
    const resultResetBtn = document.getElementById('result-reset-btn');
    const satTypeBtns = document.querySelectorAll('.sat-type');

    // --- Состояние ---
    const game = {
        running: false,
        paused: false,
        finished: false,
        time: 0,
        flightTimeLimit: 30,
        targetAltitude: 300,
        impulse: 50,
        totalSatellites: 2,
        launchInterval: 5,
        lastLaunchTime: 0,
        satellites: [],
        collisions: 0,
        satCollisions: 0,
        earthRadius: 70,
        selectedSatellite: null,
        stars: [],
        clouds: [],
        totalDV: 0,
        currentLevel: 0,
        debris: [],
        explosions: [],
        particles: [],
        debrisSpawned: false,
        clusterSpawned: false,
        clusterSurvived: false,
        unlockedAchievements: {},
        correctionsMade: false,
        bestScore: 0,
        selectedSatType: 'standard',
        evadeCount: 0,
        evadeCooldowns: {},
        atmosphereBurns: 0,
        radiationHits: 0,
        sandbox: false,
        // --- Миссии ---
        missionType: 'launch',
        missionDuration: 0,     // для survive / hold
        holdMin: 400,
        holdMax: 500,
        evadeGoal: 3,
        holdTimer: 0,           // сколько секунд выполнено условие hold
        survivedTime: 0,        // для survive
        missionSucceeded: false // финальный флаг
    };

    // ============================================================
    // СОХРАНЕНИЕ
    // ============================================================
    function loadData() {
        try {
            const savedAch = localStorage.getItem('satellite_achievements');
            if (savedAch) game.unlockedAchievements = JSON.parse(savedAch);

            const savedBest = localStorage.getItem('satellite_best_score');
            if (savedBest) game.bestScore = parseInt(savedBest, 10) || 0;

            const savedLevel = localStorage.getItem('satellite_campaign_level');
            if (savedLevel !== null) {
                const level = parseInt(savedLevel, 10);
                if (level >= 0 && level < CAMPAIGN.length) game.currentLevel = level;
            }
        } catch (e) {}
    }

    function saveAchievements() {
        try { localStorage.setItem('satellite_achievements', JSON.stringify(game.unlockedAchievements)); } catch (e) {}
    }

    function saveBestScore(score) {
        if (score > game.bestScore) {
            game.bestScore = score;
            try { localStorage.setItem('satellite_best_score', game.bestScore); } catch (e) {}
            return true;
        }
        return false;
    }

    function saveProgress() {
        try { localStorage.setItem('satellite_campaign_level', game.currentLevel); } catch (e) {}
    }

    // ============================================================
    // ДОСТИЖЕНИЯ И МЕНЮ
    // ============================================================
    function unlockAchievement(id) {
        if (game.sandbox) return;
        if (game.unlockedAchievements[id]) return;
        const ach = ACHIEVEMENTS.find(a => a.id === id);
        if (!ach) return;
        game.unlockedAchievements[id] = true;
        saveAchievements();
        showBanner('🏆 Достижение: ' + ach.name);
    }

    function renderAchievements() {
        achievementsList.innerHTML = '';
        for (const ach of ACHIEVEMENTS) {
            const li = document.createElement('li');
            const unlocked = game.unlockedAchievements[ach.id];
            li.className = unlocked ? 'unlocked' : 'locked';
            li.textContent = (unlocked ? '✅ ' : '🔒 ') + ach.name + ' — ' + ach.desc;
            achievementsList.appendChild(li);
        }
    }

    function resetAllData() {
        if (!confirm('Удалить ВСЕ достижения и прогресс?')) return;
        localStorage.clear();
        game.unlockedAchievements = {};
        game.bestScore = 0;
        game.currentLevel = 0;
        achievementsScreen.classList.add('hidden');
        applyLevel();
        resetGame();
        showBanner('Все данные сброшены');
    }

    // ============================================================
    // UX ПОДСКАЗКИ
    // ============================================================
    function updateHint() {
        if (game.sandbox) {
            if (!game.running) {
                hintBar.textContent = '🧪 Песочница. Нажмите «ЗАПУСК», добавляйте спутники и мусор.';
                startBtn.classList.add('glow');
                return;
            }
            startBtn.classList.remove('glow');
            if (game.selectedSatellite) {
                const sat = game.selectedSatellite;
                const cd = game.evadeCooldowns[sat.id] || 0;
                const altKm = Math.round(radiusToAltitude(sat.radius));
                if (altKm < MIN_ALTITUDE_KM + ALTITUDE_WARNING_MARGIN) {
                    hintBar.textContent = '⚠ Атмосфера! Поднимите спутник.';
                } else if (altKm > MAX_ALTITUDE_KM - ALTITUDE_WARNING_MARGIN) {
                    hintBar.textContent = '⚠ Радиация! Топливо утекает.';
                } else if (cd > 0) {
                    hintBar.textContent = `Уклонение: ${cd.toFixed(1)} с. Коррекция — C.`;
                } else {
                    hintBar.textContent = '🧪 Песочница. Коррекция (C), Уклонение (V).';
                }
            } else {
                hintBar.textContent = '🧪 Песочница. Тапните по спутнику или добавьте новый.';
            }
            return;
        }

        if (game.finished) {
            hintBar.textContent = 'Миссия завершена.';
            return;
        }
        if (game.paused) {
            hintBar.textContent = 'ПАУЗА. Нажмите «Продолжить».';
            return;
        }
        if (!game.running) {
            hintBar.textContent = 'Настройте спутник и нажмите «Запуск». ' + missionGoalText();
            startBtn.classList.add('glow');
            return;
        }
        startBtn.classList.remove('glow');

        if (game.selectedSatellite) {
            const sat = game.selectedSatellite;
            const cd = game.evadeCooldowns[sat.id] || 0;
            const altKm = Math.round(radiusToAltitude(sat.radius));

            if (altKm < MIN_ALTITUDE_KM + ALTITUDE_WARNING_MARGIN) {
                hintBar.textContent = '⚠ Спутник входит в атмосферу! Поднимите высоту или он сгорит.';
            } else if (altKm > MAX_ALTITUDE_KM - ALTITUDE_WARNING_MARGIN) {
                hintBar.textContent = '⚠ Радиационный пояс! Топливо утекает. Спустите спутник.';
            } else if (cd > 0) {
                hintBar.textContent = `Уклонение перезаряжается: ${cd.toFixed(1)} с. Коррекция — C.`;
            } else {
                hintBar.textContent = 'Коррекция (C) — ускорить. Уклонение (V) — сдвинуться. ' + missionGoalText();
            }
        } else {
            hintBar.textContent = 'Тапните по спутнику. ' + missionGoalText();
        }
    }

    function missionGoalText() {
        if (game.sandbox) return '';
        const m = CAMPAIGN[game.currentLevel];
        if (!m) return '';
        switch (m.type) {
            case 'launch':
                return 'Цель: запустить ' + m.count + ' спутников.';
            case 'survive':
                return 'Цель: продержаться ' + m.duration + ' с без потерь.';
            case 'hold':
                return 'Цель: держать спутник на ' + m.holdMin + '–' + m.holdMax + ' км ' + m.duration + ' с.';
            case 'evade':
                return 'Цель: ' + m.evadeGoal + ' уклонения.';
            case 'clean':
                return 'Цель: ' + m.count + ' спутников без столкновений.';
        }
        return '';
    }

    // ============================================================
    // БАННЕР
    // ============================================================
    let bannerTimer = null;
    function showBanner(text) {
        eventText.textContent = text;
        eventBanner.classList.remove('hidden');
        if (bannerTimer) clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => {
            eventBanner.classList.add('hidden');
        }, 2500);
    }

    // ============================================================
    // УРОВНИ
    // ============================================================
    function applyLevel() {
        if (game.sandbox) return;
        const level = CAMPAIGN[game.currentLevel];
        if (!level) return;

        altitudeSlider.value = level.altitude;
        altitudeValue.textContent = level.altitude;
        countSlider.value = level.count;
        countValue.textContent = level.count;
        intervalSlider.value = level.interval;
        intervalValue.textContent = level.interval;

        game.totalSatellites = level.count;
        game.targetAltitude = level.altitude;
        game.launchInterval = level.interval;
        game.missionType = level.type;
        game.missionDuration = level.duration || 0;
        game.holdMin = level.holdMin || 400;
        game.holdMax = level.holdMax || 500;
        game.evadeGoal = level.evadeGoal || 3;
        game.holdTimer = 0;
        game.survivedTime = 0;
        game.missionSucceeded = false;

        let prefix = 'Миссия ' + (game.currentLevel + 1) + ' / ' + CAMPAIGN.length + ' — ';
        missionInfo.textContent = prefix + level.title;
        launchedValue.textContent = '0 / ' + level.count;
        updateHint();
    }

    // ============================================================
    // ЗВЁЗДЫ И ОБЛАКА
    // ============================================================
    function createStars() {
        game.stars = [];
        for (let i = 0; i < 150; i++) {
            game.stars.push({
                x: Math.random(), y: Math.random(),
                radius: Math.random() * 1.5 + 0.3,
                phase: Math.random() * Math.PI * 2,
                speed: Math.random() * 2 + 1
            });
        }
    }

    function createClouds() {
        game.clouds = [];
        for (let i = 0; i < 6; i++) {
            game.clouds.push({
                angle: Math.random() * Math.PI * 2,
                dist: Math.random() * 0.5 + 0.1,
                size: Math.random() * 15 + 10,
                speed: (Math.random() * 0.2 + 0.1) * (Math.random() > 0.5 ? 1 : -1),
                opacity: Math.random() * 0.3 + 0.1
            });
        }
    }

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        render();
    }
    window.addEventListener('resize', resizeCanvas);

    // ============================================================
    // СПУТНИКИ
    // ============================================================
    function createSatellite(index) {
        const impulseFactor = game.impulse / 100;
        const startRadius = 40 + impulseFactor * 60;
        const startAngle = (Math.PI * 2 / Math.max(game.totalSatellites, 1)) * index;
        const heightStep = game.totalSatellites > 4 ? 20 : 30;
        const altitudeOffset = index * heightStep;

        const typeParams = SAT_TYPES[game.selectedSatType];

        return {
            id: index + 1,
            angle: startAngle,
            radius: startRadius,
            targetRadius: game.earthRadius + (game.targetAltitude + altitudeOffset) / 10,
            altitudeOffset: altitudeOffset,
            baseSpeed: (0.8 + impulseFactor * 1.2) * typeParams.speed,
            speedMultiplier: 1.0,
            maxFuel: typeParams.fuel,
            fuel: typeParams.fuel,
            spentDV: 0,
            typeName: typeParams.name,
            trail: [],
            hitFlash: 0,
            evadeFlash: 0,
            wasHigh: false,
            radiationWarned: false
        };
    }

    // ============================================================
    // МУСОР
    // ============================================================
    function pickDebrisType() {
        const r = Math.random();
        let acc = 0;
        for (const key in DEBRIS_TYPES) {
            acc += DEBRIS_TYPES[key].weight;
            if (r <= acc) return key;
        }
        return 'small';
    }

    function createDebrisObject(typeKey, overrides) {
        const t = DEBRIS_TYPES[typeKey];
        const angle = Math.random() * Math.PI * 2;
        const radius = t.radiusMin + Math.random() * (t.radiusMax - t.radiusMin);
        const speed = t.speedMin + Math.random() * (t.speedMax - t.speedMin);
        return Object.assign({
            typeKey: typeKey,
            angle: angle,
            radius: radius,
            speed: speed,
            hitRadius: t.hitRadius,
            active: true,
            fragmentOf: null
        }, overrides || {});
    }

    function spawnDebris() {
        const typeKey = pickDebrisType();
        const d = createDebrisObject(typeKey);
        game.debris.push(d);
        game.debrisSpawned = true;

        const t = DEBRIS_TYPES[typeKey];
        if (typeKey === 'cluster') {
            game.clusterSpawned = true;
            showBanner('⚠ ' + t.name + '!');
        } else {
            showBanner('⚠ Внимание! ' + t.name + '!');
        }
    }

    function spawnFragments(sourceDebris) {
        const t = DEBRIS_TYPES[sourceDebris.typeKey];
        const count = t.fragments;
        if (!count) return;

        for (let i = 0; i < count; i++) {
            const angleOffset = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.4;
            const frag = createDebrisObject('small', {
                angle: sourceDebris.angle + angleOffset,
                radius: sourceDebris.radius + (Math.random() - 0.5) * 20,
                speed: 0.6 + Math.random() * 0.6,
                fragmentOf: sourceDebris.typeKey
            });
            game.debris.push(frag);
        }
        showBanner('💥 Облако распалось на осколки!');
    }

    function updateDebris(dt) {
        for (let i = 0; i < game.debris.length; i++) {
            const d = game.debris[i];
            d.angle += d.speed * dt;
            if (d.angle > Math.PI * 2) d.angle -= Math.PI * 2;
        }
    }

    // ============================================================
    // ВЗРЫВЫ И ЧАСТИЦЫ
    // ============================================================
    function createExplosion(angle, radius, size) {
        const s = size || 1.0;
        game.explosions.push({
            angle: angle,
            radius: radius,
            life: 1.0,
            maxLife: 1.0,
            size: s
        });

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius * PERSPECTIVE_TILT;

        const count = Math.round(10 + 14 * s);
        for (let i = 0; i < count; i++) {
            const dir = Math.random() * Math.PI * 2;
            const spd = PARTICLE_MIN_SPEED + Math.random() * (PARTICLE_MAX_SPEED - PARTICLE_MIN_SPEED);
            const life = PARTICLE_LIFE_MIN + Math.random() * (PARTICLE_LIFE_MAX - PARTICLE_LIFE_MIN);
            game.particles.push({
                x: px,
                y: py,
                vx: Math.cos(dir) * spd,
                vy: Math.sin(dir) * spd,
                life: life,
                maxLife: life,
                color: PARTICLE_COLORS[(Math.random() * PARTICLE_COLORS.length) | 0],
                size: 1.5 + Math.random() * 2.5 * s
            });
        }
        if (game.particles.length > 200) {
            game.particles.splice(0, game.particles.length - 200);
        }
    }

    function updateExplosions(dt) {
        for (let i = game.explosions.length - 1; i >= 0; i--) {
            game.explosions[i].life -= dt;
            if (game.explosions[i].life <= 0) game.explosions.splice(i, 1);
        }
    }

    function updateParticles(dt) {
        const frictionPerFrame = Math.pow(PARTICLE_FRICTION, dt * 60);
        for (let i = game.particles.length - 1; i >= 0; i--) {
            const p = game.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= frictionPerFrame;
            p.vy *= frictionPerFrame;
            p.life -= dt;
            if (p.life <= 0) game.particles.splice(i, 1);
        }
    }

    // ============================================================
    // ВЫСОТА
    // ============================================================
    function altitudeToRadius(altKm) {
        return game.earthRadius + altKm / 10;
    }

    function radiusToAltitude(radius) {
        return (radius - game.earthRadius) * 10;
    }

    function checkAltitudeLimits(dt) {
        const minR = altitudeToRadius(MIN_ALTITUDE_KM);
        const maxR = altitudeToRadius(MAX_ALTITUDE_KM);

        for (let i = game.satellites.length - 1; i >= 0; i--) {
            const sat = game.satellites[i];

            if (sat.radius < minR - 0.5) {
                game.satellites.splice(i, 1);
                if (game.selectedSatellite === sat) clearSelection();
                game.atmosphereBurns++;
                createExplosion(sat.angle, sat.radius, 1.5);
                showBanner('🔥 Спутник сгорел в атмосфере!');
                launchedValue.textContent = (game.satellites.length + game.collisions) + ' / ' + game.totalSatellites;
                continue;
            }

            if (sat.radius > maxR) {
                if (sat.fuel > 0) {
                    sat.fuel = Math.max(0, sat.fuel - RADIATION_FUEL_DRAIN * dt);
                    if (!sat.radiationWarned) {
                        sat.radiationWarned = true;
                        game.radiationHits++;
                        showBanner('☢ Радиация! Топливо утекает!');
                    }
                }
                if (sat.fuel <= 0) {
                    game.satellites.splice(i, 1);
                    if (game.selectedSatellite === sat) clearSelection();
                    createExplosion(sat.angle, sat.radius, 1.3);
                    showBanner('☢ Спутник уничтожен радиацией!');
                    launchedValue.textContent = (game.satellites.length + game.collisions) + ' / ' + game.totalSatellites;
                    continue;
                }
            } else {
                sat.radiationWarned = false;
            }

            if (sat.radius > altitudeToRadius(700) && !sat.wasHigh) {
                sat.wasHigh = true;
            } else if (sat.radius < altitudeToRadius(600) && sat.wasHigh) {
                unlockAchievement('edge_of_space');
                sat.wasHigh = false;
            }
        }
    }

    // ============================================================
    // ПРОВЕРКА ЦЕЛИ МИССИИ
    // ============================================================
    function checkMissionGoal(dt) {
        if (game.sandbox) return;
        const level = CAMPAIGN[game.currentLevel];
        if (!level) return;

        switch (level.type) {
            case 'survive':
                // Считаем время, если не было потерь
                if (game.collisions === 0) {
                    game.survivedTime += dt;
                }
                if (game.survivedTime >= level.duration && game.collisions === 0) {
                    game.missionSucceeded = true;
                    finishGame();
                } else if (game.collisions > 0) {
                    // Потеря — миссия провалена
                    game.missionSucceeded = false;
                    finishGame();
                }
                break;

            case 'hold':
                // Проверяем, есть ли спутник в диапазоне holdMin..holdMax
                let anyInRange = false;
                for (const sat of game.satellites) {
                    const alt = radiusToAltitude(sat.radius);
                    if (alt >= level.holdMin && alt <= level.holdMax) {
                        anyInRange = true;
                        break;
                    }
                }
                if (anyInRange && game.collisions === 0) {
                    game.holdTimer += dt;
                    if (game.holdTimer >= level.duration) {
                        game.missionSucceeded = true;
                        unlockAchievement('holder');
                        finishGame();
                    }
                } else {
                    // Сбрасываем таймер, если вышли из диапазона
                    game.holdTimer = Math.max(0, game.holdTimer - dt * 2);
                }
                break;

            case 'evade':
                if (game.evadeCount >= level.evadeGoal) {
                    game.missionSucceeded = true;
                    finishGame();
                }
                break;

            case 'launch':
            case 'clean':
                // Проверяем, все ли спутники выведены
                const launchedTotal = game.satellites.length + game.collisions;
                if (launchedTotal >= game.totalSatellites && game.time >= game.flightTimeLimit) {
                    game.missionSucceeded = (game.satellites.length === game.totalSatellites && game.collisions === 0);
                    finishGame();
                }
                break;
        }
    }

    // ============================================================
    // ЛОГИКА
    // ============================================================
    function update(dt) {
        if (!game.running || game.finished || game.paused) return;

        game.time += dt;

        for (let c of game.clouds) {
            c.angle += c.speed * dt;
        }

        for (const id in game.evadeCooldowns) {
            if (game.evadeCooldowns[id] > 0) {
                game.evadeCooldowns[id] = Math.max(0, game.evadeCooldowns[id] - dt);
            }
        }

        if (!game.sandbox) {
            if (game.satellites.length + game.collisions < game.totalSatellites &&
                game.time - game.lastLaunchTime >= game.launchInterval) {
                const newSat = createSatellite(game.satellites.length + game.collisions);
                game.satellites.push(newSat);
                game.lastLaunchTime = game.time;
                launchedValue.textContent = (game.satellites.length + game.collisions) + ' / ' + game.totalSatellites;
                if (game.satellites.length === 1) unlockAchievement('first_launch');
            }
        }

        if (!game.sandbox && !game.debrisSpawned && Math.random() < DEBRIS_SPAWN_CHANCE) {
            spawnDebris();
        }
        updateDebris(dt);
        updateExplosions(dt);
        updateParticles(dt);

        for (let i = 0; i < game.satellites.length; i++) {
            const sat = game.satellites[i];
            const speed = sat.baseSpeed * sat.speedMultiplier;
            sat.angle += speed * dt;
            if (sat.angle > Math.PI * 2) sat.angle -= Math.PI * 2;
            if (sat.angle < 0) sat.angle += Math.PI * 2;

            const diff = sat.targetRadius - sat.radius;
            sat.radius += diff * 0.5 * dt;

            if (sat.hitFlash > 0) sat.hitFlash = Math.max(0, sat.hitFlash - dt * 2);
            if (sat.evadeFlash > 0) sat.evadeFlash = Math.max(0, sat.evadeFlash - dt * 3);

            sat.trail.push({ angle: sat.angle, radius: sat.radius });
            if (sat.trail.length > 40) sat.trail.shift();
        }

        checkCollisions();
        checkDebrisCollisions();
        checkAltitudeLimits(dt);
        checkMissionGoal(dt);
        updateSelectedInfo();
        updateHint();

        timeValue.textContent = game.time.toFixed(1);
        dvValue.textContent = game.totalDV;
    }

    function updateSelectedInfo() {
        if (!game.selectedSatellite) {
            selectedInfo.classList.add('hidden');
            if (correctBtn) correctBtn.disabled = true;
            if (evadeBtn) evadeBtn.disabled = true;
            return;
        }
        const sat = game.selectedSatellite;
        if (game.satellites.indexOf(sat) === -1) {
            clearSelection();
            return;
        }
        const altitudeKm = Math.round(radiusToAltitude(sat.radius));
        const speedPercent = Math.round(sat.speedMultiplier * 100);
        const fuelPercent = Math.round((sat.fuel / sat.maxFuel) * 100);

        let zoneTag = '';
        if (altitudeKm < MIN_ALTITUDE_KM + ALTITUDE_WARNING_MARGIN) zoneTag = ' ⚠ АТМ';
        else if (altitudeKm > MAX_ALTITUDE_KM - ALTITUDE_WARNING_MARGIN) zoneTag = ' ⚠ РАД';

        selectedValue.textContent =
            `SAT-${sat.id} (${sat.typeName}) | Выс: ${altitudeKm}км${zoneTag} | Скор: ${speedPercent}% | Топл: ${fuelPercent}%`;
        selectedInfo.classList.remove('hidden');

        if (correctBtn) correctBtn.disabled = sat.fuel < DV_PER_CORRECTION;

        if (evadeBtn) {
            const cd = game.evadeCooldowns[sat.id] || 0;
            const hasFuel = sat.fuel >= EVADE_FUEL_COST;
            const ready = cd <= 0 && hasFuel;
            evadeBtn.disabled = !ready;
            if (cd > 0) {
                evadeBtn.textContent = 'Уклонение (' + cd.toFixed(1) + ' с)';
            } else if (!hasFuel) {
                evadeBtn.textContent = 'Уклонение (нет топлива)';
            } else {
                evadeBtn.textContent = 'Уклонение (V)';
            }
        }
    }

    // ============================================================
    // СТОЛКНОВЕНИЯ
    // ============================================================
    function checkCollisions() {
        for (let i = 0; i < game.satellites.length; i++) {
            for (let j = i + 1; j < game.satellites.length; j++) {
                const s1 = game.satellites[i];
                const s2 = game.satellites[j];

                const radiusClose = Math.abs(s1.radius - s2.radius) < 15;
                if (!radiusClose) continue;

                let angleDiff = Math.abs(s1.angle - s2.angle);
                if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

                const s1x = Math.cos(s1.angle) * s1.radius;
                const s1y = Math.sin(s1.angle) * s1.radius * PERSPECTIVE_TILT;
                const s2x = Math.cos(s2.angle) * s2.radius;
                const s2y = Math.sin(s2.angle) * s2.radius * PERSPECTIVE_TILT;
                const screenDist = Math.hypot(s1x - s2x, s1y - s2y);

                if (angleDiff < 0.15 || screenDist < 14) {
                    handleSatelliteCollision(s1, s2);
                }
            }
        }
    }

    function handleSatelliteCollision(s1, s2) {
        game.collisions++;
        game.satCollisions++;
        collisionValue.textContent = game.collisions;
        collisionValue.style.color = '#ff4444';

        s1.fuel = Math.max(0, s1.fuel - SAT_COLLISION_FUEL_LOSS);
        s2.fuel = Math.max(0, s2.fuel - SAT_COLLISION_FUEL_LOSS);
        s1.speedMultiplier = Math.max(0.3, s1.speedMultiplier - SAT_COLLISION_SPEED_LOSS);
        s2.speedMultiplier = Math.max(0.3, s2.speedMultiplier - SAT_COLLISION_SPEED_LOSS);

        s1.hitFlash = 1.0;
        s2.hitFlash = 1.0;

        const midAngle = (s1.angle + s2.angle) / 2;
        const midRadius = (s1.radius + s2.radius) / 2;
        createExplosion(midAngle, midRadius, 0.7);

        s1.angle -= 0.12;
        s2.angle += 0.12;

        const destroyed = [];
        if (s1.fuel <= 0) destroyed.push(s1);
        if (s2.fuel <= 0) destroyed.push(s2);

        for (const sat of destroyed) {
            const idx = game.satellites.indexOf(sat);
            if (idx !== -1) {
                game.satellites.splice(idx, 1);
                if (game.selectedSatellite === sat) clearSelection();
                createExplosion(sat.angle, sat.radius, 1.2);
            }
        }

        if (destroyed.length > 0) {
            showBanner('💥 Спутники уничтожены столкновением!');
            launchedValue.textContent = (game.satellites.length + game.collisions) + ' / ' + game.totalSatellites;
        } else {
            showBanner('💥 Столкновение спутников! Повреждения.');
            unlockAchievement('survivor');
        }
    }

    function checkDebrisCollisions() {
        for (let i = game.debris.length - 1; i >= 0; i--) {
            const d = game.debris[i];
            if (!d.active) continue;

            const dx = Math.cos(d.angle) * d.radius;
            const dy = Math.sin(d.angle) * d.radius * PERSPECTIVE_TILT;

            for (let j = game.satellites.length - 1; j >= 0; j--) {
                const sat = game.satellites[j];
                const sx = Math.cos(sat.angle) * sat.radius;
                const sy = Math.sin(sat.angle) * sat.radius * PERSPECTIVE_TILT;

                const dist = Math.hypot(dx - sx, dy - sy);
                if (dist < d.hitRadius) {
                    handleDebrisHit(d, sat, j);
                    break;
                }
            }
        }
    }

    function handleDebrisHit(debrisObj, satellite, satIndex) {
        debrisObj.active = false;
        const di = game.debris.indexOf(debrisObj);
        if (di !== -1) game.debris.splice(di, 1);

        const wasCluster = debrisObj.typeKey === 'cluster';
        if (wasCluster) {
            spawnFragments(debrisObj);
        }

        game.collisions++;
        collisionValue.textContent = game.collisions;
        collisionValue.style.color = '#ff4444';

        game.satellites.splice(satIndex, 1);
        if (game.selectedSatellite === satellite) clearSelection();

        launchedValue.textContent = (game.satellites.length + game.collisions) + ' / ' + game.totalSatellites;

        createExplosion(satellite.angle, satellite.radius, wasCluster ? 1.3 : 1.0);

        if (wasCluster) {
            showBanner('💥 Спутник уничтожен осколочным облаком!');
        } else {
            showBanner('💥 Спутник уничтожен мусором!');
        }
    }

    // ============================================================
    // МАНЁВР УКЛОНЕНИЯ
    // ============================================================
    function evadeSelected() {
        if (!game.running || game.finished || game.paused) return;
        if (!game.selectedSatellite) {
            showBanner('Сначала выберите спутник!');
            return;
        }
        const sat = game.selectedSatellite;
        if (game.satellites.indexOf(sat) === -1) return;

        const cd = game.evadeCooldowns[sat.id] || 0;
        if (cd > 0) {
            showBanner('Уклонение перезаряжается: ' + cd.toFixed(1) + ' с');
            return;
        }
        if (sat.fuel < EVADE_FUEL_COST) {
            showBanner('Нет топлива для манёвра!');
            return;
        }

        const oldAngle = sat.angle;
        const oldRadius = sat.radius;

        sat.fuel -= EVADE_FUEL_COST;
        sat.spentDV += EVADE_FUEL_COST;
        game.totalDV += EVADE_FUEL_COST;

        sat.angle += EVADE_ANGLE_SHIFT;
        if (sat.angle > Math.PI * 2) sat.angle -= Math.PI * 2;

        sat.evadeFlash = 1.0;
        createExplosion(oldAngle, oldRadius, 0.4);

        game.evadeCooldowns[sat.id] = EVADE_COOLDOWN;

        game.evadeCount++;
        if (game.evadeCount >= 5) unlockAchievement('evade_ace');

        showBanner('🚀 Манёвр уклонения! −' + EVADE_FUEL_COST + ' топлива');

        updateSelectedInfo();
        updateHint();
    }

    // ============================================================
    // ОТРИСОВКА
    // ============================================================
    function drawDebrisShape(ctx, shape, color, glow, size) {
        ctx.fillStyle = color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = glow;
        ctx.beginPath();
        if (shape === 'diamond') {
            const s = size;
            ctx.moveTo(0, -s);
            ctx.lineTo(s, 0);
            ctx.lineTo(0, s);
            ctx.lineTo(-s, 0);
            ctx.closePath();
        } else if (shape === 'square') {
            const s = size;
            ctx.rect(-s, -s, s * 2, s * 2);
        } else if (shape === 'hex') {
            for (let k = 0; k < 6; k++) {
                const a = (Math.PI / 3) * k - Math.PI / 2;
                const px = Math.cos(a) * size;
                const py = Math.sin(a) * size;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
        }
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    function renderAltitudeZones(cx, cy) {
        const minR = altitudeToRadius(MIN_ALTITUDE_KM);
        ctx.beginPath();
        ctx.setLineDash([4, 6]);
        ctx.ellipse(cx, cy, minR, minR * PERSPECTIVE_TILT, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 80, 80, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);

        const maxR = altitudeToRadius(MAX_ALTITUDE_KM);
        ctx.beginPath();
        ctx.setLineDash([4, 6]);
        ctx.ellipse(cx, cy, maxR, maxR * PERSPECTIVE_TILT, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 170, 0, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function renderParticles() {
        for (const p of game.particles) {
            const alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 8;
            ctx.shadowColor = p.color;
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
    }

    function render() {
        const w = canvas.width, h = canvas.height;
        const cx = w / 2, cy = h / 2;
        ctx.clearRect(0, 0, w, h);

        const tSec = performance.now() / 1000;
        for (let i = 0; i < game.stars.length; i++) {
            const st = game.stars[i];
            const tw = 0.5 + 0.5 * Math.sin(tSec * st.speed + st.phase);
            ctx.globalAlpha = 0.3 + tw * 0.7;
            ctx.beginPath();
            ctx.arc(st.x * w, st.y * h, st.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        ctx.beginPath();
        ctx.arc(cx + 4, cy + 6, game.earthRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fill();

        const earthGrad = ctx.createRadialGradient(
            cx - game.earthRadius * 0.4, cy - game.earthRadius * 0.4, game.earthRadius * 0.1,
            cx, cy, game.earthRadius
        );
        earthGrad.addColorStop(0, '#4db8ff');
        earthGrad.addColorStop(0.5, '#1a6fb0');
        earthGrad.addColorStop(1, '#021a2e');
        ctx.beginPath();
        ctx.arc(cx, cy, game.earthRadius, 0, Math.PI * 2);
        ctx.fillStyle = earthGrad;
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, game.earthRadius, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = 'rgba(40, 160, 80, 0.6)';
        ctx.beginPath();
        ctx.ellipse(cx - 20, cy - 15, 25, 15, 0.5, 0, Math.PI * 2);
        ctx.ellipse(cx + 15, cy + 10, 30, 20, -0.3, 0, Math.PI * 2);
        ctx.ellipse(cx - 5, cy + 30, 15, 10, 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        for (let c of game.clouds) {
            const dx = Math.cos(c.angle) * game.earthRadius * c.dist;
            const dy = Math.sin(c.angle) * game.earthRadius * c.dist;
            ctx.globalAlpha = c.opacity;
            ctx.beginPath();
            ctx.ellipse(cx + dx, cy + dy, c.size, c.size * 0.6, c.angle, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
        ctx.restore();

        const highlightGrad = ctx.createRadialGradient(
            cx - game.earthRadius * 0.45, cy - game.earthRadius * 0.45, 0,
            cx - game.earthRadius * 0.45, cy - game.earthRadius * 0.45, game.earthRadius * 0.5
        );
        highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.beginPath();
        ctx.arc(cx - game.earthRadius * 0.45, cy - game.earthRadius * 0.45, game.earthRadius * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = highlightGrad;
        ctx.fill();

        const haloGrad = ctx.createRadialGradient(cx, cy, game.earthRadius, cx, cy, game.earthRadius + 30);
        haloGrad.addColorStop(0, 'rgba(0, 255, 255, 0.25)');
        haloGrad.addColorStop(1, 'rgba(0, 255, 255, 0)');
        ctx.beginPath();
        ctx.arc(cx, cy, game.earthRadius + 30, 0, Math.PI * 2);
        ctx.fillStyle = haloGrad;
        ctx.fill();

        renderAltitudeZones(cx, cy);

        if (game.running && game.satellites.length > 0) {
            for (let i = 0; i < game.satellites.length; i++) {
                const targetR = game.satellites[i].targetRadius;
                ctx.beginPath();
                ctx.setLineDash([5, 5]);
                ctx.ellipse(cx, cy, targetR, targetR * PERSPECTIVE_TILT, 0, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }

        if (game.satellites.length >= 2) {
            for (let i = 0; i < game.satellites.length; i++) {
                const s1 = game.satellites[i];
                const s2 = game.satellites[(i + 1) % game.satellites.length];
                let angleDiff = Math.abs(s1.angle - s2.angle);
                if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;
                const diffDeg = angleDiff * 180 / Math.PI;

                if (diffDeg < 30) {
                    let arcColor = diffDeg < 10 ? '#ff4444' : '#ffaa00';
                    const arcRadius = (s1.radius + s2.radius) / 2;
                    ctx.beginPath();
                    ctx.ellipse(cx, cy, arcRadius, arcRadius * PERSPECTIVE_TILT, 0, s1.angle, s2.angle);
                    ctx.strokeStyle = arcColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    let midAngle = (s1.angle + s2.angle) / 2;
                    if (Math.abs(s1.angle - s2.angle) > Math.PI) midAngle += Math.PI;
                    const tx = cx + Math.cos(midAngle) * arcRadius;
                    const ty = cy + Math.sin(midAngle) * arcRadius * PERSPECTIVE_TILT;
                    ctx.fillStyle = arcColor;
                    ctx.font = 'bold 10px Courier New';
                    ctx.fillText(diffDeg.toFixed(0) + '°', tx - 10, ty);
                }
            }
        }

        for (let i = 0; i < game.satellites.length; i++) {
            const sat = game.satellites[i];
            for (let t = 0; t < sat.trail.length; t++) {
                const p = sat.trail[t];
                const px = cx + Math.cos(p.angle) * p.radius;
                const py = cy + Math.sin(p.angle) * p.radius * PERSPECTIVE_TILT;
                const alpha = (t / sat.trail.length) * 0.4;
                ctx.beginPath();
                ctx.arc(px, py, 1 + (t / sat.trail.length) * 2, 0, Math.PI * 2);
                ctx.fillStyle = sat === game.selectedSatellite ? `rgba(255,255,255,${alpha})` : `rgba(0,255,255,${alpha})`;
                ctx.fill();
            }
        }

        for (let i = 0; i < game.debris.length; i++) {
            const d = game.debris[i];
            const type = DEBRIS_TYPES[d.typeKey];
            const x = cx + Math.cos(d.angle) * d.radius;
            const y = cy + Math.sin(d.angle) * d.radius * PERSPECTIVE_TILT;

            let visualSize = 5;
            if (d.typeKey === 'small') visualSize = 4;
            else if (d.typeKey === 'large') visualSize = 9;
            else if (d.typeKey === 'cluster') visualSize = 7;

            if (d.fragmentOf) {
                const pulse = 0.85 + 0.15 * Math.sin(tSec * 6 + i);
                visualSize = 3 * pulse;
            }

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(d.angle * 2 + i);
            drawDebrisShape(ctx, type.shape, type.color, type.glow, visualSize);
            ctx.restore();

            if (d.typeKey === 'large') {
                ctx.beginPath();
                ctx.arc(x, y, d.hitRadius, 0, Math.PI * 2);
                ctx.setLineDash([3, 4]);
                ctx.strokeStyle = 'rgba(255, 170, 0, 0.25)';
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }

        for (const ex of game.explosions) {
            const progress = 1 - ex.life / ex.maxLife;
            const x = cx + Math.cos(ex.angle) * ex.radius;
            const y = cy + Math.sin(ex.angle) * ex.radius * PERSPECTIVE_TILT;
            const r = (5 + progress * 25) * (ex.size || 1);
            const alpha = ex.life / ex.maxLife;

            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 200, 0, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 80, 0, ${alpha * 0.7})`;
            ctx.fill();
        }

        renderParticles();

        for (let i = 0; i < game.satellites.length; i++) {
            const sat = game.satellites[i];
            const x = cx + Math.cos(sat.angle) * sat.radius;
            const y = cy + Math.sin(sat.angle) * sat.radius * PERSPECTIVE_TILT;
            const altKm = radiusToAltitude(sat.radius);

            let satColor = '#00ffff';
            if (sat.fuel / sat.maxFuel <= 0.2) satColor = '#ffaa00';
            if (sat.fuel <= 0) satColor = '#ff4444';
            if (sat === game.selectedSatellite) satColor = '#ffffff';

            if (altKm < MIN_ALTITUDE_KM + ALTITUDE_WARNING_MARGIN) {
                ctx.beginPath();
                ctx.arc(x, y, 14, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 50, 50, 0.7)';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else if (altKm > MAX_ALTITUDE_KM - ALTITUDE_WARNING_MARGIN) {
                ctx.beginPath();
                ctx.arc(x, y, 14, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 170, 0, 0.7)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            if (sat.hitFlash > 0) {
                ctx.beginPath();
                ctx.arc(x, y, 12 + sat.hitFlash * 8, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 100, 0, ${sat.hitFlash * 0.6})`;
                ctx.fill();
            }

            if (sat.evadeFlash > 0) {
                ctx.beginPath();
                ctx.arc(x, y, 10 + (1 - sat.evadeFlash) * 20, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(0, 200, 255, ${sat.evadeFlash})`;
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fillStyle = satColor;
            ctx.shadowBlur = sat === game.selectedSatellite ? 15 : 8;
            ctx.shadowColor = satColor;
            ctx.fill();
            ctx.shadowBlur = 0;

            if (sat === game.selectedSatellite) {
                ctx.beginPath();
                ctx.arc(x, y, 10, 0, Math.PI * 2);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
    }

    // ============================================================
    // ЦИКЛ И КЛИК
    // ============================================================
    let lastTime = performance.now();
    function loop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        update(dt);
        render();
        requestAnimationFrame(loop);
    }

    function handleCanvasClick(event) {
        if (!game.running || game.finished) return;
        const rect = canvas.getBoundingClientRect();
        const clickX = event.clientX - rect.left;
        const clickY = event.clientY - rect.top;
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        let found = null;
        for (let i = 0; i < game.satellites.length; i++) {
            const sat = game.satellites[i];
            const x = cx + Math.cos(sat.angle) * sat.radius;
            const y = cy + Math.sin(sat.angle) * sat.radius * PERSPECTIVE_TILT;
            if (Math.hypot(clickX - x, clickY - y) < 25) { found = sat; break; }
        }

        if (found) {
            if (game.selectedSatellite === found) clearSelection();
            else game.selectedSatellite = found;
        } else {
            clearSelection();
        }
        updateSelectedInfo();
        updateHint();
    }

    function clearSelection() {
        game.selectedSatellite = null;
        selectedInfo.classList.add('hidden');
        if (correctBtn) correctBtn.disabled = true;
        if (evadeBtn) evadeBtn.disabled = true;
    }

    // ============================================================
    // КОРРЕКЦИЯ И ЗАВЕРШЕНИЕ
    // ============================================================
    function correctSelected() {
        if (!game.selectedSatellite) return;
        const sat = game.selectedSatellite;
        if (sat.fuel < DV_PER_CORRECTION) {
            showBanner('Нет топлива!');
            return;
        }
        sat.fuel -= DV_PER_CORRECTION;
        sat.spentDV += DV_PER_CORRECTION;
        game.totalDV += DV_PER_CORRECTION;
        game.correctionsMade = true;
        sat.speedMultiplier = Math.min(2.0, sat.speedMultiplier + 0.15);
        updateSelectedInfo();
    }

    function finishGame() {
        if (game.sandbox) return;
        if (game.finished) return;
        game.running = false;
        game.finished = true;

        const success = game.missionSucceeded;
        let altitudeBonus = 0;
        if (game.satellites.length === game.totalSatellites) {
            const altitudes = game.satellites.map(s => Math.round(s.radius));
            if (new Set(altitudes).size === game.totalSatellites) altitudeBonus = 50;
        }
        const fuelBonus = Math.max(0, 100 - game.totalDV);
        const score = success
            ? (game.satellites.length * 100) - (game.collisions * 200) + altitudeBonus + fuelBonus
            : 0;
        const isNewRecord = saveBestScore(score);

        let message = success ? 'Миссия выполнена!' : 'Цель не достигнута.';

        if (success && game.collisions === 0) unlockAchievement('no_collisions');
        if (success && !game.correctionsMade) unlockAchievement('no_corrections');
        if (game.satellites.length >= 5) unlockAchievement('many_satellites');
        if (success && game.debrisSpawned) unlockAchievement('dodger');
        if (success && game.clusterSpawned && !game.clusterSurvived) {
            unlockAchievement('debris_hunter');
        }
        if (game.evadeCount >= 5) unlockAchievement('evade_ace');

        const hasNext = game.currentLevel < CAMPAIGN.length - 1;
        if (success && !hasNext) unlockAchievement('campaign_done');

        resultTitle.textContent = success ? 'УСПЕХ' : 'НЕУДАЧА';
        resultTitle.style.color = success ? '#00ff00' : '#ff4444';

        let resultHTML = `${message}<br><br><strong>Балл:</strong> ${score}<br>
            Время: ${game.time.toFixed(1)} с<br>
            Столкновений: ${game.collisions}<br>ΔV: ${game.totalDV}<br>
            Уклонений: ${game.evadeCount}<br>
            Сгорело в атмосфере: ${game.atmosphereBurns}<br>
            Попаданий в радиацию: ${game.radiationHits}<br>
            Бонус за высоты: ${altitudeBonus}<br>Бонус за экономию: ${fuelBonus}`;

        if (isNewRecord) resultHTML += '<br><div class="record-text">🏆 НОВЫЙ РЕКОРД!</div>';

        resultText.innerHTML = resultHTML;

        if (success && hasNext) resultNextBtn.classList.remove('hidden');
        else resultNextBtn.classList.add('hidden');

        if (success && hasNext) {
            game.currentLevel++;
            saveProgress();
        }

        resultScreen.classList.remove('hidden');
        startBtn.disabled = true;
        pauseBtn.disabled = true;
        clearSelection();
        updateHint();
    }

    // ============================================================
    // СТАРТ / СБРОС / ПАУЗА
    // ============================================================
    function startGame() {
        if (game.running) return;

        game.running = true;
        game.paused = false;
        game.finished = false;
        game.time = 0;
        game.lastLaunchTime = 0;
        game.targetAltitude = parseInt(altitudeSlider.value, 10);
        game.impulse = parseInt(impulseSlider.value, 10);
        game.totalSatellites = game.sandbox
            ? Math.max(1, game.satellites.length)
            : parseInt(countSlider.value, 10);
        game.launchInterval = parseInt(intervalSlider.value, 10);
        if (!game.sandbox) game.satellites = [];
        game.collisions = 0;
        game.satCollisions = 0;
        game.totalDV = 0;
        game.debris = [];
        game.explosions = [];
        game.particles = [];
        game.debrisSpawned = false;
        game.clusterSpawned = false;
        game.clusterSurvived = false;
        game.correctionsMade = false;
        game.evadeCount = 0;
        game.evadeCooldowns = {};
        game.atmosphereBurns = 0;
        game.radiationHits = 0;
        game.holdTimer = 0;
        game.survivedTime = 0;
        game.missionSucceeded = false;

        resultScreen.classList.add('hidden');
        collisionValue.textContent = '0';
        collisionValue.style.color = '#00ffff';
        dvValue.textContent = '0';
        launchedValue.textContent = '0 / ' + game.totalSatellites;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        pauseBtn.textContent = 'ПАУЗА';
        clearSelection();
        updateHint();

        lastTime = performance.now();
    }

    function togglePause() {
        if (!game.running || game.finished) return;
        game.paused = !game.paused;
        pauseBtn.textContent = game.paused ? 'ПРОДОЛЖИТЬ' : 'ПАУЗА';
        updateHint();
    }

    function resetGame() {
        game.running = false;
        game.paused = false;
        game.finished = false;
        game.time = 0;
        game.satellites = [];
        game.collisions = 0;
        game.satCollisions = 0;
        game.totalDV = 0;
        game.debris = [];
        game.explosions = [];
        game.particles = [];
        game.debrisSpawned = false;
        game.clusterSpawned = false;
        game.clusterSurvived = false;
        game.correctionsMade = false;
        game.evadeCount = 0;
        game.evadeCooldowns = {};
        game.atmosphereBurns = 0;
        game.radiationHits = 0;
        game.holdTimer = 0;
        game.survivedTime = 0;
        game.missionSucceeded = false;

        resultScreen.classList.add('hidden');
        timeValue.textContent = '0.0';
        launchedValue.textContent = '0 / ' + (game.sandbox ? 0 : parseInt(countSlider.value, 10));
        collisionValue.textContent = '0';
        collisionValue.style.color = '#00ffff';
        dvValue.textContent = '0';
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.textContent = 'ПАУЗА';
        clearSelection();
        updateHint();
        render();
    }

    function nextMission() {
        resultScreen.classList.add('hidden');
        applyLevel();
        resetGame();
    }

    function resetCampaign() {
        if (!confirm('Начать кампанию с 1-го уровня?')) return;
        game.currentLevel = 0;
        saveProgress();
        applyLevel();
        resetGame();
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => alert("Ошибка fullscreen"));
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
        }
    }

    // ============================================================
    // РЕЖИМ ПЕСОЧНИЦЫ
    // ============================================================
    function enterSandbox() {
        game.sandbox = true;
        sideMenu.classList.add('hidden');
        sandboxBtn.classList.add('hidden');
        campaignBtn.classList.remove('hidden');
        sandboxIndicator.classList.remove('hidden');
        sandboxControls.classList.remove('hidden');
        missionInfo.classList.add('hidden');
        missionInfo.textContent = '🧪 Песочница — свободный режим';
        resetGame();
        showBanner('🧪 Режим песочницы');
        updateHint();
    }

    function exitSandbox() {
        game.sandbox = false;
        sideMenu.classList.add('hidden');
        sandboxBtn.classList.remove('hidden');
        campaignBtn.classList.add('hidden');
        sandboxIndicator.classList.add('hidden');
        sandboxControls.classList.add('hidden');
        missionInfo.classList.remove('hidden');
        applyLevel();
        resetGame();
        showBanner('🎯 Режим кампании');
        updateHint();
    }

    function addSandboxSatellite() {
        if (!game.sandbox) return;
        if (!game.running) startGame();
        const index = game.satellites.length;
        const sat = createSatellite(index);
        sat.id = index + 1;
        game.satellites.push(sat);
        game.totalSatellites = game.satellites.length;
        launchedValue.textContent = game.satellites.length + ' / ' + game.totalSatellites;
        showBanner('🛰 Добавлен спутник SAT-' + sat.id);
    }

    function addSandboxDebris() {
        if (!game.sandbox) return;
        if (!game.running) startGame();
        spawnDebris();
    }

    function clearSandboxDebris() {
        if (!game.sandbox) return;
        game.debris = [];
        game.debrisSpawned = false;
        game.clusterSpawned = false;
        showBanner('🧹 Мусор очищен');
    }

    // ============================================================
    // ОБРАБОТЧИКИ
    // ============================================================
    satTypeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            satTypeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            game.selectedSatType = btn.dataset.type;
        });
    });

    altitudeSlider.addEventListener('input', function () {
        altitudeValue.textContent = this.value;
        game.targetAltitude = parseInt(this.value, 10);
    });
    impulseSlider.addEventListener('input', function () {
        impulseValue.textContent = this.value;
        game.impulse = parseInt(this.value, 10);
    });
    countSlider.addEventListener('input', function () {
        countValue.textContent = this.value;
        if (!game.sandbox) {
            launchedValue.textContent = '0 / ' + this.value;
        }
    });
    intervalSlider.addEventListener('input', function () { intervalValue.textContent = this.value; });

    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', togglePause);
    if (correctBtn) correctBtn.addEventListener('click', correctSelected);
    if (evadeBtn) evadeBtn.addEventListener('click', evadeSelected);

    resetBtn.addEventListener('click', resetGame);
    resultResetBtn.addEventListener('click', resetGame);
    resultNextBtn.addEventListener('click', nextMission);
    fullscreenBtn.addEventListener('click', toggleFullscreen);

    menuBtn.addEventListener('click', () => sideMenu.classList.toggle('hidden'));
    closeMenuBtn.addEventListener('click', () => sideMenu.classList.add('hidden'));

    sandboxBtn.addEventListener('click', enterSandbox);
    campaignBtn.addEventListener('click', exitSandbox);

    addSatBtn.addEventListener('click', addSandboxSatellite);
    addDebrisBtn.addEventListener('click', addSandboxDebris);
    clearDebrisBtn.addEventListener('click', clearSandboxDebris);

    achievementsBtn.addEventListener('click', function () {
        renderAchievements();
        achievementsScreen.classList.remove('hidden');
        sideMenu.classList.add('hidden');
    });
    closeAchievementsBtn.addEventListener('click', function () {
        achievementsScreen.classList.add('hidden');
    });
    resetCampaignBtn.addEventListener('click', resetCampaign);
    resetAllBtn.addEventListener('click', resetAllData);

    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('touchstart', function (e) {
        if (e.touches.length === 1) {
            handleCanvasClick({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
        }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp') { altitudeSlider.value = Math.min(800, parseInt(altitudeSlider.value, 10) + 10); altitudeValue.textContent = altitudeSlider.value; game.targetAltitude = parseInt(altitudeSlider.value, 10); e.preventDefault(); }
        else if (e.key === 'ArrowDown') { altitudeSlider.value = Math.max(200, parseInt(altitudeSlider.value, 10) - 10); altitudeValue.textContent = altitudeSlider.value; game.targetAltitude = parseInt(altitudeSlider.value, 10); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { impulseSlider.value = Math.min(100, parseInt(impulseSlider.value, 10) + 5); impulseValue.textContent = impulseSlider.value; game.impulse = parseInt(impulseSlider.value, 10); e.preventDefault(); }
        else if (e.key === 'ArrowLeft') { impulseSlider.value = Math.max(10, parseInt(impulseSlider.value, 10) - 5); impulseValue.textContent = impulseSlider.value; game.impulse = parseInt(impulseSlider.value, 10); e.preventDefault(); }
        else if (e.key === ' ') { if (!game.running) startGame(); else togglePause(); e.preventDefault(); }
        else if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') { resetGame(); e.preventDefault(); }
        else if (e.key === 'c' || e.key === 'C' || e.key === 'с' || e.key === 'С') { correctSelected(); e.preventDefault(); }
        else if (e.key === 'v' || e.key === 'V' || e.key === 'м' || e.key === 'М') { evadeSelected(); e.preventDefault(); }
    });

    // ============================================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================================
    createStars();
    createClouds();
    loadData();
    applyLevel();
    resizeCanvas();
    requestAnimationFrame(loop);
})();
