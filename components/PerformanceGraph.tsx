import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useScores } from '../context/ScoreContext';
import { useTheme } from '../context/ThemeContext';

interface PerformanceGraphProps {
    gameId: string;
    color: string;
    unit: string;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRAPH_WIDTH = SCREEN_WIDTH - 88; // Account for card padding

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function PerformanceGraph({ gameId, color, unit }: PerformanceGraphProps) {
    const { scores } = useScores();
    const { colors, isDark } = useTheme();
    const [isCollapsed, setIsCollapsed] = useState(false);

    const toggleCollapse = useCallback(() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsCollapsed(!isCollapsed);
    }, [isCollapsed]);

    const chartData = useMemo(() => {
        // Filter scores for this game
        const gameScores = scores
            .filter(s => s.gameId === gameId)
            .slice(0, 10) // Last 10 scores
            .reverse(); // Oldest to newest for chronological display

        if (gameScores.length < 2) {
            return null;
        }

        return gameScores.map((score, index) => ({
            value: score.score,
            dataPointText: score.score.toString(),
            label: `${index + 1}`,
        }));
    }, [scores, gameId]);

    const trend = useMemo(() => {
        if (!chartData || chartData.length < 2) return null;

        const first = chartData[0].value;
        const last = chartData[chartData.length - 1].value;

        // For reaction time and aim trainer, lower is better
        const lowerIsBetter = ['reaction', 'aim'].includes(gameId);

        if (lowerIsBetter) {
            return first > last ? 'improving' : first < last ? 'declining' : 'stable';
        } else {
            return last > first ? 'improving' : last < first ? 'declining' : 'stable';
        }
    }, [chartData, gameId]);

    if (!chartData) {
        return (
            <View style={[styles.emptyContainer, { borderTopColor: colors.border }]}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Complete more tests to see your progress graph</Text>
            </View>
        );
    }

    const maxValue = Math.max(...chartData.map(d => d.value));
    const minValue = Math.min(...chartData.map(d => d.value));

    return (
        <View style={[styles.container, { borderTopColor: colors.border }]}>
            <TouchableOpacity
                style={styles.header}
                onPress={toggleCollapse}
                activeOpacity={0.7}
            >
                <View style={styles.headerLeft}>
                    <Text style={[styles.title, { color: colors.text }]}>Performance Trend</Text>
                    {trend && !isCollapsed && (
                        <View style={[
                            styles.trendBadge,
                            { backgroundColor: colors.border },
                            trend === 'improving' && { backgroundColor: colors.success + '25' },
                            trend === 'declining' && { backgroundColor: colors.danger + '25' },
                        ]}>
                            <Text style={[
                                styles.trendText,
                                { color: colors.textSecondary },
                                trend === 'improving' && { color: colors.success },
                                trend === 'declining' && { color: colors.danger },
                            ]}>
                                {trend === 'improving' ? '↑ Improving' : trend === 'declining' ? '↓ Declining' : '→ Stable'}
                            </Text>
                        </View>
                    )}
                </View>
                {isCollapsed ? (
                    <ChevronDown size={18} color={colors.textSecondary} />
                ) : (
                    <ChevronUp size={18} color={colors.textSecondary} />
                )}
            </TouchableOpacity>

            {!isCollapsed && (
                <>
                    <View style={styles.chartContainer}>
                        <LineChart
                            data={chartData}
                            width={GRAPH_WIDTH - 40}
                            height={140}
                            spacing={Math.max(40, (GRAPH_WIDTH - 80) / chartData.length)}
                            initialSpacing={10}
                            endSpacing={10}
                            color={color}
                            thickness={3}
                            startFillColor={color}
                            endFillColor={color}
                            startOpacity={0.3}
                            endOpacity={0.01}
                            areaChart
                            curved
                            hideDataPoints={false}
                            dataPointsColor={color}
                            dataPointsRadius={4}
                            textColor={colors.text}
                            textFontSize={10}
                            hideRules
                            hideYAxisText
                            xAxisColor={colors.border}
                            yAxisColor={colors.border}
                            xAxisThickness={1}
                            yAxisThickness={0}
                            maxValue={maxValue + (maxValue - minValue) * 0.2}
                            noOfSections={3}
                            showVerticalLines={false}
                            backgroundColor="transparent"
                            xAxisLabelTextStyle={{ color: colors.textSecondary, fontSize: 10 }}
                            isAnimated
                            animationDuration={800}
                            scrollToEnd
                        />
                    </View>

                    <Text style={[styles.xAxisLabel, { color: colors.textSecondary }]}>Attempts (Last {chartData.length})</Text>
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
    },
    trendBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    trendText: {
        fontSize: 11,
        fontWeight: '600',
    },
    chartContainer: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    xAxisLabel: {
        textAlign: 'center',
        fontSize: 10,
        marginTop: 8,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    emptyContainer: {
        marginTop: 16,
        paddingTop: 16,
        paddingBottom: 8,
        borderTopWidth: 1,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 12,
        textAlign: 'center',
    },
});
