
export interface VerificationResult {
  isValid: boolean;
  score: number;
  documentType: string;
  extractedInfo: {
    permitNumber: string;
    expiryDate: string;
    ownerName: string;
  };
  comparisonWithReference: string;
  legalComplianceDetails: string;
  discrepancies: string[];
  reasoning: string;
}

export interface UserReferenceData {
  image: string | null;
  mandatoryText: string;
  guideNotes: string;
}
