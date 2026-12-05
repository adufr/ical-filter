import { mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { expect, test } from 'vitest'
import { Toggle } from '~/components/ui/toggle'
import { Tooltip, TooltipProvider, TooltipTrigger } from '~/components/ui/tooltip'

// TooltipTrigger as-child forwards `type: undefined`, which would make the toggle a submit button.
test('toggle inside a tooltip trigger toggles without submitting the form', async () => {
  let submits = 0
  const cs = ref(false)
  const wrapper = mount(
    defineComponent({
      components: { Toggle, Tooltip, TooltipProvider, TooltipTrigger },
      setup: () => ({ cs, onSubmit: () => submits++ }),
      template: `
        <TooltipProvider><form @submit.prevent="onSubmit">
          <Tooltip><TooltipTrigger as-child type="button">
            <Toggle v-model="cs" aria-label="Case sensitive">Aa</Toggle>
          </TooltipTrigger></Tooltip>
        </form></TooltipProvider>`,
    }),
    { attachTo: document.body }
  )
  const button = wrapper.get('button')
  expect(button.attributes('type')).toBe('button')
  await button.trigger('click')
  expect(cs.value).toBe(true)
  expect(button.attributes('aria-pressed')).toBe('true')
  expect(submits).toBe(0)
  wrapper.unmount()
})
