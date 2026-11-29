<template>
  <div
    class="hours-wheel"
    role="listbox"
    :aria-label="ariaLabel"
    :aria-valuenow="modelValue"
    tabindex="0"
    @keydown.up.prevent="nudge(-1)"
    @keydown.down.prevent="nudge(1)"
  >
    <div class="hours-wheel__fade hours-wheel__fade--top" aria-hidden="true" />
    <div class="hours-wheel__selection" aria-hidden="true" />
    <div
      ref="scroller"
      class="hours-wheel__scroller"
      @scroll="onScroll"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @wheel="onWheel"
    >
      <div class="hours-wheel__spacer" :style="{ height: `${padPx}px` }" />
      <div
        v-for="opt in options"
        :key="opt"
        class="hours-wheel__item"
        :class="{ 'is-selected': opt === snappedValue }"
        role="option"
        :aria-selected="opt === snappedValue"
        :style="{ height: `${itemHeight}px` }"
      >
        {{ formatHours(opt) }}
      </div>
      <div class="hours-wheel__spacer" :style="{ height: `${padPx}px` }" />
    </div>
    <div class="hours-wheel__fade hours-wheel__fade--bottom" aria-hidden="true" />
    <span class="hours-wheel__unit">h</span>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    /** Inclusive max hours (half-hour steps). */
    max?: number
    /** Inclusive min hours (half-hour steps). */
    min?: number
    ariaLabel?: string
  }>(),
  {
    max: 12,
    min: 0.5,
    ariaLabel: 'Hours',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const itemHeight = 44
const visibleCount = 5
const padPx = ((visibleCount - 1) / 2) * itemHeight
const wheelHeight = `${itemHeight * visibleCount}px`
const itemHeightPx = `${itemHeight}px`

const scroller = ref<HTMLElement | null>(null)
const snappedValue = ref(0.5)
const suppressEmit = ref(false)

let scrollRaf = 0
let wheelTimer = 0
let dragging = false
let dragStartY = 0
let dragStartScroll = 0

const options = computed(() => {
  const out: number[] = []
  for (let h = props.min; h <= props.max + 1e-9; h = Math.round((h + 0.5) * 10) / 10) {
    out.push(h)
  }
  return out
})

function snapToStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return props.min
  const stepped = Math.round(raw * 2) / 2
  return Math.min(props.max, Math.max(props.min, stepped))
}

function formatHours(h: number): string {
  return Number.isInteger(h) ? String(h) : h.toFixed(1)
}

function indexOfValue(value: number): number {
  const snapped = snapToStep(value)
  const idx = options.value.findIndex((o) => o === snapped)
  return idx >= 0 ? idx : 0
}

function scrollToIndex(index: number, behavior: ScrollBehavior = 'smooth') {
  const el = scroller.value
  if (!el) return
  el.scrollTo({ top: index * itemHeight, behavior })
}

function syncFromModel(value: number, smooth: boolean) {
  const snapped = snapToStep(value)
  snappedValue.value = snapped
  suppressEmit.value = true
  nextTick(() => {
    scrollToIndex(indexOfValue(snapped), smooth ? 'smooth' : 'auto')
    requestAnimationFrame(() => {
      suppressEmit.value = false
    })
  })
}

function emitFromScrollTop(scrollTop: number) {
  const idx = Math.round(scrollTop / itemHeight)
  const clamped = Math.min(options.value.length - 1, Math.max(0, idx))
  const next = options.value[clamped]
  snappedValue.value = next
  if (!suppressEmit.value && next !== props.modelValue) {
    emit('update:modelValue', next)
  }
}

function onScroll() {
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  scrollRaf = requestAnimationFrame(() => {
    const el = scroller.value
    if (!el) return
    emitFromScrollTop(el.scrollTop)
  })
}

/** Desktop: click-drag to spin the wheel (touch already scrolls natively). */
function onPointerDown(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  const el = scroller.value
  if (!el) return
  dragging = true
  dragStartY = event.clientY
  dragStartScroll = el.scrollTop
  el.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!dragging) return
  const el = scroller.value
  if (!el) return
  const delta = dragStartY - event.clientY
  el.scrollTop = dragStartScroll + delta
}

function onPointerUp(event: PointerEvent) {
  if (!dragging) return
  dragging = false
  const el = scroller.value
  if (el?.hasPointerCapture(event.pointerId)) {
    el.releasePointerCapture(event.pointerId)
  }
  snapScroller()
}

/** Prefer native wheel scrolling; ensure half-hour snap afterward. */
function onWheel() {
  window.clearTimeout(wheelTimer)
  wheelTimer = window.setTimeout(snapScroller, 80)
}

function snapScroller() {
  const el = scroller.value
  if (!el) return
  const idx = Math.round(el.scrollTop / itemHeight)
  const clamped = Math.min(options.value.length - 1, Math.max(0, idx))
  scrollToIndex(clamped, 'smooth')
  emitFromScrollTop(clamped * itemHeight)
}

function nudge(dir: -1 | 1) {
  const idx = indexOfValue(snappedValue.value) + dir
  if (idx < 0 || idx >= options.value.length) return
  const next = options.value[idx]
  emit('update:modelValue', next)
  syncFromModel(next, true)
}

onMounted(() => {
  const snapped = snapToStep(props.modelValue)
  syncFromModel(snapped, false)
  if (props.modelValue !== snapped) {
    emit('update:modelValue', snapped)
  }
})

watch(
  () => props.modelValue,
  (value) => {
    if (dragging) return
    if (snapToStep(value) === snappedValue.value) return
    syncFromModel(value, true)
  },
)
</script>

<style scoped>
.hours-wheel {
  position: relative;
  width: 100%;
  height: v-bind(wheelHeight);
  border: 1px solid var(--p-content-border-color, #d4d4d8);
  border-radius: var(--p-border-radius-md, 8px);
  background: var(--p-content-background, #fff);
  overflow: hidden;
  outline: none;
  user-select: none;
  touch-action: pan-y;
}

.hours-wheel:focus-visible {
  box-shadow: 0 0 0 2px var(--p-primary-200, #bfdbfe);
}

.hours-wheel__scroller {
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-snap-type: y mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  cursor: grab;
}

.hours-wheel__scroller:active {
  cursor: grabbing;
}

.hours-wheel__scroller::-webkit-scrollbar {
  display: none;
}

.hours-wheel__item {
  display: flex;
  align-items: center;
  justify-content: center;
  scroll-snap-align: center;
  font-size: 1.15rem;
  font-weight: 500;
  color: var(--text-secondary, #71717a);
  transition: color 0.12s ease, transform 0.12s ease;
}

.hours-wheel__item.is-selected {
  color: var(--p-primary-600, #2563eb);
  font-weight: 700;
  font-size: 1.35rem;
}

.hours-wheel__selection {
  pointer-events: none;
  position: absolute;
  left: 0.5rem;
  right: 0.5rem;
  top: 50%;
  height: v-bind(itemHeightPx);
  transform: translateY(-50%);
  border-radius: 8px;
  background: color-mix(in srgb, var(--p-primary-100, #dbeafe) 80%, transparent);
  border: 1px solid var(--p-primary-200, #bfdbfe);
  z-index: 1;
}

.hours-wheel__fade {
  pointer-events: none;
  position: absolute;
  left: 0;
  right: 0;
  height: 40%;
  z-index: 2;
}

.hours-wheel__fade--top {
  top: 0;
  background: linear-gradient(to bottom, var(--p-content-background, #fff), transparent);
}

.hours-wheel__fade--bottom {
  bottom: 0;
  background: linear-gradient(to top, var(--p-content-background, #fff), transparent);
}

.hours-wheel__unit {
  pointer-events: none;
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 3;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-secondary, #71717a);
}
</style>
