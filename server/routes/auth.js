const { Router } = require('express');
const { handleLogin, handleDevLogin } = require('../middlewares/auth');

const router = Router();

router.post('/login', handleLogin);
router.post('/dev-login', handleDevLogin);

module.exports = router;
