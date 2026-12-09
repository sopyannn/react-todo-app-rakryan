export default function Transform({ text, fungsi }) {
  const hasil = fungsi(text);

  return (
    <div className="box">
      <p>Input: {text}</p>
      <p>Hasil: {hasil}</p>
    </div>
  );
}