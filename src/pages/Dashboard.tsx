import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../AuthContext';
import socket from '../socket';
import { MapPin, AlertTriangle, ShieldAlert, Navigation, Info, Plus, Trash2, CheckCircle2, History, User, Activity, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UnsafeZone, Incident, EmergencyAlert, Location } from '../types';
import MapComponent from '../components/MapComponent';
import { getSafetyAdvice } from '../services/geminiService';

const Dashboard: React.FC = () => {
  const { user, token } = useAuth();
  const [location, setLocation] = useState<Location | null>(null);
  const [unsafeZones, setUnsafeZones] = useState<UnsafeZone[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [activeTourists, setActiveTourists] = useState<any[]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [selectedTouristHistory, setSelectedTouristHistory] = useState<any[] | null>(null);
  const [safetyTips, setSafetyTips] = useState<any[]>([]);
  const [newTip, setNewTip] = useState({ title: '', content: '', category: 'General' });

  // AI Assistant states
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Admin/Authority specific states
  const [newZone, setNewZone] = useState({ name: '', lat: 0, lng: 0, radius: 100, desc: '' });
  const [newIncident, setNewIncident] = useState({ desc: '', lat: 0, lng: 0 });

  const fetchData = useCallback(async () => {
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const [zonesRes, incidentsRes, alertsRes, tipsRes] = await Promise.all([
        fetch('/api/unsafe-zones'),
        fetch('/api/incidents', { headers }),
        fetch('/api/alerts', { headers }),
        fetch('/api/safety-tips')
      ]);

      if (zonesRes.ok) setUnsafeZones(await zonesRes.json());
      if (incidentsRes.ok) setIncidents(await incidentsRes.json());
      if (alertsRes.ok) setAlerts(await alertsRes.json());
      if (tipsRes.ok) setSafetyTips(await tipsRes.json());
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  }, [token]);

  const fetchAiAdvice = useCallback(async () => {
    if (!location && unsafeZones.length === 0 && incidents.length === 0) return;
    
    setIsAiLoading(true);
    try {
      const advice = await getSafetyAdvice({
        location,
        unsafeZones: unsafeZones.slice(0, 5), // Limit context size
        recentIncidents: incidents.slice(0, 5),
        time: new Date().toLocaleTimeString(),
      });
      setAiAdvice(advice);
    } catch (error) {
      console.error("AI Advice Error:", error);
    } finally {
      setIsAiLoading(false);
    }
  }, [location, unsafeZones, incidents]);

  useEffect(() => {
    // Refresh AI advice periodically or when location changes significantly
    const timer = setTimeout(() => {
      if (user?.role === 'Tourist') {
        fetchAiAdvice();
      }
    }, 2000); // Initial delay to let data load
    
    return () => clearTimeout(timer);
  }, [location, user?.role, fetchAiAdvice]);

  useEffect(() => {
    if (!user) return;

    socket.connect();
    socket.emit('join', user);

    socket.on('warning', (data) => {
      setWarning(data.message);
      setTimeout(() => setWarning(null), 8000);
    });

    socket.on('emergencyAlert', (alert) => {
      setAlerts(prev => [alert, ...prev]);
      // Play sound or show notification
    });

    socket.on('touristLocationUpdate', (update) => {
      setActiveTourists(prev => {
        const index = prev.findIndex(t => t.userId === update.userId);
        if (index !== -1) {
          const newTourists = [...prev];
          newTourists[index] = update;
          return newTourists;
        }
        return [...prev, update];
      });
    });

    fetchData();

    return () => {
      socket.off('warning');
      socket.off('emergencyAlert');
      socket.off('touristLocationUpdate');
      socket.disconnect();
    };
  }, [user, fetchData]);

  useEffect(() => {
    let interval: any;
    if (isTracking) {
      const updateLoc = () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setLocation(loc);
            socket.emit('updateLocation', loc);
          },
          (err) => console.error('Geolocation error:', err),
          { enableHighAccuracy: true }
        );
      };
      updateLoc();
      interval = setInterval(updateLoc, 10000);
    }
    return () => clearInterval(interval);
  }, [isTracking]);

  const handleEmergency = () => {
    const sendAlert = (loc: Location) => {
      socket.emit('emergency', loc);
      setWarning("EMERGENCY ALERT SENT! Authorities have been notified of your location.");
      setTimeout(() => setWarning(null), 10000);
    };

    if (!location) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLocation(loc);
        sendAlert(loc);
      });
    } else {
      sendAlert(location);
    }
  };

  const handleAddZone = async () => {
    const res = await fetch('/api/unsafe-zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        name: newZone.name,
        latitude: newZone.lat,
        longitude: newZone.lng,
        radius: newZone.radius,
        description: newZone.desc
      })
    });
    if (res.ok) {
      fetchData();
      setNewZone({ name: '', lat: 0, lng: 0, radius: 100, desc: '' });
    }
  };

  const handleDeleteZone = async (id: number) => {
    const res = await fetch(`/api/unsafe-zones/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) fetchData();
  };

  const handleReportIncident = async () => {
    if (!location) return alert("Please enable tracking first to get your current location");
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        description: newIncident.desc,
        latitude: location.lat,
        longitude: location.lng
      })
    });
    if (res.ok) {
      fetchData();
      setNewIncident({ desc: '', lat: 0, lng: 0 });
      setWarning("Incident report submitted successfully.");
      setTimeout(() => setWarning(null), 3000);
    }
  };

  const handleUpdateAlertStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/alerts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
    if (res.ok) fetchData();
  };

  const handleUpdateIncidentStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/incidents/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ status })
    });
    if (res.ok) fetchData();
  };

  const handleAddTip = async () => {
    const res = await fetch('/api/safety-tips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(newTip)
    });
    if (res.ok) {
      fetchData();
      setNewTip({ title: '', content: '', category: 'General' });
    }
  };

  const handleDeleteTip = async (id: number) => {
    const res = await fetch(`/api/safety-tips/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) fetchData();
  };

  const fetchTouristHistory = async (userId: number) => {
    const res = await fetch(`/api/tourist-history/${userId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      setSelectedTouristHistory(await res.json());
    }
  };

  // Map markers preparation
  const mapMarkers = [
    ...(location ? [{ id: 'me', position: [location.lat, location.lng] as [number, number], label: 'You', type: 'tourist' as const }] : []),
    ...unsafeZones.map(z => ({ id: z.id, position: [z.latitude, z.longitude] as [number, number], label: z.name, type: 'zone' as const, radius: z.radius })),
    ...alerts.map(a => ({ id: a.id, position: [a.latitude, a.longitude] as [number, number], label: `EMERGENCY: ${a.tourist_name}`, type: 'alert' as const })),
    ...activeTourists.map(t => ({ id: t.userId, position: [t.lat, t.lng] as [number, number], label: t.name, type: 'tourist' as const }))
  ];

  const mapCenter: [number, number] = location ? [location.lat, location.lng] : [20.5937, 78.9629]; // Default to India center if no location

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <AnimatePresence>
        {warning && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`p-4 rounded-xl shadow-lg flex items-center gap-3 border ${
              warning.includes('Warning') ? 'bg-amber-600 border-amber-500' : 'bg-red-600 border-red-500'
            } text-white`}
          >
            <ShieldAlert className="w-6 h-6 animate-pulse" />
            <span className="font-bold">{warning}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Map & Controls */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm h-[600px] relative">
            <div className="absolute top-4 left-4 z-[1000] space-y-2">
              <div className="bg-white/90 backdrop-blur p-3 rounded-xl shadow-md border border-zinc-200">
                <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Live Monitor</h3>
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${isTracking ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-300'}`} />
                  <span className="text-sm font-semibold text-zinc-900">{isTracking ? 'Tracking Active' : 'Tracking Idle'}</span>
                </div>
              </div>
            </div>

            <MapComponent center={mapCenter} markers={mapMarkers} />
          </div>

          {user?.role === 'Tourist' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsTracking(!isTracking)}
                className={`flex items-center justify-center gap-3 p-5 rounded-2xl font-bold transition-all shadow-lg ${
                  isTracking 
                    ? 'bg-zinc-900 text-white shadow-zinc-200' 
                    : 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700'
                }`}
              >
                <Activity className={`w-5 h-5 ${isTracking ? 'animate-spin-slow' : ''}`} />
                {isTracking ? 'Stop Tracking' : 'Start Live Tracking'}
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleEmergency}
                className="flex items-center justify-center gap-3 p-5 rounded-2xl bg-red-600 text-white font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
              >
                <ShieldAlert className="w-5 h-5" />
                PANIC BUTTON
              </motion.button>
            </div>
          )}
        </div>

        {/* Right Column: Alerts & Info */}
        <div className="space-y-6">
          {/* AI Safety Assistant (For Tourists) */}
          {user?.role === 'Tourist' && (
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl shadow-zinc-200/50">
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <h3 className="font-bold text-white text-sm uppercase tracking-wider">Smart Safety Assistant</h3>
                </div>
                <button 
                  onClick={fetchAiAdvice}
                  disabled={isAiLoading}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  <Activity className={`w-4 h-4 ${isAiLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="p-5">
                {isAiLoading ? (
                  <div className="flex flex-col gap-2">
                    <div className="h-4 bg-zinc-800 rounded w-3/4 animate-pulse" />
                    <div className="h-4 bg-zinc-800 rounded w-1/2 animate-pulse" />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-zinc-300 text-sm leading-relaxed italic">
                      "{aiAdvice || "I'm analyzing your surroundings to provide safety advice..."}"
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-bold uppercase">
                      <Shield className="w-3 h-3" />
                      Powered by Gemini AI
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Tourists (For Authorities) */}
          {(user?.role === 'Authority' || user?.role === 'Admin') && (
            <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-zinc-600" />
                  <h3 className="font-bold text-zinc-900">Live Tourists</h3>
                </div>
                <span className="bg-zinc-200 text-zinc-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {activeTourists.length} Online
                </span>
              </div>
              <div className="max-h-[250px] overflow-y-auto p-2">
                {activeTourists.length === 0 ? (
                  <div className="p-8 text-center text-zinc-400 text-sm italic">No tourists currently online</div>
                ) : (
                  activeTourists.map(t => (
                    <div key={t.userId} className="p-3 hover:bg-zinc-50 rounded-xl border border-transparent hover:border-zinc-100 transition-all flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold text-xs">
                          {t.name[0]}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-zinc-900">{t.name}</div>
                          <div className="text-[10px] text-zinc-400">Last seen: {new Date(t.lastUpdate).toLocaleTimeString()}</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => fetchTouristHistory(t.userId)}
                        className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <History className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Emergency Alerts Section */}
          <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-red-50/30">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <h3 className="font-bold text-zinc-900">Emergency Alerts</h3>
              </div>
              <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                {alerts.filter(a => a.status === 'Pending').length} Active
              </span>
            </div>
            <div className="max-h-[300px] overflow-y-auto p-2">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-zinc-400 text-sm italic">No active alerts</div>
              ) : (
                alerts.map(alert => (
                  <motion.div 
                    initial={{ x: -10, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    key={alert.id} 
                    className="p-3 bg-red-50/50 hover:bg-red-50 rounded-xl border border-red-100 transition-all mb-2"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-sm text-red-900">{alert.tourist_name}</span>
                      <span className="text-[10px] text-red-400 font-mono">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-red-600 font-medium">
                      <MapPin className="w-3 h-3" />
                      <span>{alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}</span>
                    </div>
                    {alert.status === 'Pending' && (user?.role === 'Authority' || user?.role === 'Admin') && (
                      <button 
                        onClick={() => handleUpdateAlertStatus(alert.id, 'Resolved')}
                        className="mt-2 w-full py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Mark as Resolved
                      </button>
                    )}
                    {alert.status === 'Resolved' && (
                      <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase">
                        <CheckCircle2 className="w-3 h-3" />
                        Resolved
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Incident Reporting Section */}
          {user?.role === 'Tourist' && (
            <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-zinc-100 flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-zinc-900">Report Incident</h3>
              </div>
              <div className="p-4 space-y-3">
                <textarea 
                  placeholder="Describe what happened..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all min-h-[100px]"
                  value={newIncident.desc}
                  onChange={e => setNewIncident({ ...newIncident, desc: e.target.value })}
                />
                <button 
                  onClick={handleReportIncident}
                  className="w-full bg-zinc-900 text-white font-bold py-3 rounded-xl text-sm hover:bg-zinc-800 transition-all shadow-md"
                >
                  Submit Report
                </button>
              </div>
            </div>
          )}

          {/* Admin: Zone Management */}
          {user?.role === 'Admin' && (
            <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-zinc-100 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-zinc-900">Manage Unsafe Zones</h3>
              </div>
              <div className="p-4 space-y-3">
                <input 
                  type="text" placeholder="Zone Name (e.g. High Tide Area)" 
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  value={newZone.name} onChange={e => setNewZone({ ...newZone, name: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="number" placeholder="Latitude" 
                    className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    value={newZone.lat} onChange={e => setNewZone({ ...newZone, lat: parseFloat(e.target.value) })}
                  />
                  <input 
                    type="number" placeholder="Longitude" 
                    className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    value={newZone.lng} onChange={e => setNewZone({ ...newZone, lng: parseFloat(e.target.value) })}
                  />
                </div>
                <input 
                  type="number" placeholder="Radius (meters)" 
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  value={newZone.radius} onChange={e => setNewZone({ ...newZone, radius: parseFloat(e.target.value) })}
                />
                <button 
                  onClick={handleAddZone}
                  className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-emerald-700 transition-all shadow-md"
                >
                  Add Unsafe Zone
                </button>
              </div>
              <div className="max-h-[200px] overflow-y-auto border-t border-zinc-100">
                {unsafeZones.map(zone => (
                  <div key={zone.id} className="p-3 flex items-center justify-between hover:bg-zinc-50 border-b border-zinc-50 last:border-0">
                    <div>
                      <div className="font-bold text-xs text-zinc-900">{zone.name}</div>
                      <div className="text-[10px] text-zinc-400">{zone.radius}m radius</div>
                    </div>
                    <button onClick={() => handleDeleteZone(zone.id)} className="p-2 text-zinc-300 hover:text-red-600 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Incidents List (For Authorities/Admins) */}
      {(user?.role === 'Authority' || user?.role === 'Admin') && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-zinc-600" />
              <h3 className="font-bold text-zinc-900">Incident Reports</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-4">Tourist</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {incidents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-zinc-400 italic">No incidents reported yet</td>
                  </tr>
                ) : (
                  incidents.map(incident => (
                    <tr key={incident.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-zinc-900">{incident.tourist_name}</div>
                        <div className="text-[10px] text-zinc-400">{new Date(incident.timestamp).toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 text-zinc-600 max-w-xs">
                        <p className="truncate hover:whitespace-normal transition-all">{incident.description}</p>
                      </td>
                      <td className="px-6 py-4 text-zinc-500 text-xs font-mono">
                        {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          incident.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {incident.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {incident.status !== 'Resolved' && (
                          <button 
                            onClick={() => handleUpdateIncidentStatus(incident.id, 'Resolved')}
                            className="text-emerald-600 hover:text-emerald-700 font-bold text-xs flex items-center gap-1 transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Mark Resolved
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Safety Tips Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-zinc-600" />
              <h3 className="font-bold text-zinc-900">Safety Tips & Guidelines</h3>
            </div>
            <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {safetyTips.length} Tips
            </span>
          </div>
          <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto">
            {safetyTips.length === 0 ? (
              <div className="p-8 text-center text-zinc-400 text-sm italic">No safety tips available yet</div>
            ) : (
              safetyTips.map(tip => (
                <div key={tip.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-100 space-y-2 group relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">{tip.category}</span>
                    {user?.role === 'Admin' && (
                      <button 
                        onClick={() => handleDeleteTip(tip.id)}
                        className="text-zinc-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <h4 className="font-bold text-zinc-900">{tip.title}</h4>
                  <p className="text-sm text-zinc-600 leading-relaxed">{tip.content}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {user?.role === 'Admin' && (
          <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-zinc-600" />
                <h3 className="font-bold text-zinc-900">Add New Safety Tip</h3>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Title</label>
                <input 
                  type="text"
                  value={newTip.title}
                  onChange={(e) => setNewTip({ ...newTip, title: e.target.value })}
                  placeholder="e.g., Night Travel Safety"
                  className="w-full p-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Category</label>
                <select 
                  value={newTip.category}
                  onChange={(e) => setNewTip({ ...newTip, category: e.target.value })}
                  className="w-full p-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-sm bg-white"
                >
                  <option value="General">General</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Transport">Transport</option>
                  <option value="Health">Health</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Content</label>
                <textarea 
                  value={newTip.content}
                  onChange={(e) => setNewTip({ ...newTip, content: e.target.value })}
                  placeholder="Provide detailed safety instructions..."
                  rows={4}
                  className="w-full p-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-sm resize-none"
                />
              </div>
              <button 
                onClick={handleAddTip}
                disabled={!newTip.title || !newTip.content}
                className="w-full py-3 rounded-xl bg-zinc-900 text-white font-bold hover:bg-zinc-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-zinc-100"
              >
                Publish Safety Tip
              </button>
            </div>
          </div>
        )}
      </div>

      {/* History Modal */}
      <AnimatePresence>
        {selectedTouristHistory && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl border border-zinc-200 w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50">
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-zinc-600" />
                  <h3 className="font-bold text-zinc-900 text-lg">Location History</h3>
                </div>
                <button 
                  onClick={() => setSelectedTouristHistory(null)}
                  className="text-zinc-400 hover:text-zinc-900 transition-colors"
                >
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>
              <div className="p-6 max-h-[400px] overflow-y-auto">
                <div className="space-y-4">
                  {selectedTouristHistory.map((loc, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                      <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-400 border border-zinc-200">
                        {selectedTouristHistory.length - idx}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-zinc-900">
                          {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {new Date(loc.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <a 
                        href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-600 hover:text-emerald-700 text-xs font-bold"
                      >
                        View on Map
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
