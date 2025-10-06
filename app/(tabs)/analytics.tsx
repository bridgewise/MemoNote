import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TrendingUp, TrendingDown, Target, Award } from 'lucide-react-native';

type SubjectStats = {
  subject: string;
  totalQuestions: number;
  correctQuestions: number;
  incorrectQuestions: number;
  accuracy: number;
};

type MonthlyStats = {
  month: string;
  totalQuestions: number;
  correctQuestions: number;
};

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [overallStats, setOverallStats] = useState({
    totalQuestions: 0,
    correctQuestions: 0,
    incorrectQuestions: 0,
    accuracy: 0,
  });
  const [subjectStats, setSubjectStats] = useState<SubjectStats[]>([]);
  const [recentTrend, setRecentTrend] = useState<'up' | 'down' | 'stable'>('stable');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const { data: allMistakes } = await supabase.from('mistakes').select('*');

      if (!allMistakes) return;

      const total = allMistakes.length;
      const correct = allMistakes.filter((m) => m.is_correct).length;
      const incorrect = total - correct;
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

      setOverallStats({
        totalQuestions: total,
        correctQuestions: correct,
        incorrectQuestions: incorrect,
        accuracy,
      });

      const subjectMap = new Map<string, SubjectStats>();

      for (const mistake of allMistakes) {
        let subject = '未知科目';

        if (mistake.source_type === 'exam') {
          const { data: exam } = await supabase
            .from('exams')
            .select('subject')
            .eq('id', mistake.source_id)
            .maybeSingle();
          subject = exam?.subject || '未知科目';
        } else {
          const { data: homework } = await supabase
            .from('homeworks')
            .select('subject')
            .eq('id', mistake.source_id)
            .maybeSingle();
          subject = homework?.subject || '未知科目';
        }

        if (!subjectMap.has(subject)) {
          subjectMap.set(subject, {
            subject,
            totalQuestions: 0,
            correctQuestions: 0,
            incorrectQuestions: 0,
            accuracy: 0,
          });
        }

        const stats = subjectMap.get(subject)!;
        stats.totalQuestions++;
        if (mistake.is_correct) {
          stats.correctQuestions++;
        } else {
          stats.incorrectQuestions++;
        }
        stats.accuracy = Math.round((stats.correctQuestions / stats.totalQuestions) * 100);
      }

      const sortedSubjects = Array.from(subjectMap.values()).sort(
        (a, b) => b.totalQuestions - a.totalQuestions
      );
      setSubjectStats(sortedSubjects);

      const now = new Date();
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const lastMonthMistakes = allMistakes.filter((m) => {
        const date = new Date(m.created_at);
        return date >= lastMonth && date < thisMonth;
      });

      const thisMonthMistakes = allMistakes.filter((m) => {
        const date = new Date(m.created_at);
        return date >= thisMonth;
      });

      const lastMonthAccuracy =
        lastMonthMistakes.length > 0
          ? (lastMonthMistakes.filter((m) => m.is_correct).length / lastMonthMistakes.length) * 100
          : 0;

      const thisMonthAccuracy =
        thisMonthMistakes.length > 0
          ? (thisMonthMistakes.filter((m) => m.is_correct).length / thisMonthMistakes.length) * 100
          : 0;

      if (thisMonthAccuracy > lastMonthAccuracy + 5) {
        setRecentTrend('up');
      } else if (thisMonthAccuracy < lastMonthAccuracy - 5) {
        setRecentTrend('down');
      } else {
        setRecentTrend('stable');
      }
    } catch (error) {
      console.error('加载分析数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return '#16a34a';
    if (accuracy >= 70) return '#eab308';
    return '#dc2626';
  };

  const getTrendIcon = () => {
    if (recentTrend === 'up') return <TrendingUp size={24} color="#16a34a" />;
    if (recentTrend === 'down') return <TrendingDown size={24} color="#dc2626" />;
    return <Target size={24} color="#6b7280" />;
  };

  const getTrendText = () => {
    if (recentTrend === 'up') return '正确率上升';
    if (recentTrend === 'down') return '正确率下降';
    return '正确率稳定';
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCard}>
          <Award size={32} color="#f59e0b" />
          <Text style={styles.headerTitle}>总体表现</Text>
        </View>
      </View>

      {loading ? (
        <Text style={styles.loadingText}>加载中...</Text>
      ) : (
        <>
          <View style={styles.overallStatsCard}>
            <View style={styles.mainStat}>
              <Text style={[styles.accuracyNumber, { color: getAccuracyColor(overallStats.accuracy) }]}>
                {overallStats.accuracy}%
              </Text>
              <Text style={styles.accuracyLabel}>总正确率</Text>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{overallStats.totalQuestions}</Text>
                <Text style={styles.statLabel}>总题数</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: '#16a34a' }]}>
                  {overallStats.correctQuestions}
                </Text>
                <Text style={styles.statLabel}>答对</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: '#dc2626' }]}>
                  {overallStats.incorrectQuestions}
                </Text>
                <Text style={styles.statLabel}>答错</Text>
              </View>
            </View>

            <View style={styles.trendContainer}>
              {getTrendIcon()}
              <Text style={styles.trendText}>{getTrendText()}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>各科表现</Text>
            {subjectStats.length === 0 ? (
              <Text style={styles.emptyText}>暂无数据</Text>
            ) : (
              subjectStats.map((stat) => (
                <View key={stat.subject} style={styles.subjectCard}>
                  <View style={styles.subjectHeader}>
                    <Text style={styles.subjectName}>{stat.subject}</Text>
                    <Text
                      style={[
                        styles.subjectAccuracy,
                        { color: getAccuracyColor(stat.accuracy) },
                      ]}>
                      {stat.accuracy}%
                    </Text>
                  </View>

                  <View style={styles.progressBarContainer}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${stat.accuracy}%`,
                          backgroundColor: getAccuracyColor(stat.accuracy),
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.subjectStats}>
                    <Text style={styles.subjectStatText}>
                      总计: {stat.totalQuestions} 题
                    </Text>
                    <Text style={[styles.subjectStatText, { color: '#16a34a' }]}>
                      答对: {stat.correctQuestions}
                    </Text>
                    <Text style={[styles.subjectStatText, { color: '#dc2626' }]}>
                      答错: {stat.incorrectQuestions}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>学习建议</Text>
            <View style={styles.suggestionCard}>
              {overallStats.accuracy >= 90 ? (
                <>
                  <Text style={styles.suggestionTitle}>🎉 表现优秀!</Text>
                  <Text style={styles.suggestionText}>
                    继续保持这样的学习状态，可以尝试挑战更难的题目。
                  </Text>
                </>
              ) : overallStats.accuracy >= 70 ? (
                <>
                  <Text style={styles.suggestionTitle}>💪 继续加油!</Text>
                  <Text style={styles.suggestionText}>
                    正确率不错，可以重点复习错题，争取达到90%以上。
                  </Text>
                </>
              ) : overallStats.accuracy >= 50 ? (
                <>
                  <Text style={styles.suggestionTitle}>📚 需要努力</Text>
                  <Text style={styles.suggestionText}>
                    建议系统复习基础知识，多做练习，重点关注错题本中的题目。
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.suggestionTitle}>⚠️ 重点关注</Text>
                  <Text style={styles.suggestionText}>
                    正确率较低，建议从基础开始重新学习，多向老师和同学请教。
                  </Text>
                </>
              )}
            </View>

            {subjectStats.length > 0 && (
              <View style={styles.suggestionCard}>
                <Text style={styles.suggestionTitle}>📊 薄弱科目</Text>
                {subjectStats
                  .filter((s) => s.accuracy < 70)
                  .slice(0, 3)
                  .map((stat) => (
                    <Text key={stat.subject} style={styles.suggestionText}>
                      • {stat.subject}: {stat.accuracy}% - 建议加强练习
                    </Text>
                  ))}
                {subjectStats.filter((s) => s.accuracy < 70).length === 0 && (
                  <Text style={styles.suggestionText}>各科表现均衡，继续保持！</Text>
                )}
              </View>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#2563eb',
    padding: 24,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  loadingText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 32,
  },
  overallStatsCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    marginTop: -20,
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mainStat: {
    alignItems: 'center',
    marginBottom: 24,
  },
  accuracyNumber: {
    fontSize: 56,
    fontWeight: 'bold',
  },
  accuracyLabel: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  trendText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: 24,
  },
  subjectCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subjectName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  subjectAccuracy: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  subjectStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  subjectStatText: {
    fontSize: 12,
    color: '#6b7280',
  },
  suggestionCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginTop: 4,
  },
});
