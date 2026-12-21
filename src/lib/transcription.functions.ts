import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { LANGUAGE_CODES, getLanguage } from './languages';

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

    const languageName = getLanguage(data.language).name;

    const response = await fetch(apiUrl, {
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
                text: `Transcribe the spoken audio verbatim in ${languageName}.
Use the original language and its original script.
Do not translate.
Do not summarize.
Return only the transcribed text.`,
              },
              {
                inlineData: {
                  mimeType: data.mime,
                  data: data.audio,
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

    if (!response.ok) {
      console.error(
        'Gemini STT error:',
        response.status,
        await response.text()
      );

      throw new Error(
        `Speech recognition provider failed (${response.status}).`
      );
    }

    const result = await response.json();

    const transcript = result.candidates?.[0]?.content?.parts
      ?.filter(
        (part: { text?: string; thought?: boolean }) =>
          !part.thought && typeof part.text === 'string'
      )
      .map((part: { text: string }) => part.text)
      .join('')
      .trim();

    if (!transcript) {
      throw new Error(
        'No speech was detected. Please speak clearly and try again.'
      );
    }

    return z.string().trim().min(1).max(2000).parse(transcript);
  });