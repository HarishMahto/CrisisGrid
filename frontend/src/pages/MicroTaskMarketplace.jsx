import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip,
  CircularProgress, TextField, Select, MenuItem, FormControl,
  InputLabel, Tabs, Tab, Stack, Avatar
} from '@mui/material';
import { FlashOn, LocationOn, Timer, EmojiEvents, CheckCircle } from '@mui/icons-material';
import { taskService } from '../services/services';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const PRIORITY_COLORS = { low: '#2dc653', medium: '#fcbf49', high: '#f77f00', emergency: '#d62828' };

function TaskSwipeCard({ task, onAccept }) {
  const [accepting, setAccepting] = useState(false);
  const handleAccept = async () => {
    setAccepting(true);
    try {
      await taskService.selfAssign(task.id);
      toast.success('Task accepted! 🎉');
      onAccept(task.id);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to accept task');
    } finally { setAccepting(false); }
  };
  return (
    <Card sx={{
      height: '100%', display: 'flex', flexDirection: 'column',
      transition: 'all 0.3s', '&:hover': { transform: 'translateY(-6px)', boxShadow: '0 20px 60px rgba(0,180,216,0.3)' }
    }}>
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Chip label={task.priority.toUpperCase()} size="small"
            sx={{ bgcolor: PRIORITY_COLORS[task.priority], color: '#fff', fontWeight: 800, fontSize: 10 }} />
          {task.duration_minutes && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Timer fontSize="small" sx={{ color: 'text.secondary', fontSize: 14 }} />
              <Typography variant="caption" color="text.secondary">{task.duration_minutes} min</Typography>
            </Box>
          )}
        </Box>
        <Typography variant="h6" fontWeight={700} mb={1}>{task.title}</Typography>
        <Typography variant="body2" color="text.secondary" mb={2} sx={{ flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {task.description}
        </Typography>
        {task.location_name && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
            <LocationOn fontSize="small" sx={{ color: 'primary.main', fontSize: 14 }} />
            <Typography variant="caption" sx={{ color: 'primary.main' }}>{task.location_name}</Typography>
          </Box>
        )}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Chip icon={<EmojiEvents />} label={`${task.impact_points} pts`}
            sx={{ bgcolor: 'rgba(247,127,0,0.15)', color: '#f77f00' }} />
          <Button variant="contained" onClick={handleAccept} disabled={accepting}
            sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)', borderRadius: 3, px: 3 }}>
            {accepting ? <CircularProgress size={18} color="inherit" /> : '⚡ Accept'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function MicroTaskMarketplace() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ type: 'all', priority: 'all' });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const params = {};
        if (filter.type !== 'all') params.task_type = filter.type;
        if (filter.priority !== 'all') params.status = 'created';
        const res = await taskService.getAllTasks(params);
        setTasks(res.data.filter(t => t.status === 'created'));
      } catch { toast.error('Failed to load tasks'); }
      finally { setLoading(false); }
    };
    fetchTasks();
  }, [filter]);

  const handleAccepted = (taskId) => setTasks(prev => prev.filter(t => t.id !== taskId));

  const microTasks = tasks.filter(t => t.task_type === 'micro');
  const standardTasks = tasks.filter(t => t.task_type === 'standard');

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #00b4d8, #48cae4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Task Marketplace ⚡
        </Typography>
        <Typography variant="body1" color="text.secondary">Find volunteer opportunities that fit your schedule</Typography>
      </Box>

      {/* Filters */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Task Type</InputLabel>
          <Select value={filter.type} label="Task Type" onChange={e => setFilter(p => ({ ...p, type: e.target.value }))}>
            <MenuItem value="all">All Types</MenuItem>
            <MenuItem value="micro">Micro Tasks</MenuItem>
            <MenuItem value="standard">Standard</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Priority</InputLabel>
          <Select value={filter.priority} label="Priority" onChange={e => setFilter(p => ({ ...p, priority: e.target.value }))}>
            <MenuItem value="all">All Priorities</MenuItem>
            {['low','medium','high','emergency'].map(p => <MenuItem key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</MenuItem>)}
          </Select>
        </FormControl>
        <Box sx={{ ml: 'auto', display: 'flex', gap: 1, alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">{tasks.length} tasks available</Typography>
        </Box>
      </Box>

      {/* Micro Tasks */}
      <Typography variant="h6" fontWeight={700} mb={2} sx={{ color: 'secondary.main' }}>⚡ Micro Tasks ({microTasks.length})</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>Quick 15–60 min volunteering opportunities</Typography>
      {microTasks.length === 0 ? (
        <Card sx={{ p: 3, textAlign: 'center', mb: 4 }}><Typography color="text.secondary">No micro tasks available right now</Typography></Card>
      ) : (
        <Grid container spacing={3} mb={4}>
          {microTasks.map(task => (
            <Grid item xs={12} sm={6} md={4} key={task.id}>
              <TaskSwipeCard task={task} onAccept={handleAccepted} />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Standard Tasks */}
      <Typography variant="h6" fontWeight={700} mb={2} sx={{ color: 'primary.main' }}>📋 Standard Tasks ({standardTasks.length})</Typography>
      {standardTasks.length === 0 ? (
        <Card sx={{ p: 3, textAlign: 'center' }}><Typography color="text.secondary">No standard tasks available</Typography></Card>
      ) : (
        <Grid container spacing={3}>
          {standardTasks.map(task => (
            <Grid item xs={12} sm={6} md={4} key={task.id}>
              <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={() => navigate(`/tasks/${task.id}`)}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Chip label={task.priority.toUpperCase()} size="small" sx={{ bgcolor: PRIORITY_COLORS[task.priority], color: '#fff', fontSize: 10 }} />
                    <Chip icon={<EmojiEvents />} label={`${task.impact_points} pts`} size="small" sx={{ bgcolor: 'rgba(247,127,0,0.15)', color: '#f77f00' }} />
                  </Box>
                  <Typography variant="h6" fontWeight={700} mb={1}>{task.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{task.description?.slice(0, 100)}...</Typography>
                  {task.location_name && <Typography variant="caption" color="primary.main" sx={{ mt: 1, display: 'block' }}>📍 {task.location_name}</Typography>}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
