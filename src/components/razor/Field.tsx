import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

/* A labelled text input. Password fields get their own show/hide button. */
export const Field = ({ id, label, error, type = "text", ...input }: FieldProps) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="pg-field">
      <label htmlFor={id}>{label}</label>
      <div>
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...input}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`}>{error}</p>}
    </div>
  );
};
