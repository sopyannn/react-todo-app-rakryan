import React from "react";
import ProductItem from "./ProductItem";

export default function ProductList({ filter }) {
  const products = [
    { nama: "Sepatu" },
    { nama: "Tas" },
    { nama: "Baju" }
  ];

  const hasil = products.filter((item) =>
    item.nama.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div>
      {hasil.map((item, i) => (
        <ProductItem key={i} nama={item.nama} />
      ))}
    </div>
  );
}