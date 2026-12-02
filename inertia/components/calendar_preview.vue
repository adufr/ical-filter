<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { postJson } from '~/utils/calendars'

interface PreviewEvent {
  uid: string
  start: string
  end: string | null
  allDay: boolean
  summary: string
  location: string | null
  kept: boolean
}
interface Preview {
  total: number
  kept: number
  events: PreviewEvent[]
}

// Either { id } for a saved calendar, or the draft config. null means "not ready yet".
const props = defineProps<{ request: Record<string, unknown> | null }>()

const preview = ref<Preview | null>(null)
const error = ref<string | null>(null)
const loading = ref(false)
const showDropped = ref(true)
let controller: AbortController | null = null
let timer: ReturnType<typeof setTimeout> | undefined

async function load(body: Record<string, unknown>) {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  try {
    preview.value = await postJson<Preview>('/preview', body, controller.signal)
    error.value = null
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    preview.value = null
    error.value = (err as Error).message
  } finally {
    loading.value = false
  }
}

watch(
  () => JSON.stringify(props.request),
  () => {
    clearTimeout(timer)
    if (!props.request) {
      preview.value = null
      error.value = null
      return
    }
    const body = props.request
    timer = setTimeout(() => load(body), 500)
  },
  { immediate: true }
)
onUnmounted(() => {
  clearTimeout(timer)
  controller?.abort()
})

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

const days = computed(() => {
  const groups = new Map<string, PreviewEvent[]>()
  for (const event of preview.value?.events ?? []) {
    if (!showDropped.value && !event.kept) continue
    const start = new Date(event.start)
    // All-day events are stored at UTC midnight: format them in UTC so they don't shift a day.
    const day = event.allDay
      ? dayFormat.format(new Date(start.getTime() + start.getTimezoneOffset() * 60_000))
      : dayFormat.format(start)
    groups.set(day, [...(groups.get(day) ?? []), event])
  }
  return [...groups.entries()]
})

const timeLabel = (event: PreviewEvent) =>
  event.allDay ? 'All day' : timeFormat.format(new Date(event.start))
</script>

<template>
  <UCard :ui="{ body: 'p-0 sm:p-0' }">
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="font-semibold text-highlighted">Preview</h2>
          <UIcon
            v-if="loading"
            name="i-lucide-loader-circle"
            class="size-4 animate-spin text-muted"
          />
        </div>
        <div v-if="preview" class="flex items-center gap-3">
          <UBadge color="primary" variant="subtle">
            {{ preview.kept }} / {{ preview.total }} events kept
          </UBadge>
          <USwitch v-model="showDropped" size="sm" label="Show filtered out" />
        </div>
      </div>
    </template>

    <div class="max-h-[32rem] overflow-y-auto">
      <p v-if="!request" class="p-6 text-sm text-muted">
        Paste an iCalendar URL to see its upcoming events here.
      </p>
      <UAlert
        v-else-if="error"
        class="m-4 w-auto"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="error"
      />
      <div v-else-if="!preview" class="space-y-3 p-4">
        <USkeleton v-for="index in 5" :key="index" class="h-10" />
      </div>
      <p v-else-if="days.length === 0" class="p-6 text-sm text-muted">No upcoming events.</p>
      <section v-for="[day, events] in days" v-else :key="day">
        <h3
          class="sticky top-0 border-y border-default bg-elevated/90 px-4 py-1.5 text-xs font-medium tracking-wide text-muted uppercase backdrop-blur"
        >
          {{ day }}
        </h3>
        <ul>
          <li
            v-for="event in events"
            :key="event.uid + event.start"
            class="flex items-baseline gap-3 px-4 py-2 text-sm"
            :class="event.kept ? '' : 'opacity-50'"
          >
            <span class="w-14 shrink-0 text-xs text-muted tabular-nums">{{
              timeLabel(event)
            }}</span>
            <span class="min-w-0 flex-1">
              <span
                class="block truncate"
                :class="event.kept ? 'font-medium text-highlighted' : 'line-through'"
              >
                {{ event.summary || '(no title)' }}
              </span>
              <span v-if="event.location" class="block truncate text-xs text-muted">
                {{ event.location }}
              </span>
            </span>
            <UIcon
              :name="event.kept ? 'i-lucide-check' : 'i-lucide-x'"
              :class="event.kept ? 'text-primary' : 'text-muted'"
              class="size-4 shrink-0 self-center"
              :aria-label="event.kept ? 'Kept' : 'Filtered out'"
            />
          </li>
        </ul>
      </section>
    </div>
  </UCard>
</template>
