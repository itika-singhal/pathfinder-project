export default function BrandMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="14" stroke="#182119" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="2.2" fill="#B8862B" />
      <path d="M16 16 L23 9" stroke="#B8862B" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 16 L11 22" stroke="#182119" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
