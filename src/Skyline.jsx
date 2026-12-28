// Perspective office blocks built from two facades per tower.
function Tower({ x, y, w, d, slope = 0.35, panes = 7 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-1, 1].map((dir) => {
        const width = dir < 0 ? w : d;
        const count = dir < 0 ? panes : Math.ceil((panes * d) / w);
        return (
          <g key={dir} transform={`matrix(${dir} ${slope} 0 1 0 0)`}>
            <rect
              width={width}
              height="220"
              fill={dir < 0 ? "#e6f1ff" : "#c1dafe"}
            />
            {Array.from({ length: count - 1 }, (_, i) => (
              <path key={i} d={`M${(width * (i + 1)) / count} 0v220`} />
            ))}
            {Array.from({ length: 24 }, (_, i) => (
              <path key={i} d={`M0 ${i * 9 + 4}h${width}`} opacity=".7" />
            ))}
          </g>
        );
      })}
    </g>
  );
}
export default function Skyline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 205"
      className="skyline"
      stroke="#77a8f5"
      strokeWidth=".85"
    >
      <circle cx="363" cy="163" r="151" fill="#daeaff" stroke="none" />
      <g opacity=".5">
        <Tower x={72} y={105} w={40} d={35} />
        <Tower x={170} y={64} w={52} d={51} />
        <Tower x={398} y={57} w={66} d={45} />
        <Tower x={550} y={81} w={70} d={45} />
      </g>
      <Tower x={315} y={16} w={87} d={62} panes={13} />
      <Tower x={209} y={91} w={74} d={46} panes={8} />
      <Tower x={447} y={75} w={68} d={51} panes={11} />
      <Tower x={363} y={112} w={59} d={44} />
      <Tower x={525} y={125} w={55} d={43} />
    </svg>
  );
}
