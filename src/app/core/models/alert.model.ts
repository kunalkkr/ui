export interface AlertRule {
  oid: string;
  ruleType: string;
  conditionJson: Record<string, unknown>;
  enabled: boolean;
  createdAt: string;
}

export interface CreateAlertRuleRequest {
  ruleType: string;
  conditionJson: Record<string, unknown>;
}

export interface AlertLog {
  oid: string;
  ruleType: string;
  message: string;
  severity: string;
  createdAt: string;
}

export interface SmtpTestRequest {
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  fromEmail: string;
  testRecipient: string;
}
