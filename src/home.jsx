function Home({ setHalaman }) {
  return (
    <section className="home">
      <div className="home-content">
        <h4>SELAMAT DATANG DI</h4>

        <h1>NUSANTARA STORE</h1>

        <p>
          Nikmati berbagai makanan dan minuman
          pilihan khas Nusantara dengan kualitas
          terbaik dan harga terjangkau.
        </p>

        <button onClick={() => setHalaman("produk")}>
          Lihat Produk
        </button>
      </div>

      <div className="keunggulan">
        <div>
          <h3>⭐ Berkualitas</h3>
          <p>Produk pilihan terbaik.</p>
        </div>

        <div>
          <h3>💰 Harga Terjangkau</h3>
          <p>Harga ramah di kantong.</p>
        </div>

        <div>
          <h3>❤️ Pelayanan Terbaik</h3>
          <p>Melayani dengan sepenuh hati.</p>
        </div>
      </div>
    </section>
  );
}

export default Home;