export default function Result({ like, dislike }) {
  const total = like + dislike;

  let status = "Belum ada voting";

  if (total > 0) {
    status =
      like > dislike
        ? "Lebih banyak Like"
        : "Lebih banyak Dislike";
  }

  return (
    <div className="card">
      <h3>Like: {like}</h3>
      <h3>Dislike: {dislike}</h3>
      <h4>Total: {total}</h4>
      <p>Status: {status}</p>
    </div>
  );
}