<template>
  <div class="page-view lease-builder">
    <div class="page-header">
      <div>
        <Button
          label="Back to residences"
          icon="pi pi-arrow-left"
          text
          class="back-link"
          @click="goBack"
        />
        <h1 class="page-title">Build lease</h1>
        <p class="page-subtitle">
          Fundamentals scaffold — answer a few questions to start a lease
        </p>
      </div>
    </div>

    <Message v-if="loadError" severity="error" class="mb-3" :closable="false">
      {{ loadError }}
    </Message>

    <div v-if="loading" class="state-block">
      <ProgressSpinner />
      <p>Loading resident…</p>
    </div>

    <template v-else-if="residence">
      <p v-if="step <= totalSteps" class="step-indicator">Step {{ step }} of {{ totalSteps }}</p>

      <Card class="mb-3 builder-card">
        <template #title>
          <span v-if="step === 1">Tenant</span>
          <span v-else-if="step === 2">Landlord</span>
          <span v-else>Fundamentals saved</span>
        </template>
        <template #content>
          <form v-if="step === 1" class="form-stack" @submit.prevent="goNext">
            <p class="step-help">
              Confirm the tenant name for this lease. Pre-filled from the resident record.
            </p>
            <FloatLabel>
              <InputText id="lb-tenant" v-model="tenantName" required fluid />
              <label for="lb-tenant">Tenant name</label>
            </FloatLabel>
            <div class="step-actions">
              <Button type="submit" label="Next" icon="pi pi-arrow-right" iconPos="right" size="large" />
            </div>
          </form>

          <form v-else-if="step === 2" class="form-stack" @submit.prevent="finishFundamentals">
            <p class="step-help">Who is the landlord on this lease?</p>
            <FloatLabel>
              <InputText id="lb-landlord" v-model="landlordName" required fluid />
              <label for="lb-landlord">Landlord name</label>
            </FloatLabel>
            <div class="step-actions">
              <Button
                type="button"
                label="Back"
                icon="pi pi-arrow-left"
                outlined
                size="large"
                @click="goBackStep"
              />
              <Button type="submit" label="Continue" icon="pi pi-check" size="large" />
            </div>
          </form>

          <div v-else class="form-stack">
            <p class="step-help">
              Basics captured. More lease questions and Tennessee-specific clauses come later —
              this is just the flow shell.
            </p>
            <ul class="summary-list">
              <li><strong>Tenant:</strong> {{ tenantName }}</li>
              <li><strong>Landlord:</strong> {{ landlordName }}</li>
              <li><strong>Resident record:</strong> #{{ residence.id }}</li>
            </ul>
            <div class="step-actions">
              <Button
                label="Back to residences"
                icon="pi pi-arrow-left"
                size="large"
                @click="goBack"
              />
            </div>
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import FloatLabel from 'primevue/floatlabel'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import { residenceApi } from '@/api/client'
import type { Residence } from '@/types/residence'

const route = useRoute()
const router = useRouter()

const totalSteps = 2
const step = ref(1)
const loading = ref(true)
const loadError = ref<string | null>(null)
const residence = ref<Residence | null>(null)
const tenantName = ref('')
const landlordName = ref('')

onMounted(async () => {
  const id = Number(route.params.id)
  if (!Number.isFinite(id) || id <= 0) {
    loadError.value = 'Invalid residence id.'
    loading.value = false
    return
  }

  try {
    const r = await residenceApi.get(id)
    residence.value = r
    // Pre-fill tenant from the resident record when present.
    tenantName.value = r.name?.trim() ?? ''
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load resident'
  } finally {
    loading.value = false
  }
})

function goBack() {
  router.push({ name: 'residences' })
}

function goNext() {
  if (!tenantName.value.trim()) return
  tenantName.value = tenantName.value.trim()
  step.value = 2
}

function goBackStep() {
  step.value = Math.max(1, step.value - 1)
}

function finishFundamentals() {
  if (!landlordName.value.trim()) return
  landlordName.value = landlordName.value.trim()
  step.value = 3
}
</script>

<style scoped>
.back-link {
  margin-left: -0.5rem;
  margin-bottom: 0.25rem;
}

.step-indicator {
  margin: 0 0 0.75rem;
  color: var(--text-secondary);
  font-size: 0.95rem;
}

.builder-card {
  width: 100%;
}

.form-stack {
  display: grid;
  gap: 1.25rem;
  min-height: 9.5rem;
}

.step-help {
  margin: 0;
  color: var(--text-secondary);
}

.step-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.summary-list {
  margin: 0;
  padding-left: 1.25rem;
  display: grid;
  gap: 0.35rem;
}

.state-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  text-align: center;
  color: var(--text-secondary);
}
</style>
