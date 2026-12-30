const express = require('express');
const db = require('../utils/database');

const router = express.Router();

// Public read-only catalog consumed by the Sales API sync (and safe for the mobile app).
router.get('/', async (req, res) => {
    try {
        const games = await db.query(
            "SELECT id, game_name, status FROM es_game WHERE UPPER(status) = 'ACTIVE' ORDER BY game_name ASC"
        );

        const devices = await db.query(
            `SELECT d.id, d.device_name, d.device_mac, d.device_ip, d.status,
                    s.game_id
             FROM es_device d
             INNER JOIN es_setup s ON s.id = d.setup_id
             WHERE UPPER(d.status) = 'ACTIVE'
               AND UPPER(s.is_current) = 'YES'
               AND s.game_id IS NOT NULL
             ORDER BY d.device_name ASC`
        );

        const devicesByGame = new Map();
        for (const device of devices) {
            const gameId = Number(device.game_id);
            if (!devicesByGame.has(gameId)) {
                devicesByGame.set(gameId, []);
            }
            devicesByGame.get(gameId).push({
                id: Number(device.id),
                name: device.device_name,
                mac: device.device_mac,
                ip: device.device_ip,
                status: device.status,
            });
        }

        const payload = games.map((game) => {
            const gameDevices = devicesByGame.get(Number(game.id)) || [];
            return {
                id: Number(game.id),
                name: game.game_name,
                status: game.status,
                device_count: gameDevices.length,
                devices: gameDevices,
            };
        });

        return res.json({ success: true, data: { games: payload } });
    } catch (error) {
        console.error('Get arcade games error:', error);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
