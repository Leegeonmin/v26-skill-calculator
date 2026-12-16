import { useRef } from "react";
import { convertQwertyToHangul } from "es-hangul";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export default function SkillSearchInput({ label, placeholder, value, onChange, disabled }: Props) {
  const composing = useRef(false);

  function update(input: HTMLInputElement) {
    const text = input.value;
    // Leave native IME composition alone. Only convert English keyboard input.
    if (composing.current || !/[a-z]/i.test(text)) {
      onChange(text);
      return;
    }
    const cursor = input.selectionStart ?? text.length;
    const before = convertQwertyToHangul(text.slice(0, cursor));
    const next = before + convertQwertyToHangul(text.slice(cursor));
    input.value = next;
    input.setSelectionRange(before.length, before.length);
    onChange(next);
  }

  return (
    <input
      type="text"
      lang="ko"
      inputMode="text"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="search"
      placeholder={placeholder}
      aria-label={label}
      value={value}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={event => {
        composing.current = false;
        update(event.currentTarget);
      }}
      onChange={event => update(event.currentTarget)}
      disabled={disabled}
    />
  );
}
