import { useEffect, useRef } from 'react'

interface Props {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  className?: string
  /** Enter commits + blurs instead of inserting a newline (single-line fields). */
  singleLine?: boolean
  /** Stop click from bubbling to a parent's select handler. */
  stopPropagation?: boolean
}

// A controlled-ish contentEditable. We write the DOM text only when the incoming
// value diverges from what's already shown, so the caret isn't reset on every
// keystroke. Edits commit on blur (and on Enter for single-line fields).
export function EditableText({
  value,
  onChange,
  placeholder,
  className,
  singleLine,
  stopPropagation,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (el && el.innerText !== value) el.innerText = value
  }, [value])

  function commit() {
    const el = ref.current
    if (!el) return
    const text = el.innerText.replace(/\n$/, '')
    if (text !== value) onChange(text)
  }

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      data-placeholder={placeholder}
      className={className}
      onBlur={commit}
      onKeyDown={(e) => {
        if (singleLine && e.key === 'Enter') {
          e.preventDefault()
          ;(e.target as HTMLElement).blur()
        }
      }}
      onPointerDown={(e) => {
        if (stopPropagation) e.stopPropagation()
      }}
    />
  )
}
