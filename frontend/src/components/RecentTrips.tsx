import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, MapPin, Trash2, ArrowRight, Calendar } from 'lucide-react';
import sessionsApi, { TripSession } from '@/lib/api/sessions';
import LoadingSpinner from './LoadingSpinner';

export default function RecentTrips() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<TripSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await sessionsApi.getAll();
      console.log('Sessions loaded:', data);
      const sessionsArray = Array.isArray(data) ? data : [];
      console.log('Setting sessions:', sessionsArray);
      setSessions(sessionsArray);
    } catch (err: any) {
      console.error('Error loading sessions:', err);
      setError('Failed to load recent trips');
      setSessions([]); // Ensure sessions is always an array even on error
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await sessionsApi.delete(sessionId);
      setSessions(sessions.filter(s => s.session_id !== sessionId));
    } catch (err: any) {
      console.error('Error deleting session:', err);
      alert('Failed to delete trip');
    }
  };

  const handleTripClick = (session: TripSession) => {
    // Navigate to travel page with the session data
    navigate('/travel', { state: { travelData: session.travel_data } });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  };

  const getRecommendedRoute = (session: TripSession) => {
    if (!session.travel_data?.routes || !session.recommended_route_id) return null;
    const route = session.travel_data.routes.find((r: any) => r.id === session.recommended_route_id);
    // Fallback to first route if recommended route not found
    return route || session.travel_data.routes[0] || null;
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading recent trips..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={loadSessions}
            className="px-4 py-2 bg-primary text-black rounded-xl hover:bg-primary/90 transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!sessions || sessions.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <MapPin className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-800 mb-2">No recent trips</h3>
          <p className="text-sm text-slate-600 mb-4">Your recent trips will appear here</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-gradient-to-r from-primary via-primary to-[#0fd693] text-black rounded-xl hover:from-[#0fd693] hover:via-primary hover:to-primary transition-all"
          >
            Plan a Trip
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white rounded-3xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200/50">
        <h2 className="text-lg font-semibold text-slate-800">Recent Trips</h2>
        <p className="text-xs text-slate-500 mt-1">View and manage your travel history</p>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-4">
          {sessions && sessions.length > 0 ? (
            sessions.map((session) => {
              const recommendedRoute = getRecommendedRoute(session);
              const aqiData = session.travel_data?.aqi?.routes?.find((r: any) => 
                r.routeId === recommendedRoute?.id || r.routeId === session.recommended_route_id
              );
              
              return (
                <div
                  key={session.session_id}
                  onClick={() => handleTripClick(session)}
                  className="bg-gradient-to-br from-white to-slate-50/50 border-2 border-slate-200 rounded-2xl p-4 cursor-pointer hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 transition-all group flex-shrink-0 w-[450px]"
                >
                {/* Header with title and delete */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-slate-800 truncate mb-1">
                      {session.title || 'Trip'}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(session.created_at)}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDelete(session.session_id, e)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Route Info - Origin to Destination */}
                {(session.origin || session.destination) && (
                  <div className="mb-3 pb-3 border-b border-slate-200/50">
                    <div className="flex items-center gap-2 text-xs">
                      {session.origin && (
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                          <span className="text-slate-700 truncate">{session.origin}</span>
                        </div>
                      )}
                      {session.origin && session.destination && (
                        <ArrowRight className="w-4 h-4 text-primary flex-shrink-0 mx-1" />
                      )}
                      {session.destination && (
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                          <span className="text-slate-800 font-medium truncate">{session.destination}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Route Stats - Recommended Route Info */}
                {recommendedRoute && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Clock className="w-4 h-4 text-slate-500" />
                          <span className="font-medium">{recommendedRoute.duration}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="font-medium">{recommendedRoute.distance}</span>
                        </div>
                      </div>
                      <div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                          recommendedRoute.airQuality === 'healthy' 
                            ? 'bg-green-100 text-green-800 border border-green-300'
                            : recommendedRoute.airQuality === 'moderate'
                            ? 'bg-yellow-100 text-yellow-800 border border-yellow-300'
                            : 'bg-orange-100 text-orange-800 border border-orange-300'
                        }`}>
                          {recommendedRoute.airQuality === 'healthy' ? 'Good Air Quality' :
                           recommendedRoute.airQuality === 'moderate' ? 'Moderate Air Quality' : 'Caution - High AQI'}
                        </span>
                      </div>
                    </div>
                    
                    {/* AQI Details */}
                    {aqiData && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50/50 rounded-lg px-2 py-1.5">
                        <span>AQI:</span>
                        <span className="font-semibold text-slate-800">{aqiData.aqi}</span>
                        {aqiData.pm25 && (
                          <>
                            <span className="text-slate-400">•</span>
                            <span>PM2.5: {aqiData.pm25} µg/m³</span>
                          </>
                        )}
                      </div>
                    )}

                    {/* Route Name */}
                    {recommendedRoute.name && (
                      <div className="text-xs text-slate-600 italic">
                        {recommendedRoute.name}
                      </div>
                    )}
                  </div>
                )}

                {/* Route Count and Highlights */}
                <div className="mt-3 pt-3 border-t border-slate-200/50 flex items-center justify-between text-xs">
                  <div className="text-slate-500">
                    {session.route_count > 0 ? (
                      <span>{session.route_count} route{session.route_count > 1 ? 's' : ''} available</span>
                    ) : (
                      <span>No routes available</span>
                    )}
                  </div>
                  {recommendedRoute?.isRecommended && (
                    <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-medium rounded-full">
                      Recommended
                    </span>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8 text-slate-500 text-sm">
            No sessions found
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

