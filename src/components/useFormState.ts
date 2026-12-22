import { useState } from "react";

// Reset local inputs before committing a new form, without remounting sibling ads.
export function useFormState<T>(formKey: string, initial: T) {
  const [previousKey, setPreviousKey] = useState(formKey);
  const [value, setValue] = useState(initial);
  if (previousKey !== formKey) {
    setPreviousKey(formKey);
    setValue(initial);
  }
  return [previousKey === formKey ? value : initial, setValue] as const;
}
