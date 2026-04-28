import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Chip, CircularProgress,
  Grid, Stepper, Step, StepLabel, Divider, Avatar
} from '@mui/material';
import { LocationOn, Assignment, EmojiEvents, CheckCircle, Timer } from '@mui/icons-material';
import { taskService, volunteerService } from '../services/services';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const STATUS_STEPS = ['created', 'assigned', 'in_progress', 'completed'];
const PRIORITY_COLORS = { low: '#2dc653', medium: '#fcbf49', high: '#f77f00', emergency: '#d62828' };

export default function TaskDetailPage() {
  const { id } = useParams();
  const { profile, role } = useAuth();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    taskService.getTask(id)
      .then(r => setTask(r.data))
      .catch(() => toast.error('Task not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSelfAssign = async () => {
    try {
      await taskService.selfAssign(task.id);
      setTask(prev => ({ ...prev, status: 'assigned', assigned_volunteer_id: profile.id }));
      toast.success('You accepted this task!');
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to accept task'); }
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      const res = await taskService.updateTaskStatus(task.id, newStatus);
      setTask(res.data);
      toast.success(`Task status updated to: ${newStatus.replace('_', ' ')}`);
    } catch { toast.error('Failed to update status'); }
  };

  const handleMatch = async () => {
    try {
      const res = await volunteerService.getSuggestions(task.id);
      setMatches(res.data);
    } catch { toast.error('AI matching failed'); }
  };

  const handleAssign = async (volunteerId) => {
    try {
      await taskService.assignVolunteer({ task_id: task.id, volunteer_id: volunteerId, assignment_type: 'ai_suggested' });
      setTask(prev => ({ ...prev, status: 'assigned', assigned_volunteer_id: volunteerId }));
      setMatches([]);
      toast.success('Volunteer assigned!');
    } catch { toast.error('Assignment failed'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;
  if (!task) return <Box sx={{ textAlign: 'center', mt: 8 }}><Typography>Task not found</Typography><Button onClick={() => navigate(-1)}>Go Back</Button></Box>;

  const stepIndex = STATUS_STEPS.indexOf(task.status);
  const isAssignedToMe = task.assigned_volunteer_id === profile?.id;
  const isMyTask = task.ngo_id === profile?.id;

  return (
    <Box>
      <Button variant="text" onClick={() => navigate(-1)} sx={{ mb: 2, color: 'text.secondary' }}>← Back</Button>
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box>
                  <Typography variant="h4" fontWeight={800} mb={0.5}>{task.title}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip label={task.priority} size="small" sx={{ bgcolor: PRIORITY_COLORS[task.priority], color: '#fff', fontWeight: 700 }} />
                    <Chip label={task.status.replace('_', ' ')} size="small" variant="outlined" />
                    <Chip label={task.task_type} size="small" />
                    {task.duration_minutes && <Chip icon={<Timer />} label={`${task.duration_minutes} min`} size="small" />}
                  </Box>
                </Box>
                <Chip icon={<EmojiEvents />} label={`${task.impact_points} pts`} sx={{ bgcolor: 'rgba(247,127,0,0.15)', color: '#f77f00', fontWeight: 700 }} />
              </Box>

              {/* Status Stepper */}
              {task.status !== 'cancelled' && (
                <Box sx={{ mb: 3 }}>
                  <Stepper activeStep={stepIndex} alternativeLabel>
                    {STATUS_STEPS.map(label => (
                      <Step key={label}><StepLabel sx={{ '& .MuiStepLabel-label': { fontSize: 11, color: 'text.secondary' } }}>{label.replace('_', ' ')}</StepLabel></Step>
                    ))}
                  </Stepper>
                </Box>
              )}

              <Typography variant="body1" color="text.secondary" mb={2}>{task.description}</Typography>

              {task.location_name && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <LocationOn sx={{ color: 'primary.main' }} />
                  <Typography variant="body2" color="primary.main">{task.location_name}</Typography>
                </Box>
              )}

              {task.deadline && (
                <Typography variant="caption" color="text.secondary">
                  Deadline: {new Date(task.deadline).toLocaleDateString()}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>Actions</Typography>
              {/* Volunteer actions */}
              {role === 'volunteer' && task.status === 'created' && !isAssignedToMe && (
                <Button fullWidth variant="contained" onClick={handleSelfAssign}
                  sx={{ mb: 1, background: 'linear-gradient(135deg, #0077b6, #00b4d8)' }}>⚡ Accept Task</Button>
              )}
              {isAssignedToMe && task.status === 'assigned' && (
                <Button fullWidth variant="contained" color="warning" onClick={() => handleStatusUpdate('in_progress')} sx={{ mb: 1 }}>
                  Start Task
                </Button>
              )}
              {isAssignedToMe && task.status === 'in_progress' && (
                <Button fullWidth variant="contained" color="success" onClick={() => handleStatusUpdate('completed')} sx={{ mb: 1 }}>
                  Mark Complete ✓
                </Button>
              )}
              {/* NGO actions */}
              {isMyTask && task.status === 'created' && (
                <Button fullWidth variant="outlined" onClick={handleMatch} sx={{ mb: 1 }}>🤖 Find AI Match</Button>
              )}
              {isMyTask && !['completed','cancelled'].includes(task.status) && (
                <Button fullWidth variant="text" color="error" onClick={() => handleStatusUpdate('cancelled')}>Cancel Task</Button>
              )}
            </CardContent>
          </Card>

          {/* AI Matches */}
          {matches.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2}>🤖 AI Suggestions</Typography>
                {matches.map((m, i) => (
                  <Box key={m.volunteer_id} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, p: 1, borderRadius: 2, bgcolor: 'rgba(0,180,216,0.05)', border: '1px solid rgba(0,180,216,0.15)' }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: i === 0 ? '#f77f00' : 'primary.main', fontSize: 12 }}>#{i+1}</Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" fontWeight={600}>{m.full_name}</Typography>
                      <Typography variant="caption" color="text.secondary">Score: {(m.total_score * 100).toFixed(0)}%</Typography>
                    </Box>
                    <Button size="small" variant="contained" onClick={() => handleAssign(m.volunteer_id)}
                      sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)', fontSize: 11 }}>Assign</Button>
                  </Box>
                ))}
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
