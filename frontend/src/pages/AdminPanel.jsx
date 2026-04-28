import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip, Avatar,
  Table, TableBody, TableCell, TableHead, TableRow, TableContainer,
  Paper, Select, MenuItem, FormControl, InputLabel, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Tabs, Tab
} from '@mui/material';
import { People, Assignment, VerifiedUser, Delete, AdminPanelSettings, Analytics } from '@mui/icons-material';
import { adminService, analyticsService } from '../services/services';
import toast from 'react-hot-toast';

const ROLE_COLORS = { volunteer: '#00b4d8', ngo: '#f77f00', admin: '#d62828' };

export default function AdminPanel() {
  const [tab, setTab] = useState(0);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [usersRes, tasksRes, statsRes, skillsRes] = await Promise.all([
          adminService.getUsers(),
          adminService.getAllTasks(),
          analyticsService.getAdminStats(),
          adminService.getSkills(),
        ]);
        setUsers(usersRes.data);
        setTasks(tasksRes.data);
        setStats(statsRes.data);
        setSkills(skillsRes.data);
      } catch { toast.error('Failed to load admin data'); }
      finally { setLoading(false); }
    };
    fetchAll();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminService.updateRole(userId, newRole);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast.success('Role updated');
    } catch { toast.error('Failed to update role'); }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await adminService.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #d62828, #f77f00)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Admin Panel 🛡️
        </Typography>
        <Typography variant="body1" color="text.secondary">Platform management & oversight</Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={3} mb={4}>
        {[
          { label: 'Total Users', value: stats?.total_users || 0, color: '#00b4d8' },
          { label: 'Volunteers', value: stats?.total_volunteers || 0, color: '#2dc653' },
          { label: 'NGOs', value: stats?.total_ngos || 0, color: '#f77f00' },
          { label: 'Total Tasks', value: stats?.total_tasks || 0, color: '#fcbf49' },
          { label: 'Completed', value: stats?.completed_tasks || 0, color: '#00b4d8' },
        ].map(s => (
          <Grid item xs={6} sm={4} md={2.4} key={s.label}>
            <Card><CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight={800} sx={{ color: s.color }}>{s.value}</Typography>
              <Typography variant="caption" color="text.secondary">{s.label}</Typography>
            </CardContent></Card>
          </Grid>
        ))}
      </Grid>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label={`👥 Users (${users.length})`} />
        <Tab label={`📋 Tasks (${tasks.length})`} />
        <Tab label={`🔧 Skills (${skills.length})`} />
      </Tabs>

      {/* Users Tab */}
      {tab === 0 && (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Tasks</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map(user => (
                <TableRow key={user.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: ROLE_COLORS[user.role], fontSize: 12 }}>{user.full_name?.[0]}</Avatar>
                      <Typography variant="body2" fontWeight={600}>{user.full_name}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{user.email}</Typography></TableCell>
                  <TableCell>
                    <Select size="small" value={user.role} onChange={e => handleRoleChange(user.id, e.target.value)}
                      sx={{ fontSize: 12, '& .MuiSelect-select': { py: 0.5 } }}>
                      <MenuItem value="volunteer">Volunteer</MenuItem>
                      <MenuItem value="ngo">NGO</MenuItem>
                      <MenuItem value="admin">Admin</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Chip label={user.is_available ? 'Active' : 'Inactive'} size="small"
                      sx={{ bgcolor: user.is_available ? 'rgba(45,198,83,0.15)' : 'rgba(150,150,150,0.15)', color: user.is_available ? '#2dc653' : '#999' }} />
                  </TableCell>
                  <TableCell><Typography variant="body2">{user.total_tasks_completed}</Typography></TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => handleDeleteUser(user.id)} sx={{ color: 'error.main' }}><Delete fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Tasks Tab */}
      {tab === 1 && (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Type</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.map(task => (
                <TableRow key={task.id}>
                  <TableCell><Typography variant="body2" fontWeight={600}>{task.title}</Typography></TableCell>
                  <TableCell><Chip label={task.priority} size="small" /></TableCell>
                  <TableCell><Chip label={task.status.replace('_',' ')} size="small" /></TableCell>
                  <TableCell><Chip label={task.task_type} size="small" variant="outlined" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Skills Tab */}
      {tab === 2 && (
        <Grid container spacing={2}>
          {skills.map(skill => (
            <Grid item xs={12} sm={6} md={4} key={skill.id}>
              <Card>
                <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>{skill.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{skill.category}</Typography>
                  </Box>
                  <IconButton size="small" onClick={() => adminService.deleteSkill(skill.id).then(() => setSkills(p => p.filter(s => s.id !== skill.id)))} sx={{ color: 'error.main' }}>
                    <Delete fontSize="small" />
                  </IconButton>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
