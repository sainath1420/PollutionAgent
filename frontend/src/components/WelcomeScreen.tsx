import { MapPin, Wind, TrendingUp } from 'lucide-react';

export default function WelcomeScreen() {
  return (
    <div className="flex flex-col h-full items-center justify-center p-8 text-center">
      <div className="max-w-md space-y-6">
        {/* Main Heading */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-primary to-blue-400 bg-clip-text text-transparent">
            Travel Smarter, Breathe Better
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Compare routes based on real-time air quality, traffic, and weather. Make healthier choices for your daily commute.
          </p>
        </div>

        {/* Instructions */}
        <div className="pt-4 space-y-3">
          <div className="flex items-center justify-center gap-2 text-slate-500 text-xs">
            <MapPin className="w-4 h-4" />
            <span>To start, click on a point in the map</span>
          </div>
        </div>

        {/* Feature Icons */}
        <div className="flex items-center justify-center gap-6 pt-6">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30 flex items-center justify-center">
              <Wind className="w-6 h-6 text-primary" />
            </div>
            <span className="text-[10px] text-slate-600 font-medium">Air Quality</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <span className="text-[10px] text-slate-600 font-medium">Route Analysis</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-primary" />
            </div>
            <span className="text-[10px] text-slate-600 font-medium">Smart Routes</span>
          </div>
        </div>
      </div>
    </div>
  );
}

