import { useState, type SubmitEvent } from 'react'
import type { Provider } from '../../api/schemas'
import styles from './accounts.module.css'
import { formatNames } from './format'

interface ProviderPickerProps {
  /** The known providers that the client has not added yet. */
  providers: Provider[]
  isAdding: boolean
  /** The reason the last attempt failed, or `null`. */
  failure: string | null
  onAdd: (providerIds: string[]) => void
  onCancel: () => void
}

/** The search box, the list of checkboxes, and the button that adds every chosen provider. */
export function ProviderPicker({
  providers,
  isAdding,
  failure,
  onAdd,
  onCancel,
}: ProviderPickerProps) {
  const [search, setSearch] = useState('')
  const [chosenIds, setChosenIds] = useState<readonly string[]>([])

  const searchText = search.trim()
  const matching = providers.filter((provider) =>
    provider.name.toLowerCase().includes(searchText.toLowerCase()),
  )
  // A chosen provider stays chosen when the search hides it. It counts only while it is still
  // offered: the list is read again after a failed attempt, and a provider can leave it.
  const chosen = providers.filter((provider) => chosenIds.includes(provider.id))

  function toggle(providerId: string): void {
    setChosenIds((ids) =>
      ids.includes(providerId) ? ids.filter((id) => id !== providerId) : [...ids, providerId],
    )
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    onAdd(chosen.map((provider) => provider.id))
  }

  return (
    <form className={styles.dialogBody} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>Search providers</span>
        <input
          className={styles.input}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          autoFocus
        />
      </label>
      <ProviderChoices
        hasProviders={providers.length > 0}
        matching={matching}
        searchText={searchText}
        chosenIds={chosenIds}
        onToggle={toggle}
      />
      {/* The search can hide a chosen provider. This line always names every choice. */}
      {chosen.length > 0 && (
        <p className={styles.hint}>
          Chosen: {formatNames(chosen.map((provider) => provider.name))}
        </p>
      )}
      {failure !== null && (
        <p role="alert" className={styles.failure}>
          The providers were not added. {failure}
        </p>
      )}
      <div className={styles.dialogActions}>
        <button
          type="button"
          className={styles.secondaryButton}
          disabled={isAdding}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={styles.primaryButton}
          disabled={chosen.length === 0 || isAdding}
        >
          {isAdding ? 'Adding…' : addLabel(chosen.length)}
        </button>
      </div>
    </form>
  )
}

interface ProviderChoicesProps {
  hasProviders: boolean
  matching: Provider[]
  searchText: string
  chosenIds: readonly string[]
  onToggle: (providerId: string) => void
}

function ProviderChoices({
  hasProviders,
  matching,
  searchText,
  chosenIds,
  onToggle,
}: ProviderChoicesProps) {
  if (!hasProviders) {
    return <p className={styles.hint}>You have already added every provider we know.</p>
  }
  if (matching.length === 0) {
    return <p className={styles.hint}>No providers match "{searchText}".</p>
  }
  return (
    <ul className={styles.choices} aria-label="Providers you can add">
      {matching.map((provider) => (
        <li key={provider.id}>
          <label className={styles.choice}>
            <input
              type="checkbox"
              checked={chosenIds.includes(provider.id)}
              onChange={() => onToggle(provider.id)}
            />
            {provider.name}
          </label>
        </li>
      ))}
    </ul>
  )
}

function addLabel(count: number): string {
  if (count === 0) {
    return 'Add providers'
  }
  return count === 1 ? 'Add 1 provider' : `Add ${count} providers`
}
