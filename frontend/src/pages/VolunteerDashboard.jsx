import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip,
  CircularProgress, Avatar, LinearProgress, Divider, Stack
} from '@mui/material';
import {
  Assignment, CheckCircle, Star, EmojiEvents, FlashOn, LocationOn
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { taskService, volunteerService, notificationService } from '../services/services';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

function StatsCard({ label, value, icon, color, sub }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h4" fontWeight={800} sx={{ color }}>{value}</Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>{label}</Typography>
            {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
          </Box>
          <Avatar sx={{ bgcolor: `${color}22`, width: 52, height: 52 }}>
            {React.cloneElement(icon, { sx: { color } })}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );
}

const PRIORITY_COLORS = { low: '#2dc653', medium: '#fcbf49', high: '#f77f00', emergency: '#d62828' };
const STATUS_COLORS = { created: '#00b4d8', assigned: '#f77f00', in_progress: '#fcbf49', completed: '#2dc653', cancelled: '#90caf9' };

function TaskCard({ task, onAccept, onStart, onComplete }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>{task.title}</Typography>
          <Stack direction="row" spacing={1}>
            <Chip label={task.priority} size="small" sx={{ bgcolor: PRIORITY_COLORS[task.priority], color: '#fff', fontWeight: 700, fontSize: 10 }} />
            <Chip label={task.status.replace('_', ' ')} size="small" sx={{ bgcolor: STATUS_COLORS[task.status], color: '#fff', fontWeight: 700, fontSize: 10 }} />
          </Stack>
        </Box>
        <Typography variant="body2" color="text.secondary" mb={1} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {task.description}
        </Typography>
        {task.location_name && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
            <LocationOn fontSize="small" sx={{ color: 'text.secondary', fontSize: 14 }} />
            <Typography variant="caption" color="text.secondary">{task.location_name}</Typography>
          </Box>
        )}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          {task.status === 'assigned' && (
            <Button size="small" variant="contained" onClick={() => onStart(task.id)}
              sx={{ background: 'linear-gradient(135deg, #f77f00, #fcbf49)', color: '#0d1b2a' }}>
              Start Task
            </Button>
          )}
          {task.status === 'in_progress' && (
            <Button size="small" variant="contained" color="success" onClick={() => onComplete(task.id)}>
              Mark Complete
            </Button>
          )}
          <Chip icon={<EmojiEvents />} label={`${task.impact_points} pts`} size="small" sx={{ bgcolor: 'rgba(247,127,0,0.15)', color: '#f77f00' }} />
        </Box>
      </CardContent>
    </Card>
  );
}

export default function VolunteerDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, tasksRes, suggestRes] = await Promise.all([
          volunteerService.getImpactStats(),
          taskService.getMyTasks(),
          volunteerService.getMyTaskSuggestions(),
        ]);
        setStats(statsRes.data);
        setTasks(tasksRes.data);
        setSuggestions(suggestRes.data?.slice(0, 3) || []);
      } catch (e) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const handleStart = async (taskId) => {
    try {
      await taskService.updateTaskStatus(taskId, 'in_progress');
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'in_progress' } : t));
      toast.success('Task started!');
    } catch { toast.error('Failed to start task'); }
  };

  const handleComplete = async (taskId) => {
    try {
      await taskService.updateTaskStatus(taskId, 'completed');
      setTasks(prev => prev.filter(t => t.id !== taskId));
      toast.success('Task completed! +points awarded 🎉');
    } catch { toast.error('Failed to complete task'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  const activeTasks = tasks.filter(t => ['assigned', 'in_progress'].includes(t.status));
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #00b4d8, #48cae4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Welcome back, {profile?.full_name?.split(' ')[0]} 👋
        </Typography>
        <Typography variant="body1" color="text.secondary">Your impact at a glance</Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={6} sm={3}>
          <StatsCard label="Tasks Completed" value={stats?.total_tasks_completed || 0} icon={<CheckCircle />} color="#2dc653" />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard label="Impact Points" value={stats?.impact_points || 0} icon={<EmojiEvents />} color="#f77f00" />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard label="Rating" value={`${(stats?.rating || 0).toFixed(1)}⭐`} icon={<Star />} color="#fcbf49" />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard label="Skills" value={stats?.skills_count || 0} icon={<FlashOn />} color="#00b4d8" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Active Tasks */}
        <Grid item xs={12} md={7}>
          <Typography variant="h6" fontWeight={700} mb={2} sx={{ color: 'primary.main' }}>⚡ Active Tasks ({activeTasks.length})</Typography>
          {activeTasks.length === 0 ? (
            <Card sx={{ p: 3, textAlign: 'center' }}>
              <Typography color="text.secondary">No active tasks. Check the marketplace!</Typography>
              <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate('/tasks')}>Browse Tasks</Button>
            </Card>
          ) : (
            activeTasks.map(task => <TaskCard key={task.id} task={task} onStart={handleStart} onComplete={handleComplete} />)
          )}
        </Grid>

        {/* Suggested Tasks */}
        <Grid item xs={12} md={5}>
          <Typography variant="h6" fontWeight={700} mb={2} sx={{ color: 'secondary.main' }}>🤖 AI Suggested For You</Typography>
          {suggestions.length === 0 ? (
            <Card sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">Add skills to your profile to get personalized suggestions!</Typography>
              <Button size="small" variant="outlined" sx={{ mt: 1 }} onClick={() => navigate('/profile')}>Update Profile</Button>
            </Card>
          ) : suggestions.map(t => (
            <Card key={t.id} sx={{ mb: 2, cursor: 'pointer' }} onClick={() => navigate(`/tasks/${t.id}`)}>
              <CardContent sx={{ py: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" fontWeight={600}>{t.title}</Typography>
                  <Chip label={t.priority} size="small" sx={{ bgcolor: PRIORITY_COLORS[t.priority], color: '#fff', fontSize: 10 }} />
                </Box>
                <Typography variant="caption" color="text.secondary">{t.location_name || 'Remote'}</Typography>
              </CardContent>
            </Card>
          ))}

          <Divider sx={{ my: 3 }} />
          <Typography variant="h6" fontWeight={700} mb={2}>✅ Completed ({completedTasks.length})</Typography>
          {completedTasks.slice(0, 3).map(t => (
            <Card key={t.id} sx={{ mb: 1.5, opacity: 0.75 }}>
              <CardContent sx={{ py: 1.5 }}>
                <Typography variant="body2" fontWeight={600}>{t.title}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                  <CheckCircle sx={{ fontSize: 14, color: 'success.main' }} />
                  <Typography variant="caption" color="success.main">Completed</Typography>
                  <Chip icon={<EmojiEvents />} label={`+${t.impact_points}`} size="small" sx={{ bgcolor: 'rgba(247,127,0,0.15)', color: '#f77f00', ml: 'auto' }} />
                </Box>
              </CardContent>
            </Card>
          ))}
        </Grid>
      </Grid>
    </Box>
  );
}
