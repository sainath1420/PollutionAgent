import { useState, useEffect } from 'react';
import { Routes, Route as RouterRoute, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import WelcomeScreen from './components/WelcomeScreen';
import MapView from './components/MapView';
import RouteCard from './components/RouteCard';
import TravelPlanner from './components/TravelPlanner';
import RecentTrips from './components/RecentTrips';
import { Route } from './lib/api/travel';
import { PollutionSource } from './lib/api/pollution-detection';
import { AnalysisResponse } from './lib/api/pollution-analysis';
import pollutionAnalysisApi from './lib/api/pollution-analysis';
import sessionsApi from './lib/api/sessions';

function App() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Get active view from route
  const getActiveViewFromPath = (path: string): string => {
    if (path === '/' || path === '/dashboard') return '/';
    if (path === '/travel') return 'travel';
    if (path === '/history') return 'history';
    if (path === '/settings') return 'settings';
    return '/';
  };
  
  const activeView = getActiveViewFromPath(location.pathname);
  const [currentRoute, setCurrentRoute] = useState<Route | undefined>();
  const [showRouteCard, setShowRouteCard] = useState(false);
  const [pollutionSources, setPollutionSources] = useState<PollutionSource[]>([]);
  const [analysisData, setAnalysisData] = useState<{ location: { lat: number; lng: number }; analysis: AnalysisResponse } | null>(null);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [hasClickedMap, setHasClickedMap] = useState(false); // Track if user has clicked on map
  const [travelData, setTravelData] = useState<any>(null); // Store travel query response
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null); // Selected route ID for highlighting
  const [pendingLocation, setPendingLocation] = useState<{ lat: number; lng: number } | null>(null); // Pending location to analyze
  const [isViewingSavedSession, setIsViewingSavedSession] = useState(false); // Track if viewing a saved session
  const [isFromChatInterface, setIsFromChatInterface] = useState(false); // Track if navigating from ChatInterface
  
  // Load travel data from navigation state (when coming from RecentTrips)
  useEffect(() => {
    const state = (location.state as any);
    if (state?.travelData && location.pathname === '/travel') {
      setTravelData(state.travelData);
      setIsViewingSavedSession(true); // Mark as viewing saved session
      setIsFromChatInterface(false); // Coming from RecentTrips, not ChatInterface
    } else if (location.pathname !== '/travel') {
      // Reset when navigating away from travel route
      setIsViewingSavedSession(false);
      setIsFromChatInterface(false);
    }
  }, [location]);

  // Reset map state when navigating to non-map routes or when route changes
  useEffect(() => {
    const isMapRoute = location.pathname === '/' || location.pathname === '/travel';
    
    if (!isMapRoute) {
      // Clear map-related state when navigating away from map routes
      setAnalysisData(null);
      setPollutionSources([]);
      setCurrentRoute(undefined);
      setShowRouteCard(false);
      setHasClickedMap(false); // Reset map click state
      setTravelData(null); // Clear travel data
      // Increment reset key to trigger map reset
      setMapResetKey(prev => prev + 1);
    } else if (location.pathname === '/') {
      // Reset map click state when navigating to dashboard
      setHasClickedMap(false);
      setTravelData(null); // Clear travel data when going to dashboard
    }
  }, [location.pathname]);


  const handleMapClick = async (location: { lat: number; lng: number }) => {
    // Mark that user has clicked on map
    setHasClickedMap(true);
    
    // Set pending location first to notify chat interface
    setPendingLocation(location);
    
    // Call backend API directly to analyze the location (only once)
    try {
      const analysisResponse = await pollutionAnalysisApi.analyze(location);
      
      // Update analysis data for map display and chat interface
      handleAnalysisDataUpdate(location, analysisResponse);
      // Clear pending location after analysis completes
      setPendingLocation(null);
    } catch (error: any) {
      console.error('Error analyzing location:', error);
      // Show error in chat interface by setting analysis data with error message
      setAnalysisData({
        location,
        analysis: {
          location: {
            latitude: location.lat,
            longitude: location.lng,
            address: undefined,
            city: undefined,
            country: undefined,
          },
          fused_data: {
            location: {
              latitude: location.lat,
              longitude: location.lng,
              address: undefined,
              city: undefined,
              country: undefined,
            },
            pollution: {} as any,
            weather: {} as any,
            trend: '→',
            anomaly_detected: false,
            baseline_comparison: {},
            timestamp: new Date().toISOString(),
          },
          reasoning: {
            explanation: `Sorry, I couldn't analyze this location. ${error.message || 'Please try again.'}`,
            primary_cause: '',
            secondary_factors: [],
            confidence_score: 0,
            sources: [],
            health_advisory: '',
          },
          evidence: {
            aqi_trend_summary: '',
            satellite_images: undefined,
            confidence_score: 0,
            data_sources: [],
          },
          timestamp: new Date().toISOString(),
        } as AnalysisResponse,
      });
      // Clear pending location even on error
      setPendingLocation(null);
    }
  };

  const handleAnalysisDataUpdate = (location: { lat: number; lng: number }, analysis: AnalysisResponse) => {
    setAnalysisData({ location, analysis });
  };

  const handleTravelDataUpdate = async (travelData: any) => {
    setTravelData(travelData);
    setIsFromChatInterface(true); // Mark that we're coming from ChatInterface
    
    // Save session to database
    if (travelData && travelData.routes && travelData.routes.length > 0) {
      try {
        const origin = travelData.markers?.start?.label || null;
        const destination = travelData.markers?.end?.label || null;
        const title = origin && destination ? `${origin} to ${destination}` : null;
        
        await sessionsApi.create({
          travel_data: travelData,
          title: title || undefined,
          origin: origin || undefined,
          destination: destination || undefined,
        });
      } catch (error) {
        console.error('Error saving session:', error);
        // Don't block the user flow if saving fails
      }
    }
    
    // Navigation to /travel route is handled in ChatInterface component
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
              <div className="w-[461px] h-full z-20 pointer-events-none p-2 flex-shrink-0">
                <div className="h-full pointer-events-auto">
                  <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                    {hasClickedMap ? (
                      <ChatInterface 
                        analysisData={analysisData}
                        onTravelDataUpdate={handleTravelDataUpdate}
                        pendingLocation={pendingLocation}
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
              <div className="flex-1 relative z-0 h-full rounded-3xl overflow-hidden">
                <MapView
                  route={currentRoute}
                  routes={travelData?.routes}
                  startLocation={travelData?.markers?.start ? { lat: travelData.markers.start.coordinates[1], lng: travelData.markers.start.coordinates[0] } : startLocation}
                  destination={travelData?.markers?.end ? { lat: travelData.markers.end.coordinates[1], lng: travelData.markers.end.coordinates[0] } : destination}
                  startLabel={travelData?.markers?.start?.label}
                  endLabel={travelData?.markers?.end?.label}
                  onMapClick={handleMapClick}
                  pollutionSources={pollutionSources}
                  analysisData={analysisData}
                  onAnalysisCardClose={() => setAnalysisData(null)}
                  resetKey={mapResetKey}
                  selectedRouteId={selectedRouteId || undefined}
                  travelData={travelData}
                  onRouteClick={setSelectedRouteId}
                />
              </div>
              <div className="w-[464px] h-full z-20 pointer-events-none p-2 flex-shrink-0">
                <div className="h-full pointer-events-auto">
                  <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                    <TravelPlanner 
                      onRouteSelect={handleRouteSelect}
                      travelData={travelData}
                      onTravelDataUpdate={handleTravelDataUpdate}
                      onRouteClick={setSelectedRouteId}
                      selectedRouteId={selectedRouteId}
                      isReadOnly={isViewingSavedSession || isFromChatInterface}
                    />
                  </div>
                </div>
              </div>
            </div>
          } />
          
          {/* History Route */}
          <RouterRoute path="/history" element={
            <div className="flex-1 h-full p-2">
              <RecentTrips />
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

