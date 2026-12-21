# Multilingual Speech Translation System

A web-based multilingual speech translation application designed to enable natural communication between individuals who speak different languages.

## Project Overview

The Multilingual Speech Translation System captures spoken audio, converts it into text, identifies the source language, translates the text into a selected target language, and generates translated speech where supported.

The application provides two independent user panels for interactive, two-way multilingual conversations.

## Key Features

- Multilingual speech recognition
- Automatic source language detection
- AI-powered text translation
- Text-to-speech generation
- Independent User A and User B panels
- Live speech transcription
- Target language selection
- Original and translated audio playback
- Male and female voice options
- Animated and customizable avatars
- Conversation timeline
- Conversation history management
- Undo functionality for supported deletion and clearing actions
- Audio recording and browser-based storage
- Google and email-based authentication
- Personalized user profiles
- Microphone and speaker settings
- Demo mode
- Responsive user interface
- Error handling and retry options

## System Workflow

```mermaid
flowchart TD
    A[Microphone Input] --> B[Speech-to-Text]
    B --> C[Language Detection]
    C --> D[Text Translation]
    D --> E[Text-to-Speech]
    E --> F[Audio Playback]
    F --> G[Conversation History]
```

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| UI Components | Radix UI |
| Routing | TanStack Router |
| Backend | TanStack Start, Node.js, Nitro |
| Build Tool | Vite |
| Speech Recognition | Web Speech API |
| Translation | Google Gemini API |
| Speech Generation | Edge TTS, configurable TTS services |
| Authentication | Firebase Authentication |
| Audio Recording | MediaRecorder API |
| Audio Storage | IndexedDB |
| Local Data Storage | LocalStorage |
| Animations | Motion |
| Icons | Lucide React |
| Notifications | Sonner |
| Input Validation | Zod |
| Version Control | Git and GitHub |

## Application Modules

### 1. Authentication

- Google sign-in
- Email and password authentication
- Account registration
- Password recovery
- Email verification
- Session management

### 2. Translation Dashboard

- Two independent speaker panels
- Microphone controls
- Speech transcription
- Source language detection
- Target language selection
- Translated text display
- Audio playback

### 3. Conversation

- Chronological conversation timeline
- Original and translated text
- Speaker identification
- Language information
- Message timestamps
- Audio playback controls

### 4. Conversation History

- Saved conversations
- Conversation search and filtering
- Previous message viewing
- Audio playback
- Conversation deletion
- Undo notifications for supported deletion actions

### 5. Avatar Studio

- Avatar selection
- Avatar customization
- Independent speaker avatars
- Listening, processing and speaking animations

### 6. Settings and Profile

- User profile management
- Default language preferences
- Microphone configuration
- Audio volume and speech rate
- Automatic playback preferences

## Language Support

The application supports multilingual communication,
including English, Hindi and Telugu.

The availability of speech recognition and translated
audio depends on browser compatibility and the configured
speech service.

## Project Structure

```text
Multilingual-Speech-Translation-System/
├── public/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── routes/
│   │   └── api/
│   ├── router.tsx
│   ├── routeTree.gen.ts
│   ├── server.ts
│   ├── start.ts
│   └── styles.css
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js 22 or a compatible version
- npm
- Git
- A supported web browser
- Working microphone and speakers
- Required API credentials

### Clone the Repository

```bash
git clone https://github.com/Brunda123-sr/Multilingual-Speech-Translation-System.git
```

### Navigate to the Project

```bash
cd Multilingual-Speech-Translation-System
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file using `.env.example` as a reference.

Configure the required translation, speech recognition,
and text-to-speech credentials according to the selected
service providers.

Configure Firebase Authentication for account access.

Never commit private API keys or secret credentials
to the repository.

### Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### Create a Production Build

```bash
npm run build
```

### Preview the Production Build

```bash
npm run preview
```

## Real-World Applications

- Education
- Tourism and travel
- Healthcare communication
- International business
- Customer support
- Cross-language collaboration
- Everyday multilingual conversations

## Privacy and Security

- Server-side API credential management
- Firebase-based user authentication
- User-scoped browser storage
- Input validation
- Microphone permission management
- Environment variable configuration

Conversation records and audio recordings are stored
locally in the browser. Firebase Authentication does not
automatically synchronize conversation data across devices.

## Current Limitations

- Internet connectivity is required for external AI services.
- Speech recognition depends on browser compatibility.
- Voice availability varies by language and speech provider.
- Browser-based conversation storage is device-specific.
- Translation accuracy may vary with pronunciation,
  background noise and language complexity.

## Future Enhancements

- Expanded multilingual speech support
- Improved translation accuracy
- Cloud-based conversation storage
- Cross-device synchronization
- Offline translation capabilities
- Remote multilingual conversations
- Improved voice personalization
- Mobile application development

## Project Details

**Project Title:** Multilingual Speech Translation System

**Developer:** Brunda Kattamreddy

**Project Type:** Individual Software Development Project

**Domain:** Artificial Intelligence, Natural Language Processing and Full-Stack Web Development

**GitHub Repository:** [Multilingual Speech Translation System](https://github.com/Brunda123-sr/Multilingual-Speech-Translation-System)

## Conclusion

The Multilingual Speech Translation System combines
speech recognition, artificial intelligence, language
translation and speech synthesis to provide an interactive
multilingual communication experience.

The modular architecture supports future improvements
and integration with additional language services.