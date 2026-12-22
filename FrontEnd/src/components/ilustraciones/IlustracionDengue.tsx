const IlustracionDengue = () => (
    <svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <circle cx="160" cy="104" r="56" fill="none" stroke="#ffffff" strokeWidth="2" className="tm-onda" style={{ animationDelay: '0s' }}/>
      <circle cx="160" cy="104" r="56" fill="none" stroke="#ffffff" strokeWidth="2" className="tm-onda" style={{ animationDelay: '0.9s' }}/>
      <circle cx="160" cy="104" r="56" fill="none" stroke="#ffffff" strokeWidth="2" className="tm-onda" style={{ animationDelay: '1.8s' }}/>
      <g className="tm-vuela" style={{ animationDelay: '0s' }}>
        <g transform="translate(160 100) scale(1.9)">
          <path d="M4 -4 C18 -40 46 -32 38 -16 C32 -5 14 -4 4 -4Z" fill="#ffffff90" stroke="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="tm-ala"/>
          <path d="M0 -4 C-14 -38 -40 -34 -34 -18 C-28 -6 -10 -4 0 -4Z" fill="#ffffffc0" stroke="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="tm-ala"/>
          <path d="M-6 6 L-20 22 L-24 38" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 8 L0 26 L-6 40" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 6 L22 22 L22 40" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="14" cy="4" rx="22" ry="8" fill="#ffffff" transform="rotate(14 14 4)"/>
          <circle cx="-12" cy="-2" r="9" fill="#ffffff" />
          <path d="M-20 1 L-36 12" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 -2 L7 11 M20 0 L17 13 M29 3 L27 13" fill="none" stroke="#8d3456" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
);

export default IlustracionDengue;
