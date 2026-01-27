import React, { createContext, useContext } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { API_URL } from '../constants/Config';

interface ScoreRecord {
    id: string;
    gameId: string;
    score: number;
    timestamp: number;
}

interface ScoreContextType {
    scores: ScoreRecord[];
    highScores: Record<string, number>;
    saveScore: (gameId: string, score: number) => Promise<void>;
    getHighScoresForUser: (gameId: string) => number | undefined;
    isLoading: boolean;
    error: Error | null;
}

const ScoreContext = createContext<ScoreContextType | undefined>(undefined);

const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeout = 10000): Promise<Response> => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
        });
        clearTimeout(id);
        return response;
    } catch (error: any) {
        clearTimeout(id);
        if (error.name === 'AbortError') {
            throw new Error('Server is not responding.');
        }
        throw new Error('Cannot connect to server.');
    }
};

export function ScoreProvider({ children }: { children: React.ReactNode }) {
    const { user, getAuthHeaders } = useAuth();
    const queryClient = useQueryClient();

    // Query for Scores
    const scoresQuery = useQuery({
        queryKey: ['scores', user],
        queryFn: async () => {
            if (!user) return [];
            const headers = await getAuthHeaders();
            const response = await fetchWithTimeout(`${API_URL}/scores/${user}`, {
                headers
            });
            if (!response.ok) throw new Error('Failed to fetch scores');
            return response.json();
        },
        enabled: !!user,
        initialData: [],
    });

    // Query for High Scores
    const highScoresQuery = useQuery({
        queryKey: ['highScores', user],
        queryFn: async () => {
            if (!user) return {};
            const headers = await getAuthHeaders();
            const response = await fetchWithTimeout(`${API_URL}/highscores/${user}`, {
                headers
            });
            if (!response.ok) throw new Error('Failed to fetch high scores');
            return response.json();
        },
        enabled: !!user,
        initialData: {},
    });

    // Mutation for Saving Score
    const saveScoreMutation = useMutation({
        mutationFn: async ({ gameId, score }: { gameId: string; score: number }) => {
            if (!user) throw new Error('User not authenticated');

            const newRecord: ScoreRecord = {
                id: Math.random().toString(36).substring(7), // Temporary ID, backend should assign real one
                gameId,
                score,
                timestamp: Date.now(),
            };

            const headers = await getAuthHeaders();
            const response = await fetchWithTimeout(`${API_URL}/scores`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    ...newRecord,
                    username: user
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to save score to server');
            }
            return newRecord;
        },
        onSuccess: () => {
            // Invalidate queries to refetch data
            queryClient.invalidateQueries({ queryKey: ['scores', user] });
            queryClient.invalidateQueries({ queryKey: ['highScores', user] });
        },
    });

    const saveScore = async (gameId: string, score: number) => {
        await saveScoreMutation.mutateAsync({ gameId, score });
    };

    const getHighScoresForUser = (gameId: string) => {
        const serverHighScore = highScoresQuery.data?.[gameId];
        return serverHighScore;
    };

    // Combine loading and error states for consumer convenience
    const isLoading = scoresQuery.isLoading || highScoresQuery.isLoading;
    const error = (scoresQuery.error as Error) || (highScoresQuery.error as Error);


    return (
        <ScoreContext.Provider value={{
            scores: scoresQuery.data,
            highScores: highScoresQuery.data,
            saveScore,
            getHighScoresForUser,
            isLoading,
            error
        }}>
            {children}
        </ScoreContext.Provider>
    );
}

export function useScores() {
    const context = useContext(ScoreContext);
    if (context === undefined) {
        throw new Error('useScores must be used within a ScoreProvider');
    }
    return context;
}

