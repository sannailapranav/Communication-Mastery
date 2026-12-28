import {
  UserProfile,
  LearningModule,
  Framework,
  PracticeExercise,
  PracticeAttempt,
  UserStats,
  AIEvaluationResult,
  JourneyStage,
  JourneyStateSummary,
  JourneyLevelData,
  UserJourneyLevelRecord,
  JourneyEvaluationResult,
  NormalAiConversation,
  NormalAiMessage,
  ChatAttachment,
  QuestionTranslationResponse,
  DynamicAIExercise
} from '../types';
import { isAuthorizedAdmin } from '../config/admin';

const TOKEN_KEY = 'comm_mastery_token';
const CACHED_USER_KEY = 'comm_mastery_user';
const GUEST_PROGRESS_KEY = 'cm_guest_journey_progress';
const LOCAL_SNAPSHOT_KEY = 'cm_local_journey_snapshot';

export interface LocalGuestProgress {
  completedLevels: number[];
  levels: Record<number, {
    levelNumber: number;
    status: 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED';
    score?: number;
    currentStep?: number;
    completedAt?: string;
    answers?: Record<number, string>;
  }>;
  currentLevel?: number;
}

export function getLocalGuestProgress(): LocalGuestProgress | null {
  try {
    const raw = localStorage.getItem(GUEST_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalGuestProgress(data: LocalGuestProgress | null): void {
  try {
    if (data) {
      localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(GUEST_PROGRESS_KEY);
    }
  } catch {}
}

export function clearLocalGuestProgress(): void {
  try {
    localStorage.removeItem(GUEST_PROGRESS_KEY);
  } catch {}
}

export function recordLocalGuestCompletion(levelNumber: number, data?: any): void {
  try {
    const score = typeof data === 'number' ? data : data?.score;
    // Strictly enforce passing score (70%) before marking completed or unlocking next level
    if (typeof score !== 'number' || score < 70) {
      return;
    }
    const current = getLocalGuestProgress() || { completedLevels: [], levels: {}, currentLevel: 1 };
    if (!current.completedLevels.includes(levelNumber)) {
      current.completedLevels.push(levelNumber);
      current.completedLevels.sort((a, b) => a - b);
    }
    const now = new Date().toISOString();
    current.levels[levelNumber] = {
      levelNumber,
      status: 'COMPLETED',
      score,
      currentStep: 7,
      completedAt: now,
      answers: typeof data === 'object' ? data?.answers : undefined
    };
    // Unlock next level
    if (levelNumber < 75) {
      const nextLevel = levelNumber + 1;
      if (!current.levels[nextLevel] || current.levels[nextLevel].status === 'LOCKED') {
        current.levels[nextLevel] = {
          levelNumber: nextLevel,
          status: 'AVAILABLE',
          currentStep: 1
        };
      }
      current.currentLevel = nextLevel;
    }
    setLocalGuestProgress(current);
  } catch (err) {
    console.warn('[Local Progress] Error recording guest completion:', err);
  }
}

export function getLocalProgressSnapshot(): JourneyStateSummary | null {
  try {
    const raw = localStorage.getItem(LOCAL_SNAPSHOT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalProgressSnapshot(state: JourneyStateSummary | null): void {
  try {
    if (state) {
      localStorage.setItem(LOCAL_SNAPSHOT_KEY, JSON.stringify(state));
    } else {
      localStorage.removeItem(LOCAL_SNAPSHOT_KEY);
    }
  } catch {}
}

export function clearAuthStorage(): void {
  try {
    // Clear all Supabase and app internal session keys from localStorage & sessionStorage
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('sb-') ||
           key.startsWith('cm_') ||
           key.includes('supabase') ||
           key === 'auth_token' ||
           key === 'supabase_oauth_completed' ||
           key === 'admin_force_bypass')
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch (err) {
    console.warn('Error clearing auth storage keys:', err);
  }
}

export function getStoredToken(): string | null {
  const directKeys = [TOKEN_KEY, 'auth_token'];
  for (const k of directKeys) {
    try {
      const val = localStorage.getItem(k) || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(k) : null);
      if (val) return val;
    } catch {}
  }

  // Scan localStorage and sessionStorage for Supabase auth tokens
  try {
    const storages = [
      typeof localStorage !== 'undefined' ? localStorage : null,
      typeof sessionStorage !== 'undefined' ? sessionStorage : null
    ].filter(Boolean) as Storage[];

    for (const storage of storages) {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const raw = storage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.access_token) {
              // Cache for fast direct access
              try { localStorage.setItem(TOKEN_KEY, parsed.access_token); } catch {}
              return parsed.access_token;
            }
          }
        }
      }
    }
  } catch {}
  return null;
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredUser(): UserProfile | null {
  const data = localStorage.getItem(CACHED_USER_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserProfile | null): void {
  if (user) {
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CACHED_USER_KEY);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {})
  };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Ensure admin email is communicated if active user is an authorized administrator
  const currentUser = getStoredUser();
  if (currentUser?.email && isAuthorizedAdmin(currentUser.email)) {
    headers['X-Admin-Email'] = currentUser.email.trim().toLowerCase();
  }

  const isIdempotent = !options.method || options.method === 'GET';
  const maxAttempts = isIdempotent ? 3 : 2;
  let lastFetchError: any = null;
  let res: Response | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(endpoint, {
        ...options,
        headers
      });
      break;
    } catch (err: any) {
      if (err?.name === 'AbortError' || (options.signal as any)?.aborted) {
        throw err;
      }
      lastFetchError = err;
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 200 * attempt));
        continue;
      }
    }
  }

  if (!res) {
    throw lastFetchError || new Error('Network request failed');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      if (token) {
        setStoredToken(null);
        setStoredUser(null);
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
      }
    }
    const error: any = new Error(data.error || data.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

let inFlightSyncRequest: {
  token: string;
  promise: Promise<{ user: UserProfile; isNewUser: boolean }>;
} | null = null;

export const api = {
  async register(email: string, password: string, displayName: string): Promise<{ token: string; user: UserProfile }> {
    const res = await request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName })
    });
    setStoredToken(res.token);
    setStoredUser(res.user);
    return res;
  },

  async signup(email: string, password: string, displayName: string): Promise<{ token: string; user: UserProfile }> {
    return this.register(email, password, displayName);
  },

  async login(email: string, password: string): Promise<{ token: string; user: UserProfile }> {
    const res = await request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setStoredToken(res.token);
    setStoredUser(res.user);
    return res;
  },

  async syncSupabaseUser(
    supabaseAccessToken: string,
    localProgress?: any
  ): Promise<{ user: UserProfile; isNewUser: boolean; journeyState?: JourneyStateSummary }> {
    if (inFlightSyncRequest && inFlightSyncRequest.token === supabaseAccessToken && !localProgress) {
      return inFlightSyncRequest.promise;
    }

    const payloadProgress = localProgress || getLocalGuestProgress();

    const syncPromise = (async () => {
      try {
        const res = await request<{ user: UserProfile; isNewUser: boolean; journeyState?: JourneyStateSummary }>('/api/auth/sync-supabase-user', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${supabaseAccessToken}`
          },
          body: JSON.stringify({ localProgress: payloadProgress })
        });
        setStoredToken(supabaseAccessToken);
        setStoredUser(res.user);
        if (res.journeyState) {
          saveLocalProgressSnapshot(res.journeyState);
          clearLocalGuestProgress();
        }
        return res;
      } finally {
        if (inFlightSyncRequest && inFlightSyncRequest.token === supabaseAccessToken) {
          inFlightSyncRequest = null;
        }
      }
    })();

    inFlightSyncRequest = {
      token: supabaseAccessToken,
      promise: syncPromise
    };

    return syncPromise;
  },

  async mergeJourneyProgress(localProgress?: any): Promise<{ success: boolean; journeyState: JourneyStateSummary }> {
    const payload = localProgress || getLocalGuestProgress();
    const res = await request<{ success: boolean; journeyState: JourneyStateSummary }>('/api/journey/state/merge', {
      method: 'POST',
      body: JSON.stringify({ localProgress: payload })
    });
    if (res.journeyState) {
      saveLocalProgressSnapshot(res.journeyState);
      clearLocalGuestProgress();
    }
    return res;
  },

  async getAuthConfig(): Promise<{ supabaseUrl: string; supabaseAnonKey: string; isConfigured: boolean }> {
    return request<{ supabaseUrl: string; supabaseAnonKey: string; isConfigured: boolean }>('/api/auth/config');
  },

  async getMe(): Promise<UserProfile> {
    const token = getStoredToken();
    if (!token) {
      throw new Error('No authentication token available');
    }
    const user = await request<UserProfile>('/api/auth/me');
    setStoredUser(user);
    return user;
  },

  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const user = await request<UserProfile>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    setStoredUser(user);
    return user;
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string; resetToken?: string; email?: string }> {
    return request<{ success: boolean; message: string; resetToken?: string; email?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(email: string, resetToken: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return request<{ success: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, resetToken, newPassword })
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return request<{ success: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  async deleteAccount(password?: string): Promise<{ success: boolean; message: string }> {
    return request<{ success: boolean; message: string }>('/api/auth/delete-account', {
      method: 'POST',
      body: JSON.stringify({ password })
    });
  },

  async resetJourneyProgress(): Promise<{ success: boolean; message: string; journeyState?: JourneyStateSummary }> {
    return request<{ success: boolean; message: string; journeyState?: JourneyStateSummary }>('/api/journey/state/reset', {
      method: 'POST'
    });
  },

  async getCurriculum(): Promise<LearningModule[]> {
    return request<LearningModule[]>('/api/curriculum/modules');
  },

  async getFrameworks(): Promise<Framework[]> {
    return request<Framework[]>('/api/frameworks');
  },

  async getPracticeExercises(): Promise<PracticeExercise[]> {
    return request<PracticeExercise[]>('/api/practice/exercises');
  },

  async completeLesson(
    lessonId: string,
    moduleId: string
  ): Promise<{ success: boolean; lessonId: string; newAchievements: string[] }> {
    return request<{ success: boolean; lessonId: string; newAchievements: string[] }>(
      `/api/lessons/${lessonId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ moduleId })
      }
    );
  },

  async submitPractice(payload: {
    exerciseId: string;
    exerciseTitle: string;
    exerciseType: string;
    responseText: string;
    inputMode: 'TEXT' | 'AUDIO_TRANSCRIPT';
    audioDurationSeconds?: number;
    selectedChoiceId?: string;
    category?: string;
    frameworkName?: string;
    prompt?: string;
  }): Promise<{
    attempt: PracticeAttempt;
    evaluation: AIEvaluationResult;
    newAchievements: string[];
  }> {
    return request<{
      attempt: PracticeAttempt;
      evaluation: AIEvaluationResult;
      newAchievements: string[];
    }>('/api/practice/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getProgressSummary(): Promise<UserStats & { completedLessonIds: string[] }> {
    return request<UserStats & { completedLessonIds: string[] }>('/api/progress/summary');
  },

  // ---------------- JOURNEY API CALLS ----------------
  async getJourneyStages(): Promise<JourneyStage[]> {
    return request<JourneyStage[]>('/api/journey/stages');
  },

  async getJourneyState(): Promise<JourneyStateSummary> {
    return request<JourneyStateSummary>('/api/journey/state');
  },

  async getJourneyLevel(levelNumber: number): Promise<{
    levelData: JourneyLevelData;
    stage: JourneyStage;
    userRecord: UserJourneyLevelRecord;
    isAccessible: boolean;
  }> {
    return request<{
      levelData: JourneyLevelData;
      stage: JourneyStage;
      userRecord: UserJourneyLevelRecord;
      isAccessible: boolean;
    }>(`/api/journey/level/${levelNumber}`);
  },

  async startJourneyLevel(levelNumber: number): Promise<{ success: boolean; record: UserJourneyLevelRecord }> {
    return request<{ success: boolean; record: UserJourneyLevelRecord }>(`/api/journey/level/${levelNumber}/start`, {
      method: 'POST'
    });
  },

  async evaluateJourneyReflections(
    levelNumber: number,
    answers: Record<number, string>
  ): Promise<{ evaluation: JourneyEvaluationResult; score: number }> {
    return request<{ evaluation: JourneyEvaluationResult; score: number }>(`/api/journey/level/${levelNumber}/evaluate`, {
      method: 'POST',
      body: JSON.stringify({ answers })
    });
  },

  async completeJourneyLevel(
    levelNumber: number,
    data?: number | {
      answers?: Record<number, string>;
      evaluation?: JourneyEvaluationResult;
      score?: number;
    }
  ): Promise<{
    success: boolean;
    levelNumber: number;
    unlockedNextLevel: number | null;
    journeyState: JourneyStateSummary;
    newAchievements: string[];
  }> {
    const payload = typeof data === 'number' ? { score: data } : (data || {});
    return request<{
      success: boolean;
      levelNumber: number;
      unlockedNextLevel: number | null;
      journeyState: JourneyStateSummary;
      newAchievements: string[];
    }>(`/api/journey/level/${levelNumber}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async converseWithMentor(payload: {
    userMessage: string;
    levelNumber?: number;
    levelTitle?: string;
    stageTitle?: string;
    recentHistory?: Array<{ role: 'user' | 'mentor'; text: string }>;
    exerciseTitle?: string;
    userChoiceOrAction?: string;
    scene?: string;
  }): Promise<{
    text: string;
    emotion: import('../types').MentorEmotion;
    switchedLanguage?: string;
    timestamp: string;
  }> {
    return request<{
      text: string;
      emotion: import('../types').MentorEmotion;
      switchedLanguage?: string;
      timestamp: string;
    }>('/api/journey/mentor-converse', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // ---------------- NORMAL AI CONVERSATION METHODS ----------------

  async getConversations(): Promise<NormalAiConversation[]> {
    return request<NormalAiConversation[]>('/api/conversations');
  },

  async createConversation(title?: string): Promise<NormalAiConversation> {
    return request<NormalAiConversation>('/api/conversations', {
      method: 'POST',
      body: title ? JSON.stringify({ title: title.trim() }) : undefined
    });
  },

  async renameConversation(id: string, title: string): Promise<NormalAiConversation> {
    return request<NormalAiConversation>(`/api/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: title.trim() })
    });
  },

  async getConversation(id: string): Promise<{ conversation: NormalAiConversation; messages: NormalAiMessage[] }> {
    return request<{ conversation: NormalAiConversation; messages: NormalAiMessage[] }>(`/api/conversations/${id}`);
  },

  async deleteConversation(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/api/conversations/${id}`, {
      method: 'DELETE'
    });
  },

  async evaluateExerciseAnswer(
    levelNumber: number,
    payload: {
      answer: string;
      frameworkName?: string;
      frameworkFormula?: string;
      exercisePrompt?: string;
      scenario?: string;
      strictness?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    }
  ): Promise<{
    score: number;
    clarityRating: 'High' | 'Good' | 'Needs Work';
    structureRating: 'Strong' | 'Developing' | 'Needs Structure';
    summary: string;
    strengths: string[];
    improvements: string[];
    betterVersion: string;
    answeredQuestion: boolean;
    usedReason: boolean;
    usedExample: boolean;
  }> {
    return request<{
      score: number;
      clarityRating: 'High' | 'Good' | 'Needs Work';
      structureRating: 'Strong' | 'Developing' | 'Needs Structure';
      summary: string;
      strengths: string[];
      improvements: string[];
      betterVersion: string;
      answeredQuestion: boolean;
      usedReason: boolean;
      usedExample: boolean;
    }>(`/api/journey/level/${levelNumber}/evaluate-answer`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async generateDynamicAIExercise(
    levelNumber: number,
    payload?: {
      exerciseIndex?: number;
      previousPrompts?: string[];
      frameworkName?: string;
      frameworkFormula?: string;
      learningObjective?: string;
    }
  ): Promise<DynamicAIExercise> {
    return request<DynamicAIExercise>(`/api/journey/level/${levelNumber}/generate-question`, {
      method: 'POST',
      body: JSON.stringify(payload || {})
    });
  },

  async sendNormalAIMessage(
    conversationId: string,
    message: string,
    context?: {
      worldNumber?: number;
      worldTitle?: string;
      levelNumber?: number;
      levelTitle?: string;
      frameworkName?: string;
      frameworkFormula?: string;
      exercisePrompt?: string;
      userSubmittedAnswer?: string;
      evaluationFeedback?: string;
    },
    signal?: AbortSignal,
    attachments?: ChatAttachment[]
  ): Promise<{
    userMessage: NormalAiMessage;
    assistantMessage: NormalAiMessage;
    conversation: NormalAiConversation;
    switchedLanguage?: string;
  }> {
    return request<{
      userMessage: NormalAiMessage;
      assistantMessage: NormalAiMessage;
      conversation: NormalAiConversation;
      switchedLanguage?: string;
    }>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message, context, attachments }),
      signal
    });
  },

  async deleteMessage(conversationId: string, messageId: string): Promise<{ success: boolean; messageId: string }> {
    return request<{ success: boolean; messageId: string }>(`/api/conversations/${conversationId}/messages/${messageId}`, {
      method: 'DELETE'
    });
  },

  async clearConversationMessages(conversationId: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/api/conversations/${conversationId}/messages`, {
      method: 'DELETE'
    });
  },

  async streamNormalAIMessage(
    conversationId: string,
    payload: {
      message: string;
      attachments?: ChatAttachment[];
      context?: {
        worldNumber?: number;
        worldTitle?: string;
        levelNumber?: number;
        levelTitle?: string;
        frameworkName?: string;
        frameworkFormula?: string;
        exercisePrompt?: string;
        userSubmittedAnswer?: string;
        evaluationFeedback?: string;
      };
      editMessageId?: string;
    },
    callbacks: {
      onStart?: (data: { userMessage: NormalAiMessage; removedMessageIds?: string[] }) => void;
      onDelta?: (text: string) => void;
      onDone?: (data: { assistantMessage: NormalAiMessage; conversation: NormalAiConversation; switchedLanguage?: string }) => void;
      onError?: (err: any) => void;
    },
    signal?: AbortSignal
  ): Promise<void> {
    const token = getStoredToken();
    const response = await fetch(`/api/conversations/${conversationId}/messages/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        ...payload,
        clientTimestamp: Date.now()
      }),
      signal
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('ReadableStream not supported');
    }

    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6);
            if (dataStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === 'start' && callbacks.onStart) {
                callbacks.onStart(parsed);
              } else if (parsed.type === 'delta' && callbacks.onDelta) {
                callbacks.onDelta(parsed.text);
              } else if (parsed.type === 'done' && callbacks.onDone) {
                callbacks.onDone(parsed);
              } else if (parsed.type === 'error') {
                const err = new Error(parsed.error || 'Streaming error');
                if (callbacks.onError) callbacks.onError(err);
              }
            } catch (err) {
              console.warn('Failed to parse SSE line:', line);
            }
          }
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || signal?.aborted) {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      if (callbacks.onError) {
        callbacks.onError(err);
      }
      throw err;
    }
  },

  async translateQuestion(payload: {
    text: string;
    targetLanguage?: string;
    scriptPreference?: 'romanized' | 'native';
  }): Promise<QuestionTranslationResponse> {
    return request<QuestionTranslationResponse>('/api/translate-question', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getTransformationCount(visitorId?: string): Promise<{
    count: number;
    hasCommitted: boolean;
  }> {
    const query = visitorId ? `?visitorId=${encodeURIComponent(visitorId)}` : '';
    return request<{ count: number; hasCommitted: boolean }>(
      `/api/transformation/count${query}`,
      { method: 'GET' }
    );
  },

  async commitTransformation(visitorId?: string): Promise<{
    count: number;
    hasCommitted: boolean;
    newlyCommitted: boolean;
  }> {
    return request<{
      count: number;
      hasCommitted: boolean;
      newlyCommitted: boolean;
    }>('/api/transformation/commit', {
      method: 'POST',
      body: JSON.stringify(visitorId ? { visitorId } : {})
    });
  },

  async scheduleTransformationReminder(payload: {
    reminderId: string;
    email: string;
    domainNumber: number;
    taskText: string;
    startDate?: string;
    destinationDate: string;
    destinationTime?: string;
    destinationAt?: string;
    visitorId?: string;
  }): Promise<{
    scheduled: boolean;
    reminderId: string;
    destinationDate: string;
    destinationAt?: string;
  }> {
    return request<{
      scheduled: boolean;
      reminderId: string;
      destinationDate: string;
      destinationAt?: string;
    }>('/api/transformation/reminders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async cancelTransformationReminder(
    reminderId: string,
    visitorId?: string
  ): Promise<{ deleted: boolean; reminderId: string }> {
    const query = visitorId ? `?visitorId=${encodeURIComponent(visitorId)}` : '';
    return request<{ deleted: boolean; reminderId: string }>(
      `/api/transformation/reminders/${encodeURIComponent(reminderId)}${query}`,
      {
        method: 'DELETE'
      }
    );
  },

  async getAdminUsers(): Promise<{ success: boolean; users: any[] }> {
    return request<{ success: boolean; users: any[] }>('/api/admin/users', {
      method: 'GET'
    });
  },

  async updateAdminUserRole(id: string, role: 'admin' | 'learner', email?: string): Promise<{ success: boolean; message: string; user?: any }> {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    return request<{ success: boolean; message: string; user?: any }>(`/api/admin/users/${encodeURIComponent(id)}/role${query}`, {
      method: 'PUT',
      body: JSON.stringify({ role, email })
    });
  },

  async deleteAdminUser(id: string, email?: string): Promise<{ success: boolean; message: string; id: string }> {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    return request<{ success: boolean; message: string; id: string }>(`/api/admin/users/${encodeURIComponent(id)}${query}`, {
      method: 'DELETE',
      body: email ? JSON.stringify({ email }) : undefined
    });
  },

  logout(): void {
    clearAuthStorage();
    setStoredToken(null);
    setStoredUser(null);
  }
};
