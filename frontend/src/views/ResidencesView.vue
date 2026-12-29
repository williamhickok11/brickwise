<template>
  <div class="page-view residences">
    <div class="page-header">
      <div>
        <h1 class="page-title">Residence and Leases</h1>
        <p class="page-subtitle">
          Pick a property, review occupants, and build or attach a lease PDF
        </p>
      </div>
    </div>

    <Message v-if="propertyStore.error" severity="error" class="mb-3" :closable="false">
      {{ propertyStore.error }}
    </Message>

    <Card class="mb-3">
      <template #title>Property</template>
      <template #content>
        <div v-if="propertyStore.loading && properties.length === 0" class="state-block">
          <ProgressSpinner />
          <p>Loading properties…</p>
        </div>
        <div v-else-if="properties.length === 0" class="empty-state">
          <p>No properties yet. Add one in Properties.</p>
          <Button label="Go to properties" icon="pi pi-building" as="router-link" to="/properties" />
        </div>
        <div v-else class="property-picker">
          <label class="field-label" for="residence-property">Select a property</label>
          <Select
            id="residence-property"
            v-model="selectedPropertyId"
            :options="properties"
            optionLabel="name"
            optionValue="id"
            placeholder="Select a property"
            fluid
            aria-label="Property"
          />
          <p class="picker-hint">
            Leases are scoped to one property at a time — not a global lease list.
          </p>
        </div>
      </template>
    </Card>

    <template v-if="selectedPropertyId !== null">
      <Message severity="info" class="mb-3 metro-note" :closable="false">
        Metro Nashville landlord registration (1–4 unit / condo rentals) is an owner obligation via
        Codes / ePermits — it is outside the lease wizard. See
        <a
          href="https://www.nashville.gov/departments/codes/property-standards/landlord-registration"
          target="_blank"
          rel="noopener noreferrer"
          >nashville.gov landlord registration</a
        >.
      </Message>

      <div class="detail-header">
        <div>
          <h2 class="section-title">{{ selectedPropertyName }}</h2>
          <p class="detail-subtitle">Current occupants are shown read-only in the list below.</p>
        </div>
        <div class="header-actions">
          <SelectButton
            v-model="rosterMode"
            :options="rosterOptions"
            optionLabel="label"
            optionValue="value"
            aria-label="Current or former residents"
          />
          <Button
            v-if="!showResidentForm"
            label="Add resident"
            icon="pi pi-user-plus"
            outlined
            size="large"
            @click="openAdd"
          />
          <Button
            v-else
            label="Cancel"
            icon="pi pi-times"
            outlined
            size="large"
            @click="cancelForm"
          />
          <Button
            label="Add lease"
            icon="pi pi-file-edit"
            size="large"
            :disabled="rosterMode !== 'current' || leaseEntryMode !== null"
            @click="startLeaseForProperty"
          />
        </div>
      </div>

      <Message v-if="leaseGuardMessage" severity="warn" class="mb-3" :closable="false">
        {{ leaseGuardMessage }}
        <div class="guard-actions">
          <Button
            label="Continue anyway"
            size="small"
            severity="warning"
            @click="confirmLeaseDespiteGuard"
          />
          <Button label="Cancel" size="small" text @click="cancelLeaseGuard" />
        </div>
      </Message>

      <Message v-if="residenceStore.error" severity="error" class="mb-3" :closable="false">
        {{ residenceStore.error }}
      </Message>

      <!-- Create-lease path chooser: wizard vs upload -->
      <Card v-if="leaseEntryMode === 'choose'" class="mb-3 lease-chooser">
        <template #title>How do you want to add a lease?</template>
        <template #content>
          <p class="chooser-help">
            Pick a path for
            <strong>{{ selectedPropertyName }}</strong
            >{{
              uploadForm.seedResidenceId
                ? ` · starting from ${seedResidenceName || 'this resident'}`
                : ''
            }}.
          </p>
          <div class="chooser-grid">
            <button type="button" class="chooser-option" @click="chooseWizardPath">
              <i class="pi pi-list-check" aria-hidden="true" />
              <span class="chooser-title">Create with wizard</span>
              <span class="chooser-desc">
                Step-through Tennessee lease builder, then print / save a PDF.
              </span>
            </button>
            <button type="button" class="chooser-option" @click="chooseUploadPath">
              <i class="pi pi-upload" aria-hidden="true" />
              <span class="chooser-title">Upload your own lease</span>
              <span class="chooser-desc">
                Enter lease dates, pick or create the resident, and attach a PDF you already have.
              </span>
            </button>
          </div>
          <div class="dialog-actions mt-3">
            <Button label="Cancel" outlined size="large" @click="cancelLeaseEntry" />
          </div>
        </template>
      </Card>

      <!-- Upload-your-own-lease form -->
      <Card v-else-if="leaseEntryMode === 'upload'" class="mb-3">
        <template #title>Upload your own lease</template>
        <template #content>
          <p class="chooser-help">
            Same resident model as the wizard — the PDF is stored on that resident (existing document
            API). Lease dates are saved on the resident record.
          </p>
          <form class="form-grid" @submit.prevent="submitUploadedLease">
            <div class="field-block full">
              <label class="field-label" for="upload-resident">Resident</label>
              <Select
                id="upload-resident"
                v-model="uploadForm.seedResidenceId"
                :options="residentSelectOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Select an existing resident or create new"
                fluid
                :disabled="uploadForm.lockResident"
              />
            </div>

            <div class="field-block full">
              <label class="field-label" for="upload-unit">Unit</label>
              <Select
                id="upload-unit"
                v-model="uploadForm.unitId"
                :options="unitOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Select a unit"
                fluid
              />
            </div>

            <template v-if="uploadForm.seedResidenceId === NEW_RESIDENT_VALUE">
              <FloatLabel>
                <InputText id="upload-new-name" v-model="uploadForm.newResidentName" required fluid />
                <label for="upload-new-name">New resident name</label>
              </FloatLabel>
              <FloatLabel>
                <InputNumber
                  id="upload-rent"
                  v-model="uploadForm.monthlyRent"
                  mode="currency"
                  currency="USD"
                  locale="en-US"
                  :min="0"
                  fluid
                />
                <label for="upload-rent">Monthly rent (optional)</label>
              </FloatLabel>
            </template>

            <FloatLabel>
              <DatePicker
                id="upload-start"
                v-model="uploadStartModel"
                dateFormat="yy-mm-dd"
                showIcon
                fluid
              />
              <label for="upload-start">Lease start date</label>
            </FloatLabel>
            <FloatLabel>
              <DatePicker
                id="upload-end"
                v-model="uploadEndModel"
                dateFormat="yy-mm-dd"
                showIcon
                fluid
              />
              <label for="upload-end">Lease end date</label>
            </FloatLabel>

            <div class="field-block full">
              <label class="field-label" for="upload-pdf">Lease PDF</label>
              <input
                id="upload-pdf"
                ref="uploadFileInput"
                type="file"
                accept="application/pdf,.pdf"
                class="pdf-file-input"
                @change="onUploadFileChosen"
              />
              <div class="upload-file-row">
                <Button
                  type="button"
                  :label="uploadForm.file ? 'Change PDF' : 'Choose PDF'"
                  icon="pi pi-file-pdf"
                  outlined
                  size="large"
                  @click="uploadFileInput?.click()"
                />
                <span class="upload-file-name">{{
                  uploadForm.file ? uploadForm.file.name : 'No file selected'
                }}</span>
              </div>
            </div>

            <div class="dialog-actions full">
              <Button
                type="submit"
                label="Save lease PDF"
                icon="pi pi-check"
                size="large"
                :loading="uploadBusy"
                :disabled="!canSubmitUpload"
              />
              <Button
                type="button"
                label="Back"
                outlined
                size="large"
                :disabled="uploadBusy"
                @click="leaseEntryMode = 'choose'"
              />
              <Button
                type="button"
                label="Cancel"
                text
                size="large"
                :disabled="uploadBusy"
                @click="cancelLeaseEntry"
              />
            </div>
          </form>
        </template>
      </Card>

      <Card v-if="showResidentForm" class="mb-3">
        <template #title>{{ editingId ? 'Edit resident' : 'New resident' }}</template>
        <template #content>
          <form class="form-grid" @submit.prevent="handleSubmit">
            <div class="field-block full">
              <label class="field-label" for="r-unit">Unit</label>
              <Select
                id="r-unit"
                v-model="form.unit_id"
                :options="unitOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Select a unit"
                fluid
              />
            </div>
            <FloatLabel>
              <InputText id="r-name" v-model="form.name" required fluid />
              <label for="r-name">Name</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="r-phone" v-model="form.phone" fluid />
              <label for="r-phone">Phone (optional)</label>
            </FloatLabel>
            <FloatLabel>
              <InputText id="r-email" v-model="form.email" type="email" fluid />
              <label for="r-email">Email (optional)</label>
            </FloatLabel>
            <FloatLabel>
              <InputNumber
                id="r-rent"
                v-model="form.monthly_rent"
                mode="currency"
                currency="USD"
                locale="en-US"
                :min="0"
                fluid
              />
              <label for="r-rent">Monthly rent</label>
            </FloatLabel>
            <FloatLabel>
              <DatePicker id="r-start" v-model="startDateModel" dateFormat="yy-mm-dd" showIcon fluid />
              <label for="r-start">Move-in date</label>
            </FloatLabel>
            <FloatLabel>
              <DatePicker id="r-end" v-model="endDateModel" dateFormat="yy-mm-dd" showIcon fluid />
              <label for="r-end">Move-out date (optional)</label>
            </FloatLabel>
            <div class="checkbox-row">
              <Checkbox v-model="form.is_active" inputId="r-active" binary />
              <label for="r-active">Active resident</label>
            </div>
            <div class="checkbox-row">
              <Checkbox v-model="form.is_minor" inputId="r-minor" binary />
              <label for="r-minor">Minor</label>
            </div>
            <Button
              type="submit"
              :label="editingId ? 'Save changes' : 'Add resident'"
              icon="pi pi-check"
              size="large"
              class="submit-btn"
              :loading="residenceStore.loading"
            />
          </form>
        </template>
      </Card>

      <Card class="mb-3">
        <template #title>
          {{ rosterMode === 'current' ? 'Current' : 'Former' }} residents
          ({{ displayedResidents.length }})
        </template>
        <template #content>
          <div v-if="residenceStore.loading && displayedResidents.length === 0" class="state-block">
            <ProgressSpinner />
          </div>
          <p v-else-if="displayedResidents.length === 0" class="empty-mini">
            {{
              rosterMode === 'current'
                ? 'No current residents yet. Add a resident or start a lease.'
                : 'No former residents yet.'
            }}
          </p>
          <div v-else class="resident-list">
            <div
              v-for="r in displayedResidents"
              :key="r.id"
              class="resident-row"
              :class="{ former: rosterMode === 'former' }"
            >
              <div class="resident-top">
                <div>
                  <div class="resident-name">
                    {{ r.name }}
                    <span v-if="r.is_minor" class="minor-flag">Minor</span>
                    <span v-if="documentsByResidence[r.id]" class="lease-flag">Lease PDF</span>
                  </div>
                  <div class="resident-meta">
                    <span v-if="unitName(r.unit_id)">{{ unitName(r.unit_id) }} · </span>
                    <span>Move-in: {{ r.start_date }}</span>
                    <span v-if="r.end_date"> · End: {{ r.end_date }}</span>
                    <span v-if="r.monthly_rent > 0"> · Rent: {{ formatCurrency(r.monthly_rent) }}/mo</span>
                    <span v-if="r.phone"> · {{ r.phone }}</span>
                    <span v-else-if="r.email"> · {{ r.email }}</span>
                  </div>
                </div>
                <div class="resident-actions">
                  <Button
                    icon="pi pi-pencil"
                    outlined
                    size="large"
                    aria-label="Edit resident"
                    @click="openEdit(r)"
                  />
                  <Button
                    v-if="rosterMode === 'current'"
                    label="Move out"
                    outlined
                    size="large"
                    @click="startMoveOut(r)"
                  />
                </div>
              </div>
              <div class="lease-panel">
                <div class="lease-panel-label">Lease</div>
                <div class="lease-panel-actions">
                  <input
                    :ref="(el) => setFileInputRef(r.id, el)"
                    type="file"
                    accept="application/pdf,.pdf"
                    class="file-input"
                    @change="(e) => onLeaseFileSelected(r.id, e)"
                  />
                  <Button
                    v-if="documentsByResidence[r.id]"
                    icon="pi pi-download"
                    outlined
                    size="large"
                    aria-label="Download lease PDF"
                    :loading="docBusyId === r.id"
                    @click="downloadLease(r.id)"
                  />
                  <Button
                    :label="documentsByResidence[r.id] ? 'Replace PDF' : 'Upload lease PDF'"
                    icon="pi pi-file-pdf"
                    outlined
                    size="large"
                    :loading="docBusyId === r.id"
                    @click="triggerLeaseUpload(r.id)"
                  />
                  <Button
                    label="Add lease…"
                    icon="pi pi-file-edit"
                    size="large"
                    @click="startLeaseForResident(r.id)"
                  />
                </div>
              </div>
            </div>
          </div>

          <Card v-if="moveOutTarget" class="moveout-card mt-3">
            <template #title>Move out: {{ moveOutTarget.name }}</template>
            <template #content>
              <FloatLabel class="mb-3">
                <DatePicker v-model="moveOutDateModel" dateFormat="yy-mm-dd" showIcon fluid />
                <label>End date</label>
              </FloatLabel>
              <div class="dialog-actions">
                <Button
                  label="Confirm move out"
                  icon="pi pi-check"
                  size="large"
                  :loading="residenceStore.loading"
                  :disabled="!moveOutEndDate"
                  @click="confirmMoveOut"
                />
                <Button label="Cancel" outlined size="large" @click="cancelMoveOut" />
              </div>
            </template>
          </Card>
        </template>
      </Card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import FloatLabel from 'primevue/floatlabel'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { useToast } from 'primevue/usetoast'
import { documentApi, unitApi } from '@/api/client'
import { usePropertyStore } from '@/stores/property'
import { useResidenceStore } from '@/stores/residence'
import type { DocumentMeta } from '@/types/document'
import type { Unit } from '@/types/unit'
import type {
  CreateResidenceRequest,
  Residence,
  UpdateResidenceRequest,
} from '@/types/residence'

const route = useRoute()
const router = useRouter()
const propertyStore = usePropertyStore()
const residenceStore = useResidenceStore()
const toast = useToast()

const properties = computed(() => propertyStore.properties ?? [])

const selectedPropertyId = ref<number | null>(null)
const showAddForm = ref(false)
const editingId = ref<number | null>(null)
const rosterMode = ref<'current' | 'former'>('current')
const rosterOptions: { label: string; value: 'current' | 'former' }[] = [
  { label: 'Current', value: 'current' },
  { label: 'Former', value: 'former' },
]
const showResidentForm = computed(() => showAddForm.value || editingId.value !== null)
const units = ref<Unit[]>([])
const documentsByResidence = ref<Record<number, DocumentMeta>>({})
const docBusyId = ref<number | null>(null)
const fileInputs = ref<Record<number, HTMLInputElement | null>>({})
const leaseGuardMessage = ref<string | null>(null)
const pendingLeaseTarget = ref<{ kind: 'property' } | { kind: 'residence'; id: number } | null>(
  null,
)

/** null = idle; choose = wizard vs upload; upload = upload-your-own form */
const leaseEntryMode = ref<null | 'choose' | 'upload'>(null)
const NEW_RESIDENT_VALUE = 0
const uploadBusy = ref(false)
const uploadFileInput = ref<HTMLInputElement | null>(null)
const uploadForm = ref({
  seedResidenceId: null as number | null,
  lockResident: false,
  unitId: null as number | null,
  newResidentName: '',
  monthlyRent: 0,
  startDate: todayISO(),
  endDate: '',
  file: null as File | null,
})

const unitOptions = computed(() =>
  units.value.map((u) => ({
    label: u.name,
    value: u.id,
  })),
)

function unitName(unitId: number | null | undefined): string {
  if (!unitId) return ''
  return units.value.find((u) => u.id === unitId)?.name ?? ''
}

function defaultUnitId(): number | null {
  return units.value[0]?.id ?? null
}

const residentSelectOptions = computed(() => {
  const opts = residenceStore.currentResidents.map((r) => ({
    label: documentsByResidence.value[r.id] ? `${r.name} (has lease PDF)` : r.name,
    value: r.id,
  }))
  opts.push({ label: 'Create new resident…', value: NEW_RESIDENT_VALUE })
  return opts
})

const seedResidenceName = computed(() => {
  const id = uploadForm.value.seedResidenceId
  if (id === null || id === NEW_RESIDENT_VALUE) return ''
  return residenceStore.currentResidents.find((r) => r.id === id)?.name ?? ''
})

const uploadStartModel = computed({
  get: () => (uploadForm.value.startDate ? parseDate(uploadForm.value.startDate) : null),
  set: (val: Date | null) => {
    uploadForm.value.startDate = val ? toISO(val) : ''
  },
})

const uploadEndModel = computed({
  get: () => (uploadForm.value.endDate ? parseDate(uploadForm.value.endDate) : null),
  set: (val: Date | null) => {
    uploadForm.value.endDate = val ? toISO(val) : ''
  },
})

const canSubmitUpload = computed(() => {
  if (!uploadForm.value.startDate || !uploadForm.value.endDate || !uploadForm.value.file) {
    return false
  }
  if (uploadForm.value.endDate < uploadForm.value.startDate) return false
  if (!uploadForm.value.unitId) return false
  if (uploadForm.value.seedResidenceId === NEW_RESIDENT_VALUE) {
    return uploadForm.value.newResidentName.trim().length > 0
  }
  return uploadForm.value.seedResidenceId !== null && uploadForm.value.seedResidenceId > 0
})

const displayedResidents = computed(() =>
  rosterMode.value === 'current'
    ? residenceStore.currentResidents
    : residenceStore.formerResidents,
)

const form = ref<CreateResidenceRequest>({
  property_id: 0,
  unit_id: null,
  name: '',
  phone: '',
  email: '',
  start_date: todayISO(),
  end_date: undefined,
  is_active: true,
  is_minor: false,
  monthly_rent: 0,
})

const startDateModel = computed({
  get: () => parseDate(form.value.start_date),
  set: (val: Date | null) => {
    if (val) form.value.start_date = toISO(val)
  },
})

const endDateModel = computed({
  get: () => (form.value.end_date ? parseDate(form.value.end_date) : null),
  set: (val: Date | null) => {
    form.value.end_date = val ? toISO(val) : undefined
  },
})

function todayISO(): string {
  return new Date().toISOString().split('T')[0]
}

function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toISO(date: Date): string {
  return date.toISOString().split('T')[0]
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

const selectedProperty = computed(() => {
  if (selectedPropertyId.value === null) return null
  return properties.value.find((p) => p.id === selectedPropertyId.value) ?? null
})

const selectedPropertyName = computed(() => selectedProperty.value?.name ?? 'Unknown')

onMounted(async () => {
  await propertyStore.fetchProperties()
  applyPropertyQuery()
})

watch(
  () => route.query.propertyId,
  () => applyPropertyQuery(),
)

function applyPropertyQuery() {
  const raw = route.query.propertyId
  const id = Number(Array.isArray(raw) ? raw[0] : raw)
  if (Number.isFinite(id) && id > 0) {
    selectedPropertyId.value = id
    return
  }
  if (selectedPropertyId.value === null && properties.value.length > 0) {
    selectedPropertyId.value = properties.value[0].id
  }
}

watch(
  () => properties.value,
  (props) => {
    if (selectedPropertyId.value === null && props.length > 0) {
      applyPropertyQuery()
    }
  },
)

watch(
  () => selectedPropertyId.value,
  async (id) => {
    if (id === null) return
    cancelForm()
    cancelLeaseEntry()
    rosterMode.value = 'current'
    documentsByResidence.value = {}
    units.value = []
    // Keep URL deep-linkable without fighting the user mid-select.
    if (String(route.query.propertyId ?? '') !== String(id)) {
      router.replace({ name: 'residences', query: { propertyId: String(id) } })
    }
    try {
      units.value = await unitApi.list(id)
    } catch {
      units.value = []
    }
    await residenceStore.fetchCurrentResidents(id)
    await residenceStore.fetchFormerResidents(id)
    await loadDocumentsForLoadedResidents()
  },
)

function setFileInputRef(residenceId: number, el: unknown) {
  fileInputs.value[residenceId] = (el as HTMLInputElement | null) ?? null
}

async function loadDocumentsForLoadedResidents() {
  const residents = [
    ...residenceStore.currentResidents,
    ...residenceStore.formerResidents,
  ]
  const next: Record<number, DocumentMeta> = {}
  await Promise.all(
    residents.map(async (r) => {
      try {
        next[r.id] = await documentApi.get(r.id)
      } catch {
        // No document attached
      }
    }),
  )
  documentsByResidence.value = next
}

function residentsWithLeasePdf(unitId?: number | null): Residence[] {
  return residenceStore.currentResidents.filter((r) => {
    if (!documentsByResidence.value[r.id]) return false
    if (unitId == null) return true
    return r.unit_id === unitId
  })
}

function resetUploadForm(seedResidenceId: number | null = null, lockResident = false) {
  let start = todayISO()
  let end = ''
  let rent = 0
  let unitId = defaultUnitId()
  if (seedResidenceId && seedResidenceId > 0) {
    const r = residenceStore.currentResidents.find((x) => x.id === seedResidenceId)
    if (r) {
      start = r.start_date || start
      end = r.end_date || ''
      rent = r.monthly_rent ?? 0
      unitId = r.unit_id ?? unitId
    }
  }
  uploadForm.value = {
    seedResidenceId:
      seedResidenceId && seedResidenceId > 0
        ? seedResidenceId
        : residenceStore.currentResidents.length === 1
          ? residenceStore.currentResidents[0].id
          : NEW_RESIDENT_VALUE,
    lockResident,
    unitId,
    newResidentName: '',
    monthlyRent: rent,
    startDate: start,
    endDate: end,
    file: null,
  }
  if (uploadFileInput.value) uploadFileInput.value.value = ''
}

function openLeaseChooser(seedResidenceId: number | null = null, lockResident = false) {
  cancelForm()
  leaseGuardMessage.value = null
  resetUploadForm(seedResidenceId, lockResident)
  leaseEntryMode.value = 'choose'
}

function cancelLeaseEntry() {
  leaseEntryMode.value = null
  leaseGuardMessage.value = null
  pendingLeaseTarget.value = null
  resetUploadForm()
}

function cancelLeaseGuard() {
  leaseGuardMessage.value = null
  pendingLeaseTarget.value = null
}

function startLeaseForResident(residenceId: number) {
  const resident = residenceStore.currentResidents.find((r) => r.id === residenceId)
  const othersWithLease = residentsWithLeasePdf(resident?.unit_id).filter((r) => r.id !== residenceId)
  if (othersWithLease.length > 0) {
    pendingLeaseTarget.value = { kind: 'residence', id: residenceId }
    leaseGuardMessage.value = `Another current resident on this unit already has a lease PDF (${othersWithLease
      .map((r) => r.name)
      .join(', ')}). Adding another lease may overlap an active tenancy.`
    return
  }
  openLeaseChooser(residenceId, true)
}

function startLeaseForProperty() {
  if (selectedPropertyId.value === null) return
  if (units.value.length > 1) {
    openLeaseChooser(null, false)
    return
  }
  const withLease = residentsWithLeasePdf()
  if (withLease.length > 0) {
    pendingLeaseTarget.value = { kind: 'property' }
    leaseGuardMessage.value = `This property already has an active lease PDF for: ${withLease
      .map((r) => r.name)
      .join(', ')}. Create another only if intentional.`
    return
  }
  openLeaseChooser(null, false)
}

function confirmLeaseDespiteGuard() {
  const target = pendingLeaseTarget.value
  leaseGuardMessage.value = null
  pendingLeaseTarget.value = null
  if (!target) return
  if (target.kind === 'residence') openLeaseChooser(target.id, true)
  else openLeaseChooser(null, false)
}

function chooseWizardPath() {
  const seed = uploadForm.value.seedResidenceId
  leaseEntryMode.value = null
  if (seed && seed > 0) {
    navigateToBuilder({ residenceId: seed })
    return
  }
  if (selectedPropertyId.value !== null) {
    navigateToBuilder({ propertyId: selectedPropertyId.value })
  }
}

function chooseUploadPath() {
  leaseEntryMode.value = 'upload'
}

function navigateToBuilder(opts: { residenceId?: number; propertyId?: number }) {
  if (opts.residenceId) {
    router.push({
      name: 'lease-builder',
      params: { id: String(opts.residenceId) },
    })
    return
  }
  router.push({
    name: 'lease-builder-new',
    query: { propertyId: String(opts.propertyId) },
  })
}

function onUploadFileChosen(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  if (!file) {
    uploadForm.value.file = null
    return
  }
  if (file.type && file.type !== 'application/pdf') {
    toast.add({
      severity: 'error',
      summary: 'PDF only',
      detail: 'Lease documents must be PDF files.',
      life: 4000,
    })
    input.value = ''
    uploadForm.value.file = null
    return
  }
  uploadForm.value.file = file
}

async function submitUploadedLease() {
  if (selectedPropertyId.value === null || !canSubmitUpload.value || !uploadForm.value.file) {
    return
  }
  uploadBusy.value = true
  try {
    let residenceId = uploadForm.value.seedResidenceId
    const start = uploadForm.value.startDate
    const end = uploadForm.value.endDate

    if (residenceId === NEW_RESIDENT_VALUE) {
      const created = await residenceStore.createResident({
        property_id: selectedPropertyId.value,
        unit_id: uploadForm.value.unitId,
        name: uploadForm.value.newResidentName.trim(),
        phone: '',
        email: '',
        start_date: start,
        end_date: end,
        is_active: true,
        is_minor: false,
        monthly_rent: uploadForm.value.monthlyRent ?? 0,
      })
      residenceId = created.id
    } else if (residenceId && residenceId > 0) {
      const existing = residenceStore.currentResidents.find((r) => r.id === residenceId)
      if (!existing) throw new Error('Resident not found')
      await residenceStore.updateResident(residenceId, {
        property_id: existing.property_id,
        unit_id: uploadForm.value.unitId ?? existing.unit_id,
        name: existing.name,
        phone: existing.phone ?? '',
        email: existing.email ?? '',
        start_date: start,
        end_date: end,
        is_active: true,
        is_minor: existing.is_minor ?? false,
        monthly_rent: existing.monthly_rent ?? 0,
      })
    } else {
      throw new Error('Select or create a resident')
    }

    const meta = await documentApi.upload(residenceId, uploadForm.value.file)
    documentsByResidence.value = {
      ...documentsByResidence.value,
      [residenceId]: meta,
    }
    await residenceStore.fetchCurrentResidents(selectedPropertyId.value)
    await residenceStore.fetchFormerResidents(selectedPropertyId.value)
    cancelLeaseEntry()
    toast.add({
      severity: 'success',
      summary: 'Lease PDF saved',
      detail: 'Dates updated on the resident and PDF attached.',
      life: 4000,
    })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Upload failed',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
  } finally {
    uploadBusy.value = false
  }
}

function triggerLeaseUpload(residenceId: number) {
  fileInputs.value[residenceId]?.click()
}

async function onLeaseFileSelected(residenceId: number, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  if (file.type && file.type !== 'application/pdf') {
    toast.add({
      severity: 'error',
      summary: 'PDF only',
      detail: 'Lease documents must be PDF files.',
      life: 4000,
    })
    return
  }

  docBusyId.value = residenceId
  try {
    const meta = await documentApi.upload(residenceId, file)
    documentsByResidence.value = {
      ...documentsByResidence.value,
      [residenceId]: meta,
    }
    toast.add({ severity: 'success', summary: 'Lease PDF saved', life: 3000 })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Upload failed',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
  } finally {
    docBusyId.value = null
  }
}

async function downloadLease(residenceId: number) {
  docBusyId.value = residenceId
  try {
    const blob = await documentApi.download(residenceId)
    const meta = documentsByResidence.value[residenceId]
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = meta?.file_name || `lease-${residenceId}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Download failed',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
  } finally {
    docBusyId.value = null
  }
}

function resetForm() {
  editingId.value = null
  form.value = {
    property_id: selectedPropertyId.value ?? 0,
    unit_id: defaultUnitId(),
    name: '',
    phone: '',
    email: '',
    start_date: todayISO(),
    end_date: undefined,
    is_active: true,
    is_minor: false,
    monthly_rent: 0,
  }
}

function openAdd() {
  editingId.value = null
  resetForm()
  showAddForm.value = true
}

function openEdit(r: Residence) {
  cancelMoveOut()
  showAddForm.value = false
  editingId.value = r.id
  form.value = {
    property_id: r.property_id,
    unit_id: r.unit_id ?? defaultUnitId(),
    name: r.name,
    phone: r.phone ?? '',
    email: r.email ?? '',
    start_date: r.start_date,
    end_date: r.end_date ?? undefined,
    is_active: r.is_active,
    is_minor: r.is_minor ?? false,
    monthly_rent: r.monthly_rent ?? 0,
  }
}

function cancelForm() {
  showAddForm.value = false
  resetForm()
}

async function handleSubmit() {
  if (selectedPropertyId.value === null) return

  const data: CreateResidenceRequest = {
    property_id: selectedPropertyId.value,
    unit_id: form.value.unit_id ?? defaultUnitId(),
    name: form.value.name.trim(),
    phone: form.value.phone.trim(),
    email: form.value.email.trim(),
    start_date: form.value.start_date,
    end_date: form.value.end_date || undefined,
    is_active: form.value.is_active,
    is_minor: form.value.is_minor ?? false,
    monthly_rent: form.value.monthly_rent ?? 0,
  }

  try {
    if (editingId.value !== null) {
      const update: UpdateResidenceRequest = { ...data }
      await residenceStore.updateResident(editingId.value, update)
      await residenceStore.fetchCurrentResidents(selectedPropertyId.value)
      await residenceStore.fetchFormerResidents(selectedPropertyId.value)
      cancelForm()
      toast.add({ severity: 'success', summary: 'Resident updated', life: 3000 })
      return
    }

    await residenceStore.createResident(data)
    await residenceStore.fetchCurrentResidents(selectedPropertyId.value)
    await residenceStore.fetchFormerResidents(selectedPropertyId.value)
    cancelForm()
    toast.add({ severity: 'success', summary: 'Resident added', life: 3000 })
  } catch {
    // Error handled by store
  }
}

const moveOutTargetId = ref<number | null>(null)
const moveOutEndDate = ref<string>(todayISO())

const moveOutDateModel = computed({
  get: () => parseDate(moveOutEndDate.value),
  set: (val: Date | null) => {
    if (val) moveOutEndDate.value = toISO(val)
  },
})

const moveOutTarget = computed(() => {
  if (moveOutTargetId.value === null) return null
  return (
    residenceStore.currentResidents.find((r) => r.id === moveOutTargetId.value) ??
    residenceStore.formerResidents.find((r) => r.id === moveOutTargetId.value) ??
    null
  )
})

function startMoveOut(r: { id: number }) {
  moveOutTargetId.value = r.id
  moveOutEndDate.value = todayISO()
}

function cancelMoveOut() {
  moveOutTargetId.value = null
  moveOutEndDate.value = todayISO()
}

async function confirmMoveOut() {
  if (selectedPropertyId.value === null) return
  if (!moveOutTarget.value) return
  if (!moveOutEndDate.value) return

  const r = moveOutTarget.value
  const data: UpdateResidenceRequest = {
    property_id: r.property_id,
    unit_id: r.unit_id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    start_date: r.start_date,
    end_date: moveOutEndDate.value,
    is_active: false,
    is_minor: r.is_minor ?? false,
    monthly_rent: r.monthly_rent ?? 0,
  }

  await residenceStore.updateResident(r.id, data)
  await residenceStore.fetchCurrentResidents(selectedPropertyId.value)
  await residenceStore.fetchFormerResidents(selectedPropertyId.value)
  cancelMoveOut()
  toast.add({ severity: 'success', summary: 'Resident moved out', life: 3000 })
}
</script>

<style scoped>
.page-header {
  margin-bottom: 1.5rem;
}

.property-picker {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-width: 28rem;
}

.picker-hint {
  margin: 0.15rem 0 0;
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.field-label {
  font-weight: 600;
  font-size: 0.9rem;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.section-title {
  margin: 0;
  font-size: 1.2rem;
}

.detail-subtitle {
  margin: 0.25rem 0 0;
  color: var(--text-secondary);
}

.metro-note a {
  color: inherit;
  font-weight: 600;
}

.guard-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.chooser-help {
  margin: 0 0 1rem;
  color: var(--text-secondary);
}

.chooser-grid {
  display: grid;
  gap: 0.75rem;
}

.chooser-option {
  display: grid;
  gap: 0.35rem;
  justify-items: start;
  text-align: left;
  padding: 1rem 1.1rem;
  border-radius: var(--p-border-radius-md);
  border: 1px solid var(--p-surface-200);
  background: var(--p-surface-0);
  cursor: pointer;
  color: inherit;
}

.chooser-option:hover {
  border-color: var(--p-primary-400, #3aa39c);
  background: var(--p-surface-50);
}

.chooser-option .pi {
  font-size: 1.25rem;
  color: var(--p-primary-500, #0f766e);
}

.chooser-title {
  font-weight: 700;
  font-size: 1.05rem;
}

.chooser-desc {
  color: var(--text-secondary);
  font-size: 0.92rem;
  line-height: 1.35;
}

.field-block.full,
.dialog-actions.full {
  grid-column: 1 / -1;
}

.field-label {
  display: block;
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
}

.pdf-file-input {
  display: none;
}

.upload-file-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.upload-file-name {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

@media (min-width: 768px) {
  .chooser-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.form-grid {
  display: grid;
  gap: 1.25rem;
}

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.submit-btn {
  width: 100%;
}

.resident-list {
  display: grid;
  gap: 0.75rem;
}

.resident-row {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: var(--p-border-radius-md);
  background: var(--p-surface-50);
  border: 1px solid var(--p-surface-200);
}

.resident-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}

.resident-actions,
.lease-panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  flex-shrink: 1;
  justify-content: flex-end;
  min-width: 0;
}

.lease-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0.75rem;
  border-radius: var(--p-border-radius-md);
  background: var(--p-surface-0);
  border: 1px solid var(--p-surface-200);
}

.lease-panel-label {
  font-weight: 600;
  font-size: 0.9rem;
}

.file-input {
  display: none;
}

.resident-row.former {
  opacity: 0.9;
}

.resident-name {
  font-weight: 700;
  margin-bottom: 0.2rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.minor-flag,
.lease-flag {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 999px;
  padding: 0.1rem 0.45rem;
}

.minor-flag {
  color: var(--p-primary-700, #0b524c);
  background: var(--accent-soft, #e6f5f4);
}

.lease-flag {
  color: #5b3d12;
  background: #f5e6c8;
}

.resident-meta {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.state-block,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  text-align: center;
  color: var(--text-secondary);
}

.empty-mini {
  margin: 0;
  color: var(--text-secondary);
}

.dialog-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

@media (max-width: 767px) {
  .resident-top,
  .lease-panel {
    flex-direction: column;
    align-items: stretch;
  }

  .resident-actions,
  .lease-panel-actions {
    justify-content: flex-start;
  }
}

@media (min-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }

  .submit-btn {
    grid-column: 1 / -1;
    max-width: 16rem;
  }

  .dialog-actions {
    flex-direction: row;
  }
}
</style>
