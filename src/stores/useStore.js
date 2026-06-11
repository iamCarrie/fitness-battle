import { reactive, watch } from 'vue'

const TASK_LIBRARY = [
  // 飲食
  { id: 't1', category: '飲食', label: '喝水 ≥2500ml', points: 1 },
  { id: 't2', category: '飲食', label: '喝水 ≥3000ml', points: 2 },
  { id: 't3', category: '飲食', label: '蛋白質 ≥100g', points: 1 },
  { id: 't4', category: '飲食', label: '沒吃宵夜', points: 1 },
  { id: 't5', category: '飲食', label: '沒喝含糖飲料', points: 1 },
  { id: 't6', category: '飲食', label: '沒吃炸物', points: 1 },
  // 運動
  { id: 't7', category: '運動', label: '重訓 3次', points: 2 },
  { id: 't8', category: '運動', label: '重訓 4次', points: 3 },
  { id: 't9', category: '運動', label: '步數均 7000+', points: 1 },
  { id: 't10', category: '運動', label: '步數均 9000+', points: 2 },
  { id: 't11', category: '運動', label: '步數均 10000+', points: 3 },
  // 生活
  { id: 't12', category: '生活', label: '睡眠 ≥7小時', points: 1 },
  { id: 't13', category: '生活', label: '睡眠 ≥7.5小時', points: 2 },
  { id: 't14', category: '生活', label: '每天伸展10分鐘', points: 1 },
]

const BADGES = [
  { id: 'b1', icon: '🔥', label: '三週全勤', desc: '連續三週達成率 100%' },
  { id: 'b2', icon: '💧', label: '補水達人', desc: '連續 7 天喝水達標' },
  { id: 'b3', icon: '💪', label: '肌肉突破', desc: '肌肉量首次超過起始 +0.5kg' },
  { id: 'b4', icon: '🎯', label: '體脂初勝', desc: '體脂率首次低於起始 -1%' },
  { id: 'b5', icon: '⚡', label: '衝刺王', desc: 'Phase 3 每週執行率 ≥90%' },
  { id: 'b6', icon: '🏆', label: '完賽勇士', desc: '完成所有 12 週紀錄' },
]

const WEEKS = Array.from({ length: 12 }, (_, i) => {
  const start = new Date(2026, 5, 13 + i * 7)
  const end = new Date(2026, 5, 19 + i * 7)
  const fmt = d => `${d.getMonth() + 1}/${d.getDate()}`
  const phase = i < 4 ? 'P1' : i < 7 ? 'P2' : 'P3'
  const phaseLabel = phase === 'P1' ? '習慣建立' : phase === 'P2' ? '增肌強化' : '衝刺'
  return { week: i + 1, label: `W${i + 1}`, range: `${fmt(start)}–${fmt(end)}`, phase, phaseLabel }
})

function loadState() {
  try {
    const saved = localStorage.getItem('fitness-battle-v1')
    return saved ? JSON.parse(saved) : null
  } catch { return null }
}

const defaultState = {
  members: [],
  weeklyRecords: [], // { memberId, week, bodyFat, muscle, completedTasks, photoUrl, note, createdAt }
}

const state = reactive(loadState() || defaultState)

watch(state, () => {
  localStorage.setItem('fitness-battle-v1', JSON.stringify(state))
}, { deep: true })

// ── Members ──
function addMember({ name, startBodyFat, startMuscle, startWeight, trainingDays, selectedTasks, customTasks }) {
  const id = `m${Date.now()}`
  const targetBodyFat = Math.round(startBodyFat * 0.87 * 10) / 10
  const targetMuscle = Math.round((startMuscle + 1.5) * 10) / 10
  const startProtein = Math.round(startWeight * 1.8)
  const stepGoalEarly = trainingDays === 5 ? 8500 : trainingDays === 4 ? 8000 : 7500
  const stepGoalLate = trainingDays === 5 ? 10500 : trainingDays === 4 ? 10000 : 9500

  state.members.push({
    id, name, startBodyFat, startMuscle, startWeight, trainingDays,
    targetBodyFat, targetMuscle, startProtein, stepGoalEarly, stepGoalLate,
    selectedTasks, // array of task ids from library
    customTasks,   // array of { label, points }
    createdAt: Date.now(),
    color: COLORS[state.members.length % COLORS.length],
  })
  return id
}

function removeMember(id) {
  state.members = state.members.filter(m => m.id !== id)
  state.weeklyRecords = state.weeklyRecords.filter(r => r.memberId !== id)
}

// ── Records ──
function saveRecord({ memberId, week, bodyFat, muscle, completedTasks, photoUrl, note }) {
  const existing = state.weeklyRecords.findIndex(r => r.memberId === memberId && r.week === week)
  const record = { memberId, week, bodyFat: +bodyFat, muscle: +muscle, completedTasks, photoUrl: photoUrl || '', note: note || '', updatedAt: Date.now() }
  if (existing >= 0) state.weeklyRecords[existing] = record
  else state.weeklyRecords.push(record)
}

function getRecord(memberId, week) {
  return state.weeklyRecords.find(r => r.memberId === memberId && r.week === week) || null
}

// ── Scoring ──
function getMemberTaskList(member) {
  const libTasks = TASK_LIBRARY.filter(t => member.selectedTasks.includes(t.id))
  const custom = (member.customTasks || []).map((t, i) => ({ id: `c${i}`, ...t, category: '自訂' }))
  return [...libTasks, ...custom]
}

function calcWeekScore(member, week) {
  const record = getRecord(member.id, week)
  if (!record) return { total: 0, maxPossible: 0, pct: 0, bodyFatScore: 0, muscleScore: 0, taskScore: 0 }

  const tasks = getMemberTaskList(member)
  const maxPossible = tasks.reduce((s, t) => s + t.points, 0)

  // Task score
  const taskScore = tasks
    .filter(t => record.completedTasks?.includes(t.id))
    .reduce((s, t) => s + t.points, 0)

  // Body fat score (relative to start)
  let bodyFatScore = 0
  const prevRecord = week > 1 ? getRecord(member.id, week - 1) : null
  const prevFat = prevRecord?.bodyFat ?? member.startBodyFat
  if (prevFat && record.bodyFat) {
    const drop = (prevFat - record.bodyFat) / member.startBodyFat * 100
    bodyFatScore = drop >= 0.6 ? 3 : drop >= 0.3 ? 2 : drop > 0 ? 1 : 0
  }

  // Muscle score (relative to start)
  let muscleScore = 0
  const prevMuscle = prevRecord?.muscle ?? member.startMuscle
  if (prevMuscle && record.muscle) {
    const gain = (record.muscle - prevMuscle) / member.startMuscle * 100
    muscleScore = gain >= 0.4 ? 3 : gain >= 0.2 ? 2 : gain > 0 ? 1 : 0
  }

  const total = taskScore + bodyFatScore + muscleScore
  const pct = maxPossible > 0 ? Math.round(taskScore / maxPossible * 100) : 0
  return { total, maxPossible, pct, bodyFatScore, muscleScore, taskScore }
}

function getMemberTotalScore(member) {
  return Array.from({ length: 12 }, (_, i) => calcWeekScore(member, i + 1).total)
    .reduce((a, b) => a + b, 0)
}

function getMemberBadges(member) {
  const earned = []
  const records = state.weeklyRecords.filter(r => r.memberId === member.id).sort((a, b) => a.week - b.week)

  // b6 完賽
  if (records.length === 12) earned.push('b6')

  // b4 體脂初勝
  const firstFatWin = records.find(r => r.bodyFat && r.bodyFat < member.startBodyFat - 1)
  if (firstFatWin) earned.push('b4')

  // b3 肌肉突破
  const firstMuscleWin = records.find(r => r.muscle && r.muscle > member.startMuscle + 0.5)
  if (firstMuscleWin) earned.push('b3')

  // b1 連續三週全勤
  for (let i = 0; i <= records.length - 3; i++) {
    const three = [records[i], records[i + 1], records[i + 2]]
    if (three.every(r => {
      const tasks = getMemberTaskList(member)
      const max = tasks.reduce((s, t) => s + t.points, 0)
      const done = tasks.filter(t => r.completedTasks?.includes(t.id)).reduce((s, t) => s + t.points, 0)
      return max > 0 && done === max
    })) { earned.push('b1'); break }
  }

  return BADGES.filter(b => earned.includes(b.id))
}

const COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4']

export function useStore() {
  return {
    state,
    TASK_LIBRARY,
    BADGES,
    WEEKS,
    addMember,
    removeMember,
    saveRecord,
    getRecord,
    getMemberTaskList,
    calcWeekScore,
    getMemberTotalScore,
    getMemberBadges,
  }
}
