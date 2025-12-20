import { useState, useEffect } from 'react';
import { Routes, Route as RouterRoute, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import WelcomeScreen from './components/WelcomeScreen';
import MapView from './components/MapView';
import RouteCard from './components/RouteCard';
import TravelPlanner from './components/TravelPlanner';
import { TravelResponse, Route } from './lib/api/travel';
import { PollutionSource } from './lib/api/pollution-detection';
import { AnalysisResponse } from './lib/api/pollution-analysis';
import pollutionAnalysisApi from './lib/api/pollution-analysis';

function App() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Get active view from route
  const getActiveViewFromPath = (path: string): string => {
    if (path === '/' || path === '/dashboard') return 'dashboard';
    if (path === '/travel') return 'travel';
    if (path === '/history') return 'history';
    if (path === '/settings') return 'settings';
    return 'dashboard';
  };
  
  const activeView = getActiveViewFromPath(location.pathname);
  const [currentRoute, setCurrentRoute] = useState<Route | undefined>();
  const [showRouteCard, setShowRouteCard] = useState(false);
  const [pollutionSources, setPollutionSources] = useState<PollutionSource[]>([]);
  const [analysisData, setAnalysisData] = useState<{ location: { lat: number; lng: number }; analysis: AnalysisResponse } | null>(null);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [hasClickedMap, setHasClickedMap] = useState(false); // Track if user has clicked on map

  // Reset map state when navigating to non-map routes or when route changes
  useEffect(() => {
    const isMapRoute = location.pathname === '/dashboard' || location.pathname === '/travel';
    
    if (!isMapRoute) {
      // Clear map-related state when navigating away from map routes
      setAnalysisData(null);
      setPollutionSources([]);
      setCurrentRoute(undefined);
      setShowRouteCard(false);
      setHasClickedMap(false); // Reset map click state
      // Increment reset key to trigger map reset
      setMapResetKey(prev => prev + 1);
    } else if (location.pathname === '/dashboard') {
      // Reset map click state when navigating to dashboard
      setHasClickedMap(false);
    }
  }, [location.pathname]);

  const handleRouteUpdate = (response: TravelResponse) => {
    setCurrentRoute(response.recommendedRoute);
    setShowRouteCard(true);
  };

  const handleMapClick = async (location: { lat: number; lng: number }) => {
    // Mark that user has clicked on map
    setHasClickedMap(true);
    
    // Call backend API directly to analyze the location
    try {
      const analysisResponse = await pollutionAnalysisApi.analyze(location);
      
      // Update analysis data for map display
      handleAnalysisDataUpdate(location, analysisResponse);
      
      // Also send location to chat interface if it's mounted
      if ((window as any).handleMapLocationMessage) {
        (window as any).handleMapLocationMessage(location);
      }
    } catch (error: any) {
      console.error('Error analyzing location:', error);
      // Still show chat interface even if backend call fails
      // The chat interface will handle displaying the error message
      if ((window as any).handleMapLocationMessage) {
        (window as any).handleMapLocationMessage(location);
      }
    }
  };

  const handlePollutionDataUpdate = (sources: PollutionSource[]) => {
    setPollutionSources(sources);
  };

  const handleAnalysisDataUpdate = (location: { lat: number; lng: number }, analysis: AnalysisResponse) => {
    setAnalysisData({ location, analysis });
  };

  const handleStartNavigation = () => {
    // Handle navigation start
    console.log('Starting navigation with route:', currentRoute);
  };

  const handleRouteSelect = (route: Route) => {
    setCurrentRoute(route);
    setShowRouteCard(true);
  };

  // Mock coordinates for demo - in real app, these would come from geocoding
  const startLocation = currentRoute?.waypoints[0] 
    ? { lat: currentRoute.waypoints[0].lat, lng: currentRoute.waypoints[0].lng }
    : undefined;
  
  const destination = currentRoute?.waypoints[currentRoute.waypoints.length - 1]
    ? { lat: currentRoute.waypoints[currentRoute.waypoints.length - 1].lat, lng: currentRoute.waypoints[currentRoute.waypoints.length - 1].lng }
    : undefined;

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-[#f0f5f3] via-[#f5f8f6] to-[#f2f7f4] text-slate-800 flex items-center justify-center p-0.5 gap-1 overflow-hidden">
      {/* Sidebar Card */}
      <div className="h-full flex-shrink-0">
        <Sidebar 
          isOpen={sidebarOpen} 
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          activeItem={activeView}
        />
      </div>

      {/* Main Content Card */}
      <main className="flex-1 h-full relative flex flex-row overflow-hidden rounded-3xl bg-gradient-to-br from-white/80 via-white/70 to-white/80 backdrop-blur-2xl border border-slate-200/50 shadow-xl gap-1">
        <Routes>
          {/* Dashboard Route */}
          <RouterRoute path="/dashboard" element={
            <>
              {/* Map View */}
              <div className="flex-1 relative z-0 w-full h-full rounded-3xl overflow-hidden">
                <MapView
                  route={currentRoute}
                  startLocation={startLocation}
                  destination={destination}
                  onMapClick={handleMapClick}
                  pollutionSources={pollutionSources}
                  analysisData={analysisData}
                  onAnalysisCardClose={() => setAnalysisData(null)}
                  resetKey={mapResetKey}
                />

                {/* Route Info Card (Floating) */}
                {showRouteCard && currentRoute && (
                  <div className="absolute top-6 left-6 w-[320px] z-10">
                    <RouteCard
                      route={currentRoute}
                      onClose={() => setShowRouteCard(false)}
                      onStartNavigation={handleStartNavigation}
                    />
                  </div>
                )}
              </div>

              {/* Right Side Panel - Welcome Screen or Chat Interface */}
              <div className="w-96 h-full z-20 pointer-events-none p-2">
                <div className="h-full pointer-events-auto">
                  <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                    {hasClickedMap ? (
                      <ChatInterface 
                        onLocationReceived={handleMapClick}
                        onAnalysisDataUpdate={handleAnalysisDataUpdate}
                      />
                    ) : (
                      <WelcomeScreen />
                    )}
                  </div>
                </div>
              </div>
            </>
          } />
          
          {/* Travel Route */}
          <RouterRoute path="/travel" element={
            <div className="flex-1 h-full flex flex-row overflow-hidden">
              <div className="flex-1 relative z-0 w-full h-full rounded-3xl overflow-hidden">
                <MapView
                  route={currentRoute}
                  startLocation={startLocation}
                  destination={destination}
                  onMapClick={handleMapClick}
                  pollutionSources={pollutionSources}
                  analysisData={analysisData}
                  onAnalysisCardClose={() => setAnalysisData(null)}
                  resetKey={mapResetKey}
                />
              </div>
              <div className="w-96 h-full z-20 pointer-events-none p-2">
                <div className="h-full pointer-events-auto">
                  <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                    <TravelPlanner 
                      onRouteSelect={handleRouteSelect}
                    />
                  </div>
                </div>
              </div>
            </div>
          } />
          
          {/* History Route */}
          <RouterRoute path="/history" element={
            <div className="flex-1 h-full flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Recent Trips</h2>
                <p className="text-slate-600">History feature coming soon...</p>
              </div>
            </div>
          } />
          
          {/* Settings Route */}
          <RouterRoute path="/settings" element={
            <div className="flex-1 h-full flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Settings</h2>
                <p className="text-slate-600">Settings feature coming soon...</p>
              </div>
            </div>
          } />
          
          {/* Default redirect to dashboard */}
          <RouterRoute path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

