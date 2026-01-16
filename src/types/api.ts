export interface GmailAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

export interface VisionOCRResponse {
  responses: VisionAnnotateResponse[];
}

export interface VisionAnnotateResponse {
  fullTextAnnotation?: VisionTextAnnotation;
  textAnnotations?: VisionEntityAnnotation[];
  error?: VisionError;
}

export interface VisionTextAnnotation {
  pages: VisionPage[];
  text: string;
}

export interface VisionPage {
  property?: VisionTextProperty;
  width: number;
  height: number;
  blocks: VisionBlock[];
}

export interface VisionBlock {
  property?: VisionTextProperty;
  boundingBox?: VisionBoundingPoly;
  paragraphs: VisionParagraph[];
  blockType: string;
}

export interface VisionParagraph {
  property?: VisionTextProperty;
  boundingBox?: VisionBoundingPoly;
  words: VisionWord[];
}

export interface VisionWord {
  property?: VisionTextProperty;
  boundingBox?: VisionBoundingPoly;
  symbols: VisionSymbol[];
}

export interface VisionSymbol {
  property?: VisionTextProperty;
  boundingBox?: VisionBoundingPoly;
  text: string;
}

export interface VisionTextProperty {
  detectedLanguages?: VisionDetectedLanguage[];
  detectedBreak?: VisionDetectedBreak;
}

export interface VisionDetectedLanguage {
  languageCode: string;
  confidence?: number;
}

export interface VisionDetectedBreak {
  type: string;
}

export interface VisionBoundingPoly {
  vertices: VisionVertex[];
}

export interface VisionVertex {
  x?: number;
  y?: number;
}

export interface VisionEntityAnnotation {
  locale?: string;
  description: string;
  boundingPoly?: VisionBoundingPoly;
}

export interface VisionError {
  code: number;
  message: string;
}

export interface GoogleMapsGeocodingResponse {
  results: GoogleMapsGeocodingResult[];
  status: string;
}

export interface GoogleMapsGeocodingResult {
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  place_id: string;
}
