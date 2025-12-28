import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Toaster, toast } from "sonner";

export default function App() {
  const [location, setLocation] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentForecast, setCurrentForecast] = useState<any>(null);
  const [isMetric, setIsMetric] = useState(false);

  const getWeatherForecast = useAction(api.weatherActions.getWeatherForecast);

  // Temperature conversion helper
  const convertTemp = (fahrenheit: number): number => {
    if (isMetric) {
      return Math.round((fahrenheit - 32) * 5 / 9);
    }
    return fahrenheit;
  };

  // Wind speed conversion helper
  const convertWind = (mph: number): number => {
    if (isMetric) {
      return Math.round(mph * 1.60934);
    }
    return mph;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) return;

    setIsLoading(true);
    try {
      const result = await getWeatherForecast({ location: location.trim() });
      setCurrentForecast(result);
    } catch (error) {
      console.error("Error fetching weather:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to fetch weather forecast. Please try a different location."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetSearch = () => {
    setCurrentForecast(null);
    setLocation("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-800 mb-4">
            🎾 Tennis Weather
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Find the perfect time to play tennis with AI-powered weather insights
          </p>
        </div>

        {/* Search Form */}
        {!currentForecast && (
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="location" className="block text-lg font-medium text-slate-700 mb-3">
                  Enter your location
                </label>
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., San Francisco, CA"
                  className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                  disabled={isLoading}
                />
              </div>
              <button
                type="submit"
                disabled={!location.trim() || isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-green-600 text-white font-semibold py-4 px-8 rounded-xl text-lg hover:from-blue-700 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>Analyzing weather...</span>
                  </div>
                ) : (
                  "Find Best Time to Play"
                )}
              </button>
            </form>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
            <p className="text-lg text-slate-600">Getting the latest weather data for {location}...</p>
          </div>
        )}

        {/* Results */}
        {currentForecast && !isLoading && (
          <div className="space-y-8">
            {/* Header with location and reset button */}
            <div className="flex flex-col sm:flex-row justify-between items-center bg-white rounded-2xl shadow-lg p-6 gap-4">
              <h2 className="text-2xl font-bold text-slate-800">
                Weather for {currentForecast.location}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={resetSearch}
                  className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                >
                  New Search
                </button>
                <button
                  onClick={() => setIsMetric(!isMetric)}
                  title={`${isMetric ? 'Metric' : 'Imperial'} • Switch to ${isMetric ? 'Imperial' : 'Metric'}`}
                  className="text-2xl hover:bg-slate-100 p-2 rounded-lg transition-colors"
                >
                  ⚙️
                </button>
              </div>
            </div>

            {/* AI Recommendation */}
            <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl shadow-lg p-8">
              <h3 className="text-2xl font-bold text-slate-800 mb-6 flex items-center">
                <span className="mr-2">🤖</span>
                AI Tennis Coach Recommendation
              </h3>

              {(() => {
                // Parse the AI recommendation
                const lines = currentForecast.aiRecommendation.split('\n');
                const optionLines = lines.filter((line: string) => line.startsWith('OPTION|||'));

                const parseOption = (line: string) => {
                  const parts = line.split('|||');
                  if (parts.length < 8) return null;
                  return {
                    dateTime: parts[1],
                    conditions: parts[2],
                    temp: parts[3],
                    feels: parts[4],
                    wind: parts[5],
                    gust: parts[6],
                    humidity: parts[7]
                  };
                };

                const options = optionLines.map(parseOption).filter(Boolean);

                // If parsing fails, show original text
                if (options.length === 0) {
                  return (
                    <div className="prose prose-lg text-slate-700 leading-relaxed">
                      {currentForecast.aiRecommendation.split('\n').map((paragraph: string, index: number) => (
                        <p key={index} className="mb-4 last:mb-0">{paragraph}</p>
                      ))}
                    </div>
                  );
                }

                const rankIcons = ['🏆', '🥈', '🥉', '4️⃣'];
                const rankLabels = ['Best', '2nd Best', '3rd Best', '4th Best'];
                const borderColors = ['border-green-400', 'border-blue-400', 'border-yellow-400', 'border-purple-400'];
                const textColors = ['text-green-700', 'text-blue-700', 'text-yellow-700', 'text-purple-700'];

                return (
                  <div className="grid grid-cols-4 gap-2">
                    {options.map((option: any, index: number) => (
                      <div key={index} className={`bg-white rounded shadow-sm p-2 border ${borderColors[index] || 'border-gray-400'}`}>
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-base">{rankIcons[index] || '⭐'}</span>
                          <h4 className={`text-xs font-bold ${textColors[index] || 'text-gray-700'}`}>
                            {rankLabels[index] || `#${index + 1}`}
                          </h4>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1">
                            <span className="text-sm">📅</span>
                            <p className="text-xs font-semibold text-slate-800">{option.dateTime}</p>
                          </div>
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1">
                              <span className="text-sm">{getWeatherEmoji(option.conditions)}</span>
                              <span className="text-slate-600 capitalize">{option.conditions}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-600">Temp/Feels:</span>
                              <span className="font-semibold">{convertTemp(parseInt(option.temp))}/{convertTemp(parseInt(option.feels))}°</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-600">Wind/Gust:</span>
                              <span className="font-semibold">{convertWind(parseInt(option.wind))}/{convertWind(parseInt(option.gust))} {isMetric ? 'km/h' : 'mph'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-600">Humidity:</span>
                              <span className="font-semibold">{option.humidity}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Weather Forecast Table */}
            <div className="bg-white rounded-2xl shadow-lg p-8 overflow-x-auto">
              <h3 className="text-2xl font-bold text-slate-800 mb-4">Weather Forecast (3-Hour Intervals)</h3>

              {currentForecast.forecast.length > 0 && (
                <div className="mb-6 bg-slate-50 p-4 rounded-lg flex items-center gap-6 text-slate-700 overflow-x-auto">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold whitespace-nowrap">
                      {new Date().toLocaleString('en-US', {
                        month: '2-digit',
                        day: '2-digit',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{getWeatherEmoji(currentForecast.forecast[0].conditions)}</span>
                    <span className="text-sm capitalize whitespace-nowrap">{currentForecast.forecast[0].conditionsDescription}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 uppercase">Temp/Feels:</span>
                    <span className="text-sm font-semibold whitespace-nowrap">
                      {convertTemp(currentForecast.forecast[0].temperature)}/{convertTemp(currentForecast.forecast[0].feelsLike)}°
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 uppercase">Wind/Gust:</span>
                    <span className="text-sm font-semibold whitespace-nowrap">
                      {convertWind(currentForecast.forecast[0].windSpeed)}/{currentForecast.forecast[0].windGust > 0 ? convertWind(currentForecast.forecast[0].windGust) : '0'} {isMetric ? 'km/h' : 'mph'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 uppercase">Humidity:</span>
                    <span className="text-sm font-semibold whitespace-nowrap">{currentForecast.forecast[0].humidity}%</span>
                  </div>
                </div>
              )}

              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-300">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Time</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Conditions</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Temp ({isMetric ? '°C' : '°F'})</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Feels ({isMetric ? '°C' : '°F'})</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Humidity</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Wind ({isMetric ? 'km/h' : 'mph'})</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Gust ({isMetric ? 'km/h' : 'mph'})</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Clouds</th>
                  </tr>
                </thead>
                <tbody>
                  {currentForecast.forecast.filter((period: any) => {
                    const date = new Date(period.dateTime);
                    const hour = date.getHours();
                    return hour >= 6 && hour < 21; // Only show 6am to 6pm (exclude 9pm)
                  }).map((period: any, index: number) => {
                    const date = new Date(period.dateTime);
                    const dateStr = date.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric'
                    });
                    const hour = date.getHours();
                    const timeStr = hour === 0 ? '12am' :
                                    hour < 12 ? `${hour}am` :
                                    hour === 12 ? '12pm' :
                                    `${hour - 12}pm`;

                    // Check if this is a new date (compared to previous row)
                    const prevDate = index > 0
                      ? new Date(currentForecast.forecast[index - 1].dateTime).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })
                      : null;
                    const isNewDate = dateStr !== prevDate;

                    // Color coding based on conditions
                    const temp = period.temperature;
                    const wind = period.windSpeed;
                    const precip = period.precipitationProbability;
                    let rowColor = '';
                    // Only show green/yellow if no rain (precipitation < 10%)
                    if (precip < 10) {
                      if (temp >= 50 && wind < 10) {
                        rowColor = 'bg-green-100 hover:bg-green-200';
                      } else if (temp >= 40 && wind < 10) {
                        rowColor = 'bg-yellow-100 hover:bg-yellow-200';
                      } else {
                        rowColor = 'hover:bg-slate-50';
                      }
                    } else {
                      // Rain/snow - no color coding
                      rowColor = 'hover:bg-slate-50';
                    }

                    return (
                      <tr
                        key={index}
                        className={`transition-colors ${rowColor}`}
                      >
                        <td className="py-3 px-4 text-slate-700">{dateStr}</td>
                        <td className="py-3 px-4 text-slate-700 font-medium">{timeStr}</td>
                        <td className="py-3 px-4 text-slate-700">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{getWeatherEmoji(period.conditions)}</span>
                            <span className="capitalize">{period.conditionsDescription}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700">{convertTemp(period.temperature)}°</td>
                        <td className="py-3 px-4 text-right text-slate-700">{convertTemp(period.feelsLike)}°</td>
                        <td className="py-3 px-4 text-right text-slate-700">{period.humidity}%</td>
                        <td className="py-3 px-4 text-right text-slate-700">{convertWind(period.windSpeed)}</td>
                        <td className="py-3 px-4 text-right text-slate-700">
                          {period.windGust > 0 ? convertWind(period.windGust) : '-'}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700">{period.cloudCoverage}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tennis Tips */}
            <div className="bg-yellow-50 rounded-2xl shadow-lg p-8">
              <h3 className="text-2xl font-bold text-slate-800 mb-4 flex items-center">
                <span className="mr-2">💡</span>
                Tennis Weather Tips
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-slate-700">
                <div>
                  <h4 className="font-semibold mb-2">Ideal Conditions:</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• Temperature: 68-78°F</li>
                    <li>• Humidity: Below 60%</li>
                    <li>• Wind: Under 10 mph</li>
                    <li>• No precipitation</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Safety Reminders:</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• Apply sunscreen (UV 6+)</li>
                    <li>• Stay hydrated</li>
                    <li>• Take breaks in hot weather</li>
                    <li>• Avoid play during storms</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-12 text-slate-500">
          <p className="text-sm">
            * This app uses mock weather data for demonstration purposes. 
            For actual tennis planning, please consult real weather services.
          </p>
        </div>
      </div>
      <Toaster />
    </div>
  );
}

function getWeatherEmoji(conditions: string): string {
  const conditionMap: { [key: string]: string } = {
    'Sunny': '☀️',
    'Clear': '☀️',
    'Partly Cloudy': '⛅',
    'Cloudy': '☁️',
    'Light Rain': '🌦️',
    'Rain': '🌧️',
    'Heavy Rain': '⛈️',
    'Snow': '❄️',
    'Fog': '🌫️',
  };
  
  return conditionMap[conditions] || '🌤️';
}
