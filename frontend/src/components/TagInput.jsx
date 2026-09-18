import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

/**
 * Edits one of the ';'-delimited list columns (skills, certifications).
 *
 * The separator is rejected here rather than only by the API, so the officer
 * finds out while typing instead of on submit. The backend validates it again
 * — this check is a convenience, not the guarantee.
 */
export default function TagInput({ label, items, onChange, placeholder }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  function addDraft() {
    const value = draft.trim();
    if (!value) return;
    if (value.includes(';')) {
      setError("';' separates entries — add them one at a time.");
      return;
    }
    if (items.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setDraft('');
      return; // already there; adding it again is a no-op, same as the API
    }
    onChange([...items, value]);
    setDraft('');
    setError('');
  }

  function handleKeyDown(e) {
    // Enter adds a tag; it must not submit the surrounding form.
    if (e.key === 'Enter') {
      e.preventDefault();
      addDraft();
    }
  }

  return (
    <div>
      <div className="mb-1.5 mt-3.5 text-sm font-medium">{label}</div>
      {items.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <li key={item}>
              <Badge variant="secondary" className="gap-1">
                {item}
                <button
                  type="button"
                  aria-label={`Remove ${item}`}
                  className="cursor-pointer opacity-70 hover:opacity-100"
                  onClick={() => onChange(items.filter((i) => i !== item))}
                >
                  ×
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder={placeholder}
          onChange={(e) => {
            setDraft(e.target.value);
            setError('');
          }}
          onKeyDown={handleKeyDown}
        />
        <Button type="button" variant="outline" onClick={addDraft}>
          Add
        </Button>
      </div>
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
}
