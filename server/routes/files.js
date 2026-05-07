const { Router } = require('express');
const fileService = require('../services/fileService');

const router = Router();

router.get('/list', (req, res) => {
    const { path: dirPath = '' } = req.query;
    res.json(fileService.listDirectory(dirPath));
});

router.get('/read', (req, res) => {
    const { path: filePath } = req.query;
    if (!filePath) return res.status(400).json({ error: 'path required' });
    res.json(fileService.readFile(filePath));
});

module.exports = router;
