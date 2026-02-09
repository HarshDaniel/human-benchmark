export const GAME_CONFIG: Record<
  string,
  { name: string; color: string; unit: string; lowerIsBetter: boolean }
> = {
  reaction: { name: 'Reaction Time', color: '#f59e0b', unit: 'ms', lowerIsBetter: true },
  memory: { name: 'Memory Test', color: '#3b82f6', unit: 'levels', lowerIsBetter: false },
  visual: { name: 'Visual Memory', color: '#8b5cf6', unit: 'levels', lowerIsBetter: false },
  typing: { name: 'Typing Test', color: '#10b981', unit: 'WPM', lowerIsBetter: false },
  chimp: { name: 'Chimp Test', color: '#ec4899', unit: 'levels', lowerIsBetter: false },
};

export const getGameName = (gameId: string): string => {
  return GAME_CONFIG[gameId]?.name || gameId;
};

export const getGameColor = (gameId: string): string => {
  return GAME_CONFIG[gameId]?.color || '#94a3b8';
};

export const getGameUnit = (gameId: string): string => {
  return GAME_CONFIG[gameId]?.unit || '';
};

export const isLowerBetter = (gameId: string): boolean => {
  return GAME_CONFIG[gameId]?.lowerIsBetter ?? false;
};
