import { useState } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import MapView from './components/MapView';
import RouteCard from './components/RouteCard';
import TravelPlanner from './components/TravelPlanner';
import { TravelResponse, Route } from './lib/api/travel';
import { PollutionSource } from './lib/api/pollution-detection';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');
  const [currentRoute, setCurrentRoute] = useState<Route | undefined>();
  const [showRouteCard, setShowRouteCard] = useState(false);
  const [pollutionSources, setPollutionSources] = useState<PollutionSource[]>([]);

  const handleRouteUpdate = (response: TravelResponse) => {
    setCurrentRoute(response.recommendedRoute);
    setShowRouteCard(true);
  };

  const handleMapClick = (location: { lat: number; lng: number }) => {
    // Send location to chat interface
    if ((window as any).handleMapLocationMessage) {
      (window as any).handleMapLocationMessage(location);
    }
  };

  const handlePollutionDataUpdate = (sources: PollutionSource[]) => {
    setPollutionSources(sources);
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
          onItemClick={setActiveView}
        />
      </div>

      {/* Main Content Card */}
      <main className="flex-1 h-full relative flex flex-row overflow-hidden rounded-3xl bg-gradient-to-br from-white/80 via-white/70 to-white/80 backdrop-blur-2xl border border-slate-200/50 shadow-xl gap-1">
        {activeView === 'travel' ? (
          /* Travel Planner View */
          <div className="flex-1 h-full flex flex-row overflow-hidden">
            <div className="flex-1 relative z-0 w-full h-full rounded-3xl overflow-hidden">
              <MapView
                route={currentRoute}
                startLocation={startLocation}
                destination={destination}
                onMapClick={handleMapClick}
                pollutionSources={pollutionSources}
              />
            </div>
            <div className="w-96 h-full z-20 pointer-events-none p-2">
              <div className="h-full pointer-events-auto">
                <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                  <TravelPlanner 
                    onBack={() => setActiveView('dashboard')}
                    onRouteSelect={handleRouteSelect}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Default Dashboard View */
          <>
            {/* Map View */}
            <div className="flex-1 relative z-0 w-full h-full rounded-3xl overflow-hidden">
              <MapView
                route={currentRoute}
                startLocation={startLocation}
                destination={destination}
                onMapClick={handleMapClick}
                pollutionSources={pollutionSources}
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

            {/* Chat Interface (Right Side - Portrait) */}
            <div className="w-96 h-full z-20 pointer-events-none p-2">
              <div className="h-full pointer-events-auto">
                <div className="bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl rounded-3xl border border-slate-200/50 shadow-xl overflow-hidden h-full flex flex-col">
                  <ChatInterface 
                    onRouteUpdate={handleRouteUpdate} 
                    onLocationReceived={handleMapClick}
                    onPollutionDataUpdate={handlePollutionDataUpdate}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;

