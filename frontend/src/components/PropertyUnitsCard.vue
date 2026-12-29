<template>
  <Card class="mb-4">
    <template #title>Units</template>
    <template #content>
      <p class="section-help">
        Any property can have more than one unit — a duplex side, a rented room, or the whole house.
        Each unit can have its own lease.
      </p>

      <div v-if="loading" class="state-block compact">
        <ProgressSpinner style="width: 2rem; height: 2rem" />
        <p>Loading units…</p>
      </div>

      <div v-else class="unit-list">
        <div v-for="unit in units" :key="unit.id" class="unit-card">
          <div class="unit-card-header">
            <h3 class="unit-card-title">{{ drafts[unit.id]?.name || unit.name }}</h3>
            <Button
              v-if="units.length > 1"
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              aria-label="Remove unit"
              :loading="busyId === unit.id"
              @click="confirmDelete(unit)"
            />
          </div>
          <form class="unit-form" @submit.prevent="saveUnit(unit.id)">
            <div class="form-stack">
              <div class="field-block">
                <label class="field-label" :for="`unit-name-${unit.id}`">Unit name</label>
                <InputText :id="`unit-name-${unit.id}`" v-model="drafts[unit.id].name" class="w-full" required fluid />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-beds-${unit.id}`">Beds</label>
                <InputNumber
                  :id="`unit-beds-${unit.id}`"
                  v-model="drafts[unit.id].bedrooms"
                  :min="0"
                  :maxFractionDigits="1"
                  class="w-full"
                  fluid
                />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-baths-${unit.id}`">Baths</label>
                <InputNumber
                  :id="`unit-baths-${unit.id}`"
                  v-model="drafts[unit.id].bathrooms"
                  :min="0"
                  :maxFractionDigits="1"
                  class="w-full"
                  fluid
                />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-size-${unit.id}`">Size</label>
                <InputNumber
                  :id="`unit-size-${unit.id}`"
                  v-model="drafts[unit.id].size_sqft"
                  :min="0"
                  suffix=" sq ft"
                  class="w-full"
                  fluid
                />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-rent-${unit.id}`">Rent</label>
                <InputNumber
                  :id="`unit-rent-${unit.id}`"
                  v-model="drafts[unit.id].monthly_rent"
                  mode="currency"
                  currency="USD"
                  locale="en-US"
                  :min="0"
                  class="w-full"
                  fluid
                />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-deposit-${unit.id}`">Deposit</label>
                <InputNumber
                  :id="`unit-deposit-${unit.id}`"
                  v-model="drafts[unit.id].deposit"
                  mode="currency"
                  currency="USD"
                  locale="en-US"
                  :min="0"
                  class="w-full"
                  fluid
                />
              </div>
              <div class="field-block">
                <label class="field-label" :for="`unit-lease-${unit.id}`">Lease length</label>
                <InputNumber
                  :id="`unit-lease-${unit.id}`"
                  v-model="drafts[unit.id].lease_length_months"
                  :min="0"
                  suffix=" months"
                  class="w-full"
                  fluid
                />
              </div>
            </div>
            <Button
              type="submit"
              label="Save unit"
              icon="pi pi-check"
              class="mt-3"
              :loading="busyId === unit.id"
            />
          </form>
        </div>
      </div>

      <form v-if="showAddForm" class="unit-card add-card mt-3" @submit.prevent="createUnit">
        <h3 class="unit-card-title">New unit</h3>
        <div class="form-stack">
          <div class="field-block">
            <label class="field-label" for="new-unit-name">Unit name</label>
            <InputText id="new-unit-name" v-model="newUnit.name" class="w-full" required fluid />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-beds">Beds</label>
            <InputNumber id="new-unit-beds" v-model="newUnit.bedrooms" :min="0" :maxFractionDigits="1" class="w-full" fluid />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-baths">Baths</label>
            <InputNumber id="new-unit-baths" v-model="newUnit.bathrooms" :min="0" :maxFractionDigits="1" class="w-full" fluid />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-size">Size</label>
            <InputNumber id="new-unit-size" v-model="newUnit.size_sqft" :min="0" suffix=" sq ft" class="w-full" fluid />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-rent">Rent</label>
            <InputNumber
              id="new-unit-rent"
              v-model="newUnit.monthly_rent"
              mode="currency"
              currency="USD"
              locale="en-US"
              :min="0"
              class="w-full"
              fluid
            />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-deposit">Deposit</label>
            <InputNumber
              id="new-unit-deposit"
              v-model="newUnit.deposit"
              mode="currency"
              currency="USD"
              locale="en-US"
              :min="0"
              class="w-full"
              fluid
            />
          </div>
          <div class="field-block">
            <label class="field-label" for="new-unit-lease">Lease length</label>
            <InputNumber
              id="new-unit-lease"
              v-model="newUnit.lease_length_months"
              :min="0"
              suffix=" months"
              class="w-full"
              fluid
            />
          </div>
        </div>
        <div class="dialog-actions">
          <Button type="submit" label="Add unit" icon="pi pi-plus" :loading="creating" />
          <Button type="button" label="Cancel" outlined @click="cancelAdd" />
        </div>
      </form>

      <Button
        v-else
        label="Add unit"
        icon="pi pi-plus"
        outlined
        size="large"
        class="mt-3"
        @click="openAdd"
      />
    </template>
  </Card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import ProgressSpinner from 'primevue/progressspinner'
import { unitApi } from '@/api/client'
import type { CreateUnitRequest, Unit } from '@/types/unit'

const props = defineProps<{ propertyId: number }>()
const emit = defineEmits<{ changed: [count: number] }>()

const confirm = useConfirm()
const toast = useToast()

const units = ref<Unit[]>([])
const drafts = reactive<Record<number, CreateUnitRequest>>({})
const loading = ref(false)
const creating = ref(false)
const busyId = ref<number | null>(null)
const showAddForm = ref(false)

const emptyUnit = (name = ''): CreateUnitRequest => ({
  name,
  bedrooms: 0,
  bathrooms: 0,
  size_sqft: 0,
  monthly_rent: 0,
  deposit: 0,
  lease_length_months: 12,
})

const newUnit = ref<CreateUnitRequest>(emptyUnit())

function draftFrom(unit: Unit): CreateUnitRequest {
  return {
    name: unit.name,
    bedrooms: unit.bedrooms ?? 0,
    bathrooms: unit.bathrooms ?? 0,
    size_sqft: unit.size_sqft ?? 0,
    monthly_rent: unit.monthly_rent ?? 0,
    deposit: unit.deposit ?? 0,
    lease_length_months: unit.lease_length_months ?? 12,
  }
}

function syncDrafts(list: Unit[]) {
  for (const key of Object.keys(drafts)) {
    delete drafts[Number(key)]
  }
  for (const unit of list) {
    drafts[unit.id] = draftFrom(unit)
  }
}

async function loadUnits() {
  loading.value = true
  try {
    units.value = await unitApi.list(props.propertyId)
    syncDrafts(units.value)
    emit('changed', units.value.length)
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Failed to load units',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
    units.value = []
  } finally {
    loading.value = false
  }
}

function openAdd() {
  newUnit.value = emptyUnit(`Unit ${units.value.length + 1}`)
  showAddForm.value = true
}

function cancelAdd() {
  showAddForm.value = false
  newUnit.value = emptyUnit()
}

async function createUnit() {
  creating.value = true
  try {
    await unitApi.create(props.propertyId, {
      ...newUnit.value,
      name: newUnit.value.name.trim(),
    })
    cancelAdd()
    await loadUnits()
    toast.add({ severity: 'success', summary: 'Unit added', life: 3000 })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Failed to add unit',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
  } finally {
    creating.value = false
  }
}

async function saveUnit(unitId: number) {
  const draft = drafts[unitId]
  if (!draft) return
  busyId.value = unitId
  try {
    await unitApi.update(props.propertyId, unitId, {
      ...draft,
      name: draft.name.trim(),
    })
    await loadUnits()
    toast.add({ severity: 'success', summary: 'Unit saved', life: 3000 })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Failed to save unit',
      detail: err instanceof Error ? err.message : undefined,
      life: 5000,
    })
  } finally {
    busyId.value = null
  }
}

function confirmDelete(unit: Unit) {
  confirm.require({
    message: `Remove ${unit.name}? Current residents on this unit must be moved out first.`,
    header: 'Remove unit',
    icon: 'pi pi-exclamation-triangle',
    rejectLabel: 'Cancel',
    acceptLabel: 'Remove',
    accept: async () => {
      busyId.value = unit.id
      try {
        await unitApi.delete(props.propertyId, unit.id)
        await loadUnits()
        toast.add({ severity: 'success', summary: 'Unit removed', life: 3000 })
      } catch (err) {
        toast.add({
          severity: 'error',
          summary: 'Failed to remove unit',
          detail: err instanceof Error ? err.message : undefined,
          life: 5000,
        })
      } finally {
        busyId.value = null
      }
    },
  })
}

onMounted(loadUnits)
watch(() => props.propertyId, loadUnits)
</script>

<style scoped>
.section-help {
  margin: 0 0 1rem;
  color: var(--text-secondary);
  font-size: 0.95rem;
}

.unit-list {
  display: grid;
  gap: 1rem;
}

.unit-card {
  padding: 1rem;
  border: 1px solid var(--p-surface-200, #e2e8f0);
  border-radius: 0.5rem;
  background: var(--p-surface-0, #fff);
}

.unit-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.unit-card-title {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.unit-card-header .unit-card-title {
  margin: 0;
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  font-weight: 600;
  font-size: 0.9rem;
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.state-block.compact {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  color: var(--text-secondary);
}

@media (min-width: 768px) {
  .form-stack {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.25rem;
  }
}
</style>
