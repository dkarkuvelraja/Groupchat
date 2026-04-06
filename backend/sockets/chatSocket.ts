import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/Message';

interface JwtPayload {
  id: string;
  email: string;
}

interface RoomUser {
  socketId: string;
  email: string;
}

const ROOM_NAME = 'general-group';
const REQUIRED_USERS = 3;

const roomUsers: Map<string, RoomUser> = new Map();

const chatSocket = (io: Server): void => {
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET as string
      ) as JwtPayload;
      (socket as any).user = decoded;
      next();
    } catch {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user as JwtPayload;
    console.log(`User connected: ${user.email} (${socket.id})`);

    socket.on('join_room', async () => {
      const alreadyInRoom = Array.from(roomUsers.values()).find(
        (u) => u.email === user.email
      );
      if (alreadyInRoom) {
        roomUsers.delete(alreadyInRoom.socketId);
      }

      socket.join(ROOM_NAME);
      roomUsers.set(socket.id, { socketId: socket.id, email: user.email });

      const usersInRoom = Array.from(roomUsers.values()).map((u) => u.email);
      const onlineCount = usersInRoom.length;

      io.to(ROOM_NAME).emit('user_joined', {
        email: user.email,
        usersInRoom,
        onlineCount,
      });

      if (onlineCount >= REQUIRED_USERS) {
        io.to(ROOM_NAME).emit('chat_active', {
          message: 'All users have joined! Chat is now active.',
          usersInRoom,
        });
      }

      const messages = await Message.find({ room: ROOM_NAME })
        .sort({ timestamp: 1 })
        .limit(100);
      socket.emit('message_history', messages);
    });

    socket.on(
      'send_message',
      async (data: { content: string }, callback?: (response: any) => void) => {
        if (!data.content || !data.content.trim()) return;

        const usersInRoom = Array.from(roomUsers.values()).map((u) => u.email);
        if (usersInRoom.length < REQUIRED_USERS) {
          if (callback) {
            callback({
              error: 'Chat is not active yet. Waiting for all users to join.',
            });
          }
          return;
        }

        try {
          const message = await Message.create({
            sender: user.email,
            content: data.content.trim(),
            room: ROOM_NAME,
            timestamp: new Date(),
          });

          io.to(ROOM_NAME).emit('receive_message', {
            _id: message._id,
            sender: message.sender,
            content: message.content,
            room: message.room,
            timestamp: message.timestamp,
          });
        } catch (error) {
          console.error('Error saving message:', error);
        }
      }
    );

    socket.on('typing', () => {
      socket.to(ROOM_NAME).emit('user_typing', { email: user.email });
    });

    socket.on('stop_typing', () => {
      socket.to(ROOM_NAME).emit('user_stop_typing', { email: user.email });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${user.email} (${socket.id})`);
      roomUsers.delete(socket.id);

      const usersInRoom = Array.from(roomUsers.values()).map((u) => u.email);
      const onlineCount = usersInRoom.length;

      io.to(ROOM_NAME).emit('user_left', {
        email: user.email,
        usersInRoom,
        onlineCount,
      });

      if (onlineCount < REQUIRED_USERS) {
        io.to(ROOM_NAME).emit('chat_inactive', {
          message: 'A user left. Waiting for all users to rejoin.',
          usersInRoom,
        });
      }
    });
  });
};

export default chatSocket;
