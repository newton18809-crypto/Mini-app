const { Router } = require('express');
const userService = require('../services/userService');

const router = Router();

router.get('/', (req, res) => {
    const { search = '', limit = 50, offset = 0 } = req.query;
    const result = userService.getDbClients(search, Number(limit), Number(offset));
    res.json(result);
});

router.get('/stats', (_req, res) => {
    res.json(userService.getUserStats());
});

router.get('/all-ids', (_req, res) => {
    const users = userService.getAllUsers();
    res.json({ users, total: users.length });
});

router.get('/columns', (_req, res) => {
    res.json({ columns: userService.getDbColumns() });
});

module.exports = router;
