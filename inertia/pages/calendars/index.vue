<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3'
import { CalendarPlus, History, LoaderCircle, Pencil, Plus } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { onMounted, ref, watch } from 'vue'
import type { Rule } from '#calendar_types'
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'
import { Card } from '~/components/ui/card'
import { Skeleton } from '~/components/ui/skeleton'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'

interface Summary {
  id: string
  name: string
  sources: unknown[]
  rules: Rule[]
  updatedAt: string | null
}

const { owned, v1, importV1 } = useOwnedCalendars()
const calendars = ref<Summary[] | null>(null)

async function load() {
  if (owned.value.length === 0) {
    calendars.value = []
    return
  }
  const ids = owned.value.map((entry) => entry.id).join(',')
  const response = await fetch(`/api/calendars?ids=${encodeURIComponent(ids)}`)
  const found: Summary[] = await response.json()
  // Keep the order the browser remembers (most recent first).
  calendars.value = owned.value
    .map((entry) => found.find((calendar) => calendar.id === entry.id))
    .filter((calendar): calendar is Summary => Boolean(calendar))
}
onMounted(load)
watch(() => owned.value.length, load)

const keyFor = (id: string) => owned.value.find((entry) => entry.id === id)?.key
const importing = ref(false)
async function runImport() {
  importing.value = true
  const count = v1.value.length
  const failed = await importV1()
  importing.value = false
  const title = `Imported ${count - failed} calendar${count - failed === 1 ? '' : 's'}`
  if (failed) {
    toast.warning(title, { description: `${failed} could not be imported (invalid URL or rules).` })
  } else {
    toast.success(title)
  }
}
// They exist nowhere else, so discarding is permanent.
function discardV1() {
  if (confirm('Delete these calendars from this browser? This cannot be undone.')) v1.value = []
}
const updatedFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
</script>

<template>
  <Head title="My calendars" />

  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">My calendars</h1>
        <p class="text-sm text-muted-foreground">
          Calendars you created in this browser. Open an edit link to add one from elsewhere.
        </p>
      </div>
      <Button as-child>
        <Link href="/calendars/new"><Plus /> New calendar</Link>
      </Button>
    </div>

    <Alert v-if="v1.length > 0" class="mb-6">
      <History />
      <AlertTitle>
        {{ v1.length }} calendar{{ v1.length === 1 ? '' : 's' }} from the previous version
      </AlertTitle>
      <AlertDescription>
        <p>
          Import them to get short links you can share. Your existing subscription links keep
          working either way.
        </p>
        <div class="mt-2 flex gap-2">
          <Button size="sm" :disabled="importing" @click="runImport">
            <LoaderCircle v-if="importing" class="animate-spin" /> Import
          </Button>
          <Button size="sm" variant="ghost" @click="discardV1">Discard</Button>
        </div>
      </AlertDescription>
    </Alert>

    <div v-if="calendars === null" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton v-for="index in 3" :key="index" class="h-24" />
    </div>

    <div
      v-else-if="calendars.length === 0"
      class="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center"
    >
      <span class="mb-4 flex size-10 items-center justify-center rounded-md border">
        <CalendarPlus class="size-5" />
      </span>
      <h2 class="font-medium">No calendars yet</h2>
      <p class="mt-1 mb-6 text-sm text-muted-foreground">
        Filter or merge calendars from any iCalendar link.
      </p>
      <Button as-child>
        <Link href="/calendars/new"><Plus /> Create a calendar</Link>
      </Button>
    </div>

    <ul v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="calendar in calendars" :key="calendar.id">
        <Card
          class="h-full flex-row items-start justify-between gap-2 px-6 transition-colors hover:bg-muted/40"
        >
          <Link :href="`/c/${calendar.id}`" class="min-w-0">
            <h2 class="truncate font-medium hover:underline">
              {{ calendar.name }}
            </h2>
            <p class="text-xs text-muted-foreground">
              <template v-if="calendar.sources.length > 1">
                {{ calendar.sources.length }} sources ·
              </template>
              {{ calendar.rules.length }} rule{{ calendar.rules.length === 1 ? '' : 's' }}
              <template v-if="calendar.updatedAt">
                · updated {{ updatedFormat.format(new Date(calendar.updatedAt)) }}
              </template>
            </p>
          </Link>
          <Button variant="ghost" size="icon-sm" as-child>
            <Link
              :href="`/c/${calendar.id}/edit?key=${keyFor(calendar.id)}`"
              :aria-label="`Edit ${calendar.name}`"
            >
              <Pencil />
            </Link>
          </Button>
        </Card>
      </li>
    </ul>
  </div>
</template>
