export interface Report {
  oid: string | null;
  reportType: string;
  score: number;
  downloadUrl: string;
  generatedAt: string;
}

export interface GenerateReportRequest {
  reportType: string;
}

export interface ReportDownloadResponse {
  downloadUrl: string;
}
