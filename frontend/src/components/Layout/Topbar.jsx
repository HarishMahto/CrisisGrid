import React, { useState, useEffect } from 'react';
import {
  AppBar, Toolbar, IconButton, Typography, Badge, Box,
  Menu, MenuItem, Avatar, Tooltip, Chip
} from '@mui/material';
import { Menu as MenuIcon, Notifications, Circle } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/services';

export default function Topbar({ drawerWidth, onMenuClick }) {
  const { profile, role } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [anchorEl, setAnchorEl] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await notificationService.getNotifications();
        setNotifications(res.data.filter(n => !n.is_read).slice(0, 10));
      } catch {}
    };
    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications([]);
    setAnchorEl(null);
  };

  const ROLE_COLORS = { volunteer: '#00b4d8', ngo: '#f77f00', admin: '#d62828' };

  return (
    <AppBar position="fixed"
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        backdropFilter: 'blur(20px)',
        background: 'rgba(13,27,42,0.85)',
        borderBottom: '1px solid rgba(0,180,216,0.15)',
        boxShadow: 'none',
      }}>
      <Toolbar>
        <IconButton edge="start" onClick={onMenuClick} sx={{ mr: 2, display: { md: 'none' } }}>
          <MenuIcon />
        </IconButton>
        <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1, color: 'primary.main' }}>
          🌐 ResourceNet
        </Typography>
        {role && (
          <Chip label={role.toUpperCase()} size="small"
            sx={{ mr: 2, bgcolor: ROLE_COLORS[role], color: '#fff', fontWeight: 700, fontSize: 10 }} />
        )}
        {/* Notifications */}
        <Tooltip title="Notifications">
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
            <Badge badgeContent={notifications.length} color="error">
              <Notifications sx={{ color: 'text.secondary' }} />
            </Badge>
          </IconButton>
        </Tooltip>
        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}
          PaperProps={{ sx: { bgcolor: 'background.paper', border: '1px solid rgba(0,180,216,0.2)', minWidth: 300, maxHeight: 400 } }}>
          <MenuItem disableRipple>
            <Typography variant="subtitle2" fontWeight={700}>Notifications ({notifications.length})</Typography>
          </MenuItem>
          {notifications.length === 0 && <MenuItem disabled><Typography variant="body2">No new notifications</Typography></MenuItem>}
          {notifications.map(n => (
            <MenuItem key={n.id} onClick={() => setAnchorEl(null)} sx={{ flexDirection: 'column', alignItems: 'flex-start', py: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Circle sx={{ fontSize: 8, color: 'primary.main' }} />
                <Typography variant="body2" fontWeight={600}>{n.title}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ pl: 2 }}>{n.body}</Typography>
            </MenuItem>
          ))}
          {notifications.length > 0 && (
            <MenuItem onClick={handleMarkAllRead}>
              <Typography variant="caption" color="primary.main" fontWeight={600}>Mark all as read</Typography>
            </MenuItem>
          )}
        </Menu>
        {/* Avatar */}
        <Tooltip title="Profile">
          <IconButton onClick={() => navigate('/profile')} sx={{ ml: 1 }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: ROLE_COLORS[role] || 'primary.main', fontSize: 14, fontWeight: 700 }}>
              {profile?.full_name?.[0] || 'U'}
            </Avatar>
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
}
