<template>
  <div class="quick-capture">
    <Message v-if="store.error" severity="error" class="mb-3" :closable="false">
      {{ store.error }}
    </Message>

    <Card class="mb-3">
      <template #title>1) Capture</template>
      <template #content>
        <label class="field-label" for="free-form">Free form entry</label>
        <div class="text-input-wrapper">
          <Textarea
            id="free-form"
            v-model="freeFormText"
            rows="5"
            fluid
            class="w-full"
            placeholder="Example: Yesterday 2.5 hours maintenance fixed sink"
            @input="handleTextChange"
          />
          <Button
            v-if="isVoiceSupported"
            type="button"
            :icon="isRecording ? 'pi pi-stop-circle' : 'pi pi-microphone'"
            :label="isRecording ? 'Stop' : 'Voice'"
            class="voice-btn"
            size="large"
            @click="toggleVoiceInput"
          />
        </div>
        <small class="hint">Tip: Include hours explicitly (e.g. 1.5h, 2 hours).</small>
      </template>
    </Card>

    <Card class="mb-3 review-card">
      <template #title>2) Review & edit</template>
      <template #content>
        <FloatLabel class="property-field mb-3">
          <Select
            id="capture-property"
            v-model="selectedPropertyId"
            :options="propertyOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Select property"
            fluid
            class="w-full"
            :pt="propertySelectPt"
            @update:modelValue="onPropertySelected"
          />
          <label for="capture-property">Property</label>
        </FloatLabel>

        <div v-if="parsedData" class="parsed-preview">
          <Message
            v-if="parsedData.confidence === 'low' && freeFormText.trim()"
            severity="warn"
            class="mb-3"
            :closable="false"
          >
            Hours were not confidently parsed. Enter hours manually before saving.
          </Message>
          <div class="preview-grid">
            <FloatLabel>
              <DatePicker
                id="parsed-date"
                v-model="parsedDateModel"
                dateFormat="yy-mm-dd"
                showIcon
                fluid
              />
              <label for="parsed-date">Date</label>
            </FloatLabel>
            <Tag v-if="freeFormText.trim()" :value="parsedData.confidence" :severity="confidenceSeverity" />
            <div class="hours-field span-full">
              <label class="field-label" for="parsed-hours-wheel">Hours</label>
              <HoursWheelPicker
                id="parsed-hours-wheel"
                ref="hoursWheelRef"
                :model-value="parsedData.hours"
                @update:model-value="setDraftHours"
              />
            </div>
            <FloatLabel>
              <Select
                id="parsed-category"
                v-model="parsedData.category"
                :options="categoryOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Category"
                fluid
              />
              <label for="parsed-category">Category</label>
            </FloatLabel>
            <FloatLabel class="span-full">
              <Textarea id="parsed-desc" v-model="parsedData.description" rows="2" fluid />
              <label for="parsed-desc">Description</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber id="parsed-mileage" v-model="parsedData.mileage" :min="0" :maxFractionDigits="1" fluid />
              <label for="parsed-mileage">Mileage</label>
            </FloatLabel>
            <div class="checkbox-row">
              <Checkbox
                v-model="parsedData.full_drive"
                inputId="parsed-drive"
                binary
                @change="applyFullDriveMileage"
              />
              <label for="parsed-drive">Full drive</label>
            </div>
          </div>

          <div class="form-actions mt-3">
            <Button
              label="Save"
              icon="pi pi-check"
              size="large"
              class="action-btn"
              :disabled="!canSave"
              :loading="store.loading"
              @click="handleSave"
            />
          </div>
        </div>
        <p v-else class="empty-mini">Add free-form text above or select a property to edit fields.</p>
      </template>
    </Card>

    <Dialog
      v-model:visible="showAfterSave"
      modal
      header="Entry saved"
      :style="{ width: 'min(100%, 28rem)' }"
      :breakpoints="{ '768px': '95vw' }"
      :closable="true"
    >
      <p class="after-save-text">What would you like to do next?</p>
      <div class="dialog-actions">
        <Button
          label="Create another entry"
          icon="pi pi-plus"
          size="large"
          class="action-btn"
          @click="createAnother"
        />
        <Button
          label="Review full time log"
          icon="pi pi-list"
          outlined
          size="large"
          class="action-btn"
          @click="reviewTimeLog"
        />
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import FloatLabel from 'primevue/floatlabel'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import HoursWheelPicker from '@/components/HoursWheelPicker.vue'
import { useREPSStore } from '@/stores/reps'
import { usePropertyStore } from '@/stores/property'
import { parseREPSText, type ParsedREPSEntry } from '@/utils/repsParser'
import { CATEGORIES } from '@/types/time_entry'
import type { CreateTimeEntryRequest } from '@/types/time_entry'

const emit = defineEmits<{
  reviewTimeLog: []
}>()

const store = useREPSStore()
const propertyStore = usePropertyStore()

const freeFormText = ref('')
/**
 * undefined = not chosen yet (placeholder "Select property").
 * null = General (API property_id).
 * number = a real property id.
 */
const selectedPropertyId = ref<number | null | undefined>(undefined)
const parsedData = ref<ParsedREPSEntry | null>(null)
const isRecording = ref(false)
const recognition = ref<SpeechRecognition | null>(null)
const showAfterSave = ref(false)
const hoursWheelRef = ref<{ flush: () => number } | null>(null)

const properties = computed(() => propertyStore.properties)

/**
 * PrimeVue treats null as empty, so selecting General would drop the float label.
 * Keep FloatLabel animation by marking the Select filled whenever a choice was made.
 */
const propertySelectPt = computed(() =>
  selectedPropertyId.value !== undefined
    ? { root: { class: 'p-inputwrapper-filled' } }
    : undefined,
)

/** Value for the API / draft — undefined (no pick yet) becomes null. */
function resolvePropertyId(): number | null {
  return selectedPropertyId.value === undefined ? null : selectedPropertyId.value
}

/** Keep top-level hours and nested payload.hours in lockstep for save. */
function setDraftHours(hours: number) {
  if (!parsedData.value) return
  parsedData.value.hours = hours
  if (parsedData.value.payload) {
    parsedData.value.payload.hours = hours
  }
}

/** Blank draft so Review & edit opens without free-form text. */
function createBlankParsedEntry(): ParsedREPSEntry {
  const today = new Date().toISOString().split('T')[0]
  const propertyId = resolvePropertyId()
  const payload: CreateTimeEntryRequest = {
    property_id: propertyId,
    date: today,
    category: 'Property Management',
    description: '',
    hours: 1,
    notes: '',
    mileage: 0,
    full_drive: false,
  }
  return {
    hours: 1,
    category: 'Property Management',
    description: '',
    date: today,
    mileage: 0,
    full_drive: false,
    confidence: 'low',
    property_id: propertyId,
    resident_name: null,
    payload,
    defaults_applied: [
      'category→Property Management (voice/default)',
      'hours→1 (wheel default)',
    ],
  }
}

function ensureParsedDraft() {
  if (!parsedData.value) {
    parsedData.value = createBlankParsedEntry()
  }
}

/** When Full drive is on, fill mileage from the property's default round-trip. */
function applyFullDriveMileage() {
  const propertyId = resolvePropertyId()
  if (!parsedData.value?.full_drive || propertyId == null) return
  const property = properties.value.find((p) => p.id === propertyId)
  if (property && property.default_mileage > 0) {
    parsedData.value.mileage = property.default_mileage
  }
}

function onPropertySelected() {
  ensureParsedDraft()
  applyFullDriveMileage()
}

watch(selectedPropertyId, () => applyFullDriveMileage())

const propertyOptions = computed(() => [
  { label: 'General', value: null },
  ...properties.value.map((p) => ({ label: p.name, value: p.id })),
])

const categoryOptions = computed(() =>
  CATEGORIES.map((c) => ({ label: c, value: c })),
)

const parsedDateModel = computed({
  get: () => {
    if (!parsedData.value?.date) return null
    const [y, m, d] = parsedData.value.date.split('-').map(Number)
    return new Date(y, m - 1, d)
  },
  set: (val: Date | null) => {
    if (!parsedData.value || !val) return
    parsedData.value.date = val.toISOString().split('T')[0]
  },
})

const confidenceSeverity = computed(() => {
  if (!parsedData.value) return 'secondary'
  const map = { high: 'success', medium: 'warn', low: 'danger' } as const
  return map[parsedData.value.confidence] ?? 'secondary'
})

const isVoiceSupported = computed(() => {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
})

const canSave = computed(() => {
  if (!parsedData.value) return false
  return (
    parsedData.value.hours > 0 &&
    parsedData.value.description.trim().length > 0 &&
    parsedData.value.category.trim().length > 0
  )
})

onMounted(() => {
  propertyStore.fetchProperties()

  if (isVoiceSupported.value) {
    const SpeechRecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!SpeechRecognitionCtor) return
    recognition.value = new SpeechRecognitionCtor()
    recognition.value.continuous = false
    recognition.value.interimResults = false
    recognition.value.lang = 'en-US'

    recognition.value.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript
      freeFormText.value = freeFormText.value.trim()
        ? `${freeFormText.value.trim()} ${transcript}`.trim()
        : transcript
      handleTextChange()
      isRecording.value = false
    }

    recognition.value.onerror = () => {
      isRecording.value = false
    }

    recognition.value.onend = () => {
      isRecording.value = false
    }
  }
})

onUnmounted(() => {
  if (recognition.value && isRecording.value) {
    recognition.value.stop()
  }
})

function handleTextChange() {
  if (freeFormText.value.trim()) {
    const parsed = parseREPSText(freeFormText.value)
    parsedData.value = parsed
    // Auto-select property when the transcript dictionary matched one (ids 1–6)
    if (parsed.property_id != null) {
      selectedPropertyId.value = parsed.property_id
    }
    applyFullDriveMileage()
  }
  // Clearing capture text does not close Review & edit once a draft is open
}

function toggleVoiceInput() {
  if (!recognition.value) return
  if (isRecording.value) {
    recognition.value.stop()
  } else {
    isRecording.value = true
    recognition.value.start()
  }
}

async function handleSave() {
  if (!parsedData.value || !canSave.value) return

  // Flush wheel → draft so the band value is what we submit (not a stale model).
  const hoursFromWheel = hoursWheelRef.value?.flush?.()
  if (typeof hoursFromWheel === 'number') {
    setDraftHours(hoursFromWheel)
  }

  const draft = parsedData.value
  const entry: CreateTimeEntryRequest = {
    ...(draft.payload ?? {}),
    property_id: resolvePropertyId(),
    date: draft.date,
    category: draft.category,
    description: draft.description,
    hours: draft.hours,
    notes: draft.payload?.notes ?? '',
    mileage: draft.mileage,
    full_drive: draft.full_drive,
  }

  try {
    await store.createEntry(entry)
    handleClear()
    showAfterSave.value = true
  } catch {
    // Error handled by store
  }
}

function handleClear() {
  freeFormText.value = ''
  parsedData.value = null
}

function createAnother() {
  showAfterSave.value = false
}

function reviewTimeLog() {
  showAfterSave.value = false
  emit('reviewTimeLog')
}
</script>

<style scoped>
.field-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  font-size: 0.9rem;
}

/* Tight gap between "2) Review & edit" title and the Property field */
.review-card :deep(.p-card-title) {
  margin-bottom: 0.35rem;
}

.review-card :deep(.p-card-body) {
  padding-top: 0;
}

.property-field {
  position: relative;
  z-index: 1;
  display: block;
}

/* Keep floated label clear of the Select value (incl. General / null). */
.property-field :deep(.p-select.p-inputwrapper-filled + label),
.property-field :deep(.p-select:focus-within + label),
.property-field:has(.p-select-label:not(.p-placeholder)) :deep(label) {
  top: 0;
  transform: translateY(-50%);
  font-size: var(--p-floatlabel-font-size, 0.75rem);
}

.text-input-wrapper {
  position: relative;
}

.voice-btn {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
}

.hint {
  display: block;
  margin-top: 0.5rem;
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.parsed-preview {
  border: 1px solid var(--p-primary-200);
  border-radius: var(--p-border-radius-md);
  padding: 1rem;
  background: var(--p-primary-50);
}

.preview-grid {
  display: grid;
  gap: 1rem;
}

.span-full {
  grid-column: 1 / -1;
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hours-field {
  display: grid;
  gap: 0.35rem;
}

.empty-mini {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.action-btn {
  width: 100%;
}

.after-save-text {
  margin: 0 0 1.25rem;
  color: var(--text-secondary);
}

.dialog-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

@media (min-width: 768px) {
  .preview-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
