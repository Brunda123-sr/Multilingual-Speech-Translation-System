import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { LANGUAGE_CODES, getLanguage } from './languages';

const NO_SPEECH_MESSAGE =
  'No speech was detected. Please speak clearly and try again.';

const NO_SPEECH_TOKEN = 'NO_SPEECH_DETECTED';

export const transcribeRecording = createServerFn({
  method: 'POST',
})
  .inputValidator((input: unknown) =>
    z.object({
      audio: z.string().min(1).max(3_000_000),

      mime: z.enum([
        'audio/webm',
        'audio/ogg',
        'audio/mp4',
        'audio/wav',
      ]),

      language: z.enum(LANGUAGE_CODES),
    }).parse(input)
  )

  .handler(async ({ data }) => {

    /* ==========================================
       VALIDATE AUDIO RECORDING
    ========================================== */

    const audio = data.audio.trim();

    if (!audio || audio.length < 128) {
      throw new Error(NO_SPEECH_MESSAGE);
    }

    /* ==========================================
       SPEECH RECOGNITION CONFIGURATION
    ========================================== */

    const key =
      process.env['STT_API_KEY'] ||
      process.env['TRANSLATION_API_KEY'];

    if (!key) {
      throw new Error(
        'Server speech recognition is not configured. Set STT_API_KEY.'
      );
    }

    const model =
      process.env['STT_MODEL'] ||
      'gemini-3.1-flash-lite';

    const apiUrl =
      process.env['STT_API_URL'] ||
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const languageName =
      getLanguage(data.language).name;

    /* ==========================================
       SEND AUDIO TO GEMINI
    ========================================== */

    let response: Response;

    try {
      response = await fetch(apiUrl, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },

        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `
Transcribe the spoken audio verbatim in ${languageName}.

Follow these instructions strictly:

1. Use the original language and its original script.
2. Do not translate the spoken words.
3. Do not summarize the audio.
4. Do not add explanations or descriptions.
5. Do not invent words or sentences.
6. Ignore background noise, breathing and non-speech sounds.
7. If the recording contains silence or no intelligible speech,
   return exactly ${NO_SPEECH_TOKEN}.
8. If speech is present, return only the transcribed text.
                  `.trim(),
                },

                {
                  inlineData: {
                    mimeType: data.mime,
                    data: audio,
                  },
                },
              ],
            },
          ],

          generationConfig: {
            temperature: 0,
          },
        }),

        signal: AbortSignal.timeout(45000),
      });

    } catch (error) {

      console.error(
        'Speech recognition request failed:',
        error
      );

      if (
        error instanceof Error &&
        (
          error.name === 'TimeoutError' ||
          error.name === 'AbortError'
        )
      ) {
        throw new Error(
          'Speech recognition timed out. Please try again.'
        );
      }

      throw new Error(
        'Unable to connect to the speech recognition service. Please try again.'
      );
    }

    /* ==========================================
       HANDLE PROVIDER ERRORS
    ========================================== */

    if (!response.ok) {

      const errorBody = await response.text();

      console.error(
        'Gemini STT error:',
        response.status,
        errorBody
      );

      const normalizedError =
        errorBody.toLowerCase();

      /* Silent or empty audio */

      const noSpeechDetected =
        /no speech|no spoken audio|no intelligible speech|silent audio|empty audio|audio is empty|audio contains no speech/i
          .test(normalizedError);

      if (
        response.status === 400 &&
        noSpeechDetected
      ) {
        throw new Error(NO_SPEECH_MESSAGE);
      }

      /* Authentication errors */

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        throw new Error(
          'Speech recognition authentication failed. Please check the API configuration.'
        );
      }

      /* Rate limit */

      if (response.status === 429) {
        throw new Error(
          'Speech recognition limit reached. Please wait a moment and try again.'
        );
      }

      /* Invalid recording or request */

      if (response.status === 400) {
        throw new Error(
          'Unable to process the audio recording. Please speak clearly and try again.'
        );
      }

      /* Server errors */

      if (response.status >= 500) {
        throw new Error(
          'Speech recognition service is temporarily unavailable. Please try again.'
        );
      }

      throw new Error(
        `Speech recognition provider failed (${response.status}).`
      );
    }

    /* ==========================================
       EXTRACT TRANSCRIBED TEXT
    ========================================== */

    const result = await response.json();

    const transcript =
      result.candidates?.[0]?.content?.parts
        ?.filter(
          (part: {
            text?: string;
            thought?: boolean;
          }) =>
            !part.thought &&
            typeof part.text === 'string'
        )
        .map(
          (part: { text: string }) =>
            part.text
        )
        .join('')
        .trim();

    /* ==========================================
       HANDLE SILENT RECORDINGS
    ========================================== */

    if (!transcript) {
      throw new Error(NO_SPEECH_MESSAGE);
    }

    const normalizedTranscript = transcript
      .replace(/^[\s"'`*[\]()]+/, '')
      .replace(/[\s"'`*[\]().!]+$/, '')
      .trim()
      .toLowerCase();

    const silenceResponses = [
      'no_speech_detected',
      'no speech detected',
      'no speech was detected',
      'no speech',
      'silence',
      'silent audio',
      'no audio',
      'no intelligible speech',
      'inaudible',
      'background noise',
    ];

    if (
      silenceResponses.includes(
        normalizedTranscript
      )
    ) {
      throw new Error(NO_SPEECH_MESSAGE);
    }

    /* ==========================================
       RETURN VALID TRANSCRIPTION
    ========================================== */

    return z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .parse(transcript);
  });