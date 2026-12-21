# Updated Speak Easy Translator — first repair pass

This preserves the existing interface. The browser voice is preferred; when no matching voice exists the server generates audio, and generated blobs can be stored in IndexedDB. The independent translation and TTS endpoints are configurable; the defaults use OpenAI-compatible APIs and require valid paid or credited credentials. They do not guarantee coverage of all 26 registered languages, especially low-resource Indian languages. Browser speech recognition remains unchanged. Demo translations are not evidence of live translation.

## Windows local test
1. Extract to a separate folder. Keep the original Git clone intact.
2. Open the extracted project in VS Code. Run `npm.cmd install`.
3. Copy `.env.example` to `.env.local`, enter your own server-side keys. For a reliable local test, also set the keys in the PowerShell session before starting Vite: `$env:TRANSLATION_API_KEY = "your-key"` and `$env:TTS_API_KEY = "your-key"`. Never share keys or commit them.
4. Run `npm.cmd run dev`, open the printed localhost URL. Sign in and test live English to Telugu, Hindi, Tamil and other languages. Press Play if autoplay is blocked. Test history playback. Verify input languages individually; unsupported browser recognition is still a limitation.
5. Run `npm.cmd exec -- tsc --noEmit` and `npm.cmd run build`. Report errors before deploying.

## Vercel
The Nitro preset is set to vercel. Import the existing GitHub repository after copying the updated source files into the clone, committing and pushing. Set the server-only environment variables in Vercel, use the project build command `npm run build`, and do not force a static-only output directory. Test the live server routes. Public endpoints should have authentication and rate limiting before broad public access; the existing local profile system is not server authentication. API usage can incur charges.

## Remaining limitations
No live provider credentials or microphone/browser available in the repair environment. Full build was not verified because offline npm installation failed. The existing Lovable fallback audio endpoint is retained but its upstream format and availability are unverified. Browser-generated speech cannot be saved as an audio blob by the Web Speech API. Full 26-language speech recognition and synthesis need a provider with verified coverage, potentially multiple providers. Dependency audit remains pending.

## Second repair: recorded speech fallback
All 26 selectors now have a microphone path. For languages without a configured browser recognizer, record and press Stop; for browser recognition failures, the recorded audio is submitted to the server. Recordings are capped at 30 seconds and 2 MB. Set STT_API_KEY (and optionally STT_API_URL and STT_MODEL) in the terminal and Vercel. The default is an OpenAI-compatible transcription service; credentials and coverage are not included. The language hint is passed as a prompt, not a guarantee of correct recognition. No claim is made that all 26 languages are supported by this provider. Browser voices still cannot be saved directly; server-generated audio can be saved. Verify each language with a native speaker, both directions, and check saved audio after reload. Do not expose paid API endpoints publicly without server authentication and rate limits.
