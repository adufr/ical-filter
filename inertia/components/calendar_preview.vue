<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { Check, LoaderCircle, TriangleAlert, X } from '@lucide/vue'
import { Alert, AlertTitle } from '~/components/ui/alert'
import { Badge } from '~/components/ui/badge'
import { Card, CardHeader, CardTitle } from '~/components/ui/card'
import { Label } from '~/components/ui/label'
import { Skeleton } from '~/components/ui/skeleton'
import { Switch } from '~/components/ui/switch'
import { postJson, sourceColor } from '~/utils/calendars'

interface PreviewEvent {
  uid: string
  source: number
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
// `rows` holds the position, as the user sees it, of each source in the request.
const props = defineProps<{ request: Record<string, unknown> | null; rows: number[] }>()

const preview = ref<Preview | null>(null)
// Rows of the preview on screen: `props.rows` moves on while the next one loads.
const loadedRows = ref<number[]>([])
const error = ref<string | null>(null)
const loading = ref(false)
const showDropped = ref(true)
let controller: AbortController | null = null
let timer: ReturnType<typeof setTimeout> | undefined

async function load(body: Record<string, unknown>, rows: number[]) {
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  try {
    preview.value = await postJson<Preview>('/preview', body, controller.signal)
    loadedRows.value = rows
    error.value = null
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    preview.value = null
    error.value = (err as Error).message.replace(
      /^Source (\d+)/,
      (_, position) => `Source ${rows[Number(position) - 1] + 1}`
    )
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
    const { request, rows } = props
    timer = setTimeout(() => load(request, rows), 500)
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
  <Card class="gap-0 overflow-hidden py-0">
    <CardHeader
      class="flex flex-wrap items-center justify-between gap-2 border-b py-4 [.border-b]:pb-4"
    >
      <div class="flex items-center gap-2">
        <CardTitle>Preview</CardTitle>
        <LoaderCircle v-if="loading" class="size-4 animate-spin text-muted-foreground" />
      </div>
      <div v-if="preview" class="flex items-center gap-3">
        <Badge variant="secondary" class="tabular-nums">
          {{ preview.kept }} / {{ preview.total }} kept
        </Badge>
        <div class="flex items-center gap-2">
          <Switch id="show-dropped" v-model="showDropped" />
          <Label for="show-dropped" class="text-xs font-normal">Show filtered out</Label>
        </div>
      </div>
    </CardHeader>

    <div class="max-h-[32rem] overflow-y-auto">
      <p v-if="!request" class="p-6 text-sm text-muted-foreground">
        Paste an iCalendar URL to see its upcoming events here.
      </p>
      <Alert v-else-if="error" variant="destructive" class="m-4 w-auto">
        <TriangleAlert />
        <AlertTitle>{{ error }}</AlertTitle>
      </Alert>
      <div v-else-if="!preview" class="space-y-3 p-4">
        <Skeleton v-for="index in 5" :key="index" class="h-10" />
      </div>
      <p v-else-if="days.length === 0" class="p-6 text-sm text-muted-foreground">
        No upcoming events.
      </p>
      <section v-for="[day, events] in days" v-else :key="day">
        <h3
          class="sticky top-0 border-b bg-muted/90 px-4 py-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase backdrop-blur"
        >
          {{ day }}
        </h3>
        <ul class="divide-y">
          <li
            v-for="event in events"
            :key="`${event.source}-${event.uid}-${event.start}`"
            class="flex items-baseline gap-3 px-4 py-2 text-sm"
            :class="event.kept ? '' : 'opacity-50'"
          >
            <span class="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">{{
              timeLabel(event)
            }}</span>
            <span
              v-if="loadedRows.length > 1"
              class="size-2 shrink-0 self-center rounded-full"
              :class="sourceColor(loadedRows[event.source])"
              role="img"
              :aria-label="`Source ${loadedRows[event.source] + 1}`"
              :title="`Source ${loadedRows[event.source] + 1}`"
            />
            <span class="min-w-0 flex-1">
              <span class="block truncate" :class="event.kept ? 'font-medium' : 'line-through'">
                {{ event.summary || '(no title)' }}
              </span>
              <span v-if="event.location" class="block truncate text-xs text-muted-foreground">
                {{ event.location }}
              </span>
            </span>
            <Check v-if="event.kept" class="size-4 shrink-0 self-center" aria-label="Kept" />
            <X
              v-else
              class="size-4 shrink-0 self-center text-muted-foreground"
              aria-label="Filtered out"
            />
          </li>
        </ul>
      </section>
    </div>
  </Card>
</template>
