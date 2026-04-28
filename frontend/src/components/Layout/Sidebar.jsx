import React from 'react';
import {
  Drawer, List, ListItem, ListItemIcon, ListItemText, ListItemButton,
  Box, Typography, Avatar, Divider, Chip
} from '@mui/material';
import {
  Dashboard, Map, Assignment, People, Analytics, CloudUpload,
  AdminPanelSettings, Person, Store, Notifications
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const navItems = {
  volunteer: [
    { label: 'My Dashboard', icon: <Dashboard />, path: '/volunteer' },
    { label: 'Task Marketplace', icon: <Store />, path: '/tasks' },
    { label: 'Crisis Map', icon: <Map />, path: '/map' },
    { label: 'Profile', icon: <Person />, path: '/profile' },
  ],
  ngo: [
    { label: 'NGO Dashboard', icon: <Dashboard />, path: '/ngo' },
    { label: 'Crisis Map', icon: <Map />, path: '/map' },
    { label: 'Task Marketplace', icon: <Store />, path: '/tasks' },
    { label: 'Survey Upload', icon: <CloudUpload />, path: '/survey' },
    { label: 'Analytics', icon: <Analytics />, path: '/analytics' },
    { label: 'Profile', icon: <Person />, path: '/profile' },
  ],
  admin: [
    { label: 'Admin Panel', icon: <AdminPanelSettings />, path: '/admin' },
    { label: 'NGO Dashboard', icon: <Dashboard />, path: '/ngo' },
    { label: 'Crisis Map', icon: <Map />, path: '/map' },
    { label: 'Analytics', icon: <Analytics />, path: '/analytics' },
    { label: 'Profile', icon: <Person />, path: '/profile' },
  ],
};

const ROLE_COLORS = { volunteer: '#00b4d8', ngo: '#f77f00', admin: '#d62828' };

function DrawerContent({ onClose }) {
  const { profile, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const items = navItems[role] || [];

  const handleNav = (path) => { navigate(path); if (onClose) onClose(); };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" fontWeight={800} sx={{ color: 'primary.main', letterSpacing: 1 }}>
          🌐 ResourceNet
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Smart Resource Allocation
        </Typography>
      </Box>

      {/* User Profile Summary */}
      {profile && (
        <Box sx={{ px: 2, pb: 2, textAlign: 'center' }}>
          <Avatar sx={{ bgcolor: ROLE_COLORS[role], mx: 'auto', mb: 1, width: 56, height: 56 }}>
            {profile.full_name?.[0] || 'U'}
          </Avatar>
          <Typography variant="body2" fontWeight={600}>{profile.full_name}</Typography>
          <Chip label={role?.toUpperCase()} size="small"
            sx={{ mt: 0.5, bgcolor: ROLE_COLORS[role], color: '#fff', fontWeight: 700, fontSize: 10 }} />
        </Box>
      )}

      <Divider sx={{ borderColor: 'rgba(0,180,216,0.15)' }} />

      {/* Nav Items */}
      <List sx={{ flex: 1, px: 1, pt: 1 }}>
        {items.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => handleNav(item.path)}
                sx={{
                  borderRadius: 3,
                  bgcolor: active ? 'rgba(0,180,216,0.15)' : 'transparent',
                  border: active ? '1px solid rgba(0,180,216,0.4)' : '1px solid transparent',
                  '&:hover': { bgcolor: 'rgba(0,180,216,0.1)' },
                  transition: 'all 0.2s',
                }}
              >
                <ListItemIcon sx={{ color: active ? 'primary.main' : 'text.secondary', minWidth: 36 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 700 : 400, color: active ? 'primary.main' : 'text.primary' }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(0,180,216,0.15)' }} />
      <Box sx={{ p: 2 }}>
        <ListItemButton onClick={logout} sx={{ borderRadius: 3, color: 'error.main' }}>
          <ListItemText primary="Sign Out" primaryTypographyProps={{ fontSize: 14, fontWeight: 600 }} />
        </ListItemButton>
      </Box>
    </Box>
  );
}

export default function Sidebar({ drawerWidth, mobileOpen, onClose }) {
  return (
    <>
      {/* Mobile drawer */}
      <Drawer variant="temporary" open={mobileOpen} onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: drawerWidth } }}>
        <DrawerContent onClose={onClose} />
      </Drawer>
      {/* Desktop permanent drawer */}
      <Drawer variant="permanent"
        sx={{ display: { xs: 'none', md: 'block' }, width: drawerWidth, flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' } }}>
        <DrawerContent />
      </Drawer>
    </>
  );
}
