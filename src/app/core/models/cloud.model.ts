export interface CloudAccount {
  oid: string;
  providerCode: number;
  providerName: string;
  accountName: string | null;
  region: string | null;
  statusCode: number;
  statusName: string;
  lastSyncTime: string | null;
  createdAt: string;
}

export interface BackfillRequest {
  months: number;
}

export interface BackfillStatus {
  jobId: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  totalMonths: number;
  completedMonths: number;
  failedMonths: number;
  progressPercent: number;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

export interface CloudConnectRequest {
  provider: string;
  accountName?: string;
  region?: string;
  roleArn?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  clientId?: string;
  clientSecret?: string;
  tenantIdAzure?: string;
  subscriptionId?: string;
  serviceAccountJson?: string;
}
