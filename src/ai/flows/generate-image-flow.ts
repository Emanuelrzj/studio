'use server';
/**
 * @fileOverview An AI flow to generate images for event thumbnails.
 *
 * - generateImage - A function that generates an image based on a text prompt.
 */

import { ai } from '@/ai/genkit';
import { 
  GenerateImageInputSchema,
  type GenerateImageInput,
  GenerateImageOutputSchema,
  type GenerateImageOutput
} from '@/lib/types';


export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: GenerateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: `Generate a thumbnail for a sports event, style: photorealistic. Event details: ${input.prompt}`,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media.url) {
      throw new Error('Image generation failed.');
    }

    return { imageUrl: media.url };
  }
);
