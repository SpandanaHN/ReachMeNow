import { useState, useCallback } from 'react'

/**
 * Manage an array of objects with add / update-field / remove helpers.
 *
 * @param {Array}    initial         Initial items array
 * @param {Function} makeEmpty       Factory for a new blank item, called as makeEmpty(currentLength)
 */
export function useListItems(initial, makeEmpty) {
  const [items, setItems] = useState(initial)

  const add = useCallback(() => {
    setItems((prev) => [...prev, makeEmpty(prev.length)])
  }, [makeEmpty])

  const update = useCallback((index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
  }, [])

  const remove = useCallback((index) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }, [])

  return { items, setItems, add, update, remove }
}
