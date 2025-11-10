# SOSphere Nexus - Emergency Response System

## Project info

**URL**: https://lovable.dev/projects/a65cacce-7d57-498d-b11e-bc36435a426c

## 🚨 About SOSphere Nexus

SOSphere Nexus is a comprehensive emergency response system that enables users to quickly report emergencies and get help. The application features:

- **Real-time Location Tracking**: GPS-based location monitoring with Google Maps integration
- **Emergency Categories**: Accident, Crime, and Disaster reporting
- **Voice Recognition**: Hands-free emergency reporting using voice commands
- **Auto-Timer SOS**: Automatic emergency alert with countdown
- **QR Code Generation**: Unique QR codes for each emergency event
- **Interactive Maps**: Visual representation of current location and emergency events
- **Dashboard**: Separate dashboards for users and administrators

## 🗺️ Google Maps Integration

The application integrates Google Maps API for real-time location tracking and visualization:

- **Current Location**: Displays user's real-time GPS coordinates on an interactive map
- **Accuracy Circle**: Visual representation of location accuracy
- **Emergency Markers**: Color-coded markers for different emergency types
  - 🟠 Orange: Accidents
  - 🔴 Red: Crime
  - 🟣 Purple: Disasters
- **Info Windows**: Click on markers to view emergency details

**API Key**: Configured in `.env` as `VITE_GOOGLE_MAPS_API_KEY`

For detailed information about the Maps integration, see [MAPS_INTEGRATION.md](./MAPS_INTEGRATION.md)

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/a65cacce-7d57-498d-b11e-bc36435a426c) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- **Frontend Framework**: Vite + React + TypeScript
- **UI Components**: shadcn-ui
- **Styling**: Tailwind CSS
- **Maps**: Google Maps JavaScript API (@react-google-maps/api)
- **Backend**: Supabase (Authentication, Database, Real-time subscriptions)
- **State Management**: React Query (@tanstack/react-query)
- **Geolocation**: Browser Geolocation API with real-time tracking
- **Voice Recognition**: Web Speech API

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/a65cacce-7d57-498d-b11e-bc36435a426c) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
