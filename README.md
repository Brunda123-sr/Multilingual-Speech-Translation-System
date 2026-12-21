# Speak Easy Translator

Create a complete, modern, responsive web application called “Multilingual Speech Translation System”.

PROJECT TITLE:

Multilingual Speech Translation System

PROJECT PURPOSE:

Multilingual Speech Translation System is a real-time multilingual speech translation platform that allows two people who speak different languages to communicate naturally.

The system captures a user's speech through the microphone, converts speech into text, detects the spoken language, translates the text into the other user's selected target language, converts the translated text into speech, and plays the translated speech.

The platform should support two-way conversations between two users.

The website should feel like a real-world communication product while also being suitable for a final-year academic capstone project.

==================================================

1. SUPPORTED LANGUAGES

==================================================

The initial version must support exactly three conversation languages:

1. Telugu

2. Hindi

3. English

The website interface itself should remain in English.

IMPORTANT LANGUAGE BEHAVIOR:

The source language should normally be detected automatically from the user's speech.

The user should select the target language they want to hear.

Example:

User A selects:

Target Language → Hindi

User A speaks Telugu:

“ఏం చేస్తున్నావు?”

System workflow:

Spoken Audio

↓

Speech-to-Text

↓

Detected Language → Telugu

↓

Translation → Hindi

↓

Translated Text → “क्या कर रही हो?”

↓

Text-to-Speech

↓

Hindi Audio Playback

The second user can independently configure their target language.

Example:

User A:

Speaks Telugu → Receives Hindi

User B:

Speaks Hindi → Receives Telugu

Each user must have independent microphone controls, target-language settings, transcription areas, translation results, and audio playback controls.

The language architecture should be modular so additional languages such as Tamil, Kannada, Malayalam, Marathi, Bengali, and other languages can be added in the future without redesigning the core translation workflow.

For the current version, however, display and allow selection of only:

- Telugu

- Hindi

- English

==================================================

2. DESIGN AND VISUAL STYLE

==================================================

Create a premium, modern, clean interface suitable for a final-year academic capstone project.

Design style:

- Modern AI/startup-style interface

- Professional but visually attractive

- Clean layouts

- Smooth animations

- Rounded cards

- Soft shadows

- Subtle glassmorphism where appropriate

- Responsive design

- Desktop, tablet, and mobile support

- Use Poppins throughout the website

Typography:

Main Project Title:

- Poppins Bold

Main headings:

- Poppins Bold

Subheadings:

- Poppins Medium

Body content:

- Poppins Regular

Color palette:

- Deep purple

- Lavender

- Soft blue

- White

- Very light gray

- Dark navy for important text

Avoid excessive gradients and excessive animations.

Use consistent spacing, typography, buttons, cards, icons, and visual hierarchy.

The website should look polished and production-quality rather than like a simple static college project webpage.

==================================================

3. LANDING / LOGIN PAGE

==================================================

When the website opens, display a clean landing/login interface.

Use a left sidebar or left-side authentication panel containing:

- Project logo/name

- “Continue with mail”

- Short description:

“Break language barriers. Speak naturally. Understand instantly.”

Main area:

- Multilingual Speech Translation System

- Short explanation of the application

- Email input field

- Continue button

Example:

Email:

[ Enter your email ]

[ Continue ]

After entering an email, show a personalized greeting.

Example:

“Welcome back, Raghu 👋”

or

“Continue as Raghu”

Extract a simple display name from the email if appropriate.

Provide a smooth transition to the next screen.

If real authentication is not configured, implement a frontend/demo authentication flow without pretending that real email authentication is active.

Keep the architecture ready for real authentication such as Supabase Auth later.

==================================================

4. AVATAR SELECTION / PERSONALIZATION

==================================================

After login, show a personalization screen.

Display:

“Choose your avatar”

Options:

- Girl Avatar

- Boy Avatar

Show attractive anime-style avatars for both options.

When the user selects an avatar:

- Save the selection

- Display that avatar throughout the application

- Animate the avatar according to the current system state

Avatar states:

1. Idle

2. Listening

3. Processing

4. Translating

5. Speaking

Avatar behavior:

IDLE:

Normal subtle breathing/idle animation.

LISTENING:

Avatar reacts while the microphone is active.

PROCESSING:

Avatar displays a subtle thinking/processing animation.

TRANSLATING:

Avatar displays a translation/progress animation.

SPEAKING:

Avatar displays a speaking animation, such as mouth movement or visual speaking indicators.

The avatar state should automatically change according to the translation pipeline.

==================================================

5. MAIN TRANSLATOR DASHBOARD

==================================================

After personalization, open the main translation dashboard.

Header:

- Project name

- Current user name

- User avatar

- Profile icon

- Settings icon

- Conversation history icon

Main dashboard should contain TWO USER PANELS.

USER A PANEL:

- User A

- Avatar

- Target language selector

- Microphone button

- Speaker button

- Live transcription

- Detected language

- Translation result

- Recording indicator

- Audio playback controls

USER B PANEL:

- User B

- Avatar

- Target language selector

- Microphone button

- Speaker button

- Live transcription

- Detected language

- Translation result

- Recording indicator

- Audio playback controls

Example:

USER A

Target Language:

[ Hindi ▼ ]

[ 🎤 Speak ]

Live transcription:

“ఏం చేస్తున్నావు?”

Detected Language:

Telugu

Translation:

“क्या कर रही हो?”

[ 🔊 Play Translation ]

USER B

Target Language:

[ Telugu ▼ ]

[ 🎤 Speak ]

This allows both users to communicate in opposite directions.

IMPORTANT:

User A and User B must have independent controls.

Activating User A's microphone must not accidentally activate User B's microphone.

==================================================

6. LANGUAGE SELECTION

==================================================

Provide language dropdown selectors containing only:

- Telugu

- Hindi

- English

Allow each user to change their target language at any time.

Include a clearly visible:

[ ⇄ Swap Languages ]

Example:

User A:

Target → Hindi

User B:

Target → Telugu

After swapping:

User A:

Target → Telugu

User B:

Target → Hindi

The UI should update immediately.

The selected target languages should persist during the conversation.

==================================================

7. MICROPHONE AND SPEECH INPUT

==================================================

Use the browser microphone APIs where supported.

When the microphone button is clicked:

1. Request microphone permission.

2. Start recording/listening.

3. Show an animated microphone state.

4. Change avatar to “Listening”.

5. Display “Listening…” indicator.

6. Capture speech.

7. Display live/interim transcription when supported.

8. Convert speech to text.

9. Detect the spoken language.

10. Translate the text to the selected target language.

11. Convert translated text to speech.

12. Play translated speech.

13. Change avatar to “Speaking”.

14. Return avatar to “Idle”.

Show the user the processing pipeline.

Example:

🎤 Listening...

“ఏం చేస్తున్నావు?”

Detected Language:

Telugu

Converting Speech to Text...

Translating...

Hindi:

“क्या कर रही हो?”

Generating Speech...

🔊 Playing translated speech...

The interface should clearly communicate what the system is doing at every stage.

==================================================

8. REAL-TIME TRANSLATION WORKFLOW

==================================================

The application should be designed as a real-time conversational system.

The complete workflow is:

Microphone Input

↓

Speech-to-Text

↓

Language Detection

↓

Translation

↓

Text-to-Speech

↓

Audio Playback

The system should:

- Capture microphone input

- Display live/interim transcription when supported

- Detect the spoken language

- Translate into the selected target language

- Generate translated speech

- Play translated audio

- Update the conversation timeline without page refresh

- Show clear Listening, Processing, Translating, and Speaking states

- Keep User A and User B interactions independent

Use a WebSocket-ready architecture for real-time communication.

The system should be modular so speech recognition, translation, and text-to-speech providers can be replaced later.

==================================================

9. REAL-TIME CONVERSATION

==================================================

Create a conversation timeline showing messages from both users.

Each conversation item should contain:

- User name

- Avatar

- Original spoken text

- Detected source language

- Translated text

- Target language

- Timestamp

- Play audio button

Example:

User A

Telugu

“ఏం చేస్తున్నావు?”

Detected:

Telugu

↓

Hindi Translation

“क्या कर रही हो?”

10:42 AM

[ ▶ Play ]

Then:

User B

Hindi

“मैं पढ़ाई कर रही हूँ।”

Detected:

Hindi

↓

Telugu Translation

“నేను చదువుకుంటున్నాను.”

10:43 AM

[ ▶ Play ]

The conversation should appear in chronological order.

New messages should appear without requiring the page to refresh.

==================================================

10. TRANSLATION PROCESSING UI

==================================================

Do not immediately jump from speech input to final translation.

Show clear system states:

Listening...

↓

Converting Speech to Text...

↓

Detecting Language...

↓

Translating...

↓

Generating Speech...

↓

Playing Translation...

Use subtle animations, progress indicators, or status badges.

The processing state should be clearly understandable to the user.

==================================================

11. AUDIO CONTROLS

==================================================

Provide audio controls for translated speech.

Each translated message should support:

- Play

- Pause

- Stop

- Replay

Display an audio progress bar where appropriate.

Include:

- Microphone status

- Speaker status

- Volume control

- Microphone test

- Speaker test

When translated audio is playing, show the avatar in the Speaking state.

==================================================

12. CONVERSATION HISTORY

==================================================

Create a separate “Conversation History” page.

Display previous conversations as cards.

Each card should show:

- Conversation title

- Date

- Languages used

- Number of messages

- Duration

- View conversation button

- Audio playback option

Example:

Conversation with User B

Telugu ↔ Hindi

12 September 2026

24 messages

08:42 minutes

[ View Conversation ]

Allow users to open a previous conversation and view the complete message timeline.

==================================================

13. DATA AND CONVERSATION STORAGE

==================================================

Store conversation data in a structured format.

Each conversation message should contain:

- User

- Original spoken text

- Detected source language

- Target language

- Translated text

- Timestamp

- Original audio reference, when available

- Translated audio reference, when available

For the prototype, local/browser storage may be used.

Keep the architecture ready for persistent cloud storage and database integration such as Supabase.

Do not claim that audio is permanently stored in the cloud unless a real storage backend has been configured.

The application should be structured so conversation history can later be stored in a real database.

==================================================

14. SIDEBAR

==================================================

Create a collapsible left sidebar.

Sidebar options:

- 🏠 Home

- 🎙 Translator

- 💬 Conversation

- 🕘 History

- ⚙ Settings

- 👤 Profile

- 🚪 Logout

At the top display:

Multilingual Speech Translation System

The sidebar should work correctly on desktop.

On mobile, convert it into a responsive drawer/menu.

Highlight the currently selected page.

==================================================

15. SETTINGS PAGE

==================================================

Create a Settings page containing:

- Avatar selection

- Default target language

- Microphone settings

- Speaker settings

- Audio playback settings

- Volume

- Clear conversation history

- Logout

Language options:

- Telugu

- Hindi

- English

Provide confirmation before permanently clearing conversation history.

==================================================

16. PROFILE PAGE

==================================================

Create a simple Profile page containing:

- User name

- Email

- Selected avatar

- Default language

- Account information

- Logout button

Allow the user to update their display name and avatar.

==================================================

17. HOW IT WORKS

==================================================

Create a “How It Works” section/page explaining the translation workflow.

Display six steps:

1. Speak

User speaks naturally through the microphone.

2. Speech-to-Text

The system converts spoken audio into text.

3. Language Detection

The system identifies whether the user is speaking Telugu, Hindi, or English.

4. Translation

The text is translated into the selected target language.

5. Text-to-Speech

The translated text is converted into natural speech.

6. Listen

The translated speech is played for the other user.

Use clean icons and a visual flow diagram.

==================================================

18. REAL-WORLD USE CASES

==================================================

Create a section showing where the system can be useful.

Use cases:

- Healthcare

- Tourism

- Education

- Business

- Customer Service

- Emergency Communication

- International Communication

Each use case should have a short explanation and appropriate icon.

==================================================

19. DEMO MODE

==================================================

Include a clearly visible:

[ Try Demo ]

button.

Demo Mode must work without requiring external API credentials.

Create a sample conversation demonstrating the complete workflow.

Example:

User A speaks Telugu:

“ఏం చేస్తున్నావు?”

Detected:

Telugu

Translation:

“क्या कर रही हो?”

Output:

Hindi speech playback placeholder/demo.

Then:

User B speaks Hindi:

“मैं पढ़ाई कर रही हूँ।”

Detected:

Hindi

Translation:

“నేను చదువుకుంటున్నాను.”

Output:

Telugu speech playback placeholder/demo.

Demo Mode should visually demonstrate:

Speech Input

↓

Transcription

↓

Language Detection

↓

Translation

↓

Text-to-Speech

↓

Audio Playback

The demo should also demonstrate avatar state changes.

==================================================

20. BACKEND / API ARCHITECTURE

==================================================

Structure the application so the frontend can communicate with backend APIs.

Recommended architecture:

Frontend

↓

React + TypeScript

↓

Microphone Input

↓

Backend APIs

↓

Speech-to-Text

↓

Language Detection

↓

Translation

↓

Text-to-Speech

↓

Translated Audio

↓

Frontend Audio Playback

The speech translation functionality will be integrated through backend APIs for:

- Speech-to-Text (STT)

- Language Detection

- Translation

- Text-to-Speech (TTS)

Use a modular API/service structure so the following providers can be connected or replaced later:

Speech-to-Text API

Language Detection API

Translation API

Text-to-Speech API

If actual API credentials are unavailable during website generation, create realistic mock/demo services and clearly separate them from the production API layer.

Do NOT expose API keys or secret credentials in frontend code.

Use secure server-side environment variables for API keys.

The frontend should never contain private API credentials.

==================================================

21. TECHNOLOGY REQUIREMENTS

==================================================

Build the application using the following technology stack:

Frontend:

- React

- TypeScript

UI / Styling:

- Tailwind CSS

- Poppins font

- Responsive design

The frontend will be developed using React and TypeScript, with Tailwind CSS for the user interface.

Icons:

- Lucide React or another modern icon library

Animations:

- Framer Motion

Audio:

- Browser MediaRecorder / Web Audio APIs where appropriate

Backend:

- Node.js + Express or an equivalent backend/API layer

Real-time communication:

- WebSocket-ready architecture where appropriate

Database/Auth:

- Keep the project ready for Supabase authentication, database, and storage integration.

Structure the project cleanly using reusable components.

Suggested components:

Navbar

Sidebar

Login

AvatarSelection

LanguageSelector

UserPanel

MicrophoneButton

ConversationMessage

TranslationStatus

AvatarAnimation

ConversationHistory

AudioPlayer

Settings

Profile

DemoMode

HowItWorks

UseCases

==================================================

22. AUTHENTICATION

==================================================

For the initial prototype:

- Implement a functional demo login flow using email.

- Validate the email input.

- Display a personalized greeting.

- Maintain the user session during the application session.

- Provide logout functionality.

Keep the architecture ready for real authentication using Supabase Auth.

Do not pretend that email verification or real account authentication is active if it has not been configured.

==================================================

23. ERROR HANDLING

==================================================

Handle realistic situations.

If microphone permission is denied:

“Microphone access is required for voice translation.”

If speech cannot be detected:

“I couldn't hear anything. Please try again.”

If speech recognition fails:

“Speech recognition failed. Please try again.”

If translation fails:

“Translation failed. Please try again.”

If text-to-speech fails:

“Unable to generate audio. Please try again.”

If speech recognition is unavailable:

“Speech recognition is not supported in this browser.”

If an API is unavailable:

“Translation service is temporarily unavailable.”

Show friendly retry buttons.

Do not leave the user on a blank or broken screen.

==================================================

24. RESPONSIVENESS

==================================================

The website must work properly on:

- Desktop

- Laptop

- Tablet

- Mobile

On mobile:

- Convert two user panels into stacked cards.

- Make sidebar collapsible.

- Keep microphone button easily accessible.

- Keep translated text readable.

- Keep avatar visible without occupying excessive space.

- Make conversation messages easy to read.

- Make audio controls touch-friendly.

==================================================

25. ACCESSIBILITY

==================================================

Include:

- Clear button labels

- Keyboard navigation

- Good color contrast

- Accessible microphone controls

- Tooltips for icons

- Proper form labels

- Screen-reader-friendly controls where possible

- Visible focus states

==================================================

26. SECURITY

==================================================

Follow secure development practices.

- Never expose API keys in frontend code.

- Store secrets only in backend environment variables.

- Do not expose private credentials through browser storage.

- Validate user input.

- Protect backend API endpoints appropriately.

- Do not claim production-level security unless authentication and backend security are actually configured.

==================================================

27. FINAL USER EXPERIENCE

==================================================

The final user journey should feel like:

Open the application

↓

Continue with Email

↓

Personalized Greeting

↓

Choose Avatar

↓

Enter Translation Dashboard

↓

Select Target Language

↓

Press Microphone

↓

Speak Naturally

↓

Speech-to-Text

↓

Detect Language

↓

Translate

↓

Text-to-Speech

↓

Hear Translated Speech

↓

Conversation Appears in History

↓

Second User Responds

↓

Two-Way Conversation Continues

==================================================

28. IMPORTANT DEVELOPMENT INSTRUCTIONS

==================================================

Do not create only a static landing page.

Build the complete application experience with:

- Login

- Personalized greeting

- Avatar selection

- Main translation dashboard

- Two independent user panels

- Telugu/Hindi/English language selection

- Automatic source-language detection architecture

- Target-language selection

- Microphone interaction

- Live transcription UI

- Translation UI

- Text-to-Speech UI

- Audio playback

- Conversation timeline

- Conversation history

- Profile

- Settings

- Demo Mode

- How It Works

- Real-world use cases

- Error handling

- Responsive design

- Accessibility

- Secure API architecture

Use realistic sample data wherever external APIs are not yet connected.

Keep the application modular and easy to connect to real Speech-to-Text, Translation, Language Detection, and Text-to-Speech APIs later.

Make all navigation buttons and major interactions functional.

Do not create fake functionality that appears to be connected to a real API. Clearly separate demo/mock functionality from real API integration.

The final result should look and feel like a polished real-world multilingual communication platform called “Multilingual Speech Translation System”, suitable for demonstration as a final-year academic capstone project.

IMPORTANT BRANDING RULE:

Do not use the word “VoiceBridge” anywhere in the website, page title, browser title, header, sidebar, logo, footer, metadata, buttons, or user-facing text.

The only official project/application name is:

“Multilingual Speech Translation System”


The final result should look and feel like a polished real-world multilingual communication platform called ‘Multilingual Speech Translation System’, suitable for demonstration as a final-year academic capstone project.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f0eae7db-b86a-47a7-94c1-947c850485b1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
