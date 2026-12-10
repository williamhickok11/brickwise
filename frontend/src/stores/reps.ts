import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { timeEntryApi } from '@/api/client'
import type {
  TimeEntry,
  CreateTimeEntryRequest,
  UpdateTimeEntryRequest,
  TimeEntryFilter,
} from '@/types/time_entry'
import { buildRepsCsv, downloadCsv } from '@/utils/repsCsv'

export const useREPSStore = defineStore('reps', () => {
  const entries = ref<TimeEntry[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  /** Full tax-year hours for the selected year (respects property/category filters, ignores narrower date range). */
  const taxYearTotalHours = ref(0)

  const filteredTotalHours = computed(() =>
    entries.value.reduce((sum, e) => sum + (e.hours || 0), 0),
  )

  const filteredTotalMileage = computed(() =>
    entries.value.reduce((sum, e) => sum + (e.mileage || 0), 0),
  )

  const filteredEntryCount = computed(() => entries.value.length)

  async function fetchEntries(filter?: TimeEntryFilter) {
    loading.value = true
    error.value = null
    try {
      entries.value = await timeEntryApi.list(filter)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch time entries'
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Loads cumulative hours for an entire tax year.
   * Uses property/category filters when provided; date range is always the full year.
   */
  async function fetchTaxYearTotal(
    year: number,
    filter?: Pick<TimeEntryFilter, 'property_id' | 'category'>,
  ) {
    try {
      const yearEntries = await timeEntryApi.list({
        property_id: filter?.property_id,
        category: filter?.category,
        start_date: `${year}-01-01`,
        end_date: `${year}-12-31`,
      })
      taxYearTotalHours.value = yearEntries.reduce((sum, e) => sum + (e.hours || 0), 0)
    } catch (err) {
      // Keep the last known total; surface via main error only if list also fails.
      console.error('Failed to fetch tax-year total', err)
    }
  }

  async function createEntry(data: CreateTimeEntryRequest) {
    loading.value = true
    error.value = null
    try {
      const entry = await timeEntryApi.create(data)
      entries.value.unshift(entry)
      return entry
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create time entry'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateEntry(id: number, data: UpdateTimeEntryRequest) {
    loading.value = true
    error.value = null
    try {
      const entry = await timeEntryApi.update(id, data)
      const index = entries.value.findIndex((e) => e.id === id)
      if (index !== -1) {
        entries.value[index] = entry
      }
      return entry
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to update time entry'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteEntry(id: number) {
    loading.value = true
    error.value = null
    try {
      await timeEntryApi.delete(id)
      entries.value = entries.value.filter((e) => e.id !== id)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to delete time entry'
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Export CSV from the rows currently on screen so cumulative hours match the filtered view.
   * Cumulative Hours is computed here at export time.
   */
  function exportFilteredCsv(
    getPropertyName: (propertyId: number | null) => string,
    filename?: string,
  ) {
    const csv = buildRepsCsv(entries.value, getPropertyName)
    downloadCsv(
      filename || `reps_time_entries_${new Date().toISOString().split('T')[0]}.csv`,
      csv,
    )
  }

  /** @deprecated Prefer exportFilteredCsv so cumulative matches the on-screen filter. */
  async function exportEntries(filter?: TimeEntryFilter) {
    loading.value = true
    error.value = null
    try {
      const blob = await timeEntryApi.export(filter)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `reps_time_entries_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to export time entries'
      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    entries,
    loading,
    error,
    taxYearTotalHours,
    filteredTotalHours,
    filteredTotalMileage,
    filteredEntryCount,
    fetchEntries,
    fetchTaxYearTotal,
    createEntry,
    updateEntry,
    deleteEntry,
    exportFilteredCsv,
    exportEntries,
  }
})
