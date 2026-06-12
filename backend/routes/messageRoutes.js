const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, markSeen } = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/:userId', getMessages);
router.post('/send', sendMessage);
router.put('/seen/:senderId', markSeen);

module.exports = router;
