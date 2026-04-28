import React, { useState } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Typography,
  ToggleButton, ToggleButtonGroup, Alert, CircularProgress, Link, InputAdornment, IconButton, Divider
} from '@mui/material';
import { Person, Email, Lock, Visibility, VisibilityOff, Business, VolunteerActivism, Google } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { googleProvider } from '../firebase';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [role, setRole] = useState('volunteer');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, loginWithGoogle, registerWithGoogle } = useAuth();

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true); setError('');
    try {
      await register(form.email, form.password, form.fullName, role);
      toast.success('Account created successfully!');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true); setError('');
    try {
      const result = await loginWithGoogle(googleProvider);
      await registerWithGoogle(result, result.user.displayName, role);
      toast.success('Registered with Google!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0d1b2a 0%, #1a2744 50%, #023047 100%)',
      p: 2
    }}>
      <Card sx={{ maxWidth: 460, width: '100%', p: 2 }}>
        <CardContent>
          <Box textAlign="center" mb={3}>
            <Typography variant="h4" fontWeight={800} sx={{ color: 'primary.main' }}>🌐 ResourceNet</Typography>
            <Typography variant="body1" color="text.secondary" mt={1}>Create your account</Typography>
          </Box>

          {/* Role Selection */}
          <Typography variant="body2" fontWeight={600} mb={1}>I am a:</Typography>
          <ToggleButtonGroup value={role} exclusive onChange={(_, v) => v && setRole(v)} fullWidth sx={{ mb: 3 }}>
            <ToggleButton value="volunteer" sx={{ gap: 1, py: 1.5 }}>
              <VolunteerActivism fontSize="small" /> Volunteer
            </ToggleButton>
            <ToggleButton value="ngo" sx={{ gap: 1, py: 1.5 }}>
              <Business fontSize="small" /> NGO / Organization
            </ToggleButton>
          </ToggleButtonGroup>

          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

          <form onSubmit={handleSubmit}>
            <TextField fullWidth label="Full Name" value={form.fullName} onChange={handleChange('fullName')} required sx={{ mb: 2 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Person sx={{ color: 'text.secondary' }} /></InputAdornment> }} />
            <TextField fullWidth label="Email" type="email" value={form.email} onChange={handleChange('email')} required sx={{ mb: 2 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ color: 'text.secondary' }} /></InputAdornment> }} />
            <TextField fullWidth label="Password" type={showPass ? 'text' : 'password'} value={form.password} onChange={handleChange('password')} required sx={{ mb: 2 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'text.secondary' }} /></InputAdornment>,
                endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShowPass(p => !p)}>{showPass ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment>
              }} />
            <TextField fullWidth label="Confirm Password" type="password" value={form.confirm} onChange={handleChange('confirm')} required sx={{ mb: 3 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'text.secondary' }} /></InputAdornment> }} />
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
              sx={{ mb: 2, py: 1.5, background: 'linear-gradient(135deg, #f77f00, #fcbf49)' }}>
              {loading ? <CircularProgress size={24} color="inherit" /> : `Create ${role === 'ngo' ? 'NGO' : 'Volunteer'} Account`}
            </Button>
          </form>
          <Divider sx={{ my: 2 }}><Typography variant="caption" color="text.secondary">OR</Typography></Divider>
          <Button fullWidth variant="outlined" startIcon={<Google />} onClick={handleGoogle} disabled={loading}
            sx={{ mb: 3, borderColor: 'rgba(0,180,216,0.4)' }}>
            Register with Google
          </Button>
          <Typography textAlign="center" variant="body2" color="text.secondary">
            Already have an account?{' '}
            <Link href="/login" underline="hover" sx={{ color: 'primary.main', fontWeight: 600 }}>Sign in</Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
