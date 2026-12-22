const IlustracionIndicadores = () => (
    <svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x="42" y="32" width="224" height="134" rx="16" fill="#ffffff" />
      <rect x="58" y="46" width="70" height="8" rx="4" fill="#c9d6d1" />
      <g className="tm-crece" style={{ animationDelay: '0.2s' }}>
        <rect x="66" y="116" width="20" height="34" rx="5" fill="#9fd8c6" />
      </g>
      <g className="tm-crece" style={{ animationDelay: '0.32s' }}>
        <rect x="100" y="96" width="20" height="54" rx="5" fill="#6cc4a8" />
      </g>
      <g className="tm-crece" style={{ animationDelay: '0.44s' }}>
        <rect x="134" y="104" width="20" height="46" rx="5" fill="#9fd8c6" />
      </g>
      <g className="tm-crece" style={{ animationDelay: '0.56s' }}>
        <rect x="168" y="72" width="20" height="78" rx="5" fill="#2f9a7d" />
      </g>
      <g className="tm-crece" style={{ animationDelay: '0.68s' }}>
        <rect x="202" y="54" width="20" height="96" rx="5" fill="#0b6b56" />
      </g>
      <path d="M76 106 L110 84 L144 94 L178 62 L212 46" fill="none" stroke="#e0a526" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="tm-traza" pathLength={1}/>
      <g className="tm-flota" style={{ animationDelay: '0s' }}>
        <rect x="236" y="16" width="34" height="82" rx="17" fill="#10261f" />
        <circle cx="253" cy="34" r="9" fill="#ff6b6b" className="tm-luz"/>
        <circle cx="253" cy="57" r="9" fill="#ffd978" className="tm-luz" style={{ animationDelay: '0.8s' }}/>
        <circle cx="253" cy="80" r="9" fill="#57e09a" className="tm-luz" style={{ animationDelay: '1.6s' }}/>
      </g>
      <g className="tm-flota" style={{ animationDelay: '1.2s' }}>
        <circle cx="44" cy="150" r="22" fill="#ffd978" />
        <path d="M34 150 L42 158 L56 142" fill="none" stroke="#4a3500" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
);

export default IlustracionIndicadores;
