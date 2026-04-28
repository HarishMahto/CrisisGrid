import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip, Dialog,
  DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem,
  FormControl, InputLabel, CircularProgress, List, ListItem, ListItemText,
  Avatar, Stack, Divider, IconButton
} from '@mui/material';
import { Add, Assignment, People, Warning, CheckCircle, Delete, Edit, AutoAwesome } from '@mui/icons-material';
import { taskService, volunteerService, analyticsService } from '../services/services';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const PRIORITY_COLORS = { low: '#2dc653', medium: '#fcbf49', high: '#f77f00', emergency: '#d62828' };
const STATUS_COLORS = { created: '#00b4d8', assigned: '#f77f00', in_progress: '#fcbf49', completed: '#2dc653', cancelled: '#555' };

function CreateTaskDialog({ open, onClose, skills, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', required_skill_id: '', priority: 'medium', task_type: 'standard', duration_minutes: '', location_name: '', impact_points: 10 });
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, required_skill_id: form.required_skill_id || null, duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null };
      const res = await taskService.createTask(payload);
      toast.success('Task created!');
      onCreated(res.data);
      onClose();
    } catch { toast.error('Failed to create task'); }
    finally { setLoading(false); }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: 'background.paper', borderRadius: 4, border: '1px solid rgba(0,180,216,0.2)' } }}>
      <DialogTitle fontWeight={700}>✨ Create New Task</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Task Title" required fullWidth value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
          <TextField label="Description" required fullWidth multiline rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <FormControl fullWidth>
                <InputLabel>Priority</InputLabel>
                <Select value={form.priority} label="Priority" onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                  {['low','medium','high','emergency'].map(p => <MenuItem key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth>
                <InputLabel>Task Type</InputLabel>
                <Select value={form.task_type} label="Task Type" onChange={e => setForm(p => ({ ...p, task_type: e.target.value }))}>
                  <MenuItem value="standard">Standard</MenuItem>
                  <MenuItem value="micro">Micro Task</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <FormControl fullWidth>
                <InputLabel>Required Skill</InputLabel>
                <Select value={form.required_skill_id} label="Required Skill" onChange={e => setForm(p => ({ ...p, required_skill_id: e.target.value }))}>
                  <MenuItem value="">Any</MenuItem>
                  {skills.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField label="Duration (min)" type="number" fullWidth value={form.duration_minutes} onChange={e => setForm(p => ({ ...p, duration_minutes: e.target.value }))} />
            </Grid>
          </Grid>
          <TextField label="Location Name" fullWidth value={form.location_name} onChange={e => setForm(p => ({ ...p, location_name: e.target.value }))} />
          <TextField label="Impact Points" type="number" fullWidth value={form.impact_points} onChange={e => setForm(p => ({ ...p, impact_points: Number(e.target.value) }))} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={onClose} variant="outlined">Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading} sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)' }}>
            {loading ? <CircularProgress size={20} /> : 'Create Task'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function NGODashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [skills, setSkills] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [matchDialog, setMatchDialog] = useState({ open: false, taskId: null, results: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, tasksRes, skillsRes] = await Promise.all([
          analyticsService.getNGOStats(),
          taskService.getAllTasks({ ngo_id: profile?.id }),
          api.get('/skills'),
        ]);
        setStats(statsRes.data);
        setTasks(tasksRes.data);
        setSkills(skillsRes.data);
      } catch { toast.error('Failed to load dashboard'); }
      finally { setLoading(false); }
    };
    if (profile) fetchAll();
  }, [profile]);

  const handleMatch = async (taskId) => {
    try {
      const res = await volunteerService.getSuggestions(taskId);
      setMatchDialog({ open: true, taskId, results: res.data });
    } catch { toast.error('AI matching failed'); }
  };

  const handleAssign = async (taskId, volunteerId) => {
    try {
      await taskService.assignVolunteer({ task_id: taskId, volunteer_id: volunteerId, assignment_type: 'ai_suggested' });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'assigned', assigned_volunteer_id: volunteerId } : t));
      setMatchDialog(p => ({ ...p, open: false }));
      toast.success('Volunteer assigned!');
    } catch { toast.error('Assignment failed'); }
  };

  const handleDelete = async (taskId) => {
    try {
      await taskService.deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      toast.success('Task deleted');
    } catch { toast.error('Failed to delete task'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #f77f00, #fcbf49)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            NGO Dashboard 🏢
          </Typography>
          <Typography variant="body1" color="text.secondary">Manage tasks and coordinate volunteers</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreateOpen(true)}
          sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)', py: 1.5, px: 3 }}>
          Create Task
        </Button>
      </Box>

      {/* Stats */}
      <Grid container spacing={3} mb={4}>
        {[
          { label: 'Total Tasks', value: stats?.total_tasks || 0, color: '#00b4d8', icon: <Assignment /> },
          { label: 'Active', value: stats?.active_tasks || 0, color: '#f77f00', icon: <Warning /> },
          { label: 'Completed', value: stats?.completed_tasks || 0, color: '#2dc653', icon: <CheckCircle /> },
          { label: 'Volunteers Engaged', value: stats?.volunteers_engaged || 0, color: '#fcbf49', icon: <People /> },
        ].map((s) => (
          <Grid item xs={6} sm={3} key={s.label}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ color: s.color }}>{s.value}</Typography>
                    <Typography variant="body2" color="text.secondary">{s.label}</Typography>
                  </Box>
                  <Avatar sx={{ bgcolor: `${s.color}22` }}>{React.cloneElement(s.icon, { sx: { color: s.color } })}</Avatar>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Task List */}
      <Typography variant="h6" fontWeight={700} mb={2}>📋 My Tasks</Typography>
      {tasks.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No tasks yet. Create your first task!</Typography>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {tasks.map(task => (
            <Grid item xs={12} md={6} key={task.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1, mr: 1 }}>{task.title}</Typography>
                    <Stack direction="row" spacing={0.5}>
                      <Chip label={task.priority} size="small" sx={{ bgcolor: PRIORITY_COLORS[task.priority], color: '#fff', fontSize: 10 }} />
                      <Chip label={task.status.replace('_',' ')} size="small" sx={{ bgcolor: STATUS_COLORS[task.status], color: '#fff', fontSize: 10 }} />
                    </Stack>
                  </Box>
                  <Typography variant="body2" color="text.secondary" mb={2} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {task.description}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {task.status === 'created' && (
                      <Button size="small" variant="outlined" startIcon={<AutoAwesome />} onClick={() => handleMatch(task.id)}
                        sx={{ borderColor: 'primary.main', color: 'primary.main' }}>
                        AI Match
                      </Button>
                    )}
                    <Button size="small" variant="text" onClick={() => navigate(`/tasks/${task.id}`)}>View</Button>
                    <IconButton size="small" onClick={() => handleDelete(task.id)} sx={{ ml: 'auto', color: 'error.main' }}><Delete fontSize="small" /></IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <CreateTaskDialog open={createOpen} onClose={() => setCreateOpen(false)} skills={skills}
        onCreated={(task) => setTasks(prev => [task, ...prev])} />

      {/* Match Dialog */}
      <Dialog open={matchDialog.open} onClose={() => setMatchDialog(p => ({ ...p, open: false }))} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: 'background.paper', borderRadius: 4, border: '1px solid rgba(0,180,216,0.2)' } }}>
        <DialogTitle fontWeight={700}>🤖 AI Volunteer Matches</DialogTitle>
        <DialogContent>
          {matchDialog.results.length === 0 ? (
            <Typography color="text.secondary">No available volunteers with matching skills</Typography>
          ) : (
            <List>
              {matchDialog.results.map((r, i) => (
                <ListItem key={r.volunteer_id} secondaryAction={
                  <Button size="small" variant="contained" onClick={() => handleAssign(matchDialog.taskId, r.volunteer_id)}>Assign</Button>
                }>
                  <Avatar sx={{ mr: 2, bgcolor: i === 0 ? '#f77f00' : 'primary.main' }}>#{i+1}</Avatar>
                  <ListItemText
                    primary={r.full_name}
                    secondary={
                      <>
                        {`Score: ${(r.total_score * 100).toFixed(0)}% | Rating: ${r.rating}/5 | Distance: ${r.distance_km ? r.distance_km + 'km' : 'N/A'}`}
                        {r.explanation && (
                          <span style={{ display: 'block', marginTop: 2, color: '#00b4d8', fontSize: 11 }}>
                            ✨ {r.explanation}
                          </span>
                        )}
                      </>
                    }
                  />
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
