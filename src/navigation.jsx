function Navigation({ menu, setMenu }) {
  return (
    <nav className="navbar">
      <h2>Argolokal Mandiri</h2>

      <div>
        <button onClick={() => setMenu("home")}>Beranda</button>
        <button onClick={() => setMenu("produk")}>Produk</button>
      </div>
    </nav>
  );
}

export default Navigation;