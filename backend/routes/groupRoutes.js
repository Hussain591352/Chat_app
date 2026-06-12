const express = require('express');
const router = express.Router();
const {
  createGroup,
  getGroups,
  getGroupById,
  joinGroup,
  leaveGroup,
  getGroupMessages,
  sendGroupMessage,
} = require('../controllers/groupController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getGroups);
router.post('/', createGroup);
router.get('/:id', getGroupById);
router.post('/:id/join', joinGroup);
router.post('/:id/leave', leaveGroup);
router.get('/:id/messages', getGroupMessages);
router.post('/:id/messages', sendGroupMessage);

module.exports = router;
