<script setup lang="ts">
import { Link } from '@inertiajs/vue3'
import { ArrowLeft } from '@lucide/vue'
import { Button } from '~/components/ui/button'
</script>

<template>
  <div class="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-24 text-center">
    <h1 class="text-3xl font-semibold tracking-tight">Something went wrong.</h1>
    <Button size="lg" as-child>
      <Link href="/"><ArrowLeft /> Home</Link>
    </Button>
  </div>
</template>
