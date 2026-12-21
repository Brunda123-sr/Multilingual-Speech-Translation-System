# Multilingual Speech Translation System
## Setup, Testing and Deployment Guide

## 1. System Requirements

- Node.js 22 or a compatible version
- npm
- Git
- Visual Studio Code
- Google Chrome or Microsoft Edge
- Working microphone and speakers
- Stable internet connection
- Required API credentials

## 2. Local Development Setup

Open the project folder in Visual Studio Code.

Install the project dependencies:

```bash
npm install
```

For Windows PowerShell, use:

```powershell
npm.cmd install
```

## 3. Environment Configuration

Create a `.env` file in the project root directory.

Use `.env.example` as a reference for configuring
the required environment variables.

Configure the following services as applicable:

- Translation API
- Speech-to-Text API
- Text-to-Speech API
- Firebase Authentication

The application supports configurable translation
and speech generation providers.

Keep private API credentials on the server.
Never commit the `.env` file to GitHub.

## 4. Start the Application

Run the development server:

```powershell
npm.cmd run dev -- --host 127.0.0.1
```

Open the local URL displayed in the terminal.

Allow microphone permissions when requested.

## 5. Functional Testing

### Authentication

- Verify Google sign-in.
- Verify email and password registration.
- Verify email verification.
- Verify email and password login.
- Verify password recovery.
- Verify logout and session management.

### Translation Dashboard

- Test User A and User B independently.
- Verify microphone start and stop controls.
- Verify speech transcription.
- Verify source language detection.
- Verify target language selection.
- Verify translated text.
- Verify translated audio generation.
- Verify language switching.
- Verify translation clearing.

### Audio Playback

- Test original audio playback.
- Test translated audio playback.
- Verify play, pause, stop and replay controls.
- Verify male and female voice selection.
- Verify volume and speech rate settings.
- Verify automatic audio playback.
- Verify audio deletion and restoration.
- Verify saved audio playback after page reload.

### Conversation Management

- Verify conversation message ordering.
- Verify original and translated text.
- Verify timestamps and language information.
- Verify conversation saving.
- Verify conversation history.
- Verify search and filtering.
- Verify conversation deletion.
- Verify history clearing.
- Verify undo functionality where available.

### Avatar Studio

- Verify avatar selection.
- Verify avatar customization.
- Verify independent speaker avatars.
- Verify listening and processing animations.
- Verify speaking animations.
- Verify saved avatar preferences.

### Profile and Settings

- Verify profile updates.
- Verify default language preferences.
- Verify microphone configuration.
- Verify audio playback preferences.
- Verify user-specific data storage.

### Responsive Design

Test the application on:

- Desktop
- Laptop
- Tablet
- Mobile

Verify navigation, text readability, panel alignment
and accessibility of microphone and audio controls.

## 6. Language Testing

Test supported languages individually using
real microphone input.

Verify:

- Speech recognition accuracy
- Source language detection
- Translation accuracy
- Translated speech availability
- Pronunciation quality
- Male and female voice availability
- Conversation history playback

Language selection does not guarantee complete
speech recognition or synthesis support.

Actual coverage depends on browser compatibility
and the configured service providers.

Demo results must not be treated as evidence
of successful live translation.

## 7. Build Verification

Check TypeScript compilation:

```powershell
npm.cmd exec -- tsc --noEmit
```

Generate a production build:

```powershell
npm.cmd run build
```

Preview the production build:

```powershell
npm.cmd run preview
```

Resolve blocking errors before deployment.

## 8. Deployment on Vercel

1. Push the verified project source to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Set the build command to `npm run build`.
5. Use the configured Nitro deployment preset.
6. Avoid forcing a static-only output directory.
7. Deploy the application.
8. Configure Firebase authorized domains.
9. Test authentication and server API routes.
10. Verify microphone access and translated audio.

## 9. Security Guidelines

- Never expose private API credentials.
- Keep environment files containing secrets out of Git.
- Validate incoming API requests.
- Scope locally stored data to the signed-in user.
- Request microphone permission before recording.
- Implement server-side authentication and rate
  limiting before unrestricted public deployment.
- Monitor external API usage and service limits.
- Review dependency security advisories.

## 10. Current Limitations

- Browser speech recognition support varies by language.
- External translation services require internet access.
- Speech generation depends on provider availability.
- Browser-generated speech cannot always be saved
  as a reusable audio recording.
- Conversation history and audio recordings are
  stored locally in the browser.
- Cross-device conversation synchronization requires
  additional cloud storage integration.
- Complete multilingual coverage requires individual
  language testing.
- External API services may have usage limits or costs.

## 11. Maintenance

- Maintain updated project documentation.
- Review dependency versions regularly.
- Test authentication after configuration changes.
- Verify translation and audio services after updates.
- Maintain secure backups of project source files.
- Perform build verification before every deployment.

## Project Information

Project: Multilingual Speech Translation System

Institution: SR University, Warangal

Department: Computer Science and Engineering

Project Type: B.Tech Final-Year Capstone Project