<template>
  <div>
    <h1 class="section-title">📝 週紀錄</h1>

    <!-- No members -->
    <div v-if="!state.members.length" class="empty-state card">
      <div class="empty-icon">📋</div>
      <div class="empty-title">還沒有成員</div>
      <div class="empty-desc">先到「成員」頁面新增參賽者</div>
    </div>

    <template v-else>
      <!-- Selectors -->
      <div class="selectors card">
        <div class="selector-row">
          <div class="selector-group">
            <label>成員</label>
            <div class="member-tabs">
              <button
                v-for="m in state.members" :key="m.id"
                class="member-tab"
                :class="{ active: selectedMemberId === m.id }"
                :style="selectedMemberId === m.id ? { background: m.color + '20', borderColor: m.color, color: m.color } : {}"
                @click="selectedMemberId = m.id"
              >{{ m.name }}</button>
            </div>
          </div>
          <div class="selector-group">
            <label>週次</label>
            <div class="week-tabs">
              <button
                v-for="w in WEEKS" :key="w.week"
                class="week-tab"
                :class="{
                  active: selectedWeek === w.week,
                  done: hasRecord(selectedMemberId, w.week)
                }"
                @click="selectedWeek = w.week"
              >
                <span>{{ w.label }}</span>
                <span class="wt-range">{{ w.range }}</span>
                <span v-if="hasRecord(selectedMemberId, w.week)" class="wt-done">✓</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Record form -->
      <div v-if="selectedMember" class="record-area">
        <div class="record-week-info">
          <div>
            <span class="rw-label">{{ selectedMember.name }}</span>
            <span class="rw-sep">·</span>
            <span class="rw-week">W{{ selectedWeek }}</span>
            <span class="rw-range">{{ currentWeekInfo?.range }}</span>
          </div>
          <span :class="['badge-tag', `badge-${currentWeekInfo?.phase?.toLowerCase()}`]">
            {{ currentWeekInfo?.phase }} {{ currentWeekInfo?.phaseLabel }}
          </span>
        </div>

        <div class="record-grid">
          <!-- Left: body data + tasks -->
          <div class="record-left">
            <!-- Body data -->
            <div class="card record-section">
              <div class="rs-title">📊 身體數據</div>
              <div class="form-row cols-2">
                <div>
                  <label>本週體脂率 %</label>
                  <input v-model="form.bodyFat" type="number" step="0.1" :placeholder="`起始 ${selectedMember.startBodyFat}%`" />
                </div>
                <div>
                  <label>本週骨骼肌量 kg</label>
                  <input v-model="form.muscle" type="number" step="0.1" :placeholder="`起始 ${selectedMember.startMuscle}kg`" />
                </div>
              </div>
              <!-- Comparison -->
              <div v-if="prevRecord || selectedWeek === 1" class="body-compare">
                <div class="compare-item" v-if="form.bodyFat">
                  <span class="compare-label">體脂變化</span>
                  <span class="compare-val" :class="fatDiff < 0 ? 'good' : 'bad'">
                    {{ fatDiff > 0 ? '+' : '' }}{{ fatDiff }}%
                  </span>
                </div>
                <div class="compare-item" v-if="form.muscle">
                  <span class="compare-label">肌肉變化</span>
                  <span class="compare-val" :class="muscleDiff > 0 ? 'good' : 'bad'">
                    {{ muscleDiff > 0 ? '+' : '' }}{{ muscleDiff }}kg
                  </span>
                </div>
              </div>
            </div>

            <!-- Tasks -->
            <div class="card record-section">
              <div class="rs-title">✅ 本週任務完成情況</div>
              <div class="task-checklist">
                <label
                  v-for="task in memberTasks" :key="task.id"
                  class="task-check-item"
                  :class="{ checked: form.completedTasks.includes(task.id) }"
                >
                  <input
                    type="checkbox"
                    :value="task.id"
                    v-model="form.completedTasks"
                    style="display:none"
                  />
                  <span class="check-box">{{ form.completedTasks.includes(task.id) ? '✓' : '' }}</span>
                  <span class="check-label">{{ task.label }}</span>
                  <span class="check-pts">+{{ task.points }}分</span>
                </label>
              </div>
              <div class="task-progress">
                <span>已完成 {{ form.completedTasks.length }}/{{ memberTasks.length }}</span>
                <span>任務分 {{ taskScore }}/{{ maxTaskScore }} 分</span>
              </div>
            </div>

            <!-- Note -->
            <div class="card record-section">
              <div class="rs-title">📝 本週感想</div>
              <textarea v-model="form.note" rows="3" placeholder="這週怎麼樣？有什麼心得或遇到的困難？"></textarea>
            </div>
          </div>

          <!-- Right: score preview + photo -->
          <div class="record-right">
            <!-- Score preview -->
            <div class="card record-section">
              <div class="rs-title">🎯 本週積分預覽</div>
              <div class="score-preview">
                <div class="sp-row">
                  <span class="sp-label">體脂分</span>
                  <div class="sp-dots">
                    <span v-for="i in 3" :key="i" class="sp-dot" :class="{ active: i <= previewScore.bodyFatScore }">●</span>
                  </div>
                  <span class="sp-val">{{ previewScore.bodyFatScore }}</span>
                </div>
                <div class="sp-row">
                  <span class="sp-label">肌肉分</span>
                  <div class="sp-dots">
                    <span v-for="i in 3" :key="i" class="sp-dot" :class="{ active: i <= previewScore.muscleScore }">●</span>
                  </div>
                  <span class="sp-val">{{ previewScore.muscleScore }}</span>
                </div>
                <div class="sp-row">
                  <span class="sp-label">任務分</span>
                  <div class="sp-dots">
                    <span v-for="i in maxTaskScore" :key="i" class="sp-dot" :class="{ active: i <= taskScore }">●</span>
                  </div>
                  <span class="sp-val">{{ taskScore }}</span>
                </div>
                <div class="sp-total">
                  <span>本週總分</span>
                  <span class="sp-total-num">{{ previewScore.total }}</span>
                </div>
              </div>
            </div>

            <!-- Photo upload -->
            <div class="card record-section">
              <div class="rs-title">📸 進度照片</div>
              <div
                class="photo-upload"
                :class="{ 'has-photo': form.photoUrl }"
                @click="triggerUpload"
                @dragover.prevent
                @drop.prevent="handleDrop"
              >
                <img v-if="form.photoUrl" :src="form.photoUrl" class="photo-preview" />
                <div v-else class="photo-placeholder">
                  <span class="photo-icon">📷</span>
                  <span>點擊或拖曳上傳</span>
                  <span class="photo-sub">JPG / PNG，建議正面照</span>
                </div>
                <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="handleFile" />
              </div>
              <button v-if="form.photoUrl" class="btn btn-ghost btn-sm" style="margin-top:8px" @click="form.photoUrl = ''">
                ✕ 移除照片
              </button>
            </div>

            <!-- Previous record -->
            <div v-if="prevRecord" class="card record-section prev-record">
              <div class="rs-title">⏮ 上週數據</div>
              <div class="prev-stats">
                <div><span>體脂</span><b>{{ prevRecord.bodyFat }}%</b></div>
                <div><span>肌肉</span><b>{{ prevRecord.muscle }}kg</b></div>
              </div>
              <img v-if="prevRecord.photoUrl" :src="prevRecord.photoUrl" class="prev-photo" />
            </div>
          </div>
        </div>

        <div class="record-actions">
          <button class="btn btn-primary" @click="saveRecord">
            💾 儲存本週紀錄
          </button>
          <span v-if="saveMsg" class="save-msg">{{ saveMsg }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useStore } from '../stores/useStore'

const props = defineProps({
  initMemberId: String,
  initWeek: Number,
})

const { state, WEEKS, getMemberTaskList, calcWeekScore, getRecord, saveRecord: storeSaveRecord } = useStore()

const selectedMemberId = ref(props.initMemberId || (state.members[0]?.id ?? ''))
const selectedWeek = ref(props.initWeek || 1)
const fileInput = ref(null)
const saveMsg = ref('')

watch(() => props.initMemberId, v => { if (v) selectedMemberId.value = v })
watch(() => props.initWeek, v => { if (v) selectedWeek.value = v })

const form = ref({ bodyFat: '', muscle: '', completedTasks: [], photoUrl: '', note: '' })

const selectedMember = computed(() => state.members.find(m => m.id === selectedMemberId.value))
const currentWeekInfo = computed(() => WEEKS.find(w => w.week === selectedWeek.value))
const memberTasks = computed(() => selectedMember.value ? getMemberTaskList(selectedMember.value) : [])
const prevRecord = computed(() => selectedWeek.value > 1 ? getRecord(selectedMemberId.value, selectedWeek.value - 1) : null)

// Load existing record when member/week changes
watch([selectedMemberId, selectedWeek], () => {
  const existing = getRecord(selectedMemberId.value, selectedWeek.value)
  if (existing) {
    form.value = {
      bodyFat: existing.bodyFat || '',
      muscle: existing.muscle || '',
      completedTasks: [...(existing.completedTasks || [])],
      photoUrl: existing.photoUrl || '',
      note: existing.note || '',
    }
  } else {
    form.value = { bodyFat: '', muscle: '', completedTasks: [], photoUrl: '', note: '' }
  }
}, { immediate: true })

const prevBodyFat = computed(() => {
  if (selectedWeek.value === 1) return selectedMember.value?.startBodyFat
  return prevRecord.value?.bodyFat ?? selectedMember.value?.startBodyFat
})
const prevMuscle = computed(() => {
  if (selectedWeek.value === 1) return selectedMember.value?.startMuscle
  return prevRecord.value?.muscle ?? selectedMember.value?.startMuscle
})

const fatDiff = computed(() => {
  if (!form.value.bodyFat || !prevBodyFat.value) return 0
  return Math.round((form.value.bodyFat - prevBodyFat.value) * 10) / 10
})
const muscleDiff = computed(() => {
  if (!form.value.muscle || !prevMuscle.value) return 0
  return Math.round((form.value.muscle - prevMuscle.value) * 10) / 10
})

const maxTaskScore = computed(() => memberTasks.value.reduce((s, t) => s + t.points, 0))
const taskScore = computed(() =>
  memberTasks.value.filter(t => form.value.completedTasks.includes(t.id)).reduce((s, t) => s + t.points, 0)
)

const previewScore = computed(() => {
  if (!selectedMember.value) return { bodyFatScore: 0, muscleScore: 0, total: 0 }
  const fat = +form.value.bodyFat
  const muscle = +form.value.muscle
  let bodyFatScore = 0, muscleScore = 0

  if (fat && prevBodyFat.value && selectedMember.value.startBodyFat) {
    const drop = (prevBodyFat.value - fat) / selectedMember.value.startBodyFat * 100
    bodyFatScore = drop >= 0.6 ? 3 : drop >= 0.3 ? 2 : drop > 0 ? 1 : 0
  }
  if (muscle && prevMuscle.value && selectedMember.value.startMuscle) {
    const gain = (muscle - prevMuscle.value) / selectedMember.value.startMuscle * 100
    muscleScore = gain >= 0.4 ? 3 : gain >= 0.2 ? 2 : gain > 0 ? 1 : 0
  }
  return { bodyFatScore, muscleScore, taskScore: taskScore.value, total: bodyFatScore + muscleScore + taskScore.value }
})

function hasRecord(memberId, week) {
  return state.weeklyRecords.some(r => r.memberId === memberId && r.week === week)
}

function triggerUpload() { fileInput.value?.click() }

function handleFile(e) {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = ev => { form.value.photoUrl = ev.target.result }
  reader.readAsDataURL(file)
}

function handleDrop(e) {
  const file = e.dataTransfer.files[0]
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = ev => { form.value.photoUrl = ev.target.result }
  reader.readAsDataURL(file)
}

function saveRecord() {
  if (!selectedMemberId.value) return
  storeSaveRecord({
    memberId: selectedMemberId.value,
    week: selectedWeek.value,
    bodyFat: form.value.bodyFat,
    muscle: form.value.muscle,
    completedTasks: form.value.completedTasks,
    photoUrl: form.value.photoUrl,
    note: form.value.note,
  })
  saveMsg.value = '✓ 已儲存！'
  setTimeout(() => saveMsg.value = '', 2500)
}
</script>

<style scoped>
.selectors { margin-bottom: 20px; }
.selector-row { display: flex; flex-direction: column; gap: 16px; }
.selector-group { display: flex; flex-direction: column; gap: 8px; }

.member-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.member-tab {
  padding: 7px 16px; border-radius: 8px; border: 1.5px solid #E2E8F0;
  background: #fff; font-size: 14px; font-weight: 600; color: #64748B; cursor: pointer;
  transition: all 0.15s;
}
.member-tab:hover { border-color: #93C5FD; }
.member-tab.active { font-weight: 700; }

.week-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.week-tab {
  display: flex; flex-direction: column; align-items: center;
  padding: 6px 8px; min-width: 48px; border-radius: 8px;
  border: 1.5px solid #E2E8F0; background: #fff;
  font-size: 12px; font-weight: 600; color: #64748B; cursor: pointer;
  transition: all 0.15s; position: relative;
}
.week-tab:hover { border-color: #93C5FD; color: #2563EB; }
.week-tab.active { border-color: #2563EB; color: #2563EB; background: #EFF6FF; }
.week-tab.done { background: #F0FDF4; border-color: #86EFAC; }
.wt-range { font-size: 9px; color: #CBD5E1; font-weight: 400; }
.wt-done { font-size: 10px; color: #16A34A; position: absolute; top: 2px; right: 4px; }

.record-week-info {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 16px; flex-wrap: wrap; gap: 8px;
}
.rw-label { font-size: 18px; font-weight: 700; }
.rw-sep { color: #CBD5E1; margin: 0 6px; }
.rw-week { font-size: 18px; font-weight: 700; color: #2563EB; }
.rw-range { font-size: 13px; color: #94A3B8; margin-left: 6px; }

.record-grid { display: grid; grid-template-columns: 1fr 320px; gap: 16px; }
.record-section { margin-bottom: 0; }
.record-left, .record-right { display: flex; flex-direction: column; gap: 16px; }
.rs-title { font-size: 13px; font-weight: 700; color: #475569; margin-bottom: 12px; }

.body-compare { display: flex; gap: 20px; margin-top: 12px; padding: 10px 14px; background: #F8FAFC; border-radius: 8px; }
.compare-item { display: flex; gap: 8px; align-items: center; }
.compare-label { font-size: 12px; color: #94A3B8; }
.compare-val { font-size: 15px; font-weight: 700; }
.compare-val.good { color: #16A34A; }
.compare-val.bad { color: #DC2626; }

.task-checklist { display: flex; flex-direction: column; gap: 6px; }
.task-check-item {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 12px; border-radius: 8px; border: 1.5px solid #E2E8F0;
  cursor: pointer; transition: all 0.15s;
}
.task-check-item:hover { background: #F8FAFC; }
.task-check-item.checked { background: #F0FDF4; border-color: #86EFAC; }
.check-box {
  width: 22px; height: 22px; border-radius: 6px; border: 1.5px solid #CBD5E1;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700; color: #16A34A; flex-shrink: 0;
  background: #fff; transition: all 0.15s;
}
.task-check-item.checked .check-box { background: #DCFCE7; border-color: #16A34A; }
.check-label { flex: 1; font-size: 13px; color: #334155; }
.check-pts { font-size: 12px; font-weight: 700; color: #2563EB; }
.task-progress { display: flex; justify-content: space-between; margin-top: 10px; font-size: 12px; color: #94A3B8; padding-top: 10px; border-top: 1px solid #F1F5F9; }

.score-preview { display: flex; flex-direction: column; gap: 10px; }
.sp-row { display: flex; align-items: center; gap: 8px; }
.sp-label { font-size: 13px; color: #64748B; width: 50px; flex-shrink: 0; }
.sp-dots { display: flex; gap: 4px; flex: 1; }
.sp-dot { font-size: 14px; color: #E2E8F0; transition: color 0.15s; }
.sp-dot.active { color: #2563EB; }
.sp-val { font-size: 15px; font-weight: 700; color: #334155; width: 20px; text-align: right; }
.sp-total { display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid #F1F5F9; margin-top: 4px; font-size: 14px; font-weight: 600; }
.sp-total-num { font-size: 28px; font-weight: 800; color: #2563EB; }

.photo-upload {
  border: 2px dashed #E2E8F0; border-radius: 10px; padding: 20px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: all 0.15s; min-height: 140px;
}
.photo-upload:hover { border-color: #93C5FD; background: #F8FAFF; }
.photo-upload.has-photo { padding: 0; border-style: solid; }
.photo-preview { width: 100%; border-radius: 8px; max-height: 200px; object-fit: cover; }
.photo-placeholder { display: flex; flex-direction: column; align-items: center; gap: 6px; color: #94A3B8; }
.photo-icon { font-size: 32px; }
.photo-placeholder span { font-size: 13px; }
.photo-sub { font-size: 11px; }

.prev-record { background: #FAFAFA; }
.prev-stats { display: flex; gap: 20px; font-size: 13px; color: #94A3B8; margin-bottom: 8px; }
.prev-stats b { color: #475569; font-size: 15px; margin-left: 4px; }
.prev-photo { width: 100%; border-radius: 6px; max-height: 120px; object-fit: cover; margin-top: 8px; }

.record-actions { display: flex; align-items: center; gap: 12px; margin-top: 20px; }
.save-msg { font-size: 14px; color: #16A34A; font-weight: 600; }

@media (max-width: 700px) {
  .record-grid { grid-template-columns: 1fr; }
}
</style>
