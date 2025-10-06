import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase, Mistake, Exam, Homework } from '@/lib/supabase';
import { CircleAlert as AlertCircle, CircleCheck as CheckCircle, FileText, BookOpen, ChevronRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';

type MistakeWithSource = Mistake & {
  source?: Exam | Homework;
};

export default function MistakesScreen() {
  const router = useRouter();
  const [mistakes, setMistakes] = useState<MistakeWithSource[]>([]);
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'correct'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMistakes();
  }, [filter]);

  const loadMistakes = async () => {
    try {
      let query = supabase.from('mistakes').select('*').order('created_at', { ascending: false });

      if (filter === 'incorrect') {
        query = query.eq('is_correct', false);
      } else if (filter === 'correct') {
        query = query.eq('is_correct', true);
      }

      const { data, error } = await query;

      if (error) throw error;

      const mistakesWithSource = await Promise.all(
        (data || []).map(async (mistake) => {
          if (mistake.source_type === 'exam') {
            const { data: exam } = await supabase
              .from('exams')
              .select('*')
              .eq('id', mistake.source_id)
              .maybeSingle();
            return { ...mistake, source: exam };
          } else {
            const { data: homework } = await supabase
              .from('homeworks')
              .select('*')
              .eq('id', mistake.source_id)
              .maybeSingle();
            return { ...mistake, source: homework };
          }
        })
      );

      setMistakes(mistakesWithSource);
    } catch (error) {
      console.error('加载错题失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSourceTitle = (mistake: MistakeWithSource) => {
    if (!mistake.source) return '未知来源';
    if (mistake.source_type === 'exam') {
      const exam = mistake.source as Exam;
      return exam.name;
    } else {
      const homework = mistake.source as Homework;
      return `${homework.subject}作业`;
    }
  };

  const getSourceDate = (mistake: MistakeWithSource) => {
    if (!mistake.source) return '';
    if (mistake.source_type === 'exam') {
      const exam = mistake.source as Exam;
      return new Date(exam.exam_date).toLocaleDateString('zh-CN');
    } else {
      const homework = mistake.source as Homework;
      return new Date(homework.homework_date).toLocaleDateString('zh-CN');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
          onPress={() => setFilter('all')}>
          <Text style={[styles.filterButtonText, filter === 'all' && styles.filterButtonTextActive]}>
            全部
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'incorrect' && styles.filterButtonActive]}
          onPress={() => setFilter('incorrect')}>
          <Text style={[styles.filterButtonText, filter === 'incorrect' && styles.filterButtonTextActive]}>
            错题
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'correct' && styles.filterButtonActive]}
          onPress={() => setFilter('correct')}>
          <Text style={[styles.filterButtonText, filter === 'correct' && styles.filterButtonTextActive]}>
            正确
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.listContainer}>
        {loading ? (
          <Text style={styles.emptyText}>加载中...</Text>
        ) : mistakes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <AlertCircle size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>暂无题目记录</Text>
            <Text style={styles.emptySubtext}>开始扫描试卷或作业来记录题目吧</Text>
          </View>
        ) : (
          mistakes.map((mistake) => (
            <TouchableOpacity key={mistake.id} style={styles.mistakeCard}>
              <View style={styles.mistakeHeader}>
                <View style={styles.mistakeHeaderLeft}>
                  {mistake.source_type === 'exam' ? (
                    <FileText size={20} color="#2563eb" />
                  ) : (
                    <BookOpen size={20} color="#16a34a" />
                  )}
                  <View style={styles.mistakeHeaderText}>
                    <Text style={styles.mistakeSource}>{getSourceTitle(mistake)}</Text>
                    <Text style={styles.mistakeDate}>{getSourceDate(mistake)}</Text>
                  </View>
                </View>
                {mistake.is_correct ? (
                  <CheckCircle size={24} color="#16a34a" />
                ) : (
                  <AlertCircle size={24} color="#dc2626" />
                )}
              </View>

              <View style={styles.mistakeContent}>
                <View style={styles.mistakeRow}>
                  <Text style={styles.mistakeLabel}>题号：</Text>
                  <Text style={styles.mistakeValue}>{mistake.question_number || '未填写'}</Text>
                </View>

                {mistake.student_answer && (
                  <View style={styles.mistakeRow}>
                    <Text style={styles.mistakeLabel}>我的答案：</Text>
                    <Text style={styles.mistakeValue} numberOfLines={2}>
                      {mistake.student_answer}
                    </Text>
                  </View>
                )}

                {mistake.correct_solution && (
                  <View style={styles.mistakeRow}>
                    <Text style={styles.mistakeLabel}>正确解法：</Text>
                    <Text style={styles.mistakeValue} numberOfLines={2}>
                      {mistake.correct_solution}
                    </Text>
                  </View>
                )}

                {mistake.notes && (
                  <View style={styles.mistakeRow}>
                    <Text style={styles.mistakeLabel}>备注：</Text>
                    <Text style={styles.mistakeValue} numberOfLines={2}>
                      {mistake.notes}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.mistakeFooter}>
                <Text style={styles.mistakeTime}>
                  {new Date(mistake.created_at).toLocaleString('zh-CN')}
                </Text>
                <ChevronRight size={16} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#2563eb',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  filterButtonTextActive: {
    color: '#ffffff',
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#d1d5db',
    marginTop: 8,
    textAlign: 'center',
  },
  mistakeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  mistakeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  mistakeHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  mistakeHeaderText: {
    flex: 1,
  },
  mistakeSource: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  mistakeDate: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  mistakeContent: {
    gap: 8,
  },
  mistakeRow: {
    flexDirection: 'row',
  },
  mistakeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    minWidth: 80,
  },
  mistakeValue: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
  },
  mistakeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  mistakeTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
