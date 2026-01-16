import { API_CONFIG, VISION_API_ENDPOINT } from '../../config/api';
import { VisionOCRResponse, VisionAnnotateResponse } from '../../types/api';

/**
 * Performs OCR on an image using Google Cloud Vision API
 * @param imageBase64 Base64-encoded image data (without data URL prefix)
 * @returns Extracted text from the image
 */
export async function extractTextFromImage(imageBase64: string): Promise<string> {
  const requestBody = {
    requests: [
      {
        image: {
          content: imageBase64,
        },
        features: [
          {
            type: 'TEXT_DETECTION',
            maxResults: 1,
          },
        ],
      },
    ],
  };

  const response = await fetch(
    `${VISION_API_ENDPOINT}?key=${API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Vision API error: ${response.status} - ${errorText}`);
  }

  const data: VisionOCRResponse = await response.json();

  if (data.responses[0]?.error) {
    throw new Error(`Vision API error: ${data.responses[0].error.message}`);
  }

  // Extract the full text annotation
  const fullText = data.responses[0]?.fullTextAnnotation?.text || '';

  // If no full text annotation, try text annotations
  if (!fullText && data.responses[0]?.textAnnotations?.length) {
    return data.responses[0].textAnnotations[0].description;
  }

  return fullText;
}

/**
 * Performs OCR on multiple images in batch
 * @param imagesBase64 Array of base64-encoded image data
 * @returns Array of extracted text, one per image
 */
export async function extractTextFromImages(imagesBase64: string[]): Promise<string[]> {
  if (imagesBase64.length === 0) return [];

  const requestBody = {
    requests: imagesBase64.map(imageBase64 => ({
      image: {
        content: imageBase64,
      },
      features: [
        {
          type: 'TEXT_DETECTION',
          maxResults: 1,
        },
      ],
    })),
  };

  const response = await fetch(
    `${VISION_API_ENDPOINT}?key=${API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Vision API error: ${response.status} - ${errorText}`);
  }

  const data: VisionOCRResponse = await response.json();

  return data.responses.map((response: VisionAnnotateResponse) => {
    if (response.error) {
      console.warn(`Vision API error for image: ${response.error.message}`);
      return '';
    }

    const fullText = response.fullTextAnnotation?.text || '';
    if (!fullText && response.textAnnotations?.length) {
      return response.textAnnotations[0].description;
    }

    return fullText;
  });
}

/**
 * Extracts text from an image URL (fetches and converts to base64)
 * @param imageUrl URL of the image
 * @returns Extracted text from the image
 */
export async function extractTextFromImageUrl(imageUrl: string): Promise<string> {
  // Fetch the image
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status}`);
  }

  // Convert to base64
  const blob = await response.blob();
  const base64 = await blobToBase64(blob);

  // Remove data URL prefix if present
  const base64Data = base64.replace(/^data:image\/\w+;base64,/, '');

  return extractTextFromImage(base64Data);
}

/**
 * Helper to convert Blob to base64 string
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to base64'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Performs document text detection (better for longer text)
 * @param imageBase64 Base64-encoded image data
 * @returns Extracted text with better formatting for documents
 */
export async function extractDocumentText(imageBase64: string): Promise<string> {
  const requestBody = {
    requests: [
      {
        image: {
          content: imageBase64,
        },
        features: [
          {
            type: 'DOCUMENT_TEXT_DETECTION',
            maxResults: 1,
          },
        ],
      },
    ],
  };

  const response = await fetch(
    `${VISION_API_ENDPOINT}?key=${API_CONFIG.GOOGLE_CLOUD_VISION_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Vision API error: ${response.status} - ${errorText}`);
  }

  const data: VisionOCRResponse = await response.json();

  if (data.responses[0]?.error) {
    throw new Error(`Vision API error: ${data.responses[0].error.message}`);
  }

  return data.responses[0]?.fullTextAnnotation?.text || '';
}
