<script setup lang="ts">
import { Head, Link, router, useForm } from '@inertiajs/vue3'
import {
  ArrowLeft,
  ArrowRight,
  CaseSensitive,
  Check,
  ChevronsUpDown,
  Copy,
  KeyRound,
  LoaderCircle,
  Lock,
  Plus,
  Save,
  Trash2,
  X,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import { computed, ref, watch } from 'vue'
import {
  type CalendarSource,
  MAX_SOURCES,
  type ReplaceRule,
  type Rule,
  ruleFields,
  ruleTypes,
} from '#calendar_types'
import CalendarPreview from '~/components/calendar_preview.vue'
import SubscribeLinks from '~/components/subscribe_links.vue'
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
} from '~/components/ui/combobox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { Switch } from '~/components/ui/switch'
import { Toggle } from '~/components/ui/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'
import { fieldOptions, sourceColor, typeOptions } from '~/utils/calendars'

type PublicCalendar = {
  id: string
  updatedAt: string | null
  name: string
  sources: { url: string | null; timezone: string | null }[]
  rules: Rule[]
  replacements: ReplaceRule[]
}

const props = defineProps<{
  calendar: (PublicCalendar & { sources: CalendarSource[]; sourcePublic: boolean }) | null
  editKey: string | null
  created: boolean
  duplicateOf: PublicCalendar | null
}>()

const { remember, forget } = useOwnedCalendars()
const source = props.calendar ?? props.duplicateOf

const form = useForm({
  name: props.duplicateOf ? `${props.duplicateOf.name} (copy)` : (source?.name ?? ''),
  sources: (source?.sources ?? [{ url: '', timezone: '' }]).map(({ url, timezone }) => ({
    url: url ?? '',
    timezone: timezone ?? '',
  })),
  sourcePublic: props.calendar?.sourcePublic ?? false,
  rules: (source?.rules ?? []).map((rule) => ({ ...rule })),
  replacements: (source?.replacements ?? []).map((replacement) => ({ ...replacement })),
})
// Inertia flattens nested validation errors to keys such as "rules.0.v".
const error = (key: string) => (form.errors as Record<string, string | undefined>)[key]

const title = computed(() =>
  props.calendar
    ? `Edit “${props.calendar.name}”`
    : props.duplicateOf
      ? `Duplicate “${props.duplicateOf.name}”`
      : 'New calendar'
)

const timezones = Intl.supportedValuesOf('timeZone')

// Rows still being filled in are left out, so remember which row each previewed source came from.
const previewRows = computed(() =>
  form.sources.flatMap(({ url }, index) =>
    /^(https?|webcals?):\/\/.+\..+/i.test(url.trim()) ? [index] : []
  )
)
const previewRequest = computed(() =>
  previewRows.value.length > 0
    ? {
        sources: previewRows.value.map((row) => form.sources[row]),
        rules: form.rules,
        replacements: form.replacements,
      }
    : null
)

function addSource() {
  form.sources.push({ url: '', timezone: '' })
}
function removeSource(index: number) {
  form.sources.splice(index, 1)
  form.clearErrors()
}

function addRule() {
  form.rules.push({ f: ruleFields.summary, t: ruleTypes.contains, cs: false, v: '' })
}
function addReplacement() {
  form.replacements.push({ f: ruleFields.summary, cs: false, from: '', to: '' })
}

function submit() {
  if (props.calendar) {
    form
      .transform((data) => ({ ...data, key: props.editKey }))
      .put(`/c/${props.calendar.id}`, { preserveScroll: true })
  } else {
    form.post('/calendars')
  }
}

const deleteOpen = ref(false)
function destroy() {
  if (!props.calendar) return
  const id = props.calendar.id
  router.delete(`/c/${id}`, {
    data: { key: props.editKey },
    onSuccess: () => forget(id),
  })
}

// Inertia reuses this instance when "new" redirects to "edit", so react to props, not to mount.
// The edit link is the only credential: remember it so "My calendars" finds this one again.
watch(
  () => [props.calendar?.id, props.editKey] as const,
  ([id, key]) => {
    if (id && key) remember(id, key)
  },
  { immediate: true }
)

const savedOpen = ref(false)
watch(
  () => props.created,
  (created) => {
    if (created) savedOpen.value = true
  },
  { immediate: true }
)
const editLink = computed(() =>
  props.calendar && props.editKey
    ? `${window.location.origin}/c/${props.calendar.id}/edit?key=${props.editKey}`
    : ''
)
async function copyEditLink() {
  await navigator.clipboard.writeText(editLink.value)
  toast.success('Edit link copied')
}
</script>

<template>
  <Head :title="title" />

  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link
          :href="calendar ? `/c/${calendar.id}` : '/calendars'"
          class="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft class="size-4" />
          {{ calendar ? 'Public page' : 'My calendars' }}
        </Link>
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{{ title }}</h1>
      </div>
      <Button
        v-if="calendar"
        variant="ghost"
        class="text-destructive hover:text-destructive"
        @click="deleteOpen = true"
      >
        <Trash2 /> Delete
      </Button>
    </div>

    <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <form class="space-y-6" @submit.prevent="submit">
        <Card>
          <CardHeader>
            <CardTitle>Sources</CardTitle>
            <CardDescription>Add several calendars to merge them into one.</CardDescription>
          </CardHeader>
          <CardContent class="space-y-5">
            <div class="space-y-2">
              <Label for="name">Name <span class="text-destructive">*</span></Label>
              <Input
                id="name"
                v-model="form.name"
                placeholder="Work events only"
                required
                :aria-invalid="!!form.errors.name"
              />
              <p v-if="form.errors.name" class="text-sm text-destructive">{{ form.errors.name }}</p>
            </div>

            <Alert v-if="duplicateOf && duplicateOf.sources.some(({ url }) => !url)">
              <Lock />
              <AlertTitle>
                {{ duplicateOf.sources.length > 1 ? 'Private sources' : 'Private source' }}
              </AlertTitle>
              <AlertDescription>
                The rules were copied. Paste
                {{ duplicateOf.sources.length > 1 ? 'the iCalendar URLs' : 'the iCalendar URL' }}
                you want to apply them to.
              </AlertDescription>
            </Alert>

            <ul class="space-y-3">
              <li
                v-for="(item, index) in form.sources"
                :key="index"
                class="space-y-4 rounded-lg border p-4"
              >
                <div v-if="form.sources.length > 1" class="flex h-8 items-center gap-2">
                  <span class="size-2.5 rounded-full" :class="sourceColor(index)" />
                  <h3 class="text-sm font-medium">Source {{ index + 1 }}</h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    class="ml-auto"
                    :aria-label="`Remove source ${index + 1}`"
                    @click="removeSource(index)"
                  >
                    <X />
                  </Button>
                </div>

                <div class="space-y-2">
                  <Label :for="`url-${index}`">
                    iCalendar URL <span class="text-destructive">*</span>
                  </Label>
                  <Input
                    :id="`url-${index}`"
                    v-model="item.url"
                    type="url"
                    inputmode="url"
                    placeholder="https://… or webcal://…"
                    required
                    :aria-invalid="!!error(`sources.${index}.url`)"
                  />
                  <p v-if="error(`sources.${index}.url`)" class="text-sm text-destructive">
                    {{ error(`sources.${index}.url`) }}
                  </p>
                </div>

                <div class="space-y-2">
                  <Label :for="`timezone-${index}`">Timezone</Label>
                  <div class="flex gap-2">
                    <Combobox v-model="item.timezone" class="min-w-0 flex-1">
                      <ComboboxAnchor as-child>
                        <ComboboxTrigger as-child>
                          <Button
                            :id="`timezone-${index}`"
                            type="button"
                            variant="outline"
                            class="w-full justify-between font-normal"
                            :class="item.timezone ? '' : 'text-muted-foreground'"
                          >
                            {{ item.timezone || 'Automatic' }}
                            <ChevronsUpDown class="opacity-50" />
                          </Button>
                        </ComboboxTrigger>
                      </ComboboxAnchor>
                      <ComboboxList class="w-(--reka-popper-anchor-width)">
                        <ComboboxInput placeholder="Search timezones…" />
                        <ComboboxEmpty>No timezone found.</ComboboxEmpty>
                        <div class="max-h-64 overflow-y-auto p-1">
                          <ComboboxItem v-for="zone in timezones" :key="zone" :value="zone">
                            {{ zone }}
                            <ComboboxItemIndicator class="ml-auto"><Check /></ComboboxItemIndicator>
                          </ComboboxItem>
                        </div>
                      </ComboboxList>
                    </Combobox>
                    <Button
                      v-if="item.timezone"
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Clear timezone"
                      @click="item.timezone = ''"
                    >
                      <X />
                    </Button>
                  </div>
                  <p v-if="error(`sources.${index}.timezone`)" class="text-sm text-destructive">
                    {{ error(`sources.${index}.timezone`) }}
                  </p>
                </div>
              </li>
            </ul>
            <p v-if="error('sources')" class="text-sm text-destructive">{{ error('sources') }}</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              :disabled="form.sources.length >= MAX_SOURCES"
              @click="addSource"
            >
              <Plus /> Add a calendar
            </Button>
            <p class="text-sm text-muted-foreground">
              A timezone is only used for events whose source gives none. The others already line
              up.
            </p>

            <div class="flex items-start gap-3 rounded-lg border p-4">
              <Switch id="source-public" v-model="form.sourcePublic" class="mt-0.5" />
              <div class="space-y-1">
                <Label for="source-public">Show the source URLs to people I share with</Label>
                <p class="text-sm text-muted-foreground">
                  Off by default: many calendar links contain a private token. When off, others can
                  still subscribe and copy your rules.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Keep events where…</CardTitle>
            <CardDescription>
              An event is kept when it matches <strong>any</strong> rule. No rules keeps everything.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-3">
            <div
              v-for="(rule, index) in form.rules"
              :key="index"
              class="flex flex-wrap items-start gap-2 sm:flex-nowrap"
            >
              <Select v-model="rule.f">
                <SelectTrigger aria-label="Field" class="min-w-0 flex-1 sm:w-32 sm:flex-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in fieldOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select v-model="rule.t">
                <SelectTrigger aria-label="Condition" class="min-w-0 flex-1 sm:w-40 sm:flex-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in typeOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <div
                class="order-last min-w-0 basis-full space-y-1 sm:order-none sm:basis-auto sm:flex-1"
              >
                <Input
                  v-model="rule.v"
                  :placeholder="rule.t === ruleTypes.regex ? '/^standup/i' : 'Value'"
                  aria-label="Value"
                  :aria-invalid="!!error(`rules.${index}.v`)"
                />
                <p v-if="error(`rules.${index}.v`)" class="text-sm text-destructive">
                  {{ error(`rules.${index}.v`) }}
                </p>
              </div>
              <Tooltip>
                <TooltipTrigger as-child type="button">
                  <Toggle v-model="rule.cs" variant="outline" aria-label="Case sensitive">
                    <CaseSensitive />
                  </Toggle>
                </TooltipTrigger>
                <TooltipContent>{{
                  rule.cs ? 'Case sensitive' : 'Case insensitive'
                }}</TooltipContent>
              </Tooltip>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove rule"
                @click="form.rules.splice(index, 1)"
              >
                <X />
              </Button>
            </div>
            <Button type="button" variant="secondary" size="sm" @click="addRule"
              ><Plus /> Add a rule</Button
            >
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rename text</CardTitle>
            <CardDescription>
              Applied to kept events. Wrap in slashes for a regex:
              <code class="rounded bg-muted px-1 font-mono text-xs">/\[.*?\]\s*/</code>
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-3">
            <div
              v-for="(replacement, index) in form.replacements"
              :key="index"
              class="flex flex-wrap items-start gap-2 sm:flex-nowrap"
            >
              <Select v-model="replacement.f">
                <SelectTrigger aria-label="Field" class="min-w-0 flex-1 sm:w-32 sm:flex-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in fieldOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <div
                class="order-last flex min-w-0 basis-full items-center gap-2 sm:order-none sm:basis-auto sm:flex-1"
              >
                <Input
                  v-model="replacement.from"
                  placeholder="Replace"
                  aria-label="Replace"
                  class="min-w-0 flex-1"
                />
                <ArrowRight class="size-4 shrink-0 text-muted-foreground" />
                <Input
                  v-model="replacement.to"
                  placeholder="With"
                  aria-label="With"
                  class="min-w-0 flex-1"
                />
              </div>
              <Tooltip>
                <TooltipTrigger as-child type="button">
                  <Toggle v-model="replacement.cs" variant="outline" aria-label="Case sensitive">
                    <CaseSensitive />
                  </Toggle>
                </TooltipTrigger>
                <TooltipContent>
                  {{ replacement.cs ? 'Case sensitive' : 'Case insensitive' }}
                </TooltipContent>
              </Tooltip>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove replacement"
                @click="form.replacements.splice(index, 1)"
              >
                <X />
              </Button>
            </div>
            <Button type="button" variant="secondary" size="sm" @click="addReplacement">
              <Plus /> Add a replacement
            </Button>
          </CardContent>
        </Card>

        <div
          class="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border"
        >
          <Button type="submit" size="lg" :disabled="form.processing">
            <LoaderCircle v-if="form.processing" class="animate-spin" />
            <Save v-else />
            {{ calendar ? 'Save changes' : 'Save and get the link' }}
          </Button>
        </div>
      </form>

      <aside class="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <CalendarPreview :request="previewRequest" :rows="previewRows" />
        <Card v-if="calendar">
          <CardHeader>
            <CardTitle>Subscribe</CardTitle>
          </CardHeader>
          <CardContent>
            <SubscribeLinks :id="calendar.id" :name="calendar.name" />
          </CardContent>
        </Card>
      </aside>
    </div>
  </div>

  <Dialog v-if="calendar" v-model:open="savedOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Calendar saved</DialogTitle>
        <DialogDescription>
          Anyone with the link can subscribe to the filtered feed or copy your rules. Your source
          URLs stay private unless you choose otherwise.
        </DialogDescription>
      </DialogHeader>
      <SubscribeLinks :id="calendar.id" :name="calendar.name" />
      <Alert>
        <KeyRound />
        <AlertTitle>Keep your edit link</AlertTitle>
        <AlertDescription>
          <p>
            There are no accounts: this link is the only way to edit or delete this calendar from
            another browser. Don't share it.
          </p>
          <Button size="sm" class="mt-2" @click="copyEditLink"><Copy /> Copy edit link</Button>
        </AlertDescription>
      </Alert>
      <DialogFooter>
        <Button variant="ghost" as-child>
          <Link :href="`/c/${calendar.id}`">View public page</Link>
        </Button>
        <Button @click="savedOpen = false">Done</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-if="calendar" v-model:open="deleteOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Delete this calendar?</DialogTitle>
        <DialogDescription>
          Everyone subscribed to it will stop receiving events. This can't be undone.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="ghost" @click="deleteOpen = false">Cancel</Button>
        <Button variant="destructive" @click="destroy">Delete</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
