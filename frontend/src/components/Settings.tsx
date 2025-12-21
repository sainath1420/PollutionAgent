import { useState, useEffect } from 'react';
import { Save, Eye, EyeOff, Database, Globe, Cloud, Sparkles } from 'lucide-react';

interface BackendConfig {
  WAQI_API_KEY: string;
  OPENWEATHER_API_KEY: string;
  GOOGLE_MAPS_API_KEY: string;
  GEMINI_API_KEY: string;
  OPENAI_API_KEY: string;
  DATABASE_URL: string;
}

export default function Settings() {
  const [config, setConfig] = useState<BackendConfig>({
    WAQI_API_KEY: '',
    OPENWEATHER_API_KEY: '',
    GOOGLE_MAPS_API_KEY: '',
    GEMINI_API_KEY: '',
    OPENAI_API_KEY: '',
    DATABASE_URL: '',
  });
  
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      // Note: This is a frontend-only configuration interface
      // Values entered here would need to be sent to backend via API
      // For now, we start with empty values
      // In a real implementation, you might want to store user preferences in localStorage
      // or send to backend for server-side configuration
    } catch (error: any) {
      console.error('Error loading config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);
      
      // Note: This is a frontend interface for collecting configuration values
      // In a real implementation, you would send these to your backend API
      // For now, we'll just log the values and show a success message
      // You can implement the actual save logic based on your backend API
      console.log('Configuration values to save:', config);
      
      // Simulate save action
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setMessage({ 
        type: 'success', 
        text: 'Configuration values collected. Note: These need to be configured on the backend via environment variables.' 
      });
      setTimeout(() => setMessage(null), 5000);
    } catch (error: any) {
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to save configuration' 
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = (key: string) => {
    setVisibleKeys(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const maskValue = (value: string, visible: boolean) => {
    if (!value) return '';
    if (visible) return value;
    return '•'.repeat(Math.min(value.length, 20));
  };

  const configFields = [
    {
      key: 'WAQI_API_KEY' as keyof BackendConfig,
      label: 'WAQI API Key',
      description: 'Air Quality Index API key from waqi.info',
      icon: Cloud,
      placeholder: 'Enter your WAQI API key',
    },
    {
      key: 'OPENWEATHER_API_KEY' as keyof BackendConfig,
      label: 'OpenWeather API Key',
      description: 'Weather data API key from openweathermap.org',
      icon: Cloud,
      placeholder: 'Enter your OpenWeather API key',
    },
    {
      key: 'GOOGLE_MAPS_API_KEY' as keyof BackendConfig,
      label: 'Google Maps API Key',
      description: 'Google Maps API key for geocoding and directions',
      icon: Globe,
      placeholder: 'Enter your Google Maps API key',
    },
    {
      key: 'GEMINI_API_KEY' as keyof BackendConfig,
      label: 'Gemini API Key',
      description: 'Google Gemini API key for AI features',
      icon: Sparkles,
      placeholder: 'Enter your Gemini API key',
    },
    {
      key: 'OPENAI_API_KEY' as keyof BackendConfig,
      label: 'OpenAI API Key',
      description: 'OpenAI API key for AI chat features',
      icon: Sparkles,
      placeholder: 'Enter your OpenAI API key',
    },
    {
      key: 'DATABASE_URL' as keyof BackendConfig,
      label: 'Database URL',
      description: 'PostgreSQL connection string (Supabase URL)',
      icon: Database,
      placeholder: 'postgresql://user:password@host:port/database',
    },
  ];

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-600">Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white rounded-3xl overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-800">Backend Configuration</h2>
        <p className="text-sm text-slate-500 mt-1">Configure backend environment variables</p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Warning Message */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="text-sm text-yellow-800">
              <strong>Security Note:</strong> API keys are sensitive credentials. 
              These values should be stored securely on the backend and never exposed to the client.
            </p>
          </div>

          {/* Success/Error Message */}
          {message && (
            <div className={`rounded-xl p-4 ${
              message.type === 'success' 
                ? 'bg-green-50 border border-green-200 text-green-800' 
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {message.text}
            </div>
          )}

          {/* Config Fields */}
          {configFields.map((field) => {
            const Icon = field.icon;
            const isVisible = visibleKeys[field.key] || false;
            const value = config[field.key];
            const isPassword = field.key !== 'DATABASE_URL';

            return (
              <div key={field.key} className="bg-slate-50 rounded-xl p-5 border border-slate-200">
                <div className="flex items-start gap-3 mb-3">
                  <Icon className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <label className="block text-sm font-semibold text-slate-800 mb-1">
                      {field.label}
                    </label>
                    <p className="text-xs text-slate-500">{field.description}</p>
                  </div>
                </div>
                
                <div className="relative">
                  <input
                    type={isPassword && !isVisible ? 'password' : 'text'}
                    value={value}
                    onChange={(e) => setConfig(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
                  />
                  {isPassword && value && (
                    <button
                      type="button"
                      onClick={() => toggleVisibility(field.key)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {isVisible ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Save Button */}
          <div className="flex justify-end pt-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 bg-gradient-to-r from-primary via-primary to-[#0fd693] text-black font-semibold rounded-xl hover:from-[#0fd693] hover:via-primary hover:to-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-primary/20"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

