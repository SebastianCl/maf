// Retrato propio de MAF. El mismo perfil mira al frente o baja la mirada a las notas.
export function Reporter({
  variant,
  label,
}: {
  variant: "listen" | "notes" | "signature";
  label?: string;
}) {
  const notes = variant === "notes";
  return (
    <svg
      viewBox="0 0 100 100"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
      fill="none"
    >
      <circle cx="50" cy="50" r="49" fill={notes ? "#04766e" : "#f4b637"} />
      <circle
        cx="50"
        cy="50"
        r="45"
        stroke="#fff0cc"
        strokeWidth="1.7"
        strokeDasharray="4 3"
      />
      <path
        fill="#211b19"
        d="M28 37C24 5 77 3 80 41Q80 55 92 68Q89 86 64 93L35 75Z"
      />
      <path
        stroke="#ffd386"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        d="M38 19Q64 10 73 42T87 69M47 20Q65 22 67 51L72 62"
      />
      <path fill="#da6934" d="M42 55L63 48L64 70L45 78Z" />
      <g transform={notes ? "rotate(-14 49 54)" : undefined}>
        <path
          fill="#e37437"
          stroke="#291810"
          strokeWidth="1.5"
          d="M38 21Q27 28 29 39L23 49L28 51Q27 67 34 66Q55 65 61 51C75 45 62 34 58 42Q44 37 38 21Z"
        />
        <path
          stroke="#241512"
          strokeLinecap="round"
          strokeWidth="2"
          d={
            notes
              ? "M32 40q4 4 9 0M32 35q4-2 10 1"
              : "M32 40q3-4 9 0M32 34q4-2 10 0"
          }
        />
        {!notes && <circle cx="35" cy="40" r="2.2" fill="#201814" />}
        <path
          d="M29 56h6"
          stroke="#871917"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="61" cy="53" r="5" stroke="#ffbe32" strokeWidth="3" />
      </g>
      <path
        d="M24 88L39 67Q53 80 65 62Q80 65 84 83Q57 112 24 88"
        fill="#cc331e"
        stroke="#211b19"
        strokeWidth="2"
      />
      <path
        d="M38 73Q52 86 68 68L77 75M35 79Q54 93 68 75"
        stroke="#ffbd35"
        strokeWidth="2.6"
      />
      <path d="M43 88L53 92L66 85" stroke="#19b3a2" strokeWidth="4" />
      {variant !== "signature" && (
        <g stroke="#271b15" strokeWidth="2" strokeLinejoin="round">
          <path d="M8 68L24 71L35 66L42 89L30 94L15 89Z" fill="#fff0cd" />
          <path d="M24 71L30 94M8 56L22 77" stroke="#301c13" strokeWidth="3" />
          <path d="M8 56L19 72" stroke="#ffc239" />
        </g>
      )}
    </svg>
  );
}
