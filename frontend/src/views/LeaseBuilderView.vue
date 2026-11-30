<template>
  <div class="page-view lease-builder" :class="{ 'print-mode': currentStep?.id === 'document' }">
    <div class="page-header no-print">
      <div>
        <Button
          label="Back to residences"
          icon="pi pi-arrow-left"
          text
          class="back-link"
          @click="goBackToResidences"
        />
        <h1 class="page-title">Build lease</h1>
        <p class="page-subtitle">
          {{ pack.label }} · Wet signature only (print &amp; sign in ink)
        </p>
      </div>
    </div>

    <Message v-if="loadError" severity="error" class="mb-3 no-print" :closable="false">
      {{ loadError }}
    </Message>
    <Message v-if="stepError" severity="warn" class="mb-3 no-print" :closable="true" @close="stepError = null">
      {{ stepError }}
    </Message>

    <div v-if="loading" class="state-block no-print">
      <ProgressSpinner />
      <p>Loading resident…</p>
    </div>

    <template v-else-if="residence && currentStep">
      <p v-if="currentStep.id !== 'document'" class="step-indicator no-print">
        Step {{ stepIndex + 1 }} of {{ questionStepCount }}
        <span class="step-title-inline">· {{ currentStep.title }}</span>
      </p>

      <!-- Printable document (final step) -->
      <div v-if="currentStep.id === 'document'" class="document-stage">
        <div class="document-toolbar no-print">
          <Button label="Back to review" icon="pi pi-arrow-left" outlined size="large" @click="goPrev" />
          <Button label="Print / Save as PDF" icon="pi pi-print" size="large" @click="printLease" />
          <Button label="Done" icon="pi pi-check" outlined size="large" @click="goBackToResidences" />
        </div>
        <iframe
          ref="printFrame"
          class="lease-frame"
          title="Printable residential lease"
          :srcdoc="printableHtml"
        />
      </div>

      <Card v-else class="mb-3 builder-card no-print">
        <template #title>{{ currentStep.title }}</template>
        <template #content>
          <p class="step-help">{{ stepHelp }}</p>

          <!-- TENANT -->
          <div v-if="currentStep.id === 'tenant'" class="form-stack">
            <FloatLabel>
              <InputText id="lb-tenant" v-model="answers.tenantName" required fluid />
              <label for="lb-tenant">Tenant name</label>
            </FloatLabel>
            <FloatLabel>
              <Textarea id="lb-occupants" v-model="answers.additionalOccupants" rows="2" fluid autoResize />
              <label for="lb-occupants">Additional occupants (optional)</label>
            </FloatLabel>
          </div>

          <!-- LANDLORD -->
          <div v-else-if="currentStep.id === 'landlord'" class="form-stack">
            <FloatLabel>
              <InputText id="lb-landlord" v-model="answers.landlordName" required fluid />
              <label for="lb-landlord">Landlord name</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-manager" v-model="answers.managerName" required fluid />
              <label for="lb-manager">Managing agent name</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-manager-addr" v-model="answers.managerAddress" required fluid />
              <label for="lb-manager-addr">Managing agent address</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-service" v-model="answers.serviceAgentName" required fluid />
              <label for="lb-service">Owner/agent for service of process</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-service-addr" v-model="answers.serviceAgentAddress" required fluid />
              <label for="lb-service-addr">Service agent address</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-maint" v-model="answers.maintenanceContact" required fluid />
              <label for="lb-maint">Maintenance phone, email, or portal</label>
            </FloatLabel>
            <Button
              v-if="answers.landlordName.trim()"
              type="button"
              label="Copy landlord into manager &amp; service fields"
              icon="pi pi-copy"
              text
              size="small"
              class="align-start"
              @click="copyLandlordToContacts"
            />
          </div>

          <!-- PREMISES -->
          <div v-else-if="currentStep.id === 'premises'" class="form-stack">
            <FloatLabel>
              <InputText id="lb-address" v-model="answers.premisesAddress" required fluid />
              <label for="lb-address">Premises address</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="lb-unit" v-model="answers.unitLabel" fluid />
              <label for="lb-unit">Unit / apt (optional)</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber
                id="lb-year"
                v-model="answers.yearBuilt"
                :useGrouping="false"
                :min="1800"
                :max="2100"
                fluid
              />
              <label for="lb-year">Year built (optional; for lead disclosure)</label>
            </FloatLabel>
          </div>

          <!-- TERM -->
          <div v-else-if="currentStep.id === 'term'" class="form-stack">
            <FloatLabel>
              <DatePicker id="lb-start" v-model="startDateModel" dateFormat="yy-mm-dd" showIcon fluid />
              <label for="lb-start">Lease start date</label>
            </FloatLabel>
            <FloatLabel>
              <DatePicker id="lb-end" v-model="endDateModel" dateFormat="yy-mm-dd" showIcon fluid />
              <label for="lb-end">Lease end date</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber
                id="lb-nonrenew"
                v-model="answers.nonrenewalNoticeDays"
                :min="1"
                :max="365"
                fluid
              />
              <label for="lb-nonrenew">Nonrenewal notice (days)</label>
            </FloatLabel>
          </div>

          <!-- RENT -->
          <div v-else-if="currentStep.id === 'rent'" class="form-stack">
            <FloatLabel>
              <InputNumber
                id="lb-rent"
                v-model="answers.monthlyRent"
                mode="currency"
                currency="USD"
                locale="en-US"
                :min="0"
                fluid
              />
              <label for="lb-rent">Monthly rent</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber id="lb-due" v-model="answers.rentDueDay" :min="1" :max="28" fluid />
              <label for="lb-due">Rent due day of month</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber
                id="lb-increase"
                v-model="answers.rentIncreaseNoticeDays"
                :min="1"
                :max="365"
                fluid
              />
              <label for="lb-increase">Rent-increase notice (days)</label>
            </FloatLabel>
          </div>

          <!-- DEPOSIT -->
          <div v-else-if="currentStep.id === 'deposit'" class="form-stack">
            <div class="checkbox-row">
              <Checkbox v-model="answers.chargesDeposit" inputId="lb-dep-yes" binary />
              <label for="lb-dep-yes">Charge a security deposit</label>
            </div>
            <template v-if="answers.chargesDeposit">
              <FloatLabel>
                <InputNumber
                  id="lb-dep-amt"
                  v-model="answers.depositAmount"
                  mode="currency"
                  currency="USD"
                  locale="en-US"
                  :min="0"
                  fluid
                />
                <label for="lb-dep-amt">Deposit amount</label>
              </FloatLabel>
              <FloatLabel>
                <InputText id="lb-dep-bank" v-model="answers.depositBankLocation" required fluid />
                <label for="lb-dep-bank">Bank / institution name &amp; city</label>
              </FloatLabel>
            </template>
          </div>

          <!-- LATE FEES -->
          <div v-else-if="currentStep.id === 'lateFees'" class="form-stack">
            <FloatLabel>
              <InputNumber
                id="lb-grace"
                v-model="answers.lateFeeGraceDays"
                :min="5"
                :max="30"
                fluid
              />
              <label for="lb-grace">Grace period (days, min 5)</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber
                id="lb-late-pct"
                v-model="answers.lateFeePercentOfPastDue"
                :min="0"
                :max="10"
                :maxFractionDigits="2"
                suffix="%"
                fluid
              />
              <label for="lb-late-pct">Late fee (% of rent past due, max 10)</label>
            </FloatLabel>
          </div>

          <!-- UTILITIES -->
          <div v-else-if="currentStep.id === 'utilities'" class="form-stack util-grid">
            <div v-for="u in utilityFields" :key="u.key" class="util-row">
              <label :for="`lb-util-${u.key}`">{{ u.label }}</label>
              <Select
                :id="`lb-util-${u.key}`"
                v-model="answers[u.key]"
                :options="utilityOptions"
                optionLabel="label"
                optionValue="value"
                fluid
              />
            </div>
          </div>

          <!-- PETS / SMOKING -->
          <div v-else-if="currentStep.id === 'petsSmoking'" class="form-stack">
            <div class="checkbox-row">
              <Checkbox v-model="answers.petsAllowed" inputId="lb-pets" binary />
              <label for="lb-pets">Pets allowed</label>
            </div>
            <template v-if="answers.petsAllowed">
              <FloatLabel>
                <Textarea id="lb-pets-desc" v-model="answers.petsDescription" rows="2" fluid autoResize />
                <label for="lb-pets-desc">Pet details (type, number, weight)</label>
              </FloatLabel>
              <FloatLabel>
                <InputNumber
                  id="lb-pet-fee"
                  v-model="answers.petFee"
                  mode="currency"
                  currency="USD"
                  locale="en-US"
                  :min="0"
                  fluid
                />
                <label for="lb-pet-fee">Pet fee / deposit (optional)</label>
              </FloatLabel>
            </template>
            <div class="checkbox-row">
              <Checkbox v-model="answers.smokingAllowed" inputId="lb-smoke" binary />
              <label for="lb-smoke">Smoking allowed</label>
            </div>
            <FloatLabel v-if="answers.smokingAllowed">
              <InputText id="lb-smoke-notes" v-model="answers.smokingNotes" fluid />
              <label for="lb-smoke-notes">Smoking notes (optional)</label>
            </FloatLabel>
          </div>

          <!-- INSURANCE / MAINTENANCE -->
          <div v-else-if="currentStep.id === 'insuranceMaintenance'" class="form-stack">
            <div class="checkbox-row">
              <Checkbox
                v-model="answers.acknowledgeNoLandlordContentsInsurance"
                inputId="lb-ins"
                binary
              />
              <label for="lb-ins">
                Include written notice that landlord does not insure tenant’s personal property
              </label>
            </div>
            <div class="checkbox-row">
              <Checkbox v-model="answers.requireRentersInsurance" inputId="lb-ri" binary />
              <label for="lb-ri">Require tenant to carry renters insurance</label>
            </div>
            <FloatLabel>
              <Textarea
                id="lb-repair"
                v-model="answers.repairRequestProcedure"
                rows="3"
                fluid
                autoResize
              />
              <label for="lb-repair">Repair / maintenance request procedure</label>
            </FloatLabel>
          </div>

          <!-- ENTRY / NOTICES -->
          <div v-else-if="currentStep.id === 'entryNotices'" class="form-stack">
            <FloatLabel>
              <InputNumber
                id="lb-entry"
                v-model="answers.entryNoticeHours"
                :min="0"
                :max="168"
                fluid
              />
              <label for="lb-entry">Ordinary entry notice (hours)</label>
            </FloatLabel>
            <div class="checkbox-row">
              <Checkbox v-model="answers.allowEndOfTermShowings" inputId="lb-show" binary />
              <label for="lb-show">Allow showings in final 30 days (≥24h notice)</label>
            </div>
            <div class="checkbox-row">
              <Checkbox v-model="answers.includeNonpaymentNoticeWaiver" inputId="lb-waiver" binary />
              <label for="lb-waiver">
                Include optional bold nonpayment-notice waiver (12-pt; does not shorten late-fee grace)
              </label>
            </div>
            <div class="checkbox-row">
              <Checkbox v-model="answers.includeLeadDisclosure" inputId="lb-lead" binary />
              <label for="lb-lead">Include lead-based paint disclosure language (pre-1978)</label>
            </div>
          </div>

          <!-- REVIEW -->
          <div v-else-if="currentStep.id === 'review'" class="review-stack">
            <div v-for="block in reviewBlocks" :key="block.title" class="review-block">
              <h3>{{ block.title }}</h3>
              <ul>
                <li v-for="(line, i) in block.lines" :key="i">{{ line }}</li>
              </ul>
            </div>
            <p class="step-help">
              Generating the lease creates a printable document for wet-ink signature only — no DocuSign
              or e-sign.
            </p>
          </div>

          <div class="step-actions">
            <Button
              v-if="stepIndex > 0"
              type="button"
              label="Previous"
              icon="pi pi-arrow-left"
              outlined
              size="large"
              @click="goPrev"
            />
            <Button
              type="button"
              :label="nextLabel"
              :icon="currentStep.id === 'review' ? 'pi pi-file' : 'pi pi-arrow-right'"
              :iconPos="currentStep.id === 'review' ? 'left' : 'right'"
              size="large"
              @click="goNext"
            />
          </div>
        </template>
      </Card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import FloatLabel from 'primevue/floatlabel'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { propertyApi, residenceApi } from '@/api/client'
import { buildPrintableLeaseHtml } from '@/lease/buildPrintableLease'
import { getStatePack } from '@/lease/packs'
import { emptyLeaseAnswers } from '@/lease/packs/tennessee'
import { LEASE_STEPS } from '@/lease/steps'
import type { LeaseAnswers, UtilityPayer } from '@/lease/types'
import type { Residence } from '@/types/residence'

const route = useRoute()
const router = useRouter()

/** Active jurisdiction pack — swap id later for other state packs. */
const pack = getStatePack('TN')
const answers = reactive<LeaseAnswers>(emptyLeaseAnswers(pack))

const stepIndex = ref(0)
const loading = ref(true)
const loadError = ref<string | null>(null)
const stepError = ref<string | null>(null)
const residence = ref<Residence | null>(null)
const printFrame = ref<HTMLIFrameElement | null>(null)

const questionStepCount = LEASE_STEPS.filter((s) => s.id !== 'document').length

const currentStep = computed(() => LEASE_STEPS[stepIndex.value] ?? null)

const stepHelp = computed(() => {
  const step = currentStep.value
  if (!step) return ''
  return pack.hints[step.id] ?? step.help
})

const nextLabel = computed(() => {
  if (currentStep.value?.id === 'review') return 'Generate printable lease'
  return 'Next'
})

const utilityOptions: { label: string; value: UtilityPayer }[] = [
  { label: 'Tenant pays', value: 'tenant' },
  { label: 'Landlord pays', value: 'landlord' },
  { label: 'Included in rent', value: 'included' },
  { label: 'N/A', value: 'n/a' },
]

const utilityFields: { key: keyof LeaseAnswers; label: string }[] = [
  { key: 'utilityElectric', label: 'Electric' },
  { key: 'utilityGas', label: 'Gas' },
  { key: 'utilityWater', label: 'Water / sewer' },
  { key: 'utilityTrash', label: 'Trash' },
  { key: 'utilityInternet', label: 'Internet / cable' },
]

const printableHtml = computed(() => buildPrintableLeaseHtml(answers, pack))

const startDateModel = computed({
  get: () => (answers.startDate ? parseDate(answers.startDate) : null),
  set: (val: Date | null) => {
    answers.startDate = val ? toISO(val) : ''
  },
})

const endDateModel = computed({
  get: () => (answers.endDate ? parseDate(answers.endDate) : null),
  set: (val: Date | null) => {
    answers.endDate = val ? toISO(val) : ''
  },
})

watch(
  () => answers.yearBuilt,
  (year) => {
    if (year !== null && year < 1978) {
      answers.includeLeadDisclosure = true
    }
  },
)

const reviewBlocks = computed(() => [
  {
    title: 'Parties',
    lines: [
      `Tenant: ${answers.tenantName || '—'}`,
      `Additional occupants: ${answers.additionalOccupants || 'None'}`,
      `Landlord: ${answers.landlordName || '—'}`,
      `Manager: ${answers.managerName || '—'} (${answers.managerAddress || '—'})`,
      `Service agent: ${answers.serviceAgentName || '—'} (${answers.serviceAgentAddress || '—'})`,
      `Maintenance: ${answers.maintenanceContact || '—'}`,
    ],
  },
  {
    title: 'Premises & term',
    lines: [
      `Address: ${answers.premisesAddress || '—'}${answers.unitLabel ? `, Unit ${answers.unitLabel}` : ''}`,
      `Year built: ${answers.yearBuilt ?? 'Unknown'}`,
      `Term: ${answers.startDate || '—'} → ${answers.endDate || '—'}`,
      `Nonrenewal notice: ${answers.nonrenewalNoticeDays} days`,
    ],
  },
  {
    title: 'Money',
    lines: [
      `Rent: ${formatMoney(answers.monthlyRent)} due day ${answers.rentDueDay}`,
      `Rent-increase notice: ${answers.rentIncreaseNoticeDays} days`,
      answers.chargesDeposit
        ? `Deposit: ${formatMoney(answers.depositAmount)} at ${answers.depositBankLocation || '—'}`
        : 'Deposit: none',
      `Late fee: ${answers.lateFeePercentOfPastDue}% after ${answers.lateFeeGraceDays}-day grace`,
    ],
  },
  {
    title: 'House rules & notices',
    lines: [
      `Pets: ${answers.petsAllowed ? answers.petsDescription || 'Allowed' : 'Not allowed'}`,
      `Smoking: ${answers.smokingAllowed ? 'Allowed' : 'Not allowed'}`,
      `Renters insurance required: ${answers.requireRentersInsurance ? 'Yes' : 'No'}`,
      `End-of-term showings: ${answers.allowEndOfTermShowings ? 'Yes' : 'No'}`,
      `Nonpayment notice waiver: ${answers.includeNonpaymentNoticeWaiver ? 'Yes' : 'No'}`,
      `Lead disclosure: ${answers.includeLeadDisclosure ? 'Yes' : 'No'}`,
    ],
  },
])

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
    answers.tenantName = r.name?.trim() ?? ''
    answers.monthlyRent = r.monthly_rent ?? 0
    if (r.start_date) answers.startDate = r.start_date
    if (r.end_date) answers.endDate = r.end_date

    try {
      const property = await propertyApi.get(r.property_id)
      answers.premisesAddress = property.address?.trim() ?? property.name ?? ''
    } catch {
      // Property prefills are optional if fetch fails.
    }
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load resident'
  } finally {
    loading.value = false
  }
})

function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toISO(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n || 0)
}

function copyLandlordToContacts() {
  const name = answers.landlordName.trim()
  if (!name) return
  if (!answers.managerName.trim()) answers.managerName = name
  if (!answers.serviceAgentName.trim()) answers.serviceAgentName = name
}

function goBackToResidences() {
  router.push({ name: 'residences' })
}

function goPrev() {
  stepError.value = null
  stepIndex.value = Math.max(0, stepIndex.value - 1)
}

function goNext() {
  const step = currentStep.value
  if (!step) return

  if (step.id !== 'review' && step.id !== 'document') {
    const err = pack.validateStep(step.id, answers)
    if (err) {
      stepError.value = err
      return
    }
  }

  stepError.value = null
  if (stepIndex.value < LEASE_STEPS.length - 1) {
    stepIndex.value += 1
  }
}

function printLease() {
  const frame = printFrame.value
  const win = frame?.contentWindow
  if (win) {
    win.focus()
    win.print()
    return
  }
  // Fallback: open a blob window
  const blob = new Blob([printableHtml.value], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const popup = window.open(url, '_blank')
  if (popup) {
    popup.addEventListener('load', () => {
      popup.print()
      URL.revokeObjectURL(url)
    })
  }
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

.step-title-inline {
  color: var(--text-color);
  font-weight: 600;
}

.builder-card {
  width: 100%;
}

.form-stack,
.review-stack {
  display: grid;
  gap: 1.25rem;
  margin-bottom: 1.25rem;
}

.step-help {
  margin: 0 0 1.25rem;
  color: var(--text-secondary);
}

.step-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.checkbox-row {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.checkbox-row label {
  line-height: 1.35;
}

.align-start {
  justify-self: start;
}

.util-grid {
  gap: 1rem;
}

.util-row {
  display: grid;
  gap: 0.35rem;
}

.review-block h3 {
  margin: 0 0 0.35rem;
  font-size: 1rem;
}

.review-block ul {
  margin: 0;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.2rem;
  color: var(--text-secondary);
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

.document-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.lease-frame {
  width: 100%;
  min-height: 70vh;
  border: 1px solid var(--p-surface-200);
  border-radius: var(--p-border-radius-md);
  background: #fff;
}

@media (min-width: 768px) {
  .form-stack {
    grid-template-columns: 1fr 1fr;
  }

  .form-stack > .checkbox-row,
  .form-stack > .step-help,
  .form-stack > .align-start,
  .util-grid,
  .review-stack {
    grid-column: 1 / -1;
  }

  .util-row {
    grid-template-columns: 10rem 1fr;
    align-items: center;
  }
}

@media print {
  .no-print {
    display: none !important;
  }

  .lease-frame {
    border: none;
    min-height: 0;
    height: auto;
  }
}
</style>
