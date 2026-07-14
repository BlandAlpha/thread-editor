// Bottom sheet for mobile property editing. Half-height, dismissible by tapping
// the scrim or the grab handle. Kept below the quick bar so editing a selected
// item's text is still reachable.
export function BottomSheet({
  open,
  onClose,
  children,
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,.2)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'opacity .2s',
          zIndex: 40,
        }}
      />
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: '55%',
          background: '#fff',
          borderRadius: '16px 16px 0 0',
          transform: open ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform .24s ease',
          zIndex: 41,
          boxShadow: '0 -4px 24px rgba(0,0,0,.14)',
          overflowY: 'auto',
          padding: '8px 16px 24px',
        }}
      >
        <div
          onClick={onClose}
          style={{
            width: 40,
            height: 4,
            borderRadius: 2,
            background: '#d0d5da',
            margin: '6px auto 12px',
            cursor: 'pointer',
          }}
        />
        {children}
      </div>
    </>
  )
}
