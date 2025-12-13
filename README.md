# ORG_NAME Mock Test Portal

A comprehensive web application for administering English proficiency tests (Reading, Writing, Listening) with AI-powered content generation and grading.

## Features

- **User Authentication**: Student and Moderator roles (Seed accounts included).
- **Test Engine**: Supports Reading passages, Writing tasks, and Audio Listening modules.
- **AI Integration**: Uses Google Gemini for generating test content (text + speech) and auto-grading submissions.
- **Moderator Dashboard**: Create new tests, toggle availability, and track student progress (CSV export).
- **Subscription Model**: Premium tests locked behind a mock payment wall (simulating Stripe).
- **Mock Backend**: Uses `localStorage` to simulate a database and SMTP email service for ease of deployment.

## Tech Stack

- **Frontend**: React 18, Tailwind CSS
- **AI**: Google GenAI SDK (Gemini 2.5 Flash, TTS)
- **Backend Simulation**: Browser LocalStorage (MockStore service)

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Create a `.env` file in the root directory (optional, if using AI features):
```env
API_KEY=your_google_gemini_api_key
```
*Note: The app works in "Demo Mode" without an API key, using seeded static content.*

### 3. Run Development Server
```bash
npm start
```
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## User Accounts (Seeded)

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@org` | `changeme` |
| **Student** | `student@org` | (any) |

## Automated Acceptance Tests

This project includes an end-to-end test script using Playwright logic.

```bash
# Run the E2E test suite (requires Playwright installed)
npm run test:e2e
```

**Test Scenarios Covered:**
1. **Student Flow**: Signup -> Dashboard -> Start Test 1 -> Complete Modules -> Verify Email Sent.
2. **Moderator Flow**: Login -> Dashboard -> Activate Test 2.
3. **Paywall Flow**: Verify Test 2 is locked -> Subscribe -> Verify Unlocked.

## Deployment Checklist

- [ ] **Build**: Run `npm run build` to generate static assets.
- [ ] **Host**: Deploy the `dist/` or `build/` folder to Netlify, Vercel, or AWS S3.
- [ ] **Stripe**: To go real, replace the mock function in `components/Subscription.tsx` with `stripe.redirectToCheckout`.
- [ ] **SMTP**: To send real emails, replace `console.log` in `services/mockStore.ts` with a call to your backend API (e.g., Node/Nodemailer).

## Project Structure

- `src/components`: UI Components (TestRunner, Dashboards, Auth).
- `src/services`: 
    - `geminiService.ts`: AI logic for content and grading.
    - `mockStore.ts`: Simulates DB, Auth, and Email.
- `src/types.ts`: TypeScript interfaces.

## Security Notes

- **API Key**: Currently exposed in frontend code for this demo. For production, move AI calls to a backend proxy.
- **Auth**: Passwords are not hashed in the mock store. Use a real auth provider (Auth0, Firebase) for production.
