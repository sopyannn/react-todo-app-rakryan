import React, { useState } from "react";

export default function InputNote({ tambah }) {
  const [text, setText] = useState("");

  return (
    <div>
      <input onChange={(e) => setText(e.target.value)} />
      <button onClick={() => tambah(text)}>Tambah</button>
    </div>
  );
}