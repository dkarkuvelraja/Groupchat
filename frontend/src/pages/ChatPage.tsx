import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import {
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Avatar,
  IconButton,
  Chip,
  CircularProgress,
  Fade,
  LinearProgress,
} from '@mui/material';
import {
  Send,
  Logout,
  Group,
  Circle,
  ChatBubbleOutline,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import ChatMessage from '../components/ChatMessage';

interface Message {
  _id: string;
  sender: string;
  content: string;
  room: string;
  timestamp: string;
}

const ChatPage: React.FC = () => {
  const { user, token, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [joined, setJoined] = useState(false);
  const [chatActive, setChatActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [connecting, setConnecting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (!authLoading && !token) {
      navigate('/login');
    }
  }, [authLoading, token, navigate]);

  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  const handleJoin = () => {
    if (!token) return;
    setConnecting(true);

    const newSocket = io('http://localhost:5000', {
      auth: { token },
    });

    newSocket.on('connect', () => {
      setConnecting(false);
      setJoined(true);
      newSocket.emit('join_room');
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setConnecting(false);
    });

    newSocket.on('message_history', (history: Message[]) => {
      setMessages(history);
    });

    newSocket.on('user_joined', (data: { email: string; usersInRoom: string[]; onlineCount: number }) => {
      setOnlineCount(data.onlineCount);
      setOnlineUsers(data.usersInRoom);
    });

    newSocket.on('chat_active', (data: { message: string; usersInRoom: string[] }) => {
      setChatActive(true);
      setOnlineUsers(data.usersInRoom);
    });

    newSocket.on('chat_inactive', (data: { message: string; usersInRoom: string[] }) => {
      setChatActive(false);
      setOnlineUsers(data.usersInRoom);
    });

    newSocket.on('receive_message', (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    newSocket.on('user_left', (data: { email: string; usersInRoom: string[]; onlineCount: number }) => {
      setOnlineCount(data.onlineCount);
      setOnlineUsers(data.usersInRoom);
    });

    newSocket.on('user_typing', (data: { email: string }) => {
      setTypingUsers((prev) => (prev.includes(data.email) ? prev : [...prev, data.email]));
    });

    newSocket.on('user_stop_typing', (data: { email: string }) => {
      setTypingUsers((prev) => prev.filter((e) => e !== data.email));
    });

    newSocket.on('disconnect', () => {
      setJoined(false);
      setChatActive(false);
    });

    setSocket(newSocket);
  };

  const handleSend = () => {
    if (!input.trim() || !socket || !chatActive) return;
    socket.emit('send_message', { content: input.trim() });
    setInput('');
    socket.emit('stop_typing');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    if (socket) {
      socket.emit('typing');
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing');
      }, 1500);
    }
  };

  const handleLogout = () => {
    if (socket) socket.disconnect();
    logout();
    navigate('/login');
  };

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0a0a1a' }}>
        <CircularProgress sx={{ color: '#6366f1' }} />
      </Box>
    );
  }

  if (!token) return null;

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #0a0a1a 0%, #0f0f2e 100%)',
      }}
    >
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          px: 3,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(18,18,42,0.9)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(99,102,241,0.1)',
          borderRadius: 0,
          zIndex: 10,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(99,102,241,0.3)',
            }}
          >
            <Group sx={{ color: '#fff', fontSize: 22 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
              General Group
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Circle sx={{ fontSize: 8, color: joined ? '#22c55e' : '#6b7280' }} />
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                {onlineCount} online
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Chip
            label={user?.email}
            size="small"
            sx={{
              background: 'rgba(99,102,241,0.15)',
              color: '#a78bfa',
              fontWeight: 500,
              fontSize: '0.75rem',
              border: '1px solid rgba(99,102,241,0.2)',
            }}
          />
          <IconButton onClick={handleLogout} size="small" sx={{ color: 'rgba(255,255,255,0.4)', '&:hover': { color: '#ef4444' } }}>
            <Logout fontSize="small" />
          </IconButton>
        </Box>
      </Paper>

      {/* Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!joined ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Fade in timeout={600}>
              <Paper
                elevation={0}
                sx={{
                  p: 5,
                  textAlign: 'center',
                  background: 'rgba(18,18,42,0.6)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(99,102,241,0.12)',
                  borderRadius: 3,
                  maxWidth: 400,
                }}
              >
                <Box
                  sx={{
                    width: 72,
                    height: 72,
                    borderRadius: '20px',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 3,
                    boxShadow: '0 8px 40px rgba(99,102,241,0.35)',
                  }}
                >
                  <ChatBubbleOutline sx={{ color: '#fff', fontSize: 34 }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
                  General Group Chat
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', mb: 3.5 }}>
                  Join the room to start chatting. Chat activates when all 3 users are present.
                </Typography>
                <Button
                  id="join-room-btn"
                  variant="contained"
                  onClick={handleJoin}
                  disabled={connecting}
                  sx={{
                    px: 5,
                    py: 1.4,
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    textTransform: 'none',
                    boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #5558e6, #7c4fe0)',
                      boxShadow: '0 6px 28px rgba(99,102,241,0.45)',
                    },
                  }}
                >
                  {connecting ? <CircularProgress size={24} color="inherit" /> : 'Join Room'}
                </Button>
              </Paper>
            </Fade>
          </Box>
        ) : !chatActive ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Fade in timeout={600}>
              <Paper
                elevation={0}
                sx={{
                  p: 5,
                  textAlign: 'center',
                  background: 'rgba(18,18,42,0.6)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(99,102,241,0.12)',
                  borderRadius: 3,
                  maxWidth: 400,
                }}
              >
                <CircularProgress size={48} sx={{ color: '#6366f1', mb: 3 }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', mb: 1 }}>
                  Waiting for users...
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', mb: 3 }}>
                  {onlineCount}/3 users have joined. Chat will activate when everyone arrives.
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap' }}>
                  {onlineUsers.map((email) => (
                    <Chip
                      key={email}
                      avatar={<Avatar sx={{ bgcolor: '#6366f1', width: 24, height: 24, fontSize: 12 }}>{email[0].toUpperCase()}</Avatar>}
                      label={email}
                      size="small"
                      sx={{
                        background: 'rgba(99,102,241,0.15)',
                        color: '#a78bfa',
                        border: '1px solid rgba(99,102,241,0.2)',
                        fontSize: '0.72rem',
                      }}
                    />
                  ))}
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={(onlineCount / 3) * 100}
                  sx={{
                    mt: 3,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: 'rgba(99,102,241,0.1)',
                    '& .MuiLinearProgress-bar': {
                      background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                      borderRadius: 3,
                    },
                  }}
                />
              </Paper>
            </Fade>
          </Box>
        ) : (
          <>
            {/* Messages */}
            <Box
              sx={{
                flex: 1,
                overflowY: 'auto',
                py: 2,
                px: 1,
                '&::-webkit-scrollbar': { width: 6 },
                '&::-webkit-scrollbar-track': { background: 'transparent' },
                '&::-webkit-scrollbar-thumb': {
                  background: 'rgba(99,102,241,0.3)',
                  borderRadius: 3,
                },
              }}
            >
              {messages.length === 0 && (
                <Box sx={{ textAlign: 'center', mt: 8 }}>
                  <ChatBubbleOutline sx={{ fontSize: 48, color: 'rgba(255,255,255,0.1)', mb: 2 }} />
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.3)' }}>
                    No messages yet. Start the conversation!
                  </Typography>
                </Box>
              )}
              {messages.map((msg) => (
                <ChatMessage
                  key={msg._id}
                  sender={msg.sender}
                  content={msg.content}
                  timestamp={msg.timestamp}
                  isOwn={msg.sender === user?.email}
                />
              ))}
              <div ref={messagesEndRef} />
            </Box>

            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <Fade in>
                <Box sx={{ px: 3, pb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: 'rgba(167,139,250,0.7)', fontStyle: 'italic' }}>
                    {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </Typography>
                </Box>
              </Fade>
            )}

            {/* Input */}
            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                background: 'rgba(18,18,42,0.9)',
                backdropFilter: 'blur(20px)',
                borderTop: '1px solid rgba(99,102,241,0.1)',
                borderRadius: 0,
              }}
            >
              <TextField
                id="message-input"
                fullWidth
                placeholder="Type a message..."
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                size="small"
                autoComplete="off"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    background: 'rgba(255,255,255,0.04)',
                    borderRadius: '12px',
                    '& fieldset': { border: '1px solid rgba(99,102,241,0.15)' },
                    '&:hover fieldset': { borderColor: 'rgba(99,102,241,0.3)' },
                    '&.Mui-focused fieldset': { borderColor: '#6366f1' },
                  },
                  '& input': { color: '#fff', fontSize: '0.9rem' },
                }}
              />
              <IconButton
                id="send-message-btn"
                onClick={handleSend}
                disabled={!input.trim()}
                sx={{
                  width: 44,
                  height: 44,
                  background: input.trim()
                    ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                    : 'rgba(255,255,255,0.05)',
                  borderRadius: '12px',
                  boxShadow: input.trim() ? '0 4px 16px rgba(99,102,241,0.35)' : 'none',
                  transition: 'all 0.2s',
                  '&:hover': {
                    background: input.trim()
                      ? 'linear-gradient(135deg, #5558e6, #7c4fe0)'
                      : 'rgba(255,255,255,0.08)',
                  },
                }}
              >
                <Send sx={{ color: input.trim() ? '#fff' : 'rgba(255,255,255,0.2)', fontSize: 20 }} />
              </IconButton>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  );
};

export default ChatPage;
