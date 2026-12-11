interface FilterOptionListProps {
  options: string[]
  selected: Set<string>
  onToggle: (option: string) => void
  onToggleAll?: (selectAll: boolean) => void
}

export default function FilterOptionList({ options, selected, onToggle, onToggleAll }: FilterOptionListProps) {
  if (options.length === 0) {
    return <p className="filter-menu-empty">No options yet</p>
  }

  const allSelected = options.length > 0 && selected.size === options.length

  return (
    <div className="filter-checkbox-options">
      {onToggleAll && (
        <label className="filter-checkbox-option filter-checkbox-option--select-all">
          <input type="checkbox" checked={allSelected} onChange={() => onToggleAll(!allSelected)} />
          Select all
        </label>
      )}
      {options.map((option) => (
        <label key={option} className="filter-checkbox-option">
          <input type="checkbox" checked={selected.has(option)} onChange={() => onToggle(option)} />
          {option}
        </label>
      ))}
    </div>
  )
}
