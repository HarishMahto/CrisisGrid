import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Card, CardContent, Chip, Button, Grid,
  CircularProgress, Alert, Fab, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import { Add, Warning, MyLocation } from '@mui/icons-material';
import { GoogleMap, HeatmapLayer, Marker, InfoWindow, useJsApiLoader } from '@react-google-maps/api';
import { crisisService } from '../services/services';
import { useAuth } from '../contexts/AuthContext';
import { doc, collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import toast from 'react-hot-toast';

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const SEVERITY_COLORS = { low: '#2dc653', medium: '#fcbf49', high: '#f77f00', critical: '#d62828' };
const LIBRARIES = ['visualization'];

function ReportDialog({ open, onClose, onReported }) {
  const [form, setForm] = useState({ title: '', description: '', crisis_type: 'flood', severity: 'medium', latitude: '', longitude: '', radius_km: 5 });
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await crisisService.reportCrisis({ ...form, latitude: parseFloat(form.latitude), longitude: parseFloat(form.longitude) });
      toast.success('Crisis reported!');
      onReported(res.data);
      onClose();
    } catch { toast.error('Failed to report crisis'); }
    finally { setLoading(false); }
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: 'background.paper', borderRadius: 4 } }}>
      <DialogTitle fontWeight={700}>⚠️ Report Crisis Event</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Title" required fullWidth value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
          <TextField label="Description" fullWidth multiline rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <FormControl fullWidth><InputLabel>Crisis Type</InputLabel>
                <Select value={form.crisis_type} label="Crisis Type" onChange={e => setForm(p => ({ ...p, crisis_type: e.target.value }))}>
                  {['flood','earthquake','fire','shortage','health','other'].map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth><InputLabel>Severity</InputLabel>
                <Select value={form.severity} label="Severity" onChange={e => setForm(p => ({ ...p, severity: e.target.value }))}>
                  {['low','medium','high','critical'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid item xs={6}><TextField label="Latitude" required fullWidth value={form.latitude} onChange={e => setForm(p => ({ ...p, latitude: e.target.value }))} /></Grid>
            <Grid item xs={6}><TextField label="Longitude" required fullWidth value={form.longitude} onChange={e => setForm(p => ({ ...p, longitude: e.target.value }))} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={onClose} variant="outlined">Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading} sx={{ background: 'linear-gradient(135deg, #d62828, #f77f00)' }}>
            {loading ? <CircularProgress size={20} /> : 'Report'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function CrisisMapPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState([]);
  const [heatmapData, setHeatmapData] = useState([]);
  const [volunteerLocations, setVolunteerLocations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);

  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: MAPS_KEY, libraries: LIBRARIES });
  const mapCenter = { lat: 20.5937, lng: 78.9629 }; // Center on India

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eventsRes, heatmapRes] = await Promise.all([crisisService.getEvents(), crisisService.getHeatmap()]);
        setEvents(eventsRes.data);
        setHeatmapData(heatmapRes.data);
      } catch { toast.error('Failed to load crisis data'); }
      finally { setLoading(false); }
    };
    fetchData();

    // Listen to volunteer locations in Firestore
    const unsub = onSnapshot(collection(db, 'volunteerLocations'), (snap) => {
      setVolunteerLocations(snap.docs.map(d => d.data()));
    });
    return unsub;
  }, []);

  const handleDetect = async () => {
    setDetecting(true);
    try {
      const res = await crisisService.detectFromNews();
      toast.success(`AI detected ${res.data.detected || 0} potential crisis events`);
      const eventsRes = await crisisService.getEvents();
      setEvents(eventsRes.data);
    } catch { toast.error('AI detection failed'); }
    finally { setDetecting(false); }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #d62828, #f77f00)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Crisis Map 🗺️
          </Typography>
          <Typography variant="body1" color="text.secondary">Real-time crisis events and volunteer positions</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" onClick={handleDetect} disabled={detecting} startIcon={detecting ? <CircularProgress size={16} /> : <Warning />}
            sx={{ borderColor: '#f77f00', color: '#f77f00' }}>
            AI Detect
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => setReportOpen(true)}
            sx={{ background: 'linear-gradient(135deg, #d62828, #f77f00)' }}>
            Report Crisis
          </Button>
        </Box>
      </Box>

      {/* Events Legend */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        {events.slice(0, 5).map(e => (
          <Chip key={e.id} label={`${e.crisis_type}: ${e.title}`}
            sx={{ bgcolor: `${SEVERITY_COLORS[e.severity]}22`, color: SEVERITY_COLORS[e.severity], border: `1px solid ${SEVERITY_COLORS[e.severity]}44` }}
            onClick={() => setSelected(e)} />
        ))}
      </Box>

      {/* Map */}
      <Card sx={{ height: 500, overflow: 'hidden', position: 'relative' }}>
        {loadError && <Alert severity="warning" sx={{ m: 2 }}>Configure VITE_GOOGLE_MAPS_API_KEY to display the map</Alert>}
        {!isLoaded && !loadError && <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><CircularProgress /></Box>}
        {isLoaded && !loadError && (
          <GoogleMap mapContainerStyle={{ width: '100%', height: '100%' }} center={mapCenter} zoom={5}
            options={{ styles: [{ elementType: 'geometry', stylers: [{ color: '#1a2744' }] }, { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d2137' }] }, { featureType: 'road', stylers: [{ color: '#00b4d844' }] }] }}>
            
            {/* Heatmap */}
            {heatmapData.length > 0 && (
              <HeatmapLayer data={heatmapData.map(p => ({ location: new window.google.maps.LatLng(p.lat, p.lng), weight: p.weight }))} />
            )}

            {/* Crisis Markers */}
            {events.map(event => (
              <Marker key={event.id} position={{ lat: event.latitude, lng: event.longitude }}
                onClick={() => setSelected(event)}
                icon={{ url: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32"><circle cx="12" cy="12" r="10" fill="${encodeURIComponent(SEVERITY_COLORS[event.severity])}"/></svg>` }} />
            ))}

            {/* Selected Info Window */}
            {selected && (
              <InfoWindow position={{ lat: selected.latitude, lng: selected.longitude }} onCloseClick={() => setSelected(null)}>
                <Box sx={{ bgcolor: '#1a2744', color: '#e0f7fa', p: 1, borderRadius: 1, maxWidth: 220 }}>
                  <Typography variant="subtitle2" fontWeight={700}>{selected.title}</Typography>
                  <Typography variant="caption">{selected.description}</Typography>
                  <Box sx={{ mt: 1 }}>
                    <Chip label={selected.severity} size="small" sx={{ bgcolor: SEVERITY_COLORS[selected.severity], color: '#fff', mr: 0.5 }} />
                    <Chip label={selected.crisis_type} size="small" variant="outlined" />
                  </Box>
                </Box>
              </InfoWindow>
            )}
          </GoogleMap>
        )}
        {!isLoaded && loadError === null && MAPS_KEY === '' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', flexDirection: 'column', gap: 2 }}>
            <Typography color="text.secondary">Add VITE_GOOGLE_MAPS_API_KEY to .env to see the map</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', px: 4 }}>
              {events.map(e => (
                <Chip key={e.id} icon={<Warning />} label={`${e.crisis_type} – ${e.title}`}
                  sx={{ bgcolor: `${SEVERITY_COLORS[e.severity]}22`, color: SEVERITY_COLORS[e.severity] }} />
              ))}
            </Box>
          </Box>
        )}
      </Card>

      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} onReported={e => setEvents(prev => [e, ...prev])} />
    </Box>
  );
}
