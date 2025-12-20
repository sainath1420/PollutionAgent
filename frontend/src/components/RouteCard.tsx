import { X, Navigation, Leaf } from 'lucide-react';
import { Route } from '@/lib/api/travel';

interface RouteCardProps {
  route: Route;
  onClose?: () => void;
  onStartNavigation?: () => void;
}

const RouteCard = ({ route, onClose, onStartNavigation }: RouteCardProps) => {
  const pollutionColors = {
    low: 'text-primary',
    moderate: 'text-yellow-400',
    high: 'text-red-400',
  };

  return (
    <div className="bg-gradient-to-br from-white/95 via-white/90 to-white/95 backdrop-blur-2xl rounded-3xl shadow-xl border border-slate-200/50 p-5 animate-fadeIn">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-slate-800 font-bold text-lg mb-2">Recommended Route</h3>
          <div className="flex items-center gap-1.5 text-primary text-xs font-medium bg-gradient-to-r from-primary/20 to-primary/10 border border-primary/30 px-3 py-1.5 rounded-full w-fit shadow-lg shadow-primary/10">
            <Leaf className="w-3 h-3" />
            Lowest Pollution
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-2xl bg-slate-100/50 hover:bg-slate-100 border border-slate-200/50 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-end gap-1 mb-4">
        <span className="text-3xl font-bold text-slate-800 font-display">{route.duration}</span>
        <span className="text-sm text-slate-500 mb-1">min</span>
        <span className="text-slate-500 text-sm mb-1 mx-2">•</span>
        <span className="text-3xl font-bold text-slate-800 font-display">{route.distance.toFixed(1)}</span>
        <span className="text-sm text-slate-500 mb-1">km</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gradient-to-br from-slate-50 to-white rounded-2xl p-3 border border-slate-200/50 backdrop-blur-sm">
          <span className="text-xs text-slate-500 block mb-2">PM2.5 Exposure</span>
          <span className={`text-slate-800 font-bold flex items-center gap-1.5 capitalize ${pollutionColors[route.pollutionLevel]}`}>
            {route.pollutionLevel}
            <span className={`w-2.5 h-2.5 rounded-full ${
              route.pollutionLevel === 'low' ? 'bg-primary shadow-lg shadow-primary/50' :
              route.pollutionLevel === 'moderate' ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50' : 'bg-red-400 shadow-lg shadow-red-400/50'
            }`}></span>
          </span>
        </div>
        <div className="bg-gradient-to-br from-slate-50 to-white rounded-2xl p-3 border border-slate-200/50 backdrop-blur-sm">
          <span className="text-xs text-slate-500 block mb-2">CO₂ Saved</span>
          <span className="text-slate-800 font-bold flex items-center gap-1">
            {route.co2Saved.toFixed(1)} kg
          </span>
        </div>
      </div>

      {onStartNavigation && (
        <button
          onClick={onStartNavigation}
          className="w-full bg-gradient-to-r from-primary via-primary to-[#0fd693] hover:from-[#0fd693] hover:via-primary hover:to-primary text-black font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40"
        >
          <Navigation className="w-5 h-5" />
          Start Navigation
        </button>
      )}
    </div>
  );
};

export default RouteCard;

