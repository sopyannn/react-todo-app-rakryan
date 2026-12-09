import { useState } from "react";

import Navbar from "./components/Navbar";
import Home from "./components/Home";
import Products from "./components/Products";
import Footer from "./components/Footer";

import "./App.css";

function App() {
  const [halaman, setHalaman] = useState("home");

  return (
    <div className="app">

      <Navbar
        halaman={halaman}
        setHalaman={setHalaman}
      />

      <main>
        {halaman === "home" ? (
          <Home setHalaman={setHalaman} />
        ) : (
          <Products />
        )}
      </main>

      <Footer />

    </div>
  );
}

export default App;