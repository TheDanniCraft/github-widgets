import { ToggleButton, ToggleButtonGroup } from '@heroui/react';

// Options is a list of [id, name]. Exactly one of them is always chosen.
export function Choice({ label, options, value, onChange, ...props }) {
  return (
    <ToggleButtonGroup
      {...props}
      aria-label={label}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={([key]) => key && onChange(key)}
    >
      {options.map(([id, name]) => (
        <ToggleButton key={id} id={id}>
          {name}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
