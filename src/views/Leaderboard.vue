<template>
  <div>
    <!-- 總排行 -->
    <div class="lb-header">
      <div>
        <h1 class="section-title" style="margin-bottom:4px">🏆 排行榜</h1>
        <p class="lb-subtitle">依累積總分排名 · 相對起點計分，公平競爭</p>
      </div>
      <div class="week-selector">
        <label style="margin:0;font-size:12px;color:#94A3B8">查看週次</label>
        <select v-model="selectedWeek" style="width:auto;padding:6px 10px;font-size:13px">
          <option value="0">全部累積</option>
          <option v-for="w in WEEKS" :key="w.week" :value="w.week">{{ w.label }} {{ w.range }}</option>
        </select>
      </div>
    </div>

    <!-- Empty -->
    <div v-if="!state.members.length" class="empty-state card">
      <div class="empty-icon">🏋️</div>
      <div class="empty-title">還沒有成員</div>
      <div class="empty-desc">先到「成員」頁面新增參賽者</div>
    </div>

    <!-- Ranking cards -->
    <div v-else class="lb-list">
      <div
        v-for="(item, idx) in rankedMembers"
        :key="item.member.id"
        class="lb-card card"
        :class="{ 'lb-card--top': idx === 0 }"
      >
        <div class="lb-rank">
          <span v-if="idx === 0" class="rank-crown">👑</span>
          <span v-else class="rank-num">{{ idx + 1 }}</span>
        </div>

        <div class="lb-avatar" :style="{ background: item.member.color + '20', color: item.member.color }">
          {{ item.member.name.charAt(0) }}
        </div>

        <div class="lb-info">
          <div class="lb-name">{{ item.member.name }}</div>
          <div class="lb-meta">
            <span>起始體脂 {{ item.member.startBodyFat }}%</span>
            <span>·</span>
            <span>目標 {{ item.member.targetBodyFat }}%</span>
            <span>·</span>
            <span>訓練 {{ item.member.trainingDays }}天/週</span>
          </div>
          <!-- Badges -->
          <div v-if="item.badges.length" class="lb-badges">
            <span v-for="b in item.badges" :key="b.id" class="achievement-badge" :title="b.desc">
              {{ b.icon }}
            </span>
          </div>
        </div>

        <div class="lb-scores">
          <div class="lb-score-main">
            <span class="score-num" :style="{ color: item.member.color }">{{ item.score }}</span>
            <span class="score-label">分</span>
          </div>
          <div class="lb-score-detail">
            <span>體脂 {{ item.scoreBreakdown.bodyFat }}</span>
            <span>肌肉 {{ item.scoreBreakdown.muscle }}</span>
            <span>任務 {{ item.scoreBreakdown.task }}</span>
          </div>
        </div>

        <div class="lb-progress-col">
          <div class="progress-label">
            <span>{{ item.completedWeeks }}/12 週</span>
            <span>{{ item.execRate }}% 達成</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: item.execRate + '%', background: item.member.color }"></div>
          </div>
        </div>

        <button class="btn btn-ghost btn-sm" @click="$emit('go-record', { memberId: item.member.id, week: currentWeek })">
          📝 記錄
        </button>
      </div>
    </div>

    <!-- Phase summary -->
    <div v-if="state.members.length" class="phase-summary">
      <h2 class="section-title" style="margin-top:32px">📊 階段積分</h2>
      <div class="phase-grid">
        <div v-for="phase in phases" :key="phase.id" class="phase-card card">
          <div class="phase-head">
            <span :class="['badge-tag', `badge-${phase.id.toLowerCase()}`]">{{ phase.id }}</span>
            <span class="phase-name">{{ phase.name }}</span>
            <span class="phase-weeks">W{{ phase.startWeek }}–W{{ phase.endWeek }}</span>
          </div>
          <div class="phase-rankings">
            <div v-for="(item, idx) in getPhaseRanking(phase)" :key="item.member.id" class="phase-rank-row">
              <span class="pr-rank">{{ idx + 1 }}</span>
              <span class="pr-dot" :style="{ background: item.member.color }"></span>
              <span class="pr-name">{{ item.member.name }}</span>
              <span class="pr-score">{{ item.score }}分</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStore } from '../stores/useStore'

const emit = defineEmits(['go-record'])
const { state, WEEKS, calcWeekScore, getMemberTotalScore, getMemberBadges } = useStore()

const selectedWeek = ref(0)
const currentWeek = computed(() => {
  const now = new Date()
  const start = new Date(2026, 5, 13)
  const diff = Math.floor((now - start) / (7 * 24 * 60 * 60 * 1000)) + 1
  return Math.max(1, Math.min(12, diff))
})

const phases = [
  { id: 'P1', name: '習慣建立', startWeek: 1, endWeek: 4 },
  { id: 'P2', name: '增肌強化', startWeek: 5, endWeek: 7 },
  { id: 'P3', name: '衝刺', startWeek: 8, endWeek: 12 },
]

function getMemberScore(member) {
  if (selectedWeek.value === 0) {
    return getMemberTotalScore(member)
  }
  return calcWeekScore(member, selectedWeek.value).total
}

function getScoreBreakdown(member) {
  const weeks = selectedWeek.value === 0
    ? Array.from({ length: 12 }, (_, i) => i + 1)
    : [selectedWeek.value]
  return weeks.reduce((acc, w) => {
    const s = calcWeekScore(member, w)
    acc.bodyFat += s.bodyFatScore
    acc.muscle += s.muscleScore
    acc.task += s.taskScore
    return acc
  }, { bodyFat: 0, muscle: 0, task: 0 })
}

function getExecRate(member) {
  const records = state.weeklyRecords.filter(r => r.memberId === member.id)
  if (!records.length) return 0
  const total = records.reduce((s, r) => {
    const sc = calcWeekScore(member, r.week)
    return s + sc.pct
  }, 0)
  return Math.round(total / records.length)
}

const rankedMembers = computed(() => {
  return state.members
    .map(member => ({
      member,
      score: getMemberScore(member),
      scoreBreakdown: getScoreBreakdown(member),
      completedWeeks: state.weeklyRecords.filter(r => r.memberId === member.id).length,
      execRate: getExecRate(member),
      badges: getMemberBadges(member),
    }))
    .sort((a, b) => b.score - a.score)
})

function getPhaseRanking(phase) {
  return state.members
    .map(member => ({
      member,
      score: Array.from({ length: phase.endWeek - phase.startWeek + 1 }, (_, i) =>
        calcWeekScore(member, phase.startWeek + i).total
      ).reduce((a, b) => a + b, 0)
    }))
    .sort((a, b) => b.score - a.score)
}
</script>

<style scoped>
.lb-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
.lb-subtitle { font-size: 13px; color: #94A3B8; }
.week-selector { display: flex; align-items: center; gap: 8px; }

.lb-list { display: flex; flex-direction: column; gap: 12px; }

.lb-card {
  display: flex; align-items: center; gap: 16px;
  transition: box-shadow 0.15s;
}
.lb-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
.lb-card--top { border-color: #FCD34D; background: linear-gradient(135deg, #FFFBEB 0%, #fff 60%); }

.lb-rank { width: 32px; text-align: center; flex-shrink: 0; }
.rank-crown { font-size: 24px; }
.rank-num { font-size: 18px; font-weight: 800; color: #CBD5E1; }

.lb-avatar {
  width: 44px; height: 44px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 700; flex-shrink: 0;
}

.lb-info { flex: 1; min-width: 0; }
.lb-name { font-size: 16px; font-weight: 700; color: #0F172A; }
.lb-meta { font-size: 12px; color: #94A3B8; display: flex; gap: 4px; flex-wrap: wrap; margin-top: 2px; }
.lb-badges { display: flex; gap: 4px; margin-top: 6px; }
.achievement-badge { font-size: 18px; cursor: default; }

.lb-scores { text-align: center; flex-shrink: 0; }
.score-num { font-size: 28px; font-weight: 800; }
.score-label { font-size: 13px; color: #94A3B8; }
.lb-score-detail { font-size: 11px; color: #CBD5E1; display: flex; gap: 6px; justify-content: center; margin-top: 2px; }

.lb-progress-col { width: 120px; flex-shrink: 0; }
.progress-label { display: flex; justify-content: space-between; font-size: 11px; color: #94A3B8; margin-bottom: 4px; }
.progress-bar { height: 6px; background: #F1F5F9; border-radius: 999px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 999px; transition: width 0.3s; }

.phase-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.phase-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.phase-name { font-weight: 600; font-size: 14px; }
.phase-weeks { font-size: 12px; color: #94A3B8; margin-left: auto; }
.phase-rankings { display: flex; flex-direction: column; gap: 8px; }
.phase-rank-row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.pr-rank { font-weight: 700; color: #CBD5E1; width: 16px; }
.pr-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.pr-name { flex: 1; font-weight: 500; }
.pr-score { font-weight: 700; color: #2563EB; }

@media (max-width: 600px) {
  .lb-card { flex-wrap: wrap; }
  .lb-progress-col { display: none; }
  .phase-grid { grid-template-columns: 1fr; }
}
</style>
