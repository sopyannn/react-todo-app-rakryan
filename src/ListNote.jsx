import React from "react";

export default function ListNote({ notes }) {
  return (
    <div>
      {notes.map((n, i) => (
        <p key={i}>{n}</p>
      ))}
    </div>
  );
}