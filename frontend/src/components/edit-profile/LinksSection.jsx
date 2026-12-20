import SectionCard, { AddRowButton, FieldInput, RemoveButton, EP_C } from './SectionCard'

export default function LinksSection({ items, add, update, remove }) {
  return (
    <SectionCard
      title="Custom links"
      description="Extra links visitors can tap: website, GitHub, articles, etc."
      action={<AddRowButton label="+ Add link" onClick={add} />}
    >
      {items.length === 0 ? (
        <p className="text-center py-6" style={{ color: EP_C.subDim, fontSize: 12 }}>
          No custom links yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((link, index) => (
            <div
              key={index}
              className="rounded-xl px-3 py-3"
              style={{
                background: EP_C.surfaceAlt,
                border: `1px solid ${EP_C.hairline}`,
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-2.5 items-center">
                <FieldInput
                  value={link.name}
                  onChange={(v) => update(index, 'name', v)}
                  placeholder="Link name"
                />
                <FieldInput
                  value={link.url}
                  onChange={(v) => update(index, 'url', v)}
                  placeholder="https://…"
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
