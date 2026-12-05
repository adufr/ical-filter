<script setup lang="ts">
import { Calendar, CalendarPlus, Copy, Mail, Share2 } from '@lucide/vue'
import { computed } from 'vue'
import { toast } from 'vue-sonner'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { calendarLinks } from '~/utils/calendars'

const props = defineProps<{ id: string; name: string }>()
const links = computed(() => calendarLinks(props.id, props.name))

async function copy(text: string, what: string) {
  await navigator.clipboard.writeText(text)
  toast.success(`${what} copied`)
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex gap-2">
      <Input
        :model-value="links.feed"
        readonly
        class="flex-1 font-mono text-xs"
        aria-label="Feed URL"
      />
      <Button variant="secondary" @click="copy(links.feed, 'Feed URL')"><Copy /> Copy</Button>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" as-child>
        <a :href="links.google" target="_blank" rel="noopener"><CalendarPlus /> Google Calendar</a>
      </Button>
      <Button variant="outline" size="sm" as-child>
        <a :href="links.webcal"><Calendar /> Apple Calendar</a>
      </Button>
      <Button variant="outline" size="sm" as-child>
        <a :href="links.outlook" target="_blank" rel="noopener"><Mail /> Outlook</a>
      </Button>
      <Button variant="ghost" size="sm" @click="copy(links.page, 'Share link')">
        <Share2 /> Copy share link
      </Button>
    </div>
  </div>
</template>
