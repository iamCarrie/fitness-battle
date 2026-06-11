<template>
  <div>
    <div class="members-header">
      <h1 class="section-title" style="margin-bottom:0">👥 成員管理</h1>
      <button class="btn btn-primary" @click="showForm = !showForm">
        {{ showForm ? '✕ 取消' : '＋ 新增成員' }}
      </button>
    </div>

    <!-- Add form -->
    <div v-if="showForm" class="card add-form">
      <h2 style="font-size:15px;font-weight:700;margin-bottom:20px">新增參賽成員</h2>

      <!-- Step 1: Basic info -->
      <div class="form-section">
        <div class="form-section-title">① 基本資料</div>
        <div class="form-row cols-2">
          <div>
            <label>名稱 / 暱稱</label>
            <input v-model="form.name" placeholder="例：小美" />
          </div>
          <div>
            <label>每週訓練天數</label>
            <select v-model="form.trainingDays">
              <option :value="3">3 天</option>
              <option :value="4">4 天</option>
              <option :value="5">5 天</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Step 2: Body data -->
      <div class="form-section">
        <div class="form-section-title">② 起始身體數據（填完後目標自動計算）</div>
        <div class="form-row cols-3">
          <div>
            <label>體脂率 %</label>
            <input v-model="form.startBodyFat" type="number" step="0.1" placeholder="例：26.4" />
          </div>
          <div>
            <label>骨骼肌量 kg</label>
            <input v-model="form.startMuscle" type="number" step="0.1" placeholder="例：21.5" />
          </div>
          <div>
            <label>體重 kg</label>
            <input v-model="form.startWeight" type="number" step="0.1" placeholder="例：57.2" />
          </div>
        </div>

        <!-- Auto targets -->
        <div v-if="autoTargets" class="auto-targets">
          <div class="target-item">
            <span class="target-label">目標體脂</span>
            <span class="target-value">{{ autoTargets.fat }}%</span>
          </div>
          <div class="target-item">
            <span class="target-label">目標肌肉</span>
            <span class="target-value">{{ autoTargets.muscle }}kg</span>
          </div>
          <div class="target-item">
            <span class="target-label">起始蛋白質</span>
            <span class="target-value">{{ autoTargets.protein }}g/天</span>
          </div>
          <div class="target-item">
            <span class="target-label">步數目標（初/末）</span>
            <span class="target-value">{{ autoTargets.stepEarly }}→{{ autoTargets.stepLate }}</span>
          </div>
        </div>
      </div>

      <!-- Step 3: Task selection -->
      <div class="form-section">
        <div class="form-section-title">③ 選擇個人每週任務（可複選，不同人任務可不同）</div>
        <div v-for="(group, cat) in groupedTasks" :key="cat" class="task-group">
          <div class="task-cat-title">{{ cat }}</div>
          <div class="task-grid">
            <label
              v-for="task in group" :key="task.id"
              class="task-option"
              :class="{ selected: form.selectedTasks.includes(task.id) }"
            >
              <input
                type="checkbox"
                :value="task.id"
                v-model="form.selectedTasks"
                style="display:none"
              />
              <span class="task-label-text">{{ task.label }}</span>
              <span class="task-pts">+{{ task.points }}分</span>
            </label>
          </div>
        </div>

        <!-- Custom tasks -->
        <div class="task-cat-title" style="margin-top:12px">自訂任務</div>
        <div v-for="(ct, i) in form.customTasks" :key="i" class="custom-task-row">
          <input v-model="ct.label" placeholder="任務名稱" style="flex:1" />
          <input v-model.number="ct.points" type="number" min="1" max="5" placeholder="分" style="width:60px" />
          <button class="btn btn-danger btn-sm" @click="form.customTasks.splice(i, 1)">✕</button>
        </div>
        <button class="btn btn-ghost btn-sm" style="margin-top:8px" @click="form.customTasks.push({ label: '', points: 1 })">
          ＋ 新增自訂任務
        </button>
      </div>

      <div class="form-actions">
        <button class="btn btn-ghost" @click="showForm = false">取消</button>
        <button class="btn btn-primary" :disabled="!canSubmit" @click="submit">
          ✓ 新增成員
        </button>
      </div>
    </div>

    <!-- Member list -->
    <div v-if="!state.members.length && !showForm" class="empty-state card">
      <div class="empty-icon">👤</div>
      <div class="empty-title">還沒有成員</div>
      <div class="empty-desc">點擊右上角「新增成員」開始</div>
    </div>

    <div class="member-list">
      <div v-for="member in state.members" :key="member.id" class="member-card card">
        <div class="mc-top">
          <div class="mc-avatar" :style="{ background: member.color + '20', color: member.color }">
            {{ member.name.charAt(0) }}
          </div>
          <div class="mc-info">
            <div class="mc-name">{{ member.name }}</div>
            <div class="mc-sub">訓練 {{ member.trainingDays }}天/週 · {{ getMemberTaskList(member).length }} 個任務</div>
          </div>
          <button class="btn btn-danger btn-sm" @click="confirmRemove(member)">移除</button>
        </div>

        <!-- Stats -->
        <div class="mc-stats">
          <div class="mc-stat">
            <span class="stat-label">起始體脂</span>
            <span class="stat-val">{{ member.startBodyFat }}%</span>
          </div>
          <span class="stat-arrow">→</span>
          <div class="mc-stat">
            <span class="stat-label">目標體脂</span>
            <span class="stat-val target">{{ member.targetBodyFat }}%</span>
          </div>
          <div class="mc-stat" style="margin-left:16px">
            <span class="stat-label">起始肌肉</span>
            <span class="stat-val">{{ member.startMuscle }}kg</span>
          </div>
          <span class="stat-arrow">→</span>
          <div class="mc-stat">
            <span class="stat-label">目標肌肉</span>
            <span class="stat-val target">{{ member.targetMuscle }}kg</span>
          </div>
        </div>

        <!-- Tasks -->
        <div class="mc-tasks">
          <span
            v-for="task in getMemberTaskList(member)" :key="task.id"
            class="task-chip"
          >{{ task.label }} <b>+{{ task.points }}</b></span>
        </div>

        <!-- Week buttons -->
        <div class="mc-weeks">
          <span class="weeks-label">週紀錄：</span>
          <button
            v-for="w in 12" :key="w"
            class="week-btn"
            :class="{
              'week-done': hasRecord(member.id, w),
              'week-current': w === currentWeek
            }"
            @click="$emit('go-record', { memberId: member.id, week: w })"
          >W{{ w }}</button>
        </div>

        <!-- Badges -->
        <div v-if="getMemberBadges(member).length" class="mc-badges">
          <span
            v-for="b in getMemberBadges(member)" :key="b.id"
            class="mc-badge"
            :title="b.desc"
          >{{ b.icon }} {{ b.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStore } from '../stores/useStore'

const emit = defineEmits(['go-record'])
const { state, TASK_LIBRARY, addMember, removeMember, getMemberTaskList, getMemberBadges } = useStore()

const showForm = ref(false)
const form = ref({
  name: '',
  trainingDays: 3,
  startBodyFat: '',
  startMuscle: '',
  startWeight: '',
  selectedTasks: [],
  customTasks: [],
})

const groupedTasks = computed(() => {
  return TASK_LIBRARY.reduce((acc, t) => {
    if (!acc[t.category]) acc[t.category] = []
    acc[t.category].push(t)
    return acc
  }, {})
})

const autoTargets = computed(() => {
  const fat = parseFloat(form.value.startBodyFat)
  const muscle = parseFloat(form.value.startMuscle)
  const weight = parseFloat(form.value.startWeight)
  if (!fat || !muscle || !weight) return null
  const days = form.value.trainingDays
  return {
    fat: Math.round(fat * 0.87 * 10) / 10,
    muscle: Math.round((muscle + 1.5) * 10) / 10,
    protein: Math.round(weight * 1.8),
    stepEarly: days === 5 ? 8500 : days === 4 ? 8000 : 7500,
    stepLate: days === 5 ? 10500 : days === 4 ? 10000 : 9500,
  }
})

const canSubmit = computed(() => {
  return form.value.name.trim() &&
    form.value.startBodyFat &&
    form.value.startMuscle &&
    form.value.startWeight &&
    form.value.selectedTasks.length > 0
})

function submit() {
  if (!canSubmit.value) return
  addMember({
    name: form.value.name.trim(),
    trainingDays: form.value.trainingDays,
    startBodyFat: +form.value.startBodyFat,
    startMuscle: +form.value.startMuscle,
    startWeight: +form.value.startWeight,
    selectedTasks: form.value.selectedTasks,
    customTasks: form.value.customTasks.filter(t => t.label.trim()),
  })
  form.value = { name: '', trainingDays: 3, startBodyFat: '', startMuscle: '', startWeight: '', selectedTasks: [], customTasks: [] }
  showForm.value = false
}

function confirmRemove(member) {
  if (confirm(`確定移除「${member.name}」？所有週紀錄也會一併刪除。`)) {
    removeMember(member.id)
  }
}

function hasRecord(memberId, week) {
  return state.weeklyRecords.some(r => r.memberId === memberId && r.week === week)
}

const currentWeek = computed(() => {
  const now = new Date()
  const start = new Date(2026, 5, 13)
  const diff = Math.floor((now - start) / (7 * 24 * 60 * 60 * 1000)) + 1
  return Math.max(1, Math.min(12, diff))
})
</script>

<style scoped>
.members-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }

.add-form { margin-bottom: 24px; }
.form-section { margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #F1F5F9; }
.form-section:last-of-type { border-bottom: none; }
.form-section-title { font-size: 13px; font-weight: 700; color: #2563EB; margin-bottom: 12px; }

.auto-targets {
  display: flex; gap: 20px; flex-wrap: wrap;
  margin-top: 12px; padding: 12px 16px;
  background: #F0FDF4; border-radius: 8px; border: 1px solid #BBF7D0;
}
.target-item { display: flex; flex-direction: column; gap: 2px; }
.target-label { font-size: 11px; color: #16A34A; font-weight: 600; }
.target-value { font-size: 15px; font-weight: 700; color: #15803D; }

.task-group { margin-bottom: 12px; }
.task-cat-title { font-size: 12px; font-weight: 700; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
.task-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.task-option {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 8px; border: 1.5px solid #E2E8F0;
  cursor: pointer; transition: all 0.15s; background: #fff;
  font-size: 13px;
}
.task-option:hover { border-color: #93C5FD; background: #EFF6FF; }
.task-option.selected { border-color: #2563EB; background: #EFF6FF; }
.task-label-text { color: #334155; }
.task-pts { color: #2563EB; font-weight: 700; }

.custom-task-row { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
.form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }

.member-list { display: flex; flex-direction: column; gap: 16px; }
.member-card { display: flex; flex-direction: column; gap: 14px; }

.mc-top { display: flex; align-items: center; gap: 12px; }
.mc-avatar { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; flex-shrink: 0; }
.mc-info { flex: 1; }
.mc-name { font-size: 16px; font-weight: 700; }
.mc-sub { font-size: 12px; color: #94A3B8; margin-top: 2px; }

.mc-stats { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mc-stat { display: flex; flex-direction: column; gap: 1px; }
.stat-label { font-size: 11px; color: #94A3B8; }
.stat-val { font-size: 15px; font-weight: 700; color: #334155; }
.stat-val.target { color: #16A34A; }
.stat-arrow { color: #CBD5E1; font-size: 18px; }

.mc-tasks { display: flex; flex-wrap: wrap; gap: 6px; }
.task-chip { font-size: 12px; background: #F1F5F9; padding: 3px 8px; border-radius: 6px; color: #475569; }
.task-chip b { color: #2563EB; }

.mc-weeks { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.weeks-label { font-size: 12px; color: #94A3B8; flex-shrink: 0; }
.week-btn {
  width: 32px; height: 28px; border-radius: 6px; border: 1.5px solid #E2E8F0;
  background: #fff; font-size: 11px; font-weight: 600; color: #94A3B8;
  cursor: pointer; transition: all 0.15s;
}
.week-btn:hover { border-color: #93C5FD; color: #2563EB; }
.week-btn.week-done { background: #DCFCE7; border-color: #86EFAC; color: #16A34A; }
.week-btn.week-current { border-color: #2563EB; color: #2563EB; font-weight: 800; }

.mc-badges { display: flex; flex-wrap: wrap; gap: 6px; }
.mc-badge { font-size: 12px; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 6px; padding: 3px 8px; color: #92400E; }
</style>
