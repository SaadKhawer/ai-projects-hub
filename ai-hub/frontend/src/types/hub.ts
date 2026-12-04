export type ProjectCategory = 'Medical' | 'Regression' | 'Generative AI' | 'Agentic AI';
export type ProjectStatus = 'ready' | 'missing_model' | 'missing_api_key' | 'partial';

export interface FieldOption {
  label: string;
  value: string | number;
}

export interface FieldSchema {
  name: string;
  label: string;
  type: 'number' | 'integer' | 'select' | 'text' | 'textarea' | 'date' | 'file';
  required: boolean;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  default?: string | number | null;
  placeholder?: string | null;
  helper?: string | null;
  options?: FieldOption[] | null;
}

export interface ProjectSummary {
  slug: string;
  title: string;
  category: ProjectCategory;
  description: string;
  status: ProjectStatus;
  status_label: string;
  status_reason?: string | null;
  repo_url: string;
  repo_path: string;
  icon: string;
  required_env_keys: string[];
  missing_env_keys: string[];
  missing_models: string[];
  setup_instructions?: string | null;
  medical_disclaimer: boolean;
}

export interface ProjectMeta extends ProjectSummary {
  fields: FieldSchema[];
  sample_data: Record<string, string | number>;
  about: {
    architecture?: string;
    input_spec?: string;
    output_spec?: string;
    artifacts?: string;
  };
}

export interface StructuredErrorPayload {
  error: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  inputSummary: string;
  resultSummary: string;
  rawResult: unknown;
}

export interface AgentProgressEvent {
  step: string;
  status: 'running' | 'completed' | 'error';
  label: string;
  detail: string;
}
