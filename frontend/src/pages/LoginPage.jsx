import React, { useState } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Typography,
  Divider, Link, CircularProgress, Alert, InputAdornment, IconButton
} from '@mui/material';
import { Email, Lock, Visibility, VisibilityOff, Google } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { googleProvider } from '../firebase';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, loginWithGoogle, registerWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(email, password);
      toast.success('Welcome back!');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true); setError('');
    try {
      const result = await loginWithGoogle(googleProvider);
      // If new Google user → try registering
      try {
        await api.post('/auth/register', {
          firebase_uid: result.user.uid,
          email: result.user.email,
          full_name: result.user.displayName || 'User',
          role: 'volunteer',
        });
      } catch {}
      toast.success('Signed in with Google!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0d1b2a 0%, #1a2744 50%, #0077b6 100%)',
      p: 2
    }}>
      <Card sx={{ maxWidth: 420, width: '100%', p: 2 }}>
        <CardContent>
          <Box textAlign="center" mb={3}>
            <Typography variant="h4" fontWeight={800} sx={{ color: 'primary.main' }}>🌐 ResourceNet</Typography>
            <Typography variant="body1" color="text.secondary" mt={1}>Sign in to your account</Typography>
          </Box>
          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}
          <form onSubmit={handleLogin}>
            <TextField fullWidth label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)}
              required sx={{ mb: 2 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ color: 'text.secondary' }} /></InputAdornment> }} />
            <TextField fullWidth label="Password" type={showPass ? 'text' : 'password'} value={password}
              onChange={e => setPassword(e.target.value)} required sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'text.secondary' }} /></InputAdornment>,
                endAdornment: <InputAdornment position="end">
                  <IconButton onClick={() => setShowPass(!showPass)}>{showPass ? <VisibilityOff /> : <Visibility />}</IconButton>
                </InputAdornment>
              }} />
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
              sx={{ mb: 2, py: 1.5, background: 'linear-gradient(135deg, #0077b6, #00b4d8)' }}>
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
            </Button>
          </form>
          <Divider sx={{ my: 2 }}><Typography variant="caption" color="text.secondary">OR</Typography></Divider>
          <Button fullWidth variant="outlined" startIcon={<Google />} onClick={handleGoogle} disabled={loading}
            sx={{ mb: 3, borderColor: 'rgba(0,180,216,0.4)' }}>
            Continue with Google
          </Button>
          <Typography textAlign="center" variant="body2" color="text.secondary">
            Don't have an account?{' '}
            <Link href="/register" underline="hover" sx={{ color: 'primary.main', fontWeight: 600 }}>Sign up</Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
