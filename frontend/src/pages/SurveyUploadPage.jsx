import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Chip, CircularProgress,
  Alert, LinearProgress, Grid, Tabs, Tab
} from '@mui/material';
import { CloudUpload, Analytics, Download } from '@mui/icons-material';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { surveyService } from '../services/services';
import { storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const CLUSTER_COLORS = { water: '#0077b6', healthcare: '#d62828', education: '#2dc653', food: '#f77f00', employment: '#9b59b6' };

export default function SurveyUploadPage() {
  const { profile } = useAuth();
  const [surveys, setSurveys] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    surveyService.listSurveys().then(r => setSurveys(r.data)).catch(() => toast.error('Failed to load surveys')).finally(() => setLoading(false));
  }, []);

  const handleUpload = async () => {
    if (!file) { toast.error('Please select an image file'); return; }
    setUploading(true);
    try {
      let imageUrl = '';
      try {
        const storageRef = ref(storage, `surveys/${profile.id}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        imageUrl = await getDownloadURL(storageRef);
      } catch {
        imageUrl = URL.createObjectURL(file); // Fallback for demo
      }
      const res = await surveyService.upload({ title: title || file.name, image_url: imageUrl, location });
      setSurveys(prev => [res.data, ...prev]);
      setFile(null); setTitle(''); setLocation('');
      toast.success('Survey uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleAnalyze = async (surveyId) => {
    setAnalyzing(surveyId);
    try {
      const res = await surveyService.analyze(surveyId);
      setSurveys(prev => prev.map(s => s.id === surveyId ? res.data : s));
      toast.success('Survey analyzed successfully!');
    } catch { toast.error('Analysis failed'); }
    finally { setAnalyzing(null); }
  };

  const parseClusters = (clusterStr) => {
    if (!clusterStr) return [];
    try {
      const obj = JSON.parse(clusterStr);
      // Handle both old format {water: 0.3} and new Gemini format {clusters: {water: 0.3}, ...}
      const raw = obj.clusters || obj;
      return Object.entries(raw).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round(value * 100),
        fill: CLUSTER_COLORS[name] || '#888'
      }));
    } catch { return []; }
  };

  const parseGeminiMeta = (clusterStr) => {
    if (!clusterStr) return null;
    try {
      const obj = JSON.parse(clusterStr);
      if (!obj.key_insights && !obj.top_needs) return null;
      return obj;
    } catch { return null; }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} sx={{ background: 'linear-gradient(135deg, #2dc653, #00b4d8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Community Needs Intelligence 🧠
        </Typography>
        <Typography variant="body1" color="text.secondary">Upload survey images for AI-powered needs analysis</Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Upload Panel */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>📤 Upload Survey</Typography>
              <Box sx={{ border: '2px dashed rgba(0,180,216,0.3)', borderRadius: 3, p: 3, textAlign: 'center', mb: 2, cursor: 'pointer',
                bgcolor: file ? 'rgba(0,180,216,0.05)' : 'transparent', '&:hover': { borderColor: 'primary.main', bgcolor: 'rgba(0,180,216,0.07)' }
              }} onClick={() => document.getElementById('survey-input').click()}>
                <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">{file ? file.name : 'Click to select survey image'}</Typography>
                <input id="survey-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => setFile(e.target.files[0])} />
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <input style={{ background: 'transparent', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 8, padding: '8px 12px', color: '#e0f7fa', width: '100%', outline: 'none' }}
                  placeholder="Survey Title" value={title} onChange={e => setTitle(e.target.value)} />
                <input style={{ background: 'transparent', border: '1px solid rgba(0,180,216,0.3)', borderRadius: 8, padding: '8px 12px', color: '#e0f7fa', width: '100%', outline: 'none' }}
                  placeholder="Location / Area" value={location} onChange={e => setLocation(e.target.value)} />
                <Button variant="contained" fullWidth onClick={handleUpload} disabled={!file || uploading}
                  sx={{ background: 'linear-gradient(135deg, #0077b6, #00b4d8)', mt: 1 }}>
                  {uploading ? <CircularProgress size={20} color="inherit" /> : 'Upload & Create'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Surveys List */}
        <Grid item xs={12} md={8}>
          <Typography variant="h6" fontWeight={700} mb={2}>📊 My Surveys ({surveys.length})</Typography>
          {surveys.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">No surveys yet. Upload your first survey!</Typography></Card>
          ) : surveys.map(survey => {
            const clusters = parseClusters(survey.clusters);
            const geminiMeta = parseGeminiMeta(survey.clusters);
            const urgencyColors = { critical: '#d62828', high: '#f77f00', medium: '#fcbf49', low: '#2dc653' };
            return (
              <Card key={survey.id} sx={{ mb: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>{survey.title || `Survey #${survey.id}`}</Typography>
                      {survey.location && <Typography variant="caption" color="primary.main">📍 {survey.location}</Typography>}
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      {geminiMeta?.urgency_level && (
                        <Chip label={`${geminiMeta.urgency_level.toUpperCase()} URGENCY`} size="small"
                          sx={{ bgcolor: `${urgencyColors[geminiMeta.urgency_level]}22`, color: urgencyColors[geminiMeta.urgency_level], fontWeight: 700, fontSize: 10 }} />
                      )}
                      <Chip label={survey.status} size="small"
                        sx={{ bgcolor: survey.status === 'completed' ? 'rgba(45,198,83,0.15)' : survey.status === 'processing' ? 'rgba(247,127,0,0.15)' : 'rgba(0,180,216,0.15)',
                          color: survey.status === 'completed' ? '#2dc653' : survey.status === 'processing' ? '#f77f00' : '#00b4d8' }} />
                    </Box>
                  </Box>

                  {survey.status === 'completed' && clusters.length > 0 && (
                    <>
                      {/* Gemini Key Insights */}
                      {geminiMeta?.key_insights && (
                        <Alert severity="info" sx={{ mb: 2, bgcolor: 'rgba(0,180,216,0.07)', color: 'primary.light', border: '1px solid rgba(0,180,216,0.2)', '& .MuiAlert-icon': { color: 'primary.main' } }}>
                          <Typography variant="body2" fontWeight={600} mb={0.5}>🤖 Gemini Insights</Typography>
                          <Typography variant="body2">{geminiMeta.key_insights}</Typography>
                          {geminiMeta.estimated_affected && (
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: '#f77f00' }}>
                              👥 Estimated affected: {geminiMeta.estimated_affected}
                            </Typography>
                          )}
                        </Alert>
                      )}

                      {/* Needs cluster chips */}
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                        {clusters.map(c => (
                          <Chip key={c.name} label={`${c.name}: ${c.value}%`} size="small"
                            sx={{ bgcolor: `${CLUSTER_COLORS[c.name.toLowerCase()]}22`, color: CLUSTER_COLORS[c.name.toLowerCase()] || 'primary.main' }} />
                        ))}
                      </Box>

                      {/* Bar chart */}
                      <Box sx={{ height: 150 }}>
                        <ResponsiveContainer>
                          <BarChart data={clusters} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <XAxis dataKey="name" tick={{ fill: '#90caf9', fontSize: 11 }} />
                            <YAxis tick={{ fill: '#90caf9', fontSize: 11 }} domain={[0, 100]} />
                            <Tooltip contentStyle={{ bgcolor: '#1a2744' }} formatter={(v) => `${v}%`} />
                            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                              {clusters.map((c, i) => <Cell key={i} fill={c.fill} />)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>

                      {/* Recommended Actions */}
                      {geminiMeta?.recommended_actions?.length > 0 && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="caption" fontWeight={600} color="text.secondary">RECOMMENDED ACTIONS</Typography>
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                            {geminiMeta.recommended_actions.map((action, i) => (
                              <Chip key={i} label={action} size="small" variant="outlined"
                                sx={{ borderColor: 'rgba(0,180,216,0.3)', color: 'text.secondary', fontSize: 10 }} />
                            ))}
                          </Box>
                        </Box>
                      )}

                      {/* Source badge */}
                      {geminiMeta?.source && (
                        <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'rgba(255,255,255,0.3)' }}>
                          Powered by {geminiMeta.source === 'gemini-1.5-flash' ? '✨ Gemini 1.5 Flash' : '🔤 Keyword Analysis'}
                        </Typography>
                      )}
                    </>
                  )}

                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    {survey.status === 'pending' && (
                      <Button size="small" variant="contained" onClick={() => handleAnalyze(survey.id)} disabled={analyzing === survey.id}
                        startIcon={analyzing === survey.id ? <CircularProgress size={14} color="inherit" /> : <Analytics />}
                        sx={{ background: 'linear-gradient(135deg, #2dc653, #00b4d8)' }}>
                        Analyze with AI
                      </Button>
                    )}
                    {survey.status === 'completed' && (
                      <Button size="small" variant="outlined" startIcon={<Download />}
                        onClick={() => surveyService.exportCSV(survey.id).then(r => {
                          const url = URL.createObjectURL(r.data);
                          const a = document.createElement('a'); a.href = url; a.download = `survey_${survey.id}.csv`; a.click();
                        })}>
                        Export CSV
                      </Button>
                    )}
                    <Button size="small" variant="text" color="error"
                      onClick={() => surveyService.deleteSurvey(survey.id).then(() => setSurveys(p => p.filter(s => s.id !== survey.id)))}>
                      Delete
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Grid>
      </Grid>
    </Box>
  );
}
