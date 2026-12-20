export type Priority = 'NORMAL' | 'URGENT' | 'VERY_URGENT';
export type Security = 'PUBLIC' | 'LIMITED' | 'CONFIDENTIAL';
export type DispositionStatus = 'PENDING' | 'READ' | 'DONE';

export type Classification = { id: string; code: string; name: string; isActive?: boolean };
export type Recipient = { id: string; name: string; roles: string[] };
export type LetterFile = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
};

export type IncomingLetter = {
  id: string;
  agendaNumber: string;
  receivedOn: string;
  letterNumber: string;
  letterDate: string | null;
  sender: string;
  subject: string;
  summary: string | null;
  classification: Classification | null;
  priority: Priority;
  security: Security;
  status: 'OPEN' | 'DONE';
  fileCount: number;
  dispositionCount: number;
  createdAt: string;
};

export type Disposition = {
  id: string;
  parentId: string | null;
  from: { id: string; name: string };
  to: { id: string; name: string };
  instruction: string;
  dueOn: string | null;
  status: DispositionStatus;
  response: string | null;
  readAt: string | null;
  doneAt: string | null;
  createdAt: string;
};

export type IncomingDetail = IncomingLetter & { files: LetterFile[]; dispositions: Disposition[] };

export type MyDisposition = {
  id: string;
  letterId: string;
  from: string;
  instruction: string;
  dueOn: string | null;
  status: DispositionStatus;
  createdAt: string;
  letter: { sender: string; subject: string; priority: Priority; security: Security };
};

export type DispositionDetail = {
  disposition: { id: string; status: DispositionStatus; response: string | null };
  letter: IncomingDetail;
  recipients: Recipient[];
};

export type LettersConfig = { outgoingFormat: string; schoolCode: string; numberDigits: number };

export type OutgoingLetter = {
  id: string;
  number: string;
  letterDate: string;
  recipient: string;
  subject: string;
  attachmentNote: string | null;
  body: string | null;
  security: Security;
  status: 'ISSUED' | 'CANCELLED';
  cancelReason: string | null;
  classification: Classification | null;
  template: { id: string; name: string } | null;
  fileCount: number;
  createdAt: string;
};

export type OutgoingDetail = OutgoingLetter & { files: LetterFile[] };

export type TemplateSummary = {
  id: string;
  name: string;
  subject: string;
  audience: 'NONE' | 'STUDENT' | 'TEACHER';
  classificationId: string | null;
};

export type TemplateAudience = 'NONE' | 'STUDENT' | 'TEACHER';

export type LetterTemplate = {
  id: string;
  name: string;
  subject: string;
  body: string;
  audience: TemplateAudience;
  classificationId: string | null;
  isActive: boolean;
};

export type ComposePerson = { id: string; name: string; code: string | null };

export type RenderedLetter = {
  templateId: string;
  classificationId: string | null;
  letterDate: string;
  subject: string;
  body: string;
};
