export interface EmailMessage {
  to: string;
  templateId: string;
  variables: Record<string, string>;
  subject?: string;
}