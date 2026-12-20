import SectionCard, { AddRowButton, FieldInput, RemoveButton, EP_C } from './SectionCard'

export default function PortfolioSection({ items, add, update, remove }) {
  return (
    <SectionCard
      title="Portfolio"
      description="Visual work like apps, designs, articles, anything visitors can click into."
      action={<AddRowButton label="+ Add item" onClick={add} />}
    >
      {items.length === 0 ? (
        <p className="text-center py-6" style={{ color: EP_C.subDim, fontSize: 12 }}>
          No portfolio items yet. Click Add item to get started.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-xl px-3 py-3"
              style={{
                background: EP_C.surfaceAlt,
                border: `1px solid ${EP_C.hairline}`,
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-2.5 items-center">
                <FieldInput
                  value={item.title}
                  onChange={(v) => update(index, 'title', v)}
                  placeholder="Title"
                />
                <FieldInput
                  value={item.image}
                  onChange={(v) => update(index, 'image', v)}
                  placeholder="Image URL"
                />
                <FieldInput
                  value={item.url}
                  onChange={(v) => update(index, 'url', v)}
                  placeholder="Link URL"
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
