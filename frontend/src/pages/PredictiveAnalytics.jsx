import React, { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Button, Select, MenuItem,
  FormControl, InputLabel, CircularProgress, TextField, Alert, Chip
} from '@mui/material';
import { TrendingUp, Add } from '@mui/icons-material';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Area, AreaChart, Legend, ReferenceLine
} from 'recharts';
import { analyticsService } from '../services/services';
import toast from 'react-hot-toast';

const RESOURCE_TYPES = ['food', 'water', 'medicine', 'volunteers', 'shelter'];
const COLORS = { food: '#f77f00', water: '#0077b6', medicine: '#d62828', volunteers: '#2dc653', shelter: '#9b59b6' };

export default function PredictiveAnalytics() {
  const [stats, setStats] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [history, setHistory] = useState([]);
  const [resourceType, setResourceType] = useState('food');
  const [region, setRegion] = useState('default');
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [addForm, setAddForm] = useState({ quantity: '', unit: 'kg', recorded_date: new Date().toISOString().split('T')[0] });

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, predictRes, historyRes] = await Promise.all([
          analyticsService.getNGOStats(),
          analyticsService.getPredictions(resourceType, region),
          analyticsService.getResourceHistory({ resource_type: resourceType, region }),
        ]);
        setStats(statsRes.data);
        setPredictions(predictRes.data);
        setHistory(historyRes.data);
      } catch { toast.error('Failed to load analytics'); }
      finally { setLoading(false); }
    };
    fetchAll();
  }, [resourceType, region]);

  const handleRunPrediction = async () => {
    setPredicting(true);
    try {
      const res = await analyticsService.runPrediction(resourceType, region);
      toast.success(res.data.message || 'Forecast generated!');
      const predRes = await analyticsService.getPredictions(resourceType, region);
      setPredictions(predRes.data);
    } catch (e) { toast.error(e.response?.data?.error || 'Prediction failed'); }
    finally { setPredicting(false); }
  };

  const handleAddHistory = async () => {
    try {
      await analyticsService.addResourceHistory({ resource_type: resourceType, region, ...addForm, quantity: Number(addForm.quantity) });
      toast.success('Data point added!');
      const historyRes = await analyticsService.getResourceHistory({ resource_type: resourceType, region });
      setHistory(historyRes.data);
    } catch { toast.error('Failed to add data'); }
  };

  const chartData = predictions.map(p => ({
    date: p.forecast_date,
    predicted: p.predicted_value,
    lower: p.confidence_lower,
    upper: p.confidence_upper,
  }));

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #9b59b6, #00b4d8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Predictive Analytics 🔮
        </Typography>
        <Typography variant="body1" color="text.secondary">AI forecasting for resource needs</Typography>
      </Box>

      {/* Stats Row */}
      {stats && (
        <Grid container spacing={3} mb={4}>
          {[
            { label: 'Total Tasks', value: stats.total_tasks },
            { label: 'Active Tasks', value: stats.active_tasks },
            { label: 'Completed', value: stats.completed_tasks },
            { label: 'Volunteers Engaged', value: stats.volunteers_engaged },
          ].map(s => (
            <Grid item xs={6} sm={3} key={s.label}>
              <Card><CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={800} color="primary.main">{s.value}</Typography>
                <Typography variant="caption" color="text.secondary">{s.label}</Typography>
              </CardContent></Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Controls */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={2}>⚙️ Forecast Settings</Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Resource Type</InputLabel>
              <Select value={resourceType} label="Resource Type" onChange={e => setResourceType(e.target.value)}>
                {RESOURCE_TYPES.map(r => <MenuItem key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField size="small" label="Region" value={region} onChange={e => setRegion(e.target.value)} />
            <Button variant="contained" onClick={handleRunPrediction} disabled={predicting}
              startIcon={predicting ? <CircularProgress size={16} color="inherit" /> : <TrendingUp />}
              sx={{ background: 'linear-gradient(135deg, #9b59b6, #00b4d8)' }}>
              Run Forecast
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Prediction Chart */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>
                📈 30-Day Forecast — {resourceType.charAt(0).toUpperCase()+resourceType.slice(1)}
                <Chip label={region} size="small" sx={{ ml: 1, bgcolor: 'rgba(0,180,216,0.15)', color: 'primary.main' }} />
              </Typography>
              {predictions.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography color="text.secondary">No predictions yet. Add historical data and run forecast.</Typography>
                </Box>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer>
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,180,216,0.1)" />
                      <XAxis dataKey="date" tick={{ fill: '#90caf9', fontSize: 10 }} tickFormatter={d => d?.slice(5)} />
                      <YAxis tick={{ fill: '#90caf9', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: '#1a2744', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 8, color: '#e0f7fa' }} />
                      <Area type="monotone" dataKey="upper" fill="rgba(0,180,216,0.08)" stroke="none" />
                      <Area type="monotone" dataKey="lower" fill="rgba(13,27,42,1)" stroke="none" />
                      <Line type="monotone" dataKey="predicted" stroke={COLORS[resourceType] || '#00b4d8'} strokeWidth={2.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Add Data + History */}
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>➕ Add Data Point</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <TextField label="Quantity" type="number" fullWidth size="small" value={addForm.quantity} onChange={e => setAddForm(p => ({ ...p, quantity: e.target.value }))} />
                <TextField label="Unit (kg / liters / persons)" fullWidth size="small" value={addForm.unit} onChange={e => setAddForm(p => ({ ...p, unit: e.target.value }))} />
                <TextField label="Date" type="date" fullWidth size="small" value={addForm.recorded_date} onChange={e => setAddForm(p => ({ ...p, recorded_date: e.target.value }))} InputLabelProps={{ shrink: true }} />
                <Button variant="outlined" startIcon={<Add />} onClick={handleAddHistory} disabled={!addForm.quantity}>Add Record</Button>
              </Box>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>📋 History ({history.length})</Typography>
              {history.slice(0, 8).map(h => (
                <Box key={h.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, borderBottom: '1px solid rgba(0,180,216,0.08)' }}>
                  <Typography variant="body2">{h.recorded_date}</Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ color: COLORS[h.resource_type] }}>{h.quantity} {h.unit}</Typography>
                </Box>
              ))}
              {history.length === 0 && <Typography variant="body2" color="text.secondary">No historical data. Add records first.</Typography>}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
