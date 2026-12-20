import SectionCard, { AddRowButton, FieldInput, RemoveButton, EP_C } from './SectionCard'

export default function BookingSection({ items, add, update, remove }) {
  return (
    <SectionCard
      title="Booking slots"
      description="Specific times you'd like qualified leads to book."
      action={<AddRowButton label="+ Add slot" onClick={add} />}
    >
      {items.length === 0 ? (
        <p className="text-center py-6" style={{ color: EP_C.subDim, fontSize: 12 }}>
          No slots yet. Qualified leads can still request a time without these.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((slot, index) => (
            <div
              key={index}
              className="rounded-xl px-3 py-3"
              style={{
                background: EP_C.surfaceAlt,
                border: `1px solid ${EP_C.hairline}`,
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 items-center">
                <FieldInput
                  value={slot.day}
                  onChange={(v) => update(index, 'day', v)}
                  placeholder="Day (e.g. Wed, May 7)"
                />
                <FieldInput
                  value={slot.time}
                  onChange={(v) => update(index, 'time', v)}
                  placeholder="Time (e.g. 11:00 AM)"
                />
                <RemoveButton onClick={() => remove(index)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
