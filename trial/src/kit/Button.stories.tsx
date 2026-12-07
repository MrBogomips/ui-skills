import preview from '../../.storybook/preview'
import { expect, fn } from 'storybook/test'
import { Button } from './Button'

const meta = preview.meta({
  component: Button,
  args: { children: 'Delete account', onClick: fn() },
})

export const Primary = meta.story({
  args: { children: 'Save changes' },
})

export const Secondary = meta.story({
  args: { variant: 'secondary', children: 'Cancel' },
})

/** Destructive action, for example on the settings page. */
export const Danger = meta.story({
  args: { variant: 'danger' },
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole('button', { name: 'Delete account' })
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
})

/** The action is running: the button is busy and cannot be activated again. */
export const DangerBusy = meta.story({
  args: { variant: 'danger', loading: true, children: 'Deleting account…' },
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole('button', { name: 'Deleting account…' })
    await expect(button).toBeDisabled()
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(args.onClick).not.toHaveBeenCalled()
  },
})

export const Small = meta.story({
  args: { variant: 'danger', size: 'small' },
})

export const Disabled = meta.story({
  args: { variant: 'danger', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeDisabled()
  },
})
