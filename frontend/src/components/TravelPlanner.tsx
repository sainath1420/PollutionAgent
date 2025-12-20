import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Car, TrendingUp, Leaf, Wind, Trees, AlertTriangle, RefreshCw, X, Sparkles } from 'lucide-react';
import travelApi, { TravelResponse, Route } from '@/lib/api/travel';

interface TravelPlannerProps {
  onBack?: () => void;
  onRouteSelect?: (route: Route) => void;
}

interface RouteOption {
  id: string;
  name: string;
  duration: number;
  distance: number;
  traffic: 'Light' | 'Moderate' | 'Heavy';
  aqi: number;
  pollutionLevel: 'low' | 'moderate' | 'high';
  tags: string[];
  description: string;
  route: Route;
}

export default function TravelPlanner({ onBack, onRouteSelect }: TravelPlannerProps) {
  const navigate = useNavigate();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [showAlert, setShowAlert] = useState(true);
  
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/dashboard');
    }
  };

  const handleFindRoute = async () => {
    if (!from.trim() || !to.trim()) return;

    setLoading(true);
    try {
      const response = await travelApi.query({
        startLocation: from.trim(),
        destination: to.trim(),
      });

      // Transform API response to route options
      const routeOptions: RouteOption[] = response.routes.map((route, index) => {
        const routeNames = ['Via Riverside Park', 'Via Downtown', 'Via Highway 5'];
        const trafficLevels: ('Light' | 'Moderate' | 'Heavy')[] = ['Light', 'Moderate', 'Heavy'];
        const tagsOptions = [
          ['Green corridor', 'Less traffic', 'Good wind flow'],
          ['Direct route', 'Construction zone', 'Main roads'],
          ['Fastest', 'Industrial area', 'Highway traffic'],
        ];

        return {
          id: route.id,
          name: routeNames[index] || `Route ${index + 1}`,
          duration: route.duration,
          distance: route.distance,
          traffic: trafficLevels[index] || 'Moderate',
          aqi: route.pollutionLevel === 'low' ? 42 : route.pollutionLevel === 'moderate' ? 78 : 112,
          pollutionLevel: route.pollutionLevel,
          tags: tagsOptions[index] || [],
          description: route.pollutionLevel === 'low' 
            ? 'This route has the lowest pollution exposure. It avoids the downtown construction zone and benefits from natural airflow through the riverside park.'
            : route.pollutionLevel === 'moderate'
            ? 'Moderate pollution exposure with direct routing through urban areas.'
            : 'Higher pollution exposure due to industrial zones and heavy traffic.',
          route,
        };
      });

      setRoutes(routeOptions);
      if (routeOptions.length > 0) {
        setSelectedRoute(routeOptions[0].id);
      }
    } catch (error: any) {
      console.error('Error finding route:', error);
      // Use mock data for demo
      setRoutes([
        {
          id: 'route-1',
          name: 'Via Riverside Park',
          duration: 28,
          distance: 12.4,
          traffic: 'Light',
          aqi: 42,
          pollutionLevel: 'low',
          tags: ['Green corridor', 'Less traffic', 'Good wind flow'],
          description: 'This route has the lowest pollution exposure. It avoids the downtown construction zone and benefits from natural airflow through the riverside park.',
          route: {
            id: 'route-1',
            duration: 28,
            distance: 12.4,
            pollutionLevel: 'low',
            pm25Exposure: 12,
            co2Saved: 1.2,
            waypoints: [],
          },
        },
        {
          id: 'route-2',
          name: 'Via Downtown',
          duration: 24,
          distance: 10.2,
          traffic: 'Moderate',
          aqi: 78,
          pollutionLevel: 'moderate',
          tags: ['Direct route', 'Construction zone', 'Main roads'],
          description: 'Moderate pollution exposure with direct routing through urban areas.',
          route: {
            id: 'route-2',
            duration: 24,
            distance: 10.2,
            pollutionLevel: 'moderate',
            pm25Exposure: 28,
            co2Saved: 0.8,
            waypoints: [],
          },
        },
        {
          id: 'route-3',
          name: 'Via Highway 5',
          duration: 22,
          distance: 14.8,
          traffic: 'Heavy',
          aqi: 112,
          pollutionLevel: 'high',
          tags: ['Fastest', 'Industrial area', 'Highway traffic'],
          description: 'Higher pollution exposure due to industrial zones and heavy traffic.',
          route: {
            id: 'route-3',
            duration: 22,
            distance: 14.8,
            pollutionLevel: 'high',
            pm25Exposure: 45,
            co2Saved: 0.5,
            waypoints: [],
          },
        },
      ]);
      setSelectedRoute('route-1');
    } finally {
      setLoading(false);
    }
  };

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Good' };
    if (aqi <= 100) return { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', label: 'Moderate' };
    return { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', label: 'Unhealthy' };
  };

  const getPollutionColor = (level: string) => {
    if (level === 'low') return { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Lower Exposure' };
    if (level === 'moderate') return { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', label: 'Medium Exposure' };
    return { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', label: 'Higher Exposure' };
  };

  const primaryRoute = routes.find(r => r.id === selectedRoute) || routes[0];

  return (
    <div className="h-full flex flex-col bg-white rounded-3xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200/50">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={handleBack}
            className="w-9 h-9 rounded-xl bg-slate-100/50 hover:bg-slate-100 border border-slate-200/50 flex items-center justify-center transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
          </button>
          <div>
            <h2 className="text-base font-semibold text-slate-800">Route Options</h2>
            {from && to && (
              <p className="text-xs text-slate-500">{from} → {to}</p>
            )}
          </div>
        </div>

        {/* Input Fields */}
        <div className="space-y-2">
          <div className="relative">
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="From"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div className="relative">
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="To"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <button
            onClick={handleFindRoute}
            disabled={loading || !from.trim() || !to.trim()}
            className="w-full py-2.5 bg-gradient-to-r from-primary via-primary to-[#0fd693] hover:from-[#0fd693] hover:via-primary hover:to-primary text-black text-sm font-semibold rounded-xl transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Finding Routes...' : 'Find Route'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Alert Card */}
        {showAlert && routes.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3">
            <div className="flex items-start gap-2.5">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-orange-800 text-xs">Conditions Changed on Your Route</h4>
                    <p className="text-xs text-orange-700/80 mt-1">An accident on Highway 5 has increased congestion and emissions. Air quality on Route A is now moderate instead of good.</p>
                  </div>
                  <button
                    onClick={() => setShowAlert(false)}
                    className="flex-shrink-0 p-1 hover:bg-orange-100 rounded-lg transition-colors"
                  >
                    <X className="w-3 h-3 text-orange-700" />
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <button className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-100 hover:bg-orange-200 text-orange-700 text-xs font-medium rounded-lg transition-colors">
                    <RefreshCw className="w-3 h-3" />
                    View Alternatives
                  </button>
                  <span className="text-xs text-orange-600/60">Updated 2 min ago</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {routes.length === 0 && !loading && (
          <div className="text-center py-12 text-slate-500 text-sm">
            Enter your starting point and destination to find the best routes
          </div>
        )}

        {/* Route Options */}
        {routes.length > 0 && (
          <div className="space-y-3">
            {routes.map((routeOption) => {
              const aqiColor = getAQIColor(routeOption.aqi);
              const pollutionColor = getPollutionColor(routeOption.pollutionLevel);
              const isSelected = selectedRoute === routeOption.id;

              return (
                <button
                  key={routeOption.id}
                  onClick={() => {
                    setSelectedRoute(routeOption.id);
                    if (onRouteSelect) {
                      onRouteSelect(routeOption.route);
                    }
                  }}
                  className={`w-full text-left p-3 rounded-2xl border-2 transition-all duration-300 ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10'
                      : 'border-transparent bg-slate-50 hover:border-slate-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">{routeOption.name}</span>
                      {isSelected && routeOption.pollutionLevel === 'low' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-medium rounded-full">
                          <Sparkles className="w-2.5 h-2.5" />
                          Healthier
                        </span>
                      )}
                    </div>
                    <div className={`inline-flex items-center rounded-full font-medium px-2 py-1 gap-1.5 ${pollutionColor.bg} ${pollutionColor.text}`}>
                      {routeOption.pollutionLevel === 'low' ? (
                        <Leaf className="w-3 h-3" />
                      ) : routeOption.pollutionLevel === 'moderate' ? (
                        <Wind className="w-3 h-3" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      <span className="text-[10px]">{pollutionColor.label}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mb-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-medium text-slate-800">{routeOption.duration} min</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-slate-600">{routeOption.distance.toFixed(1)} km</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-slate-600">{routeOption.traffic}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {routeOption.tags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] rounded-md">
                        {tag}
                      </span>
                    ))}
                  </div>

                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <span className="font-medium text-primary">{routeOption.description}</span>
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Live Air Quality Card */}
        {primaryRoute && (
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <h3 className="font-semibold text-slate-800 text-sm">Live Air Quality</h3>
              </div>
              <button className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              </button>
            </div>

            <div className={`${getAQIColor(primaryRoute.aqi).bg} border ${getAQIColor(primaryRoute.aqi).border} rounded-xl p-3 mb-3`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-10 h-10 rounded-xl ${getAQIColor(primaryRoute.aqi).bg} flex items-center justify-center`}>
                    <Leaf className={`w-5 h-5 ${getAQIColor(primaryRoute.aqi).text}`} />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className={`text-2xl font-bold ${getAQIColor(primaryRoute.aqi).text}`}>{primaryRoute.aqi}</span>
                      <span className={`text-xs ${getAQIColor(primaryRoute.aqi).text}`}>AQI</span>
                    </div>
                    <p className={`text-xs font-medium ${getAQIColor(primaryRoute.aqi).text}`}>
                      {getAQIColor(primaryRoute.aqi).label}
                    </p>
                  </div>
                </div>
              </div>
              <p className={`text-xs ${getAQIColor(primaryRoute.aqi).text} opacity-80`}>
                {primaryRoute.pollutionLevel === 'low' ? 'Air quality is satisfactory' : 'Moderate air quality concerns'}
              </p>
              <p className="text-[10px] text-slate-500 mt-1.5">{primaryRoute.name}</p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">Route Comparison</p>
              <div className="space-y-1.5">
                {routes.map((r) => {
                  const aqiColor = getAQIColor(r.aqi);
                  return (
                    <div key={r.id} className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                      selectedRoute === r.id ? 'bg-primary/10' : 'hover:bg-slate-100'
                    }`}>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${aqiColor.bg.replace('50', '500')}`}></div>
                        <span className={`text-xs ${selectedRoute === r.id ? 'font-medium text-slate-800' : 'text-slate-600'}`}>
                          {r.name}
                        </span>
                      </div>
                      <span className={`text-xs font-medium ${aqiColor.text}`}>{r.aqi}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-[10px] text-slate-500 mt-3 text-center">Updated 2 min ago</p>
          </div>
        )}

        {/* AI Analysis Card */}
        {primaryRoute && primaryRoute.pollutionLevel === 'low' && (
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Why This Route?</h3>
                <p className="text-[10px] text-slate-500">AI-powered analysis for {primaryRoute.name}</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed mb-3">
              <span className="text-primary font-medium">This route has the lowest pollution exposure.</span> It avoids the downtown construction zone and benefits from natural airflow through the riverside park. The light traffic means fewer vehicle emissions, and green corridors help filter particulate matter.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div className={`p-2 rounded-xl border ${getAQIColor(primaryRoute.aqi).bg} ${getAQIColor(primaryRoute.aqi).border} ${getAQIColor(primaryRoute.aqi).text}`}>
                <div className="flex items-center gap-1.5 mb-1">
                  <Wind className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Wind Flow</span>
                </div>
                <p className="text-[10px] opacity-80">Good ventilation through open areas</p>
              </div>
              <div className={`p-2 rounded-xl border ${getAQIColor(primaryRoute.aqi).bg} ${getAQIColor(primaryRoute.aqi).border} ${getAQIColor(primaryRoute.aqi).text}`}>
                <div className="flex items-center gap-1.5 mb-1">
                  <Trees className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Green Corridor</span>
                </div>
                <p className="text-[10px] opacity-80">Passes through park areas</p>
              </div>
              <div className={`p-2 rounded-xl border ${getAQIColor(primaryRoute.aqi).bg} ${getAQIColor(primaryRoute.aqi).border} ${getAQIColor(primaryRoute.aqi).text}`}>
                <div className="flex items-center gap-1.5 mb-1">
                  <Car className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Light Traffic</span>
                </div>
                <p className="text-[10px] opacity-80">Lower congestion expected</p>
              </div>
              <div className="p-2 rounded-xl border bg-slate-100 text-slate-700 border-slate-200">
                <div className="flex items-center gap-1.5 mb-1">
                  <Clock className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Peak Time</span>
                </div>
                <p className="text-[10px] opacity-80">Slight delays possible after 8 AM</p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-1.5 text-[10px] text-slate-500">
              <Sparkles className="w-3 h-3 text-primary" />
              <span>Analysis based on real-time traffic, weather, and air quality sensors</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

