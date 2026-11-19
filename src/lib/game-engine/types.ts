/**
 * Reusable Game Engine Types
 * Decouples educational content, rules, and programming scenarios
 * from the rendering and state-machine simulation mechanics.
 */

export type GameMechanicType = 'path_selection' | 'loop_maze' | 'sequence_pipeline';

export type ProgrammingConceptType = 'conditional' | 'loop' | 'sequential' | 'array' | 'function' | 'data_structure' | 'database';

export interface PathBranchOption {
  id: string;
  label: string;
  codeAction: string;
  isCorrect: boolean;
  destinationNode: string; // e.g., 'north_bridge', 'east_tunnel'
  outcomeFeedback: string;
  explanation: string;
}

export interface PathSelectionEnvironment {
  /** Optional authored simulation sequence; renderer supplies safe defaults. */
  simulationSteps?: string[];
  envType: 'bridge_gate' | 'modulo_portcullis' | 'twin_key_vault' | 'crossroads';
  sceneDescription: string;
  obstacleName: string;
  activeBarrier: boolean;
  keysRequired?: string[];
  options: PathBranchOption[];
}

export interface LoopIterationStep {
  iterationIndex: number;
  variableValue: number;
  actionSummary: string;
  stateChange: string;
}

export interface LoopOption {
  id: string;
  label: string;
  codeExpression: string;
  iterations: number;
  finalVariableValue: number;
  isCorrect: boolean;
  outcomeFeedback: string;
  explanation: string;
  stepTrace: LoopIterationStep[];
}

export interface LoopMazeEnvironment {
  /** Optional authored simulation sequence; renderer supplies safe defaults. */
  simulationSteps?: string[];
  envType: 'clockwork_lift' | 'torchlight_corridor' | 'vault_dial';
  sceneDescription: string;
  variableName: string;
  initialValue: number;
  targetMetricName: string;
  targetMetricGoal: number; // e.g. target floor 3, or 2 torches lit
  options: LoopOption[];
}

export interface SequenceStep {
  stepIndex: number;
  instruction: string;
  explanation: string;
  variableDeltas: Record<string, string | number>;
}

export interface SequenceOption {
  id: string;
  label: string;
  codeExpression: string;
  isCorrect: boolean;
  outcomeFeedback: string;
  explanation: string;
  resultingState: Record<string, string | number>;
}

export interface SequenceEnvironment {
  /** Optional authored simulation sequence; renderer supplies safe defaults. */
  simulationSteps?: string[];
  envType: 'memory_pipeline' | 'arithmetic_forge' | 'array_memory';
  sceneDescription: string;
  registers: Record<string, string | number>;
  options: SequenceOption[];
}

export type StageEnvironment =
  | { type: 'path_selection'; config: PathSelectionEnvironment }
  | { type: 'loop_maze'; config: LoopMazeEnvironment }
  | { type: 'sequence_pipeline'; config: SequenceEnvironment };

export interface StageConfig {
  id: string;
  stageNumber: number;
  title: string;
  storyNarrative: string;
  learningObjective: string;
  codeSnippet: {
    language: 'cpp' | 'java' | 'pseudocode' | 'sql';
    code: string;
  };
  liveState: Record<string, string | number | boolean>;
  environment: StageEnvironment;
}

export type GameDifficultyTier = 'easy' | 'intermediate' | 'advanced';

export interface GameScenario {
  id: string;
  difficultyTier: GameDifficultyTier;
  topicId: string;
  subjectCode: 'CP1' | 'DS' | 'DBM';
  title: string;
  realmName: string;
  conceptType: ProgrammingConceptType;
  conceptBadge: string;
  mechanicLabel: string;
  introStory: string;
  learningObjective: string;
  relicReward: {
    id: string;
    name: string;
    icon: string;
    description: string;
  };
  stages: StageConfig[];
}

export interface SavedRealmProgress {
  completed: boolean;
  bestScore: number; // Percentage 0-100
  xp: number;        // Practice XP earned
  stars: number;     // 1 to 3 stars
  relicUnlocked: boolean;
  relicName?: string;
  attempts: number;
  lastPlayedAt: string;
}

export interface PlayerRunState {
  scenarioId: string;
  currentStageIndex: number;
  hearts: number; // Max 3
  score: number;  // Correct answers on first attempt
  selectedOptionId: string | null;
  isChecked: boolean;
  isSimulating: boolean;
  simulationStep: number;
  activeFeedback: {
    isCorrect: boolean;
    title: string;
    feedback: string;
    explanation: string;
    trace?: LoopIterationStep[];
  } | null;
  stageCompleted: boolean;
  isGameOver: boolean;
  isFinished: boolean;
}
