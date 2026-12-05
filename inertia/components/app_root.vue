<script setup lang="ts">
import { onUnmounted, watch } from 'vue'
import { router, usePage } from '@inertiajs/vue3'
import { toast } from 'vue-sonner'
import { Toaster } from '~/components/ui/sonner'
import { TooltipProvider } from '~/components/ui/tooltip'

const page = usePage()

// Replace Inertia's default error modal (raw HTML in an iframe) with a toast.
const showGenericError = () => {
  toast.error('Something went wrong, please try again.')
  return false
}
const removeListeners = [
  router.on('httpException', showGenericError),
  router.on('networkError', showGenericError),
]
onUnmounted(() => removeListeners.forEach((remove) => remove()))

watch(
  () => page.flash,
  (value) => {
    const messages = (value ?? {}) as { error?: string; success?: string }
    if (messages.error) toast.error(messages.error)
    if (messages.success) toast.success(messages.success)
  },
  { immediate: true }
)
</script>

<template>
  <TooltipProvider>
    <slot />
  </TooltipProvider>
  <Toaster position="bottom-right" />
</template>
