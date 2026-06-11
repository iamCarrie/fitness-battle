<template>
  <div id="app">
    <header class="app-header">
      <div class="header-inner">
        <div class="logo">
          <span class="logo-icon">🏋️</span>
          <span class="logo-text">健身大賽</span>
          <span class="logo-sub">6/13 – 9/4</span>
        </div>
        <nav class="tab-nav">
          <button
            v-for="tab in tabs" :key="tab.id"
            class="tab-btn" :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            <span class="tab-icon">{{ tab.icon }}</span>
            <span class="tab-label">{{ tab.label }}</span>
          </button>
        </nav>
      </div>
    </header>
    <main class="app-main">
      <Leaderboard v-if="activeTab === 'leaderboard'" @go-record="goRecord" />
      <Members v-else-if="activeTab === 'members'" @go-record="goRecord" />
      <WeeklyRecord v-else-if="activeTab === 'record'" :init-member-id="recordMemberId" :init-week="recordWeek" />
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Leaderboard from './views/Leaderboard.vue'
import Members from './views/Members.vue'
import WeeklyRecord from './views/WeeklyRecord.vue'

const tabs = [
  { id: 'leaderboard', icon: '🏆', label: '排行榜' },
  { id: 'members', icon: '👥', label: '成員' },
  { id: 'record', icon: '📝', label: '週紀錄' },
]
const activeTab = ref('leaderboard')
const recordMemberId = ref('')
const recordWeek = ref(1)

function goRecord({ memberId, week }) {
  recordMemberId.value = memberId
  recordWeek.value = week
  activeTab.value = 'record'
}
</script>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Noto Sans TC', 'Segoe UI', sans-serif; background: #F8FAFC; color: #1E293B; min-height: 100vh; }
#app { min-height: 100vh; display: flex; flex-direction: column; }
.app-header { background: #fff; border-bottom: 1px solid #E2E8F0; position: sticky; top: 0; z-index: 100; }
.header-inner { max-width: 960px; margin: 0 auto; padding: 0 16px; display: flex; align-items: center; gap: 24px; height: 60px; }
.logo { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.logo-icon { font-size: 22px; }
.logo-text { font-size: 17px; font-weight: 700; color: #0F172A; }
.logo-sub { font-size: 12px; color: #94A3B8; }
.tab-nav { display: flex; gap: 4px; flex: 1; justify-content: flex-end; }
.tab-btn { display: flex; align-items: center; gap: 6px; padding: 7px 14px; border: none; border-radius: 8px; background: transparent; font-size: 14px; font-weight: 500; color: #64748B; cursor: pointer; transition: all 0.15s; }
.tab-btn:hover { background: #F1F5F9; color: #334155; }
.tab-btn.active { background: #EFF6FF; color: #2563EB; }
.tab-icon { font-size: 16px; }
.app-main { flex: 1; max-width: 960px; margin: 0 auto; width: 100%; padding: 24px 16px; }
.card { background: #fff; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; }
.btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 8px; border: none; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.15s; }
.btn-primary { background: #2563EB; color: #fff; }
.btn-primary:hover { background: #1D4ED8; }
.btn-ghost { background: transparent; color: #64748B; border: 1px solid #E2E8F0; }
.btn-ghost:hover { background: #F8FAFC; }
.btn-danger { background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; }
.btn-danger:hover { background: #FEE2E2; }
.btn-sm { padding: 5px 10px; font-size: 12px; }
.section-title { font-size: 18px; font-weight: 700; color: #0F172A; margin-bottom: 16px; }
.badge-tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.badge-p1 { background: #DCFCE7; color: #16A34A; }
.badge-p2 { background: #DBEAFE; color: #2563EB; }
.badge-p3 { background: #FEE2E2; color: #DC2626; }
.empty-state { text-align: center; padding: 60px 24px; color: #94A3B8; }
.empty-icon { font-size: 48px; margin-bottom: 12px; }
.empty-title { font-size: 16px; font-weight: 600; color: #64748B; margin-bottom: 6px; }
.empty-desc { font-size: 14px; }
input, select, textarea { font-family: inherit; font-size: 14px; border: 1px solid #E2E8F0; border-radius: 8px; padding: 9px 12px; outline: none; transition: border-color 0.15s; width: 100%; background: #fff; color: #1E293B; }
input:focus, select:focus, textarea:focus { border-color: #2563EB; }
label { font-size: 13px; font-weight: 600; color: #475569; display: block; margin-bottom: 5px; }
.form-row { display: grid; gap: 12px; }
.form-row.cols-2 { grid-template-columns: 1fr 1fr; }
.form-row.cols-3 { grid-template-columns: 1fr 1fr 1fr; }
@media (max-width: 600px) {
  .form-row.cols-2, .form-row.cols-3 { grid-template-columns: 1fr; }
  .logo-sub { display: none; }
  .tab-label { display: none; }
  .tab-btn { padding: 7px 10px; }
}
</style>
