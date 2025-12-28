"use node";

import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import OpenAI from "openai";

// Geocoding function to convert location name to coordinates
async function geocodeLocation(location: string): Promise<{ lat: number; lon: number } | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`,
      {
        headers: {
          'User-Agent': 'TennisWeatherApp/1.0'
        }
      }
    );

    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon)
      };
    }

    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}

// Fetch real weather data from OpenWeather API via RapidAPI
async function fetchWeatherData(lat: number, lon: number) {
  const url = `https://${process.env.RAPIDAPI_HOST}/fivedaysforcast?latitude=${lat}&longitude=${lon}&lang=EN`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-rapidapi-key': process.env.RAPIDAPI_KEY!,
      'x-rapidapi-host': process.env.RAPIDAPI_HOST!
    }
  });

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// Helper functions for unit conversions
function kelvinToFahrenheit(kelvin: number): number {
  return Math.round((kelvin - 273.15) * 9/5 + 32);
}

function mpsToMph(mps: number): number {
  return Math.round(mps * 2.237);
}

function mmToInches(mm: number): number {
  return parseFloat((mm * 0.0393701).toFixed(2));
}

interface ForecastPeriod {
  dateTime: string;
  timestamp: number;
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windGust: number;
  windDirection: number;
  precipitation: number;
  precipitationProbability: number;
  conditions: string;
  conditionsDescription: string;
  cloudCoverage: number;
  visibility: number;
}

// Parse weather data into 3-hour intervals
function parseWeatherData(apiResponse: any): ForecastPeriod[] {
  return apiResponse.list.map((item: any) => {
    const timestamp = item.dt;
    const dateTime = item.dt_txt;

    // Extract precipitation
    const rain = item.rain?.['3h'] || 0;
    const snow = item.snow?.['3h'] || 0;
    const totalPrecipitation = rain + snow;

    return {
      dateTime,
      timestamp,
      temperature: kelvinToFahrenheit(item.main.temp),
      feelsLike: kelvinToFahrenheit(item.main.feels_like),
      humidity: item.main.humidity,
      pressure: item.main.pressure || 0,
      windSpeed: mpsToMph(item.wind.speed),
      windGust: mpsToMph(item.wind.gust || 0),
      windDirection: item.wind.deg || 0,
      precipitation: mmToInches(totalPrecipitation),
      precipitationProbability: Math.round((item.pop || 0) * 100),
      conditions: item.weather[0]?.main || 'Clear',
      conditionsDescription: item.weather[0]?.description || 'clear sky',
      cloudCoverage: item.clouds?.all || 0,
      visibility: Math.round((item.visibility || 10000) / 1000) // Convert to km
    };
  });
}

export const getWeatherForecast = action({
  args: { location: v.string() },
  handler: async (ctx, args) => {
    // Step 1: Geocode the location to get coordinates
    const coordinates = await geocodeLocation(args.location);

    if (!coordinates) {
      throw new Error(`Unable to find location: ${args.location}`);
    }

    // Step 2: Fetch weather data from OpenWeather API
    const weatherData = await fetchWeatherData(coordinates.lat, coordinates.lon);

    // Step 3: Parse and aggregate the weather data
    const forecast = parseWeatherData(weatherData);

    // Step 4: Generate AI recommendation
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Filter forecast to only include playable hours (6am - 6pm)
    const playableForecast = forecast.filter((period: ForecastPeriod) => {
      const date = new Date(period.dateTime);
      const hour = date.getHours();
      return hour >= 6 && hour < 21; // 6am to 6pm (exclude 9pm)
    });

    const weatherSummary = playableForecast.map((period: ForecastPeriod) =>
      `${period.dateTime}: ${period.conditionsDescription}, Temp: ${period.temperature}°F (feels like ${period.feelsLike}°F), Humidity: ${period.humidity}%, Wind: ${period.windSpeed}mph, Precip: ${period.precipitationProbability}%`
    ).join('\n');

    const prompt = `As a tennis coach, analyze this weather forecast for ${args.location} and recommend the 4 best times to play tennis, ranked from best to worst.

IMPORTANT: Only recommend times between 6am and 6pm (no tennis at 9pm or after, or before sunrise).

CRITICAL: NO RAIN OR SNOW - Only recommend times with 0% or very low precipitation probability (under 10%).

CRITERIA:
- IDEAL conditions: Temperature 50-90°F, Wind < 10 mph, No rain/snow (precipitation probability < 10%)
- GOOD conditions: Temperature 40-100°F, Wind < 15 mph, No rain/snow (precipitation probability < 10%)

Weather forecast (3-hour intervals, only showing playable hours 6am-6pm):
${weatherSummary}

Return EXACTLY 4 recommendations in this EXACT format (one per line):
OPTION|||[Date and Time]|||[Conditions]|||[Temp]|||[Feels]|||[Wind]|||[Gust]|||[Humidity]

Example:
OPTION|||Sat, Dec 28 at 12pm|||Clear sky|||65|||62|||8|||10|||45
OPTION|||Sat, Dec 28 at 3pm|||Partly cloudy|||68|||65|||9|||12|||50
OPTION|||Sun, Dec 29 at 10am|||Clear sky|||58|||55|||7|||9|||48
OPTION|||Sun, Dec 29 at 3pm|||Few clouds|||52|||49|||12|||15|||52

Provide EXACTLY 4 options. Rank them from best to worst. Only include times with reasonable conditions for tennis.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
    });

    const aiRecommendation = response.choices[0].message.content || "Unable to generate recommendation at this time.";

    // Step 5: Store the forecast
    await ctx.runMutation(internal.weather.storeForecast, {
      location: args.location,
      forecast,
      aiRecommendation,
    });

    return {
      location: args.location,
      forecast,
      aiRecommendation,
    };
  },
});
