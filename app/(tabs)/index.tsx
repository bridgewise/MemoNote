import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase, Exam, Homework, Mistake } from '@/lib/supabase';
import { FileText, BookOpen, CircleAlert as AlertCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalExams: 0,
    totalHomeworks: 0,
    totalMistakes: 0,
    incorrectMistakes: 0,
  });
  const [recentItems, setRecentItems] = useState<Array<Exam | Homework>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [examsRes, homeworksRes, mistakesRes, incorrectRes] = await Promise.all([
        supabase.from('exams').select('*', { count: 'exact', head: true }),
        supabase.from('homeworks').select('*', { count: 'exact', head: true }),
        supabase.from('mistakes').select('*', { count: 'exact', head: true }),
        supabase.from('mistakes').select('*', { count: 'exact', head: true }).eq('is_correct', false),
      ]);

      setStats({
        totalExams: examsRes.count || 0,
        totalHomeworks: homeworksRes.count || 0,
        totalMistakes: mistakesRes.count || 0,
        incorrectMistakes: incorrectRes.count || 0,
      });

      const recentExams = await supabase
        .from('exams')
        .select('*')
        .order('exam_date', { ascending: false })
        .limit(5);

      const recentHomeworks = await supabase
        .from('homeworks')
        .select('*')
        .order('homework_date', { ascending: false })
        .limit(5);

      const combined = [
        ...(recentExams.data || []),
        ...(recentHomeworks.data || []),
      ].sort((a, b) => {
        const dateA = 'exam_date' in a ? a.exam_date : a.homework_date;
        const dateB = 'exam_date' in b ? b.exam_date : b.homework_date;
        return new Date(dateB).getTime() - new Date(dateA).getTime();
      }).slice(0, 5);

      setRecentItems(combined);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>错题记录助手</Text>
        <Text style={styles.headerSubtitle}>让学习更高效</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <FileText size={32} color="#2563eb" />
          <Text style={styles.statNumber}>{stats.totalExams}</Text>
          <Text style={styles.statLabel}>试卷</Text>
        </View>
        <View style={styles.statCard}>
          <BookOpen size={32} color="#16a34a" />
          <Text style={styles.statNumber}>{stats.totalHomeworks}</Text>
          <Text style={styles.statLabel}>作业</Text>
        </View>
        <View style={styles.statCard}>
          <AlertCircle size={32} color="#dc2626" />
          <Text style={styles.statNumber}>{stats.incorrectMistakes}</Text>
          <Text style={styles.statLabel}>错题</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>快速操作</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#2563eb' }]}
            onPress={() => router.push('/scan')}>
            <FileText size={24} color="#ffffff" />
            <Text style={styles.actionButtonText}>扫描试卷</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#16a34a' }]}
            onPress={() => router.push('/scan')}>
            <BookOpen size={24} color="#ffffff" />
            <Text style={styles.actionButtonText}>扫描作业</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>最近记录</Text>
        {loading ? (
          <Text style={styles.emptyText}>加载中...</Text>
        ) : recentItems.length === 0 ? (
          <Text style={styles.emptyText}>暂无记录，开始扫描试卷或作业吧！</Text>
        ) : (
          recentItems.map((item) => (
            <View key={item.id} style={styles.recentItem}>
              {'name' in item ? (
                <>
                  <FileText size={20} color="#2563eb" />
                  <View style={styles.recentItemContent}>
                    <Text style={styles.recentItemTitle}>{item.name}</Text>
                    <Text style={styles.recentItemSubtitle}>
                      {item.subject} · {new Date(item.exam_date).toLocaleDateString('zh-CN')}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <BookOpen size={20} color="#16a34a" />
                  <View style={styles.recentItemContent}>
                    <Text style={styles.recentItemTitle}>{item.subject}作业</Text>
                    <Text style={styles.recentItemSubtitle}>
                      {new Date(item.homework_date).toLocaleDateString('zh-CN')}
                    </Text>
                  </View>
                </>
              )}
            </View>
          ))
        )}
      </View>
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
    paddingTop: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#e0e7ff',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: '#ffffff',
    marginTop: -20,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statCard: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  recentItemContent: {
    flex: 1,
  },
  recentItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  recentItemSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: 24,
  },
});
