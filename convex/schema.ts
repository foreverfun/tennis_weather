import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  weatherForecasts: defineTable({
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
    createdAt: v.number(),
  }).index("by_location", ["location"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
