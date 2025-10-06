import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Modal, Alert } from 'react-native';
import { useState } from 'react';
import { Camera, FileText, BookOpen, X, Plus, Save } from 'lucide-react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { supabase } from '@/lib/supabase';

type ScanType = 'exam' | 'homework' | null;

export default function ScanScreen() {
  const [scanType, setScanType] = useState<ScanType>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [showForm, setShowForm] = useState(false);

  const [examForm, setExamForm] = useState({
    name: '',
    subject: '',
    score: '',
    exam_date: new Date().toISOString().split('T')[0],
  });

  const [homeworkForm, setHomeworkForm] = useState({
    subject: '',
    homework_date: new Date().toISOString().split('T')[0],
  });

  const [mistakes, setMistakes] = useState<Array<{
    question_number: string;
    is_correct: boolean;
    student_answer: string;
    correct_solution: string;
    notes: string;
  }>>([]);

  const handleSelectScanType = (type: 'exam' | 'homework') => {
    setScanType(type);
    setShowForm(true);
  };

  const handleOpenCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('需要相机权限', '请在设置中允许使用相机');
        return;
      }
    }
    setShowCamera(true);
  };

  const handleAddMistake = () => {
    setMistakes([
      ...mistakes,
      {
        question_number: '',
        is_correct: false,
        student_answer: '',
        correct_solution: '',
        notes: '',
      },
    ]);
  };

  const handleUpdateMistake = (index: number, field: string, value: string | boolean) => {
    const updated = [...mistakes];
    updated[index] = { ...updated[index], [field]: value };
    setMistakes(updated);
  };

  const handleRemoveMistake = (index: number) => {
    setMistakes(mistakes.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    try {
      if (scanType === 'exam') {
        if (!examForm.name || !examForm.subject) {
          Alert.alert('提示', '请填写试卷名称和科目');
          return;
        }

        const { data: exam, error: examError } = await supabase
          .from('exams')
          .insert({
            name: examForm.name,
            subject: examForm.subject,
            score: examForm.score ? parseFloat(examForm.score) : null,
            exam_date: examForm.exam_date,
          })
          .select()
          .single();

        if (examError) throw examError;

        if (mistakes.length > 0 && exam) {
          const mistakesData = mistakes.map((m) => ({
            source_type: 'exam',
            source_id: exam.id,
            question_number: m.question_number,
            is_correct: m.is_correct,
            student_answer: m.student_answer,
            correct_solution: m.correct_solution,
            notes: m.notes,
          }));

          const { error: mistakesError } = await supabase
            .from('mistakes')
            .insert(mistakesData);

          if (mistakesError) throw mistakesError;
        }

        Alert.alert('成功', '试卷记录已保存');
      } else if (scanType === 'homework') {
        if (!homeworkForm.subject) {
          Alert.alert('提示', '请填写作业科目');
          return;
        }

        const { data: homework, error: homeworkError } = await supabase
          .from('homeworks')
          .insert({
            subject: homeworkForm.subject,
            homework_date: homeworkForm.homework_date,
          })
          .select()
          .single();

        if (homeworkError) throw homeworkError;

        if (mistakes.length > 0 && homework) {
          const mistakesData = mistakes.map((m) => ({
            source_type: 'homework',
            source_id: homework.id,
            question_number: m.question_number,
            is_correct: m.is_correct,
            student_answer: m.student_answer,
            correct_solution: m.correct_solution,
            notes: m.notes,
          }));

          const { error: mistakesError } = await supabase
            .from('mistakes')
            .insert(mistakesData);

          if (mistakesError) throw mistakesError;
        }

        Alert.alert('成功', '作业记录已保存');
      }

      resetForm();
      setShowForm(false);
    } catch (error) {
      console.error('保存失败:', error);
      Alert.alert('错误', '保存失败，请重试');
    }
  };

  const resetForm = () => {
    setScanType(null);
    setExamForm({
      name: '',
      subject: '',
      score: '',
      exam_date: new Date().toISOString().split('T')[0],
    });
    setHomeworkForm({
      subject: '',
      homework_date: new Date().toISOString().split('T')[0],
    });
    setMistakes([]);
  };

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} facing="back">
          <View style={styles.cameraControls}>
            <TouchableOpacity
              style={styles.cameraCaptureButton}
              onPress={() => {
                setShowCamera(false);
                Alert.alert('提示', '图片已捕获，请手动填写信息');
              }}>
              <View style={styles.cameraCaptureInner} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cameraCloseButton}
              onPress={() => setShowCamera(false)}>
              <X size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </CameraView>
      </View>
    );
  }

  if (!showForm) {
    return (
      <View style={styles.container}>
        <View style={styles.selectContainer}>
          <Text style={styles.title}>选择扫描类型</Text>
          <Text style={styles.subtitle}>请选择要记录的内容类型</Text>

          <View style={styles.typeButtons}>
            <TouchableOpacity
              style={[styles.typeButton, { backgroundColor: '#2563eb' }]}
              onPress={() => handleSelectScanType('exam')}>
              <FileText size={48} color="#ffffff" />
              <Text style={styles.typeButtonText}>扫描试卷</Text>
              <Text style={styles.typeButtonSubtext}>记录考试试卷和错题</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.typeButton, { backgroundColor: '#16a34a' }]}
              onPress={() => handleSelectScanType('homework')}>
              <BookOpen size={48} color="#ffffff" />
              <Text style={styles.typeButtonText}>扫描作业</Text>
              <Text style={styles.typeButtonSubtext}>记录日常作业和错题</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.formContainer}>
        <View style={styles.formHeader}>
          <Text style={styles.formTitle}>
            {scanType === 'exam' ? '试卷信息' : '作业信息'}
          </Text>
          <TouchableOpacity onPress={() => handleOpenCamera()}>
            <Camera size={24} color="#2563eb" />
          </TouchableOpacity>
        </View>

        {scanType === 'exam' ? (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>试卷名称*</Text>
              <TextInput
                style={styles.input}
                placeholder="例如：期中考试数学试卷"
                value={examForm.name}
                onChangeText={(text) => setExamForm({ ...examForm, name: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>科目*</Text>
              <TextInput
                style={styles.input}
                placeholder="例如：数学"
                value={examForm.subject}
                onChangeText={(text) => setExamForm({ ...examForm, subject: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>分数</Text>
              <TextInput
                style={styles.input}
                placeholder="例如：95"
                keyboardType="numeric"
                value={examForm.score}
                onChangeText={(text) => setExamForm({ ...examForm, score: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>考试日期*</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={examForm.exam_date}
                onChangeText={(text) => setExamForm({ ...examForm, exam_date: text })}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>科目*</Text>
              <TextInput
                style={styles.input}
                placeholder="例如：语文"
                value={homeworkForm.subject}
                onChangeText={(text) => setHomeworkForm({ ...homeworkForm, subject: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>作业日期*</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={homeworkForm.homework_date}
                onChangeText={(text) => setHomeworkForm({ ...homeworkForm, homework_date: text })}
              />
            </View>
          </>
        )}

        <View style={styles.mistakesSection}>
          <View style={styles.mistakesHeader}>
            <Text style={styles.sectionTitle}>题目记录</Text>
            <TouchableOpacity onPress={handleAddMistake} style={styles.addButton}>
              <Plus size={20} color="#ffffff" />
              <Text style={styles.addButtonText}>添加题目</Text>
            </TouchableOpacity>
          </View>

          {mistakes.map((mistake, index) => (
            <View key={index} style={styles.mistakeCard}>
              <View style={styles.mistakeHeader}>
                <Text style={styles.mistakeTitle}>题目 {index + 1}</Text>
                <TouchableOpacity onPress={() => handleRemoveMistake(index)}>
                  <X size={20} color="#dc2626" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>题号</Text>
                <TextInput
                  style={styles.input}
                  placeholder="例如：1、2(1)"
                  value={mistake.question_number}
                  onChangeText={(text) => handleUpdateMistake(index, 'question_number', text)}
                />
              </View>

              <View style={styles.checkboxGroup}>
                <TouchableOpacity
                  style={styles.checkbox}
                  onPress={() => handleUpdateMistake(index, 'is_correct', !mistake.is_correct)}>
                  <View style={[styles.checkboxBox, mistake.is_correct && styles.checkboxBoxChecked]}>
                    {mistake.is_correct && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxLabel}>做对了</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>我的答案</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="输入你的答案"
                  multiline
                  numberOfLines={2}
                  value={mistake.student_answer}
                  onChangeText={(text) => handleUpdateMistake(index, 'student_answer', text)}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>正确解法</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="输入正确的解答过程"
                  multiline
                  numberOfLines={3}
                  value={mistake.correct_solution}
                  onChangeText={(text) => handleUpdateMistake(index, 'correct_solution', text)}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>备注</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="记录易错点、知识点等"
                  multiline
                  numberOfLines={2}
                  value={mistake.notes}
                  onChangeText={(text) => handleUpdateMistake(index, 'notes', text)}
                />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => {
              resetForm();
              setShowForm(false);
            }}>
            <Text style={styles.cancelButtonText}>取消</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleSave}>
            <Save size={20} color="#ffffff" />
            <Text style={styles.saveButtonText}>保存</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  selectContainer: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  typeButtons: {
    gap: 16,
  },
  typeButton: {
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
  },
  typeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  typeButtonSubtext: {
    fontSize: 14,
    color: '#e0e7ff',
  },
  formContainer: {
    padding: 16,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  mistakesSection: {
    marginTop: 24,
  },
  mistakesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  mistakeCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  mistakeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mistakeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  checkboxGroup: {
    marginBottom: 16,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#374151',
  },
  bottomButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 32,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  cancelButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  saveButton: {
    backgroundColor: '#2563eb',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 40,
  },
  cameraCaptureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#e5e7eb',
  },
  cameraCaptureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563eb',
  },
  cameraCloseButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 24,
  },
});
