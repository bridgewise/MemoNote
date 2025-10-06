/*
  # 创建错题记录系统数据库结构

  ## 新建表
  
  ### 1. exams (试卷表)
  - `id` (uuid, 主键) - 试卷唯一标识
  - `name` (text) - 试卷名称
  - `subject` (text) - 科目
  - `score` (numeric) - 分数
  - `exam_date` (date) - 考试日期
  - `image_url` (text) - 扫描图片URL
  - `created_at` (timestamptz) - 创建时间
  - `updated_at` (timestamptz) - 更新时间

  ### 2. homeworks (作业表)
  - `id` (uuid, 主键) - 作业唯一标识
  - `subject` (text) - 科目
  - `homework_date` (date) - 作业日期
  - `image_url` (text) - 扫描图片URL
  - `created_at` (timestamptz) - 创建时间
  - `updated_at` (timestamptz) - 更新时间

  ### 3. mistakes (错题记录表)
  - `id` (uuid, 主键) - 错题唯一标识
  - `source_type` (text) - 来源类型 (exam/homework)
  - `source_id` (uuid) - 来源ID (关联exam或homework)
  - `question_number` (text) - 题号
  - `is_correct` (boolean) - 是否做对
  - `correct_solution` (text) - 正确解法
  - `student_answer` (text) - 学生答案
  - `notes` (text) - 备注
  - `created_at` (timestamptz) - 创建时间
  - `updated_at` (timestamptz) - 更新时间

  ## 安全性
  - 所有表启用RLS
  - 由于是学生个人使用，暂时允许所有操作（后续可添加用户认证）
*/

-- 创建试卷表
CREATE TABLE IF NOT EXISTS exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL,
  score numeric,
  exam_date date NOT NULL,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建作业表
CREATE TABLE IF NOT EXISTS homeworks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  homework_date date NOT NULL,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建错题记录表
CREATE TABLE IF NOT EXISTS mistakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL CHECK (source_type IN ('exam', 'homework')),
  source_id uuid NOT NULL,
  question_number text NOT NULL,
  is_correct boolean DEFAULT false,
  correct_solution text,
  student_answer text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_mistakes_source ON mistakes(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_mistakes_is_correct ON mistakes(is_correct);
CREATE INDEX IF NOT EXISTS idx_exams_date ON exams(exam_date);
CREATE INDEX IF NOT EXISTS idx_homeworks_date ON homeworks(homework_date);

-- 启用行级安全
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE homeworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE mistakes ENABLE ROW LEVEL SECURITY;

-- 创建策略（允许所有操作，适用于单用户学习应用）
CREATE POLICY "允许查看所有试卷"
  ON exams FOR SELECT
  USING (true);

CREATE POLICY "允许插入试卷"
  ON exams FOR INSERT
  WITH CHECK (true);

CREATE POLICY "允许更新试卷"
  ON exams FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "允许删除试卷"
  ON exams FOR DELETE
  USING (true);

CREATE POLICY "允许查看所有作业"
  ON homeworks FOR SELECT
  USING (true);

CREATE POLICY "允许插入作业"
  ON homeworks FOR INSERT
  WITH CHECK (true);

CREATE POLICY "允许更新作业"
  ON homeworks FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "允许删除作业"
  ON homeworks FOR DELETE
  USING (true);

CREATE POLICY "允许查看所有错题"
  ON mistakes FOR SELECT
  USING (true);

CREATE POLICY "允许插入错题"
  ON mistakes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "允许更新错题"
  ON mistakes FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "允许删除错题"
  ON mistakes FOR DELETE
  USING (true);