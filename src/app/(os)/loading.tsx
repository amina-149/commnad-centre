export default function Loading() {
  return <div aria-busy="true" aria-label="Loading">{[200, 340, 340, 340, 340].map((w, i) => <div key={i} className="skel" style={{ width: w }} />)}</div>;
}
