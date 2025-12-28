# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Tennis Weather Forecast App is a full-stack React + Vite + Convex application that provides AI-powered tennis weather analysis using OpenAI integration and Convex Auth for user authentication.

**Technology Stack:**
- Frontend: React 19, Vite 6.2, TypeScript, Tailwind CSS 3
- Backend: Convex (serverless backend platform)
- Authentication: Convex Auth (Password + Anonymous providers)
- AI Integration: OpenAI API (GPT-4o-mini)

## Development Commands

### Starting the project
```bash
npm run dev
```
Runs both frontend (Vite dev server on port 5173) and backend (Convex dev) in parallel using npm-run-all.

### Frontend only
```bash
npm run dev:frontend
```
Starts Vite dev server with HMR on http://localhost:5173/

### Backend only
```bash
npm run dev:backend
```
Starts Convex dev server and watches for changes in `convex/` directory.

### Building for production
```bash
npm run build
```
Bundles React app with Vite to `dist/` directory.

### Linting
```bash
npm run lint
```
Runs TypeScript checks for frontend and backend, executes convex dev once, and performs vite build. This is comprehensive validation before deployment.

## Architecture Overview

### Frontend Structure (`src/`)

**Main Components:**
- `main.tsx`: React entry point with `ConvexAuthProvider` wrapping the app
- `App.tsx`: Main application component managing weather forecast requests, location input, and displaying AI recommendations with 5-day forecasts
- `SignInForm.tsx`: Authentication component supporting email/password and anonymous sign-in with toggle between sign-in/sign-up flows
- `SignOutButton.tsx`: Conditional sign-out button based on authentication state
- `lib/utils.ts`: Utility functions (includes `cn` for classname merging with clsx and tailwind-merge)

**Key Patterns:**
- Uses "use client" directive for React 19 Client Components
- Error handling with Sonner toast notifications
- State management via `useState` for location, loading, and forecast data
- Convex hooks: `useAction` for weather forecasts, `useAuthActions` for auth operations, `useConvexAuth` for auth state

### Backend Structure (`convex/`)

**Convex Function Types:**
1. **Actions** (`weather.ts: getWeatherForecast`):
   - Run on server, can call external APIs (OpenAI)
   - Can execute mutations to persist data
   - Used for side-effects and non-transactional operations

2. **Internal Mutations** (`weather.ts: storeForecast`):
   - Prefixed with "internal", callable only from other Convex functions
   - Modify database state
   - Not exposed to frontend

3. **Queries** (`auth.ts: loggedInUser`, `weather.ts: getRecentForecast`):
   - Read-only operations
   - Reactive - auto-update when data changes
   - Can be used with `useQuery` hook for real-time subscriptions

**Key Files:**
- `auth.ts`: Convex Auth instance, sign-in/out handlers, user queries
- `auth.config.ts`: Auth provider configuration using domain-based settings
- `weather.ts`: Weather forecasting logic with OpenAI integration
  - `getWeatherForecast` (action): Generates mock 5-day weather data, calls OpenAI for tennis recommendations
  - `storeForecast` (internal mutation): Persists forecast to database
  - `getRecentForecast` (query): Retrieves most recent forecast by location
- `schema.ts`: Database schema with auth tables and `weatherForecasts` table
- `http.ts` & `router.ts`: HTTP routing setup (auth routes auto-generated, custom routes in router.ts)

**Database Schema:**
- Auth-related tables (from @convex-dev/auth)
- `weatherForecasts` table:
  - Fields: location, forecast (array of day objects), aiRecommendation, createdAt
  - Index: `by_location` for efficient location-based queries
  - Day objects include: date, temperature (high/low), humidity, windSpeed, precipitation, conditions, uvIndex

### Frontend-Backend Integration Pattern

```typescript
// Frontend (App.tsx)
const getWeatherForecast = useAction(api.weather.getWeatherForecast);
const result = await getWeatherForecast({ location: "San Francisco" });

// Backend (convex/weather.ts)
export const getWeatherForecast = action({
  args: { location: v.string() },
  handler: async (ctx, args) => {
    // Generate weather data, call OpenAI, store in DB
    return { forecast, aiRecommendation };
  }
});
```

**Data Flow:**
1. User submits location in `App.tsx`
2. `useAction` calls `api.weather.getWeatherForecast`
3. Action generates mock weather, calls OpenAI API for tennis recommendations
4. Internal mutation stores forecast in database
5. Result returned to frontend and displayed

## Environment Variables

**Frontend (.env.local):**
- `VITE_CONVEX_URL`: Convex backend URL (auto-generated during setup)

**Backend (Convex dashboard or .env.local):**
- `CONVEX_OPENAI_BASE_URL`: OpenAI API base URL
- `CONVEX_OPENAI_API_KEY`: OpenAI API key
- `CONVEX_SITE_URL`: Site domain for auth
- `CONVEX_DEPLOY_KEY`: Deployment authentication

## Convex-Specific Guidelines

This project follows the Convex guidelines defined in `.cursor/rules/convex_rules.mdc`. Key points:

### Function Syntax
Always use new function syntax with validators:
```typescript
import { query } from "./_generated/server";
import { v } from "convex/values";

export const myQuery = query({
  args: { name: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    return "Hello " + args.name;
  },
});
```

### Function Registration
- Use `query`, `mutation`, `action` for public APIs
- Use `internalQuery`, `internalMutation`, `internalAction` for private functions
- Always include `args` and `returns` validators
- If function returns nothing, use `returns: v.null()`

### Schema Design
- Define schema in `convex/schema.ts`
- Include all index fields in index name (e.g., `by_location` for `["location"]`)
- System fields `_id` and `_creationTime` are auto-added to all documents

### Queries
- **Do NOT use `.filter()`** - define indexes and use `.withIndex()` instead
- Use `.unique()` to get single document (throws if multiple matches)
- Default ordering is ascending `_creationTime`
- Use `.order('asc')` or `.order('desc')` to specify order

### Type Safety
- Import types from `./_generated/dataModel`: `Doc`, `Id`
- Use `Id<'tableName'>` for document IDs (not `string`)
- Always use `as const` for string literals in discriminated unions

## Authentication Flow

1. `ConvexAuthProvider` wraps app in `main.tsx`, providing auth context
2. `SignInForm` offers Password provider (email/password) and Anonymous provider
3. Upon successful auth, state available via `useConvexAuth()` hook
4. Authenticated users can access `loggedInUser` query
5. `SignOutButton` appears when authenticated

## Styling Conventions

- Tailwind CSS utility classes for all styling
- Custom theme in `tailwind.config.js` (primary: #4F46E5, accent: #8B5CF6)
- BEM-inspired naming for custom classes (auth-input-field, auth-button)
- Tailwind layers in `index.css` for auth-specific styling
- Responsive grid layouts (1 column mobile → 5 columns desktop)

## HTTP Routing

- Auth routes automatically added by Convex Auth in `http.ts`
- Custom routes defined in `router.ts` (currently empty)
- Separation prevents LLM from accidentally modifying auth routes

## TypeScript Configuration

- Separate tsconfig files for app, node scripts, and Convex
- Path alias: `@/*` → `./src/*` configured in vite.config.ts
- Strict mode enabled
- ES2020 target for frontend, ESNext for backend

## Deployment

**Convex Backend:**
- Connected to project: `moonlit-ferret-180`
- Dashboard: https://dashboard.convex.dev/d/moonlit-ferret-180
- Deploy via Convex CLI or dashboard

**Frontend:**
- Build creates static files in `dist/`
- Deploy to Vercel, Netlify, or any static host
- Ensure `VITE_CONVEX_URL` environment variable is set

## Common Patterns

**Adding a new Convex function:**
1. Define in appropriate file in `convex/` (or create new file)
2. Use proper function type (query/mutation/action)
3. Include args and returns validators
4. If accessing from frontend, use public registration
5. If internal only, use internal registration
6. Call from frontend with `useQuery`, `useMutation`, or `useAction`

**Modifying schema:**
1. Edit `convex/schema.ts`
2. Add/modify table definitions with validators
3. Add indexes as needed (name them `by_field1_and_field2`)
4. Convex CLI auto-regenerates types on save

**Adding new auth provider:**
1. Install provider package (e.g., `npm install @auth/core`)
2. Configure in `convex/auth.config.ts`
3. Update provider list in auth configuration
4. Auth routes auto-generated by Convex Auth
