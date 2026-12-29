<template>
  <div class="page-view lease-builder" :class="{ 'print-mode': currentStep?.id === 'document' }">
    <div class="page-header no-print">
      <div>
        <Button
          label="Back to Residence and Leases"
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
    <Message
      v-if="activeLeaseWarning"
      severity="warn"
      class="mb-3 no-print"
      :closable="false"
    >
      {{ activeLeaseWarning }}
    </Message>

    <div v-if="loading" class="state-block no-print">
      <ProgressSpinner />
      <p>Loading lease wizard…</p>
    </div>

    <template v-else-if="propertyId && currentStep">
      <Card v-if="currentOccupants.length" class="mb-3 occupants-card no-print">
        <template #title>Current occupants (read-only)</template>
        <template #content>
          <ul class="occupant-list">
            <li v-for="o in currentOccupants" :key="o.id">
              <strong>{{ o.name }}</strong>
              <span class="muted">
                · Move-in {{ o.start_date }}
                <template v-if="o.monthly_rent > 0"> · {{ formatMoney(o.monthly_rent) }}/mo</template>
              </span>
            </li>
          </ul>
        </template>
      </Card>

      <p v-if="currentStep.id !== 'document'" class="step-indicator no-print">
        Step {{ stepIndex + 1 }} of {{ questionStepCount }}
        <span class="step-title-inline">· {{ currentStep.title }}</span>
      </p>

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

          <!-- 1. TERM -->
          <div v-if="currentStep.id === 'term'" class="form-stack">
            <div class="field-block">
              <label class="field-label" for="lb-term">Lease term</label>
              <Select
                id="lb-term"
                v-model="answers.termType"
                :options="termOptions"
                optionLabel="label"
                optionValue="value"
                fluid
                @update:modelValue="onTermTypeChange"
              />
            </div>
            <FloatLabel>
              <DatePicker id="lb-start" v-model="startDateModel" dateFormat="yy-mm-dd" showIcon fluid />
              <label for="lb-start">Lease start date</label>
            </FloatLabel>
            <FloatLabel v-if="answers.termType !== 'month-to-month'">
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
              <label for="lb-nonrenew">
                {{
                  answers.termType === 'month-to-month'
                    ? 'Termination notice (days)'
                    : 'Nonrenewal notice (days)'
                }}
              </label>
            </FloatLabel>
          </div>

          <!-- 2. LANDLORD -->
          <div v-else-if="currentStep.id === 'landlord'" class="form-stack">
            <FloatLabel>
              <InputText id="lb-landlord" v-model="answers.landlordName" required fluid />
              <label for="lb-landlord">Landlord / entity name</label>
            </FloatLabel>
            <p class="muted">Defaults to Bill. Edit to whatever name or entity should appear on the lease.</p>
          </div>

          <!-- 3. RESIDENTS -->
          <div v-else-if="currentStep.id === 'residents'" class="form-stack">
            <div v-if="currentOccupants.length" class="field-block full">
              <label class="field-label">Pre-fill from current residents</label>
              <div class="chip-row">
                <Button
                  v-for="o in currentOccupants"
                  :key="o.id"
                  type="button"
                  :label="o.name"
                  :outlined="answers.tenantName !== o.name"
                  size="small"
                  @click="selectPrimaryResident(o)"
                />
              </div>
            </div>
            <FloatLabel>
              <InputText id="lb-tenant" v-model="answers.tenantName" required fluid />
              <label for="lb-tenant">Primary tenant (signer)</label>
            </FloatLabel>
            <FloatLabel>
              <Textarea id="lb-occupants" v-model="answers.additionalOccupants" rows="2" fluid autoResize />
              <label for="lb-occupants">Additional occupants (optional, comma or line separated)</label>
            </FloatLabel>

            <div class="create-resident full">
              <p class="field-label">Add a new resident to this property</p>
              <div class="create-row">
                <FloatLabel class="grow">
                  <InputText id="lb-new-res" v-model="newResidentName" fluid />
                  <label for="lb-new-res">New resident name</label>
                </FloatLabel>
                <Button
                  type="button"
                  label="Create &amp; use"
                  icon="pi pi-user-plus"
                  outlined
                  :loading="creatingResident"
                  :disabled="!newResidentName.trim()"
                  @click="createResidentInline"
                />
              </div>
            </div>
          </div>

          <!-- 4. PREMISES -->
          <div v-else-if="currentStep.id === 'premises'" class="form-stack">
            <FloatLabel>
              <InputText id="lb-address" v-model="answers.premisesAddress" required fluid />
              <label for="lb-address">Premises address</label>
            </FloatLabel>
            <div class="field-block full">
              <label class="field-label" for="lb-unit-select">Unit</label>
              <Select
                id="lb-unit-select"
                v-model="selectedUnitId"
                :options="unitOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Select a unit"
                fluid
                @change="applySelectedUnit"
              />
            </div>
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
              <label for="lb-year">Year built (leave blank if unknown — triggers lead step)</label>
            </FloatLabel>
          </div>

          <!-- 5. RENT & DEPOSIT -->
          <div v-else-if="currentStep.id === 'rentDeposit'" class="form-stack">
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
            <FloatLabel>
              <InputNumber
                id="lb-grace"
                v-model="answers.lateFeeGraceDays"
                :min="5"
                :max="30"
                fluid
              />
              <label for="lb-grace">Late-fee grace period (days, min 5)</label>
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
            <div class="checkbox-row full">
              <Checkbox v-model="answers.chargesDeposit" inputId="lb-dep-yes" binary />
              <label for="lb-dep-yes">Charge a security deposit</label>
            </div>
            <FloatLabel v-if="answers.chargesDeposit">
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
            <p class="muted full">
              Deposit bank / institution location is collected on the Disclosures step (URLTA).
            </p>
          </div>

          <!-- 6. DISCLOSURES -->
          <div v-else-if="currentStep.id === 'disclosures'" class="form-stack">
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
              class="align-start full"
              @click="copyLandlordToContacts"
            />
            <FloatLabel v-if="answers.chargesDeposit">
              <InputText id="lb-dep-bank" v-model="answers.depositBankLocation" required fluid />
              <label for="lb-dep-bank">Deposit bank / institution name &amp; city</label>
            </FloatLabel>
            <div class="checkbox-row full">
              <Checkbox
                v-model="answers.acknowledgeNoLandlordContentsInsurance"
                inputId="lb-ins"
                binary
              />
              <label for="lb-ins">
                Include written notice that landlord does not insure tenant’s personal property
              </label>
            </div>
            <div class="checkbox-row full">
              <Checkbox v-model="answers.requireRentersInsurance" inputId="lb-ri" binary />
              <label for="lb-ri">Require tenant to carry renters insurance</label>
            </div>
            <FloatLabel class="full">
              <Textarea
                id="lb-repair"
                v-model="answers.repairRequestProcedure"
                rows="3"
                fluid
                autoResize
              />
              <label for="lb-repair">Repair / maintenance request procedure</label>
            </FloatLabel>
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
            <div class="checkbox-row full">
              <Checkbox v-model="answers.allowEndOfTermShowings" inputId="lb-show" binary />
              <label for="lb-show">Allow showings in final 30 days (≥24h notice)</label>
            </div>
            <div class="checkbox-row full">
              <Checkbox v-model="answers.includeNonpaymentNoticeWaiver" inputId="lb-waiver" binary />
              <label for="lb-waiver">
                Include optional bold nonpayment-notice waiver (12-pt; does not shorten late-fee grace)
              </label>
            </div>
          </div>

          <!-- CONDITIONAL LEAD -->
          <div v-else-if="currentStep.id === 'lead'" class="form-stack">
            <Message severity="info" :closable="false" class="full">
              Year built is
              {{ answers.yearBuilt === null ? 'unknown' : answers.yearBuilt }} — federal lead-based
              paint disclosure applies before the tenant becomes obligated.
            </Message>
            <div class="checkbox-row full">
              <Checkbox v-model="answers.includeLeadDisclosure" inputId="lb-lead" binary />
              <label for="lb-lead">
                Include lead-based paint disclosure language and acknowledge EPA pamphlet will be
                provided
              </label>
            </div>
          </div>

          <!-- 7. HOUSE RULES -->
          <div v-else-if="currentStep.id === 'houseRules'" class="form-stack util-grid">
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
            <div class="checkbox-row full">
              <Checkbox v-model="answers.petsAllowed" inputId="lb-pets" binary />
              <label for="lb-pets">Pets allowed</label>
            </div>
            <template v-if="answers.petsAllowed">
              <FloatLabel class="full">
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
            <div class="checkbox-row full">
              <Checkbox v-model="answers.smokingAllowed" inputId="lb-smoke" binary />
              <label for="lb-smoke">Smoking allowed</label>
            </div>
            <FloatLabel v-if="answers.smokingAllowed" class="full">
              <InputText id="lb-smoke-notes" v-model="answers.smokingNotes" fluid />
              <label for="lb-smoke-notes">Smoking notes (optional)</label>
            </FloatLabel>
          </div>

          <!-- 8. STIPULATIONS -->
          <div v-else-if="currentStep.id === 'stipulations'" class="form-stack">
            <FloatLabel class="full">
              <Textarea
                id="lb-stip"
                v-model="answers.specialConditions"
                rows="8"
                fluid
                autoResize
              />
              <label for="lb-stip">Special conditions &amp; stipulations (optional)</label>
            </FloatLabel>
            <p class="muted full">
              Examples: quiet hours, parking assignments, storage rules, guest limits. Avoid language
              that waives URLTA rights.
            </p>
          </div>

          <!-- 9. REVIEW -->
          <div v-else-if="currentStep.id === 'review'" class="review-stack">
            <div v-for="block in reviewBlocks" :key="block.title" class="review-block">
              <h3>{{ block.title }}</h3>
              <ul>
                <li v-for="(line, i) in block.lines" :key="i">{{ line }}</li>
              </ul>
            </div>
            <p class="step-help">
              Generating the lease creates a printable document for wet-ink signature only. The PDF is
              the record for now — no structured lease row and no DocuSign yet.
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
import { documentApi, propertyApi, residenceApi, unitApi } from '@/api/client'
import type { Unit } from '@/types/unit'
import { buildPrintableLeaseHtml } from '@/lease/buildPrintableLease'
import { getStatePack } from '@/lease/packs'
import { applyTermTypeDefaults, emptyLeaseAnswers } from '@/lease/packs/tennessee'
import { visibleLeaseSteps } from '@/lease/steps'
import {
  LEASE_TERM_OPTIONS,
  type LeaseAnswers,
  type LeaseTermType,
  type UtilityPayer,
} from '@/lease/types'
import type { Residence } from '@/types/residence'

const route = useRoute()
const router = useRouter()

const pack = getStatePack('TN')
const answers = reactive<LeaseAnswers>(emptyLeaseAnswers(pack))

const stepIndex = ref(0)
const loading = ref(true)
const loadError = ref<string | null>(null)
const stepError = ref<string | null>(null)
const activeLeaseWarning = ref<string | null>(null)
const propertyId = ref<number | null>(null)
const seedResidenceId = ref<number | null>(null)
const currentOccupants = ref<Residence[]>([])
const units = ref<Unit[]>([])
const selectedUnitId = ref<number | null>(null)

const unitOptions = computed(() =>
  units.value.map((u) => ({
    label: u.name,
    value: u.id,
  })),
)
const printFrame = ref<HTMLIFrameElement | null>(null)
const newResidentName = ref('')
const creatingResident = ref(false)

const termOptions = LEASE_TERM_OPTIONS

const steps = computed(() => visibleLeaseSteps(answers))
const questionStepCount = computed(() => steps.value.filter((s) => s.id !== 'document').length)
const currentStep = computed(() => steps.value[stepIndex.value] ?? null)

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
    applyTermTypeDefaults(answers)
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

/** If lead step appears/disappears, keep index on a valid step. */
watch(steps, (next, prev) => {
  if (!prev || next.length === prev.length) return
  const id = prev[stepIndex.value]?.id
  if (!id) return
  const idx = next.findIndex((s) => s.id === id)
  stepIndex.value = idx >= 0 ? idx : Math.min(stepIndex.value, next.length - 1)
})

const reviewBlocks = computed(() => [
  {
    title: 'Term & parties',
    lines: [
      `Term: ${termLabel(answers.termType)}`,
      `Dates: ${answers.startDate || '—'}${
        answers.termType === 'month-to-month' ? ' (month-to-month)' : ` → ${answers.endDate || '—'}`
      }`,
      `Notice: ${answers.nonrenewalNoticeDays} days`,
      `Landlord: ${answers.landlordName || '—'}`,
      `Tenant: ${answers.tenantName || '—'}`,
      `Additional occupants: ${answers.additionalOccupants || 'None'}`,
    ],
  },
  {
    title: 'Premises',
    lines: [
      `Address: ${answers.premisesAddress || '—'}${answers.unitLabel ? `, Unit ${answers.unitLabel}` : ''}`,
      `Year built: ${answers.yearBuilt ?? 'Unknown'}`,
    ],
  },
  {
    title: 'Money',
    lines: [
      `Rent: ${formatMoney(answers.monthlyRent)} due day ${answers.rentDueDay}`,
      `Rent-increase notice: ${answers.rentIncreaseNoticeDays} days`,
      answers.chargesDeposit
        ? `Deposit: ${formatMoney(answers.depositAmount)} at ${answers.depositBankLocation || '(bank on disclosures)'}`
        : 'Deposit: none',
      `Late fee: ${answers.lateFeePercentOfPastDue}% after ${answers.lateFeeGraceDays}-day grace`,
    ],
  },
  {
    title: 'Disclosures & rules',
    lines: [
      `Manager: ${answers.managerName || '—'}`,
      `Maintenance: ${answers.maintenanceContact || '—'}`,
      `Insurance notice: ${answers.acknowledgeNoLandlordContentsInsurance ? 'Yes' : 'Missing'}`,
      `Lead disclosure: ${answers.includeLeadDisclosure ? 'Yes' : 'No'}`,
      `Pets: ${answers.petsAllowed ? answers.petsDescription || 'Allowed' : 'Not allowed'}`,
      `Smoking: ${answers.smokingAllowed ? 'Allowed' : 'Not allowed'}`,
      `Special conditions: ${answers.specialConditions.trim() ? 'Included' : 'None'}`,
    ],
  },
])

onMounted(async () => {
  try {
    const fromParam = Number(route.params.id)
    const fromQueryResidence = Number(route.query.residenceId)
    const fromQueryProperty = Number(route.query.propertyId)

    let residence: Residence | null = null
    if (Number.isFinite(fromParam) && fromParam > 0) {
      residence = await residenceApi.get(fromParam)
      seedResidenceId.value = residence.id
      propertyId.value = residence.property_id
    } else if (Number.isFinite(fromQueryResidence) && fromQueryResidence > 0) {
      residence = await residenceApi.get(fromQueryResidence)
      seedResidenceId.value = residence.id
      propertyId.value = residence.property_id
    } else if (Number.isFinite(fromQueryProperty) && fromQueryProperty > 0) {
      propertyId.value = fromQueryProperty
    } else {
      loadError.value = 'Open the wizard from a property or resident on Residence and Leases.'
      return
    }

    const pid = propertyId.value!
    currentOccupants.value = await residenceApi.list({ property_id: pid, is_active: true })
    try {
      units.value = await unitApi.list(pid)
    } catch {
      units.value = []
    }

    try {
      const property = await propertyApi.get(pid)
      answers.premisesAddress = property.address?.trim() || property.name || ''
    } catch {
      // optional
    }

    if (residence) {
      applyResidencePrefill(residence)
    } else if (currentOccupants.value.length === 1) {
      applyResidencePrefill(currentOccupants.value[0])
      seedResidenceId.value = currentOccupants.value[0].id
    } else if (units.value.length > 0) {
      selectedUnitId.value = units.value[0].id
      applySelectedUnit()
    }

    if (!answers.startDate) {
      answers.startDate = todayISO()
      applyTermTypeDefaults(answers)
    }

    await evaluateActiveLeaseGuard(propertyId.value!, seedResidenceId.value)
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load lease wizard'
  } finally {
    loading.value = false
  }
})

async function evaluateActiveLeaseGuard(_propertyId: number, forResidenceId: number | null) {
  const unitId = selectedUnitId.value
  const others = currentOccupants.value.filter((r) => {
    if (r.id === forResidenceId) return false
    if (unitId != null && r.unit_id != null) return r.unit_id === unitId
    return true
  })
  if (others.length === 0) {
    activeLeaseWarning.value = null
    return
  }
  const withDocs: string[] = []
  await Promise.all(
    others.map(async (r) => {
      try {
        await documentApi.get(r.id)
        withDocs.push(r.name)
      } catch {
        // no PDF
      }
    }),
  )
  if (withDocs.length > 0) {
    activeLeaseWarning.value = `This unit already has an active lease PDF on file for: ${withDocs.join(
      ', ',
    )}. Creating another lease may overlap an existing tenancy — continue only if intentional.`
  } else if (others.length > 0 && forResidenceId == null) {
    activeLeaseWarning.value = `This unit already has current occupants (${others
      .map((o) => o.name)
      .join(', ')}). Confirm you are not stacking a second mid-term lease.`
  } else {
    activeLeaseWarning.value = null
  }
}

function applySelectedUnit() {
  const unit = units.value.find((u) => u.id === selectedUnitId.value)
  if (!unit) return
  answers.unitLabel = unit.name
  if (!answers.monthlyRent && unit.monthly_rent > 0) {
    answers.monthlyRent = unit.monthly_rent
  }
  if (unit.deposit > 0) {
    answers.chargesDeposit = true
    answers.depositAmount = unit.deposit
  }
  if (unit.lease_length_months === 12) answers.termType = '12'
  else if (unit.lease_length_months === 6) answers.termType = '6'
  else if (unit.lease_length_months === 3) answers.termType = '3'
  else if (unit.lease_length_months === 24) answers.termType = '24'
}

function applyResidencePrefill(r: Residence) {
  answers.tenantName = r.name?.trim() ?? ''
  answers.monthlyRent = r.monthly_rent ?? 0
  if (r.unit_id) {
    selectedUnitId.value = r.unit_id
    applySelectedUnit()
    if (r.monthly_rent) answers.monthlyRent = r.monthly_rent
  }
  if (r.start_date) {
    answers.startDate = r.start_date
    applyTermTypeDefaults(answers)
  }
  const others = currentOccupants.value
    .filter((o) => o.id !== r.id)
    .map((o) => o.name)
    .filter(Boolean)
  if (others.length) answers.additionalOccupants = others.join(', ')
}

function selectPrimaryResident(r: Residence) {
  seedResidenceId.value = r.id
  applyResidencePrefill(r)
  void evaluateActiveLeaseGuard(propertyId.value!, r.id)
}

watch(selectedUnitId, () => {
  if (propertyId.value) {
    void evaluateActiveLeaseGuard(propertyId.value, seedResidenceId.value)
  }
})

async function createResidentInline() {
  if (!propertyId.value || !newResidentName.value.trim()) return
  creatingResident.value = true
  try {
    const created = await residenceApi.create({
      property_id: propertyId.value,
      unit_id: selectedUnitId.value,
      name: newResidentName.value.trim(),
      phone: '',
      email: '',
      start_date: answers.startDate || todayISO(),
      is_active: true,
      is_minor: false,
      monthly_rent: answers.monthlyRent || 0,
    })
    currentOccupants.value = await residenceApi.list({
      property_id: propertyId.value,
      is_active: true,
    })
    selectPrimaryResident(created)
    newResidentName.value = ''
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : 'Could not create resident'
  } finally {
    creatingResident.value = false
  }
}

function onTermTypeChange(value: LeaseTermType) {
  answers.termType = value
  applyTermTypeDefaults(answers)
}

function termLabel(t: LeaseTermType): string {
  return LEASE_TERM_OPTIONS.find((o) => o.value === t)?.label ?? t
}

function todayISO(): string {
  return toISO(new Date())
}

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
  const query: Record<string, string> = {}
  if (propertyId.value) query.propertyId = String(propertyId.value)
  router.push({ name: 'residences', query })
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
  if (stepIndex.value < steps.value.length - 1) {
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

.builder-card,
.occupants-card {
  width: 100%;
}

.occupant-list {
  margin: 0;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.35rem;
}

.form-stack,
.review-stack {
  display: grid;
  gap: 1.25rem;
  margin-bottom: 1.25rem;
}

.step-help,
.muted {
  margin: 0;
  color: var(--text-secondary);
}

.step-help {
  margin-bottom: 1.25rem;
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

.field-block,
.full {
  grid-column: 1 / -1;
}

.field-label {
  display: block;
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.create-resident {
  padding-top: 0.5rem;
  border-top: 1px solid var(--p-surface-200);
}

.create-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.create-row .grow {
  flex: 1 1 12rem;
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
  .form-stack > .muted,
  .form-stack > .full,
  .form-stack > .field-block,
  .form-stack > .create-resident,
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
