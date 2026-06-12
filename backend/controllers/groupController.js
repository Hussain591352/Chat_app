const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');

// @desc    Create a new group
// @route   POST /api/groups
const createGroup = async (req, res) => {
  try {
    const { name, description, memberIds } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    const members = memberIds ? [...new Set([...memberIds, req.user._id.toString()])] : [req.user._id];

    const group = await Group.create({
      name,
      description,
      admin: req.user._id,
      members,
    });

    const populated = await group.populate('members', 'name avatar isOnline');

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all groups for current user
// @route   GET /api/groups
const getGroups = async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name avatar isOnline')
      .populate('admin', 'name avatar')
      .sort({ updatedAt: -1 });

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single group
// @route   GET /api/groups/:id
const getGroupById = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members', 'name avatar isOnline')
      .populate('admin', 'name avatar');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Join a group
// @route   POST /api/groups/:id/join
const joinGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.includes(req.user._id);
    if (isMember) {
      return res.status(400).json({ message: 'Already a member of this group' });
    }

    group.members.push(req.user._id);
    await group.save();

    const populated = await group.populate('members', 'name avatar isOnline');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Leave a group
// @route   POST /api/groups/:id/leave
const leaveGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    group.members = group.members.filter(
      (m) => m.toString() !== req.user._id.toString()
    );

    if (group.admin.toString() === req.user._id.toString() && group.members.length > 0) {
      group.admin = group.members[0];
    }

    await group.save();

    res.json({ message: 'Left the group successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get group messages
// @route   GET /api/groups/:id/messages
const getGroupMessages = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.some(
      (m) => m.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }

    const messages = await GroupMessage.find({ groupId: id })
      .populate('sender', 'name avatar')
      .populate('seenBy.user', 'name')
      .sort({ createdAt: 1 });

    // Mark all messages as seen by current user
    const userId = req.user._id;
    await GroupMessage.updateMany(
      {
        groupId: id,
        'seenBy.user': { $ne: userId },
      },
      { $addToSet: { seenBy: { user: userId, seenAt: new Date() } } }
    );

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send group message
// @route   POST /api/groups/:id/messages
const sendGroupMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const group = await Group.findById(id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.some(
      (m) => m.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }

    const newMessage = await GroupMessage.create({
      groupId: id,
      sender: req.user._id,
      message,
      seenBy: [{ user: req.user._id, seenAt: new Date() }],
    });

    const populated = await newMessage.populate([
      { path: 'sender', select: 'name avatar' },
      { path: 'seenBy.user', select: 'name' },
    ]);

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroupById,
  joinGroup,
  leaveGroup,
  getGroupMessages,
  sendGroupMessage,
};
