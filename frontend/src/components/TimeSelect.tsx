interface TimeSelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: string[];
}

export function TimeSelect({ value, onChange, options = [] }: TimeSelectProps) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Выберите время</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}
