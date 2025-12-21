import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Leaf, LayoutDashboard, History, Settings, MapPin } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  activeItem?: string;
  onItemClick?: (item: string) => void;
}

const Sidebar = ({ isOpen, onToggle, activeItem: externalActiveItem, onItemClick }: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [internalActiveItem, setInternalActiveItem] = useState('dashboard');
  
  // Get active item from route or prop
  const getActiveItemFromPath = (path: string): string => {
    if (path === '/' || path === '/dashboard') return 'dashboard';
    if (path === '/travel') return 'travel';
    if (path === '/history') return 'history';
    if (path === '/settings') return 'settings';
    return 'dashboard';
  };
  
  const activeItem = externalActiveItem || getActiveItemFromPath(location.pathname) || internalActiveItem;
  
  const handleItemClick = (item: string) => {
    setInternalActiveItem(item);
    
    // Navigate to route
    const routeMap: Record<string, string> = {
      'travel': '/travel',
      'dashboard': '/dashboard',
      'history': '/history',
      'settings': '/settings',
    };
    
    const route = routeMap[item] || '/dashboard';
    navigate(route);
    
    if (onItemClick) {
      onItemClick(item);
    }
  };

  return (
    <aside 
      className={`flex flex-col h-full rounded-3xl bg-gradient-to-br from-white/90 via-white/85 to-white/90 backdrop-blur-2xl border border-slate-200/50 shadow-xl overflow-hidden transition-all duration-500 ease-in-out ${
        isOpen ? 'w-64' : 'w-16'
      }`}
    >
      {/* Logo Header */}
      <div className={`p-3 flex items-center ${isOpen ? 'justify-between' : 'justify-center'} border-b border-slate-200/50 transition-all duration-500`}>
        {isOpen ? (
          <>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-primary/20 border border-primary/40 flex items-center justify-center shadow-md shadow-primary/20">
                  <Leaf className="w-3.5 h-3.5 text-primary" />
                </div>
                <h1 className="bg-gradient-to-r from-primary via-primary to-blue-400 bg-clip-text text-transparent text-sm font-semibold tracking-tight">
                  PollutionAtlas
                </h1>
              </div>
              <p className="text-[10px] text-slate-500 ml-9 leading-tight">
                Breathe easier, travel smarter
              </p>
            </div>
            <button
              onClick={onToggle}
              className="w-7 h-7 rounded-xl bg-slate-100/50 hover:bg-slate-100 border border-slate-200/50 flex items-center justify-center transition-all"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </>
        ) : (
          <button
            onClick={onToggle}
            className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30 flex items-center justify-center hover:from-primary/30 hover:to-primary/20 transition-all"
          >
            <ChevronRight className="w-4 h-4 text-primary" />
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className={`flex-1 flex flex-col transition-all duration-500 ${isOpen ? 'px-3 py-2' : 'px-2 py-2'}`}>
        {/* Main Navigation Items */}
        <div className={`flex-1 overflow-y-auto gap-1.5 flex flex-col ${isOpen ? '' : 'items-center'}`}>

          {/* Dashboard */}
          <div
            onClick={() => handleItemClick('travel')}
            className={`flex items-center gap-2.5 rounded-xl cursor-pointer transition-all ${
              isOpen ? 'px-3 py-2' : 'w-10 h-10 justify-center'
            } ${
              activeItem === 'travel'
                ? 'bg-gradient-to-br from-primary/30 to-primary/20 text-primary border border-primary/40 shadow-md shadow-primary/20'
                : 'bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 border border-slate-200/50'
            }`}
          >
            <MapPin className="w-4 h-4 flex-shrink-0" />
            {isOpen && <span className="text-xs font-medium whitespace-nowrap">Travel</span>}
          </div>
          <div
            onClick={() => handleItemClick('dashboard')}
            className={`flex items-center gap-2.5 rounded-xl cursor-pointer transition-all ${
              isOpen ? 'px-3 py-2' : 'w-10 h-10 justify-center'
            } ${
              activeItem === 'dashboard'
                ? 'bg-gradient-to-br from-primary/30 to-primary/20 text-primary border border-primary/40 shadow-md shadow-primary/20'
                : 'bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 border border-slate-200/50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            {isOpen && <span className="text-xs font-medium whitespace-nowrap">Dashboard</span>}
          </div>


          <div
            onClick={() => handleItemClick('history')}
            className={`flex items-center gap-2.5 rounded-xl cursor-pointer transition-all ${
              isOpen ? 'px-3 py-2' : 'w-10 h-10 justify-center'
            } ${
              activeItem === 'history'
                ? 'bg-gradient-to-br from-primary/30 to-primary/20 text-primary border border-primary/40 shadow-md shadow-primary/20'
                : 'bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 border border-slate-200/50'
            }`}
          >
            <History className="w-4 h-4 flex-shrink-0" />
            {isOpen && <span className="text-xs font-medium whitespace-nowrap">Recent Trips</span>}
          </div>
        </div>

        {/* Settings at Bottom */}
        <div className={`mt-auto pt-2 border-t border-slate-200/50 ${isOpen ? '' : 'w-full flex justify-center'}`}>
          <div
            onClick={() => handleItemClick('settings')}
            className={`flex items-center gap-2.5 rounded-xl cursor-pointer transition-all ${
              isOpen ? 'px-3 py-2' : 'w-10 h-10 justify-center'
            } ${
              activeItem === 'settings'
                ? 'bg-gradient-to-br from-primary/30 to-primary/20 text-primary border border-primary/40 shadow-md shadow-primary/20'
                : 'bg-slate-100/50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 border border-slate-200/50'
            }`}
          >
            <Settings className="w-4 h-4 flex-shrink-0" />
            {isOpen && <span className="text-xs font-medium whitespace-nowrap">Settings</span>}
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;

