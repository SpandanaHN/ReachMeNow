import SectionCard, { AddRowButton, FieldInput, RemoveButton, EP_C } from './SectionCard'

export default function WorkSection({ items, add, update, remove }) {
  return (
    <SectionCard
      title="Recent work"
      description="Projects, case studies, or roles you want to be remembered for."
      action={<AddRowButton label="+ Add item" onClick={add} />}
    >
      {items.length === 0 ? (
        <Empty label="No work items yet. Click Add item to get started." />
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
              <div className="grid grid-cols-1 md:grid-cols-[100px_1fr_1fr_auto] gap-2.5 items-center">
                <FieldInput
                  value={item.category}
                  onChange={(v) => update(index, 'category', v)}
                  placeholder="CASE 1"
                />
                <FieldInput
                  value={item.title}
                  onChange={(v) => update(index, 'title', v)}
                  placeholder="Title"
                />
                <FieldInput
                  value={item.subtitle}
                  onChange={(v) => update(index, 'subtitle', v)}
                  placeholder="Subtitle"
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

function Empty({ label }) {
  return (
    <p
      className="text-center py-6"
      style={{ color: EP_C.subDim, fontSize: 12 }}
    >
      {label}
    </p>
  )
}
