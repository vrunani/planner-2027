// Renders fixed SVG strings from the UI files (never user input).
export default function Art({ svg, className, style }) {
  return <span className={className} style={{ display: 'contents', ...style }} dangerouslySetInnerHTML={{ __html: svg }} />
}
