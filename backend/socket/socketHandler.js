const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const GroupMessage = require('../models/GroupMessage');
const Group = require('../models/Group');

// Map of userId -> socketId
const userSocketMap = new Map();

const getSocketId = (userId) => userSocketMap.get(userId.toString());

const setupSocket = (io) => {
  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: No token'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`User connected: ${socket.user.name} (${userId})`);

    // Store socket mapping
    userSocketMap.set(userId, socket.id);

    // Mark user as online
    await User.findByIdAndUpdate(userId, { isOnline: true });

    // Broadcast online status
    io.emit('user-online', { userId });

    // Auto-join all groups the user belongs to
    try {
      const groups = await Group.find({ members: userId });
      groups.forEach((group) => {
        socket.join(`group:${group._id}`);
      });
    } catch (err) {
      console.error('Error joining groups:', err);
    }

    // ─── PRIVATE MESSAGING ───────────────────────────────────────────────

    socket.on('send-message', async (data) => {
      try {
        const { receiverId, message } = data;

        const newMessage = await Message.create({
          sender: userId,
          receiver: receiverId,
          message,
        });

        const populated = await newMessage.populate([
          { path: 'sender', select: 'name avatar' },
          { path: 'receiver', select: 'name avatar' },
        ]);

        // Send to receiver if online
        const receiverSocketId = getSocketId(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('receive-message', populated);
        }

        // Send back to sender for confirmation
        socket.emit('message-sent', populated);
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('typing', ({ receiverId }) => {
      const receiverSocketId = getSocketId(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing', { senderId: userId });
      }
    });

    socket.on('stop-typing', ({ receiverId }) => {
      const receiverSocketId = getSocketId(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('stop-typing', { senderId: userId });
      }
    });

    socket.on('message-seen', async ({ senderId, messageId }) => {
      try {
        if (messageId) {
          await Message.findByIdAndUpdate(messageId, {
            seen: true,
            seenAt: new Date(),
          });
        } else {
          await Message.updateMany(
            { sender: senderId, receiver: userId, seen: false },
            { seen: true, seenAt: new Date() }
          );
        }

        const senderSocketId = getSocketId(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('message-seen', {
            seenBy: userId,
            senderId,
            messageId,
          });
        }
      } catch (err) {
        console.error('Error marking message seen:', err);
      }
    });

    // ─── GROUP MESSAGING ──────────────────────────────────────────────────

    socket.on('create-group', async (data) => {
      try {
        const { name, description, memberIds } = data;
        const members = memberIds
          ? [...new Set([...memberIds, userId])]
          : [userId];

        const group = await Group.create({
          name,
          description,
          admin: userId,
          members,
        });

        const populated = await group.populate('members', 'name avatar isOnline');

        // Join the room and notify members
        socket.join(`group:${group._id}`);

        members.forEach((memberId) => {
          const mSocketId = getSocketId(memberId.toString());
          if (mSocketId && memberId.toString() !== userId) {
            io.to(mSocketId).emit('group-created', populated);
            // Make them join the room
            const memberSocket = io.sockets.sockets.get(mSocketId);
            if (memberSocket) memberSocket.join(`group:${group._id}`);
          }
        });

        socket.emit('group-created', populated);
      } catch (err) {
        socket.emit('error', { message: 'Failed to create group' });
      }
    });

    socket.on('join-group', async ({ groupId }) => {
      try {
        const group = await Group.findById(groupId);
        if (!group) return;

        const isMember = group.members.some((m) => m.toString() === userId);
        if (!isMember) {
          group.members.push(userId);
          await group.save();
        }

        socket.join(`group:${groupId}`);
        socket.emit('joined-group', { groupId });

        // Notify group members
        socket.to(`group:${groupId}`).emit('member-joined', {
          groupId,
          user: { _id: userId, name: socket.user.name, avatar: socket.user.avatar },
        });
      } catch (err) {
        socket.emit('error', { message: 'Failed to join group' });
      }
    });

    socket.on('group-message', async (data) => {
      try {
        const { groupId, message } = data;

        const group = await Group.findById(groupId);
        if (!group) return;

        const isMember = group.members.some((m) => m.toString() === userId);
        if (!isMember) return;

        const newMessage = await GroupMessage.create({
          groupId,
          sender: userId,
          message,
          seenBy: [{ user: userId, seenAt: new Date() }],
        });

        const populated = await newMessage.populate([
          { path: 'sender', select: 'name avatar' },
          { path: 'seenBy.user', select: 'name' },
        ]);

        // Broadcast to all group members
        io.to(`group:${groupId}`).emit('group-message', populated);
      } catch (err) {
        socket.emit('error', { message: 'Failed to send group message' });
      }
    });

    socket.on('group-typing', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('group-typing', {
        groupId,
        user: { _id: userId, name: socket.user.name },
      });
    });

    socket.on('group-stop-typing', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('group-stop-typing', {
        groupId,
        userId,
      });
    });

    socket.on('group-message-seen', async ({ groupId }) => {
      try {
        await GroupMessage.updateMany(
          { groupId, 'seenBy.user': { $ne: userId } },
          { $addToSet: { seenBy: { user: userId, seenAt: new Date() } } }
        );

        socket.to(`group:${groupId}`).emit('group-message-seen', {
          groupId,
          seenBy: userId,
        });
      } catch (err) {
        console.error('Error marking group messages seen:', err);
      }
    });

    // ─── DISCONNECT ───────────────────────────────────────────────────────

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.name}`);
      userSocketMap.delete(userId);

      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen: new Date(),
      });

      io.emit('user-offline', { userId });
    });
  });
};

module.exports = { setupSocket, getSocketId };
