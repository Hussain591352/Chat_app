const express = require('express');
const router = express.Router();
const { getUsers, searchUsers, getUserById } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getUsers);
router.get('/search', searchUsers);
router.get('/:id', getUserById);

module.exports = router;
