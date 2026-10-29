import React, { forwardRef } from "react";
import { Calendar } from "lucide-react";
import { Input } from "./Input";

export const DatePicker = forwardRef(({ label, value, onChange, error, required = false, ...props }, ref) => {
  return (
    <Input
      ref={ref}
      type="date"
      label={label}
      value={value}
      onChange={onChange}
      error={error}
      required={required}
      icon={Calendar}
      {...props}
    />
  );
});

DatePicker.displayName = "DatePicker";

export default DatePicker;
