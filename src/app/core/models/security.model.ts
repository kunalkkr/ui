export interface SecurityFinding {
  oid: string;
  provider: string;
  severity: string;
  title: string;
  description: string;
  resourceId: string;
  status: string;
  detectedAt: string;
}

export interface SecurityScore {
  score: number;
  grade: string;
  distribution: Record<string, number>;
}

export interface SecurityScanRequest {
  accountId: string;
}

export interface SecurityScanResponse {
  status: string;
  message: string;
}
