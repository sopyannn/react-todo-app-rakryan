import React, { useState } from "react";
import ProductList from "./ProductList";

export default function ProductPage() {
  const [filter, setFilter] = useState("");

  return (
    <div>
      <h2>Filter Produk</h2>

      <input
        type="text"
        placeholder="Cari produk..."
        onChange={(e) => setFilter(e.target.value)}
      />

      <ProductList filter={filter} />
    </div>
  );
}