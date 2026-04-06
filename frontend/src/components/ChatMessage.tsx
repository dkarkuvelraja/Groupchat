import React from 'react';
import { Box, Typography } from '@mui/material';

interface ChatMessageProps {
  sender: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ sender, content, timestamp, isOwn }) => {
  const time = new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        mb: 1.5,
        px: 1,
      }}
    >
      <Box
        sx={{
          maxWidth: '70%',
          borderRadius: isOwn ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          px: 2,
          py: 1.2,
          background: isOwn
            ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
            : 'rgba(255,255,255,0.07)',
          boxShadow: isOwn
            ? '0 2px 12px rgba(99,102,241,0.25)'
            : '0 1px 4px rgba(0,0,0,0.18)',
          backdropFilter: isOwn ? 'none' : 'blur(8px)',
          border: isOwn ? 'none' : '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {!isOwn && (
          <Typography
            variant="caption"
            sx={{
              color: '#a78bfa',
              fontWeight: 600,
              display: 'block',
              mb: 0.3,
              fontSize: '0.72rem',
              letterSpacing: 0.3,
            }}
          >
            {sender}
          </Typography>
        )}
        <Typography
          variant="body2"
          sx={{
            color: isOwn ? '#fff' : 'rgba(255,255,255,0.92)',
            lineHeight: 1.5,
            wordBreak: 'break-word',
          }}
        >
          {content}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            color: isOwn ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.35)',
            display: 'block',
            textAlign: 'right',
            mt: 0.4,
            fontSize: '0.65rem',
          }}
        >
          {time}
        </Typography>
      </Box>
    </Box>
  );
};

export default ChatMessage;
