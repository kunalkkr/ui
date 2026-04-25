export interface SeoScanResponse {
  oid: string;
  url: string;
  performanceScore: number;
  seoScore: number;
  headersScore: number;
  headersGrade: string;
  sslDaysRemaining: number | null;
  sslValid: boolean;
  scanDate: string;
}

export interface SeoScanRequest {
  url: string;
}
