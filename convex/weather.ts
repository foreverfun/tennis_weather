import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const storeForecast = internalMutation({
  args: {
    location: v.string(),
    forecast: v.array(v.object({
      dateTime: v.string(),
      timestamp: v.number(),
      temperature: v.number(),
      feelsLike: v.number(),
      humidity: v.number(),
      pressure: v.number(),
      windSpeed: v.number(),
      windGust: v.number(),
      windDirection: v.number(),
      precipitation: v.number(),
      precipitationProbability: v.number(),
      conditions: v.string(),
      conditionsDescription: v.string(),
      cloudCoverage: v.number(),
      visibility: v.number(),
    })),
    aiRecommendation: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("weatherForecasts", {
      location: args.location,
      forecast: args.forecast,
      aiRecommendation: args.aiRecommendation,
      createdAt: Date.now(),
    });
  },
});

export const getRecentForecast = query({
  args: { location: v.string() },
  handler: async (ctx, args) => {
    const forecast = await ctx.db
      .query("weatherForecasts")
      .withIndex("by_location", (q) => q.eq("location", args.location))
      .order("desc")
      .first();
    
    return forecast;
  },
});
