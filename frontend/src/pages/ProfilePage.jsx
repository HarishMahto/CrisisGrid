import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Avatar, Grid, Chip,
  TextField, Select, MenuItem, FormControl, InputLabel, CircularProgress,
  Switch, FormControlLabel, Divider, Autocomplete, LinearProgress
} from '@mui/material';
import { Edit, Save, Cancel, Star, EmojiEvents, CheckCircle, LocationOn } from '@mui/icons-material';
import { volunteerService, adminService } from '../services/services';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const ROLE_COLORS = { volunteer: '#00b4d8', ngo: '#f77f00', admin: '#d62828' };

export default function ProfilePage() {
  const { profile, setProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [skills, setSkills] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, skillsRes] = await Promise.all([
          volunteerService.getImpactStats(),
          adminService.getSkills(),
        ]);
        setStats(statsRes.data);
        setAllSkills(skillsRes.data);
        setSkills(profile?.skills || []);
        setForm({
          full_name: profile?.full_name || '',
          bio: profile?.bio || '',
          phone: profile?.phone || '',
          city: profile?.city || '',
          country: profile?.country || '',
        });
      } catch { toast.error('Failed to load profile data'); }
      finally { setLoading(false); }
    };
    if (profile) fetchAll();
  }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await volunteerService.updateProfile(form);
      setProfile(res.data);
      setEditing(false);
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update profile'); }
    finally { setSaving(false); }
  };

  const handleAvailabilityToggle = async (e) => {
    try {
      await volunteerService.setAvailability(e.target.checked);
      toast.success(`Availability set to: ${e.target.checked ? 'Available' : 'Unavailable'}`);
    } catch { toast.error('Failed to update availability'); }
  };

  const handleAddSkill = async (skill) => {
    try {
      await volunteerService.addSkill(skill.id, 'intermediate', 0);
      setSkills(prev => [...prev, { skill_id: skill.id, skill: skill, is_verified: false }]);
      toast.success(`Skill "${skill.name}" added!`);
    } catch (e) { toast.error(e.response?.data?.detail || 'Failed to add skill'); }
  };

  const handleRemoveSkill = async (skillId) => {
    try {
      await volunteerService.removeSkill(skillId);
      setSkills(prev => prev.filter(s => s.skill_id !== skillId && s.skill?.id !== skillId));
      toast.success('Skill removed');
    } catch { toast.error('Failed to remove skill'); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h4" fontWeight={800} mb={4} sx={{ background: 'linear-gradient(135deg, #00b4d8, #48cae4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
        My Profile 👤
      </Typography>

      <Grid container spacing={3}>
        {/* Left: Profile Card */}
        <Grid item xs={12} md={4}>
          <Card sx={{ textAlign: 'center', mb: 2 }}>
            <CardContent>
              <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 2, bgcolor: ROLE_COLORS[profile?.role], fontSize: 32, fontWeight: 800 }}>
                {profile?.full_name?.[0] || 'U'}
              </Avatar>
              <Typography variant="h6" fontWeight={700}>{profile?.full_name}</Typography>
              <Typography variant="body2" color="text.secondary">{profile?.email}</Typography>
              <Chip label={profile?.role?.toUpperCase()} size="small"
                sx={{ mt: 1, mb: 2, bgcolor: ROLE_COLORS[profile?.role], color: '#fff', fontWeight: 700 }} />
              {profile?.city && (
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, mb: 1 }}>
                  <LocationOn fontSize="small" sx={{ color: 'primary.main', fontSize: 14 }} />
                  <Typography variant="caption" color="primary.main">{profile.city}, {profile.country}</Typography>
                </Box>
              )}
              {profile?.role === 'volunteer' && (
                <FormControlLabel
                  control={<Switch defaultChecked={profile?.is_available} onChange={handleAvailabilityToggle} />}
                  label={<Typography variant="caption">Available for tasks</Typography>}
                />
              )}
            </CardContent>
          </Card>

          {/* Impact Stats */}
          {stats && (
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2}>📊 Impact</Typography>
                {[
                  { label: 'Tasks Completed', value: stats.total_tasks_completed, icon: <CheckCircle />, color: '#2dc653' },
                  { label: 'Impact Points', value: stats.impact_points, icon: <EmojiEvents />, color: '#f77f00' },
                  { label: 'Rating', value: `${stats.rating?.toFixed(1)}⭐`, icon: <Star />, color: '#fcbf49' },
                  { label: 'Skills', value: stats.skills_count, icon: null, color: '#00b4d8' },
                ].map(s => (
                  <Box key={s.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid rgba(0,180,216,0.08)' }}>
                    <Typography variant="body2" color="text.secondary">{s.label}</Typography>
                    <Typography variant="body2" fontWeight={700} sx={{ color: s.color }}>{s.value}</Typography>
                  </Box>
                ))}
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Right: Edit Panel */}
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={700}>Personal Information</Typography>
                {!editing ? (
                  <Button startIcon={<Edit />} onClick={() => setEditing(true)} variant="outlined" size="small">Edit</Button>
                ) : (
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button startIcon={<Save />} variant="contained" size="small" onClick={handleSave} disabled={saving}
                      sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)' }}>
                      {saving ? <CircularProgress size={16} color="inherit" /> : 'Save'}
                    </Button>
                    <Button startIcon={<Cancel />} variant="outlined" size="small" onClick={() => setEditing(false)}>Cancel</Button>
                  </Box>
                )}
              </Box>
              <Grid container spacing={2}>
                {[
                  { label: 'Full Name', key: 'full_name' },
                  { label: 'Phone', key: 'phone' },
                  { label: 'City', key: 'city' },
                  { label: 'Country', key: 'country' },
                ].map(f => (
                  <Grid item xs={12} sm={6} key={f.key}>
                    <TextField fullWidth label={f.label} value={form[f.key] || ''} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      disabled={!editing} size="small" />
                  </Grid>
                ))}
                <Grid item xs={12}>
                  <TextField fullWidth label="Bio" multiline rows={3} value={form.bio || ''} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                    disabled={!editing} size="small" />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Skills Management */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>🔧 Skills</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                {skills.map((us, i) => (
                  <Chip key={i} label={us.skill?.name || `Skill ${us.skill_id}`}
                    sx={{ bgcolor: us.is_verified ? 'rgba(45,198,83,0.15)' : 'rgba(0,180,216,0.12)', color: us.is_verified ? '#2dc653' : 'primary.main',
                      border: `1px solid ${us.is_verified ? '#2dc65344' : 'rgba(0,180,216,0.3)'}` }}
                    onDelete={() => handleRemoveSkill(us.skill_id || us.skill?.id)}
                    icon={us.is_verified ? <CheckCircle sx={{ fontSize: 14, color: '#2dc653' }} /> : undefined} />
                ))}
                {skills.length === 0 && <Typography variant="body2" color="text.secondary">No skills added yet</Typography>}
              </Box>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="body2" fontWeight={600} mb={1}>Add a Skill:</Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {allSkills.filter(s => !skills.some(us => (us.skill_id || us.skill?.id) === s.id)).slice(0, 12).map(skill => (
                  <Chip key={skill.id} label={skill.name} variant="outlined" clickable onClick={() => handleAddSkill(skill)}
                    sx={{ borderColor: 'rgba(0,180,216,0.3)', '&:hover': { bgcolor: 'rgba(0,180,216,0.1)' } }} />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
