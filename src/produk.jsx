function Products() {
  const daftarProduk = [
    {
      nama: "Kopi Nusantara",
      harga: "Rp15.000",
      gambar: "☕",
      deskripsi: "Kopi khas Nusantara dengan rasa nikmat."
    },
    {
      nama: "Teh Premium",
      harga: "Rp10.000",
      gambar: "🍵",
      deskripsi: "Teh pilihan dengan aroma yang menyegarkan."
    },
    {
      nama: "Cokelat Milk",
      harga: "Rp12.000",
      gambar: "🥤",
      deskripsi: "Minuman cokelat yang lezat dan menyegarkan."
    },
    {
      nama: "Roti Bakar",
      harga: "Rp13.000",
      gambar: "🍞",
      deskripsi: "Roti bakar dengan berbagai pilihan rasa."
    },
    {
      nama: "Pisang Cokelat",
      harga: "Rp10.000",
      gambar: "🍌",
      deskripsi: "Camilan pisang dengan cokelat lezat."
    },
    {
      nama: "Jus Buah",
      harga: "Rp12.000",
      gambar: "🧃",
      deskripsi: "Jus buah segar dan menyehatkan."
    }
  ];

  return (
    <section className="produk">
      <h1>Produk Kami</h1>

      <p>
        Temukan berbagai pilihan makanan dan
        minuman favorit hanya di Nusantara Store.
      </p>

      <div className="produk-container">
        {daftarProduk.map((produk, index) => (
          <div className="produk-card" key={index}>
            <div className="produk-gambar">
              {produk.gambar}
            </div>

            <h2>{produk.nama}</h2>

            <p>{produk.deskripsi}</p>

            <h3>{produk.harga}</h3>

            <button>Pesan Sekarang</button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Products;