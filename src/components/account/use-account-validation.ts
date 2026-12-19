import { useRef, useState, type SyntheticEvent } from "react";
import {
  confirmationError,
  emailError,
  limits,
  nameError,
  passwordError,
} from "@/modules/auth/validation";

type Errors = Partial<Record<string, string | undefined>>;

export function useAccountValidation(settingPassword: boolean) {
  const [errors, setErrors] = useState<Errors>({});
  const touched = useRef(new Set<string>());

  function validate(form: HTMLFormElement, revealAll: boolean) {
    const values = new FormData(form);
    const next: Errors = {};
    for (const [name, value] of values) {
      if (typeof value !== "string") continue;
      let issue;
      let overLimit = false;
      switch (name) {
        case "name":
          issue = nameError(value);
          overLimit = Array.from(value.trim()).length > limits.name;
          break;
        case "email":
          issue = emailError(value);
          overLimit = value.trim().length > limits.email;
          break;
        case "password":
          issue = settingPassword
            ? passwordError(value)
            : value
              ? undefined
              : "Enter your password.";
          overLimit = settingPassword && value.length > limits.password;
          break;
        case "confirmation":
          issue = confirmationError(values.get("password"), value);
          overLimit = value.length > limits.password;
          break;
        default:
          continue;
      }
      if (revealAll || overLimit) touched.current.add(name);
      if (issue && touched.current.has(name)) next[name] = issue;
    }
    setErrors(next);
    return Object.keys(next)[0];
  }

  function update(event: SyntheticEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.type === "blur") touched.current.add(event.target.name);
    validate(event.currentTarget, false);
  }
  function canSubmit(form: HTMLFormElement) {
    const first = validate(form, true);
    const field = first && form.elements.namedItem(first);
    if (field instanceof HTMLInputElement) field.focus();
    return !first;
  }
  function reset() {
    touched.current.clear();
    setErrors({});
  }
  return { errors, update, canSubmit, reset };
}
