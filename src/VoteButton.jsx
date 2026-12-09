export default function VoteButton({
  like,
  dislike,
  setLike,
  setDislike,
  resetVote
}) {
  return (
    <div>
      <button onClick={() => setLike(like + 1)}>
        Like
      </button>

      <button onClick={() => setDislike(dislike + 1)}>
        Dislike
      </button>

      <button onClick={resetVote}>
        Reset
      </button>
    </div>
  );
}