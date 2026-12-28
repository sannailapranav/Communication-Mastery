export interface AdminUser {
  id: string;
  name: string;
  email: string;
  currentLevel: number;
  avgScore: number;
  completedLevelsCount: number;
  role?: string;
  status: 'active' | 'idle' | 'new';
  lastActive: string;
  createdAt?: string;
  xp?: number;
  avatarUrl?: string | null;
  isCurrentSession?: boolean;
}

export interface AIEvalConfig {
  structureWeight: number;
  directnessWeight: number;
  clarityWeight: number;
  model: string;
  temperature: number;
  systemInstructions: string;
}

export interface CustomLevelData {
  title: string;
  subtitle: string;
  frameworkName: string;
  prompt: string;
  modifiedAt?: string;
}

export interface AdminMetrics {
  totalLearners: number;
  totalDrillsEvaluated: number;
  avgProgressPercent: number;
  geminiApiHealth: 'healthy' | 'degraded' | 'offline';
  geminiUptime: number;
  geminiLatencyMs: number;
  quotaUsedPercent: number;
  isLoading?: boolean;
}
