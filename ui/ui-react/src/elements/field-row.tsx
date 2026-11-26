import type { ReactElement, ReactNode } from 'react'
import { Children, cloneElement, isValidElement, useId } from 'react'
import { cls, cx } from '../prefix/index.js'

/**
 * ONE FIELD WITH ITS WORDS — label, the control, a hint, an error.
 *
 * ⭐ The words are still the app's: `Field` draws no label because what a field
 *    means belongs to the domain. What every screen had to do BY HAND was the
 *    wiring — a `<label for>` that matches the control's `id`, and an
 *    `aria-describedby` naming the hint and the error so a screen reader reads
 *    them with the field. Hand-wired, it drifts: an id renamed on one side, a
 *    hint added and never described. This does the wiring and nothing else.
 *
 *     <FieldRow label="Khách hàng" hint="Tên trên hợp đồng" error={err}>
 *       <Field name="who" required />
 *     </FieldRow>
 *
 * ⚠️ One control only. A group of checkboxes or radios is a `<fieldset>` with a
 *    `<legend>` — a different shape, not a FieldRow with several children.
 *
 * ⚠️ `error` marks the control `aria-invalid`; the kit draws the red border from
 *    that attribute, so there is no second `invalid` prop to keep in step.
 */
export interface FieldRowProps {
  /** The field's name, as the person reads it. */
  label: ReactNode
  /** One line under the control: format, limit, what it is for. */
  hint?: ReactNode
  /** What is wrong with the value. Present = the control is invalid. */
  error?: ReactNode
  /** The control: `Field`, `Select`, `Textarea`, `Suggest`, or a native one. */
  children: ReactElement<Record<string, unknown>>
  className?: string
}

export function FieldRow({ label, hint, error, children, className }: FieldRowProps) {
  const auto = useId()
  const only = Children.only(children)
  if (!isValidElement(only)) throw new Error('FieldRow takes exactly one control as its child')
  const own = only.props as { id?: string; 'aria-describedby'?: string }
  const id = own.id ?? `${auto}-c`
  const hintId = hint != null && hint !== false ? `${auto}-h` : undefined
  const errorId = error != null && error !== false && error !== '' ? `${auto}-e` : undefined
  const describedBy = [own['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cx(cls('field-row'), className)}>
      <label className={cls('label')} htmlFor={id}>{label}</label>
      {cloneElement(only, {
        id,
        'aria-describedby': describedBy,
        ...(errorId ? { 'aria-invalid': true } : {}),
      })}
      {hintId && <span id={hintId} className={cls('hint')}>{hint}</span>}
      {errorId && <span id={errorId} className={cls('error')}>{error}</span>}
    </div>
  )
}
